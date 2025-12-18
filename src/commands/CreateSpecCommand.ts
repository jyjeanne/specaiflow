import * as vscode from 'vscode';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { SpecificationService } from '../services/SpecificationService';
import { LoggingService } from '../services/LoggingService';
import { GitService } from '../services/GitService';
import { ConfigurationService } from '../services/ConfigurationService';
import {
  ICreateSpecificationOptions,
  SpecificationPriority,
} from '../models/Specification';
import {
  showInputBox,
  showQuickPick,
  showMultiQuickPick,
  InputValidators,
  createQuickPickItems,
} from '../utils/UIHelpers';

/**
 * Command to create a new specification.
 */
export class CreateSpecCommand implements ICommand {
  readonly id = 'specaiflow.createSpec';
  readonly title = 'Create Specification';

  readonly options: ICommandOptions = {
    showProgress: true,
    progressTitle: 'Creating Specification',
  };

  private readonly specService: SpecificationService;
  private readonly gitService: GitService | undefined;
  private readonly config: ConfigurationService;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.specService = serviceContainer.get<SpecificationService>('specification');
    this.config = serviceContainer.get<ConfigurationService>('configuration');
    this.gitService = serviceContainer.tryGet<GitService>('git');
  }

  async execute(): Promise<void> {
    // Step 1: Get specification title
    const title = await this.promptTitle();
    if (!title) {
      return;
    }

    // Step 2: Get priority
    const priority = await this.promptPriority();
    if (!priority) {
      return;
    }

    // Step 3: Get tags (optional)
    const tags = await this.promptTags();

    // Step 4: Get overview (optional)
    const overview = await this.promptOverview();

    // Step 5: Get author
    const author = await this.getAuthor();

    // Create specification options
    const options: ICreateSpecificationOptions = {
      title,
      priority,
      tags,
      overview,
      author,
    };

    // Create the specification (this also saves it)
    const spec = await this.specService.create(options);

    // Create Git branch if configured
    if (this.shouldCreateBranch()) {
      await this.createSpecBranch(title);
    }

    // Get the spec file path from cache (populated by create/save)
    const specFile = this.specService.getCached(spec.metadata.id);
    if (specFile) {
      await this.openSpecification(specFile.path);
    }

    // Show success message
    void vscode.window.showInformationMessage(
      `Created specification: ${title}`,
      'View'
    ).then(selection => {
      if (selection === 'View') {
        void vscode.commands.executeCommand('specaiflow.specifications.focus');
      }
    });

    this.logger.info(`Created specification: ${title}`);
  }

  /**
   * Prompts for specification title.
   */
  private async promptTitle(): Promise<string | undefined> {
    return showInputBox({
      title: 'Create Specification',
      prompt: 'Enter a title for the specification',
      placeholder: 'e.g., User Authentication, Payment Processing',
      validateInput: InputValidators.combine(
        InputValidators.required(),
        InputValidators.minLength(3),
        InputValidators.maxLength(100)
      ),
    });
  }

  /**
   * Prompts for specification priority.
   */
  private async promptPriority(): Promise<SpecificationPriority | undefined> {
    const priorities = [
      {
        label: '$(flame) Critical',
        description: 'Blocking issue, needs immediate attention',
        value: SpecificationPriority.Critical,
      },
      {
        label: '$(arrow-up) High',
        description: 'Important feature or fix',
        value: SpecificationPriority.High,
      },
      {
        label: '$(dash) Medium',
        description: 'Standard priority',
        value: SpecificationPriority.Medium,
      },
      {
        label: '$(arrow-down) Low',
        description: 'Nice to have, can be deferred',
        value: SpecificationPriority.Low,
      },
    ];

    const items = createQuickPickItems(
      priorities,
      item => item.label,
      item => item.description
    );

    const result = await showQuickPick(items, {
      title: 'Create Specification',
      placeholder: 'Select priority',
    });

    if (!result) {
      return undefined;
    }

    return result.data.value;
  }

  /**
   * Prompts for specification tags.
   */
  private async promptTags(): Promise<string[]> {
    // Get existing tags for suggestions
    const existingTags = await this.specService.getAllTags();

    if (existingTags.length > 0) {
      // Show existing tags for selection
      const items = createQuickPickItems(
        existingTags,
        tag => tag,
        () => 'Existing tag'
      );

      const selected = await showMultiQuickPick(items, {
        title: 'Create Specification',
        placeholder: 'Select existing tags or skip to add new ones',
      });

      if (selected && selected.length > 0) {
        return selected.map(item => item.data);
      }
    }

    // Prompt for new tags
    const tagsInput = await showInputBox({
      title: 'Create Specification',
      prompt: 'Enter tags (comma-separated) or leave empty',
      placeholder: 'e.g., auth, api, frontend',
    });

    if (!tagsInput) {
      return [];
    }

    return tagsInput
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);
  }

  /**
   * Prompts for specification overview.
   */
  private async promptOverview(): Promise<string | undefined> {
    return showInputBox({
      title: 'Create Specification',
      prompt: 'Enter a brief overview (optional)',
      placeholder: 'Describe the feature or requirement...',
    });
  }

  /**
   * Gets the author from Git config or prompts.
   */
  private async getAuthor(): Promise<string> {
    // Try to get from Git config via GitService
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
   * Checks if a Git branch should be created.
   */
  private shouldCreateBranch(): boolean {
    if (!this.gitService) {
      return false;
    }

    if (!this.gitService.isRepository()) {
      return false;
    }

    return this.config.get<boolean>('createGitBranch') ?? true;
  }

  /**
   * Creates a Git branch for the specification.
   */
  private async createSpecBranch(specTitle: string): Promise<void> {
    if (!this.gitService) {
      return;
    }

    try {
      const branchName = await this.gitService.createSpecBranch(specTitle);
      this.logger.info(`Created branch: ${branchName}`);
    } catch (error) {
      // Log but don't fail the command
      this.logger.warn(`Failed to create Git branch: ${String(error)}`);
    }
  }

  /**
   * Opens the specification file in the editor.
   */
  private async openSpecification(filePath: string): Promise<void> {
    const uri = vscode.Uri.file(filePath);
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document);
  }
}
