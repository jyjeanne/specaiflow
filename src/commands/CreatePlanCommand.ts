import * as vscode from 'vscode';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { PlanningService } from '../services/PlanningService';
import { SpecificationService } from '../services/SpecificationService';
import { LoggingService } from '../services/LoggingService';
import { GitService } from '../services/GitService';
import { ICreatePlanOptions } from '../models/Plan';
import { showInputBox, showQuickPick, createQuickPickItems, InputValidators } from '../utils/UIHelpers';

/**
 * Command to create a new implementation plan.
 */
export class CreatePlanCommand implements ICommand {
  readonly id = 'specaiflow.createPlan';
  readonly title = 'Create Implementation Plan';

  readonly options: ICommandOptions = {
    showProgress: true,
    progressTitle: 'Creating Implementation Plan',
  };

  private readonly planService: PlanningService;
  private readonly specService: SpecificationService;
  private readonly gitService: GitService | undefined;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.planService = serviceContainer.get<PlanningService>('planning');
    this.specService = serviceContainer.get<SpecificationService>('specification');
    this.gitService = serviceContainer.tryGet<GitService>('git');
  }

  async execute(): Promise<void> {
    // Step 1: Select specification
    const specId = await this.promptSpecification();
    if (!specId) {
      return;
    }

    // Step 2: Get plan title
    const title = await this.promptTitle(specId);
    if (!title) {
      return;
    }

    // Step 3: Get overview (optional)
    const overview = await this.promptOverview();

    // Step 4: Get author
    const author = await this.getAuthor();

    // Create plan options
    const options: ICreatePlanOptions = {
      title,
      specificationId: specId,
      author,
      overview,
    };

    // Create the plan
    const plan = await this.planService.create(options);

    // Get the plan file path from cache
    const planFile = this.planService.getCached(plan.metadata.id);
    if (planFile) {
      await this.openPlan(planFile.path);
    }

    // Show success message
    void vscode.window
      .showInformationMessage(`Created implementation plan: ${title}`, 'View')
      .then(selection => {
        if (selection === 'View') {
          void vscode.commands.executeCommand('specaiflow.plans.focus');
        }
      });

    this.logger.info(`Created plan: ${title}`);
  }

  /**
   * Prompts to select a specification.
   */
  private async promptSpecification(): Promise<string | undefined> {
    const specs = await this.specService.listAll();

    if (specs.length === 0) {
      void vscode.window.showWarningMessage(
        'No specifications found. Create a specification first.',
        'Create Spec'
      ).then(selection => {
        if (selection === 'Create Spec') {
          void vscode.commands.executeCommand('specaiflow.createSpec');
        }
      });
      return undefined;
    }

    const items = createQuickPickItems(
      specs,
      spec => `$(file) ${spec.metadata.title}`,
      spec => `${spec.metadata.status} | ${spec.metadata.priority}`
    );

    const result = await showQuickPick(items, {
      title: 'Create Implementation Plan',
      placeholder: 'Select a specification to create a plan for',
    });

    return result?.data.metadata.id;
  }

  /**
   * Prompts for plan title.
   */
  private async promptTitle(specId: string): Promise<string | undefined> {
    // Get spec title for default
    const spec = await this.specService.load(specId);
    const defaultTitle = spec ? `Implementation Plan: ${spec.metadata.title}` : '';

    return showInputBox({
      title: 'Create Implementation Plan',
      prompt: 'Enter a title for the plan',
      value: defaultTitle,
      placeholder: 'e.g., Phase 1: Authentication Implementation',
      validateInput: InputValidators.combine(
        InputValidators.required(),
        InputValidators.minLength(3),
        InputValidators.maxLength(150)
      ),
    });
  }

  /**
   * Prompts for plan overview.
   */
  private async promptOverview(): Promise<string | undefined> {
    return showInputBox({
      title: 'Create Implementation Plan',
      prompt: 'Enter a brief overview (optional)',
      placeholder: 'Describe the implementation approach...',
    });
  }

  /**
   * Gets the author from Git config or environment.
   */
  private async getAuthor(): Promise<string> {
    // Try to get from Git config
    if (this.gitService) {
      try {
        const name = await this.gitService.getUserName();
        if (name) {
          return name;
        }
      } catch {
        // Ignore Git config errors
      }
    }

    // Fallback: try environment variables
    const envUser = process.env.USER || process.env.USERNAME;
    if (envUser) {
      return envUser;
    }

    // Last resort: use machine ID prefix
    return vscode.env.machineId.substring(0, 8) || 'Unknown';
  }

  /**
   * Opens the plan file in the editor.
   */
  private async openPlan(filePath: string): Promise<void> {
    const uri = vscode.Uri.file(filePath);
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document);
  }
}
