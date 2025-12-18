import * as vscode from 'vscode';
import * as path from 'path';

import { ServiceContainer } from '../services/ServiceContainer';
import { LoggingService } from '../services/LoggingService';
import { FileSystemService } from '../services/FileSystemService';
import { TaskService } from '../services/TaskService';
import { SpecificationService } from '../services/SpecificationService';
import { PlanningService } from '../services/PlanningService';
import { ICommand } from './ICommand';
import { ITaskFile, TaskStatus } from '../models/Task';
import { AgentType, getAgentConfig, agentHasCapability } from '../models/AgentConfig';

/**
 * QuickPick item for task selection.
 */
interface ITaskQuickPickItem extends vscode.QuickPickItem {
  taskFile: ITaskFile;
}

/**
 * Command to implement a task with AI agent assistance.
 */
export class ImplementCommand implements ICommand {
  readonly id = 'specaiflow.implement';
  readonly title = 'Implement Task with AI';

  private readonly fileSystem: FileSystemService;
  private readonly taskService: TaskService;
  private readonly specService: SpecificationService;
  private readonly planService: PlanningService;
  private static outputChannel: vscode.OutputChannel | undefined;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.fileSystem = serviceContainer.get<FileSystemService>('fileSystem');
    this.taskService = serviceContainer.get<TaskService>('task');
    this.specService = serviceContainer.get<SpecificationService>('specification');
    this.planService = serviceContainer.get<PlanningService>('planning');
  }

  /**
   * Executes the implement command.
   */
  async execute(): Promise<void> {
    // Get available tasks
    const tasks = await this.taskService.listAll();

    if (tasks.length === 0) {
      void vscode.window.showInformationMessage(
        'No tasks found. Generate tasks from a plan first.'
      );
      return;
    }

    // Filter to implementable tasks (not done or cancelled)
    const implementableTasks = tasks.filter(
      t => t.metadata.status !== TaskStatus.Done &&
           t.metadata.status !== TaskStatus.Cancelled
    );

    if (implementableTasks.length === 0) {
      void vscode.window.showInformationMessage(
        'All tasks are either completed or cancelled.'
      );
      return;
    }

    // Let user select a task
    const selectedTask = await this.selectTask(implementableTasks);
    if (!selectedTask) {
      return;
    }

    // Get current AI agent
    const agentId = await this.getCurrentAgent();
    const agent = getAgentConfig(agentId);

    // Check if agent supports code generation
    if (!agentHasCapability(agentId, 'codeGeneration')) {
      void vscode.window.showWarningMessage(
        `${agent.name} does not support code generation. Consider switching to Claude or GPT-4.`
      );
    }

    // Generate implementation prompt
    const prompt = await this.generatePrompt(selectedTask);

    // Show options for what to do with the prompt
    const action = await vscode.window.showQuickPick(
      [
        {
          label: '$(clippy) Copy to Clipboard',
          description: 'Copy the implementation prompt to clipboard',
          action: 'copy',
        },
        {
          label: '$(output) Show in Output',
          description: 'Display the prompt in an output channel',
          action: 'output',
        },
        {
          label: '$(symbol-event) Both',
          description: 'Copy to clipboard and show in output',
          action: 'both',
        },
      ],
      {
        placeHolder: 'How would you like to use the implementation prompt?',
        title: `Implement: ${selectedTask.metadata.title}`,
      }
    );

    if (!action) {
      return;
    }

    // Execute the chosen action
    if (action.action === 'copy' || action.action === 'both') {
      await vscode.env.clipboard.writeText(prompt);
      this.logger.info('Implementation prompt copied to clipboard');
    }

    if (action.action === 'output' || action.action === 'both') {
      this.showInOutput(prompt, selectedTask.metadata.title);
    }

    // Ask if user wants to start the task
    if (selectedTask.metadata.status === TaskStatus.Todo) {
      const startTask = await vscode.window.showQuickPick(
        [
          { label: 'Yes', description: 'Mark task as In Progress' },
          { label: 'No', description: 'Keep current status' },
        ],
        {
          placeHolder: 'Start working on this task?',
        }
      );

      if (startTask?.label === 'Yes') {
        await this.taskService.updateStatus(selectedTask.metadata.id, TaskStatus.InProgress);
        this.logger.info(`Task "${selectedTask.metadata.title}" marked as In Progress`);
      }
    }

    void vscode.window.showInformationMessage(
      `Implementation prompt ready for "${selectedTask.metadata.title}". Paste it into ${agent.name} to get started.`
    );
  }

  /**
   * Shows task selection QuickPick.
   */
  private async selectTask(tasks: ITaskFile[]): Promise<ITaskFile | undefined> {
    const items: ITaskQuickPickItem[] = tasks.map(task => ({
      label: `$(${this.getStatusIcon(task.metadata.status)}) ${task.metadata.title}`,
      description: `${task.metadata.priority} priority`,
      detail: `Status: ${task.metadata.status} | Type: ${task.metadata.type}`,
      taskFile: task,
    }));

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select a task to implement',
      title: 'SpecAiFlow: Implement Task',
      matchOnDescription: true,
      matchOnDetail: true,
    });

    return selected?.taskFile;
  }

  /**
   * Gets the icon for a task status.
   */
  private getStatusIcon(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.Todo:
        return 'circle-outline';
      case TaskStatus.InProgress:
        return 'sync~spin';
      case TaskStatus.Review:
        return 'eye';
      case TaskStatus.Blocked:
        return 'error';
      default:
        return 'circle-outline';
    }
  }

  /**
   * Generates an implementation prompt for the AI agent.
   */
  private async generatePrompt(task: ITaskFile): Promise<string> {
    const sections: string[] = [];

    // Header
    sections.push('# Implementation Request');
    sections.push('');
    sections.push(`## Task: ${task.metadata.title}`);
    sections.push('');

    // Load full task content
    const fullTask = await this.taskService.load(task.metadata.id);

    // Task details
    sections.push('### Task Details');
    sections.push('');
    sections.push(`- **ID:** ${task.metadata.id}`);
    sections.push(`- **Type:** ${task.metadata.type}`);
    sections.push(`- **Priority:** ${task.metadata.priority}`);
    sections.push(`- **Status:** ${task.metadata.status}`);

    if (task.metadata.estimatedHours) {
      sections.push(`- **Estimated Hours:** ${task.metadata.estimatedHours}`);
    }
    sections.push('');

    // Description
    if (fullTask?.description) {
      sections.push('### Description');
      sections.push('');
      sections.push(fullTask.description);
      sections.push('');
    }

    // Acceptance Criteria
    if (fullTask?.acceptanceCriteria && fullTask.acceptanceCriteria.length > 0) {
      sections.push('### Acceptance Criteria');
      sections.push('');
      for (const criterion of fullTask.acceptanceCriteria) {
        sections.push(`- [ ] ${criterion}`);
      }
      sections.push('');
    }

    // Implementation Checklist
    if (fullTask?.checklist && fullTask.checklist.length > 0) {
      sections.push('### Implementation Checklist');
      sections.push('');
      for (const item of fullTask.checklist) {
        const checkbox = item.completed ? '[x]' : '[ ]';
        sections.push(`- ${checkbox} ${item.text}`);
      }
      sections.push('');
    }

    // Context from Specification
    if (task.metadata.specificationId) {
      const spec = this.specService.getCached(task.metadata.specificationId);
      if (spec) {
        sections.push('### Related Specification');
        sections.push('');
        sections.push(`**${spec.metadata.title}** (v${spec.metadata.version})`);
        sections.push('');
        if (spec.overview) {
          sections.push('#### Overview');
          sections.push('');
          sections.push(spec.overview);
          sections.push('');
        }
        if (spec.goals && spec.goals.length > 0) {
          sections.push('#### Goals');
          sections.push('');
          for (const goal of spec.goals) {
            sections.push(`- ${goal}`);
          }
          sections.push('');
        }
      }
    }

    // Context from Plan
    if (task.metadata.planId) {
      const plan = this.planService.getCached(task.metadata.planId);
      if (plan) {
        sections.push('### Related Plan');
        sections.push('');
        sections.push(`**${plan.metadata.title}** (v${plan.metadata.version})`);
        sections.push('');

        // Find the phase if available
        if (task.metadata.phaseId && plan.phases && plan.phases.length > 0) {
          const phase = plan.phases.find((p: { id: string }) => p.id === task.metadata.phaseId);
          if (phase) {
            sections.push(`#### Phase: ${phase.name}`);
            sections.push('');
            sections.push(phase.description);
            sections.push('');
            if (phase.deliverables.length > 0) {
              sections.push('**Deliverables:**');
              for (const deliverable of phase.deliverables) {
                sections.push(`- ${deliverable}`);
              }
              sections.push('');
            }
          }
        }
      }
    }

    // Dependencies
    if (fullTask?.dependencies && fullTask.dependencies.length > 0) {
      sections.push('### Dependencies');
      sections.push('');
      for (const dep of fullTask.dependencies) {
        sections.push(`- ${dep}`);
      }
      sections.push('');
    }

    // Blocked by
    if (fullTask?.blockedBy && fullTask.blockedBy.length > 0) {
      sections.push('### Blocked By');
      sections.push('');
      for (const blocker of fullTask.blockedBy) {
        sections.push(`- ${blocker}`);
      }
      sections.push('');
    }

    // Implementation instructions
    sections.push('---');
    sections.push('');
    sections.push('## Instructions');
    sections.push('');
    sections.push('Please implement this task following these guidelines:');
    sections.push('');
    sections.push('1. **Read the description and acceptance criteria carefully**');
    sections.push('2. **Follow the implementation checklist** if provided');
    sections.push('3. **Consider the related specification and plan** for context');
    sections.push('4. **Write clean, well-documented code** following project conventions');
    sections.push('5. **Include appropriate tests** for any new functionality');
    sections.push('6. **Handle edge cases and errors** gracefully');
    sections.push('');
    sections.push('When ready, provide the implementation with:');
    sections.push('- File paths for where code should be placed');
    sections.push('- Complete code implementations');
    sections.push('- Any necessary test code');
    sections.push('- Brief explanation of key decisions');

    return sections.join('\n');
  }

  /**
   * Shows the prompt in an output channel.
   * Uses a static channel to prevent memory leaks from multiple instantiations.
   */
  private showInOutput(prompt: string, taskTitle: string): void {
    if (!ImplementCommand.outputChannel) {
      ImplementCommand.outputChannel = vscode.window.createOutputChannel('SpecAiFlow Implementation');
    }

    ImplementCommand.outputChannel.clear();
    ImplementCommand.outputChannel.appendLine(`=== Implementation Prompt: ${taskTitle} ===`);
    ImplementCommand.outputChannel.appendLine('');
    ImplementCommand.outputChannel.appendLine(prompt);
    ImplementCommand.outputChannel.show(true);
  }

  /**
   * Disposes the static output channel.
   * Should be called when the extension is deactivated.
   */
  static disposeOutputChannel(): void {
    if (ImplementCommand.outputChannel) {
      ImplementCommand.outputChannel.dispose();
      ImplementCommand.outputChannel = undefined;
    }
  }

  /**
   * Gets the current agent from project state or configuration.
   */
  private async getCurrentAgent(): Promise<AgentType> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();

    if (workspaceRoot) {
      const statePath = path.join(workspaceRoot, '.specaiflow', 'state.json');

      if (await this.fileSystem.exists(statePath)) {
        try {
          const state = await this.fileSystem.readJson<{ currentAgent?: string }>(statePath);
          if (state.currentAgent && this.isValidAgentType(state.currentAgent)) {
            return state.currentAgent as AgentType;
          }
        } catch (error) {
          this.logger.debug(`Failed to read agent from state.json: ${String(error)}`);
          // Fall through to default
        }
      }
    }

    return 'claude';
  }

  /**
   * Validates if a string is a valid agent type.
   */
  private isValidAgentType(value: string): boolean {
    const validTypes: AgentType[] = ['claude', 'gpt4', 'copilot', 'codeium', 'custom'];
    return validTypes.includes(value as AgentType);
  }
}
