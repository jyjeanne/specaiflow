import * as vscode from 'vscode';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { TaskService } from '../services/TaskService';
import { PlanningService } from '../services/PlanningService';
import { LoggingService } from '../services/LoggingService';
import { TaskPriority, ITask } from '../models/Task';
import { showQuickPick, createQuickPickItems } from '../utils/UIHelpers';

/**
 * Command to generate tasks from a plan.
 */
export class GenerateTasksCommand implements ICommand {
  readonly id = 'specaiflow.generateTasks';
  readonly title = 'Generate Tasks from Plan';

  readonly options: ICommandOptions = {
    showProgress: true,
    progressTitle: 'Generating Tasks',
  };

  private readonly taskService: TaskService;
  private readonly planService: PlanningService;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.taskService = serviceContainer.get<TaskService>('task');
    this.planService = serviceContainer.get<PlanningService>('planning');
  }

  async execute(): Promise<void> {
    // Step 1: Select plan
    const planId = await this.promptPlan();
    if (!planId) {
      return;
    }

    // Step 2: Select priority for generated tasks
    const priority = await this.promptPriority();
    if (!priority) {
      return;
    }

    // Step 3: Generate tasks
    const tasks = await this.taskService.generateFromPlan({
      planId,
      includePhases: true,
      includeDeliverables: true,
      defaultPriority: priority,
    });

    // Step 4: Open first task and show summary
    if (tasks.length > 0) {
      await this.openTask(tasks[0]);
    }

    // Show success message
    void vscode.window
      .showInformationMessage(
        `Generated ${tasks.length} task(s) from plan`,
        'Refresh Tasks'
      )
      .then(selection => {
        if (selection === 'Refresh Tasks') {
          void vscode.commands.executeCommand('specaiflow.refreshTasks');
        }
      });

    this.logger.info(`Generated ${tasks.length} tasks`);
  }

  /**
   * Prompts to select a plan.
   */
  private async promptPlan(): Promise<string | undefined> {
    const plans = await this.planService.listAll();

    if (plans.length === 0) {
      void vscode.window
        .showWarningMessage('No plans found. Create a plan first.', 'Create Plan')
        .then(selection => {
          if (selection === 'Create Plan') {
            void vscode.commands.executeCommand('specaiflow.createPlan');
          }
        });
      return undefined;
    }

    const items = createQuickPickItems(
      plans,
      plan => `$(file-code) ${plan.metadata.title}`,
      plan => `${plan.metadata.status} | Spec: ${plan.metadata.specificationId}`
    );

    const result = await showQuickPick(items, {
      title: 'Generate Tasks',
      placeholder: 'Select a plan to generate tasks from',
    });

    return result?.data.metadata.id;
  }

  /**
   * Prompts for default priority.
   */
  private async promptPriority(): Promise<TaskPriority | undefined> {
    const items = [
      {
        label: '$(flame) Critical',
        description: 'Must be done immediately',
        data: TaskPriority.Critical,
      },
      {
        label: '$(arrow-up) High',
        description: 'Important, should be done soon',
        data: TaskPriority.High,
      },
      {
        label: '$(dash) Medium (Recommended)',
        description: 'Normal priority',
        data: TaskPriority.Medium,
      },
      {
        label: '$(arrow-down) Low',
        description: 'Can wait',
        data: TaskPriority.Low,
      },
    ];

    const result = await showQuickPick(items, {
      title: 'Default Task Priority',
      placeholder: 'Select default priority for generated tasks',
    });

    return result?.data;
  }

  /**
   * Opens a task file in the editor.
   */
  private async openTask(task: ITask): Promise<void> {
    const taskFile = this.taskService.getCached(task.metadata.id);
    if (taskFile) {
      const uri = vscode.Uri.file(taskFile.path);
      const document = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(document);
    }
  }
}
