import * as vscode from 'vscode';

import { IService } from '../services/IService';
import { TaskService } from '../services/TaskService';
import { LoggingService } from '../services/LoggingService';
import {
  ITaskFile,
  TaskStatus,
  TaskPriority,
  TaskType,
  getTaskStatusIcon,
} from '../models/Task';

/**
 * Tree item types for task tree view.
 */
export enum TaskTreeItemType {
  Category = 'category',
  Task = 'task',
  NoTasks = 'no-tasks',
}

/**
 * Task grouping options.
 */
export enum TaskGrouping {
  Status = 'status',
  Priority = 'priority',
  Type = 'type',
  Plan = 'plan',
  None = 'none',
}

/**
 * Tree item for task tree view.
 */
export class TaskTreeItem extends vscode.TreeItem {
  constructor(
    public readonly type: TaskTreeItemType,
    public readonly taskFile?: ITaskFile,
    public readonly categoryName?: string,
    public readonly children?: TaskTreeItem[]
  ) {
    super(
      type === TaskTreeItemType.Task && taskFile
        ? taskFile.metadata.title
        : categoryName ?? 'Tasks',
      type === TaskTreeItemType.Category
        ? vscode.TreeItemCollapsibleState.Expanded
        : vscode.TreeItemCollapsibleState.None
    );

    this.contextValue = type;
    this.setupTreeItem();
  }

  private setupTreeItem(): void {
    switch (this.type) {
      case TaskTreeItemType.Category:
        this.setupCategoryItem();
        break;
      case TaskTreeItemType.Task:
        this.setupTaskItem();
        break;
      case TaskTreeItemType.NoTasks:
        this.setupNoTasksItem();
        break;
    }
  }

  private setupCategoryItem(): void {
    this.iconPath = new vscode.ThemeIcon('folder');
    if (this.children) {
      this.description = `(${this.children.length})`;
    }
  }

  private setupTaskItem(): void {
    if (!this.taskFile) {
      return;
    }

    const { metadata } = this.taskFile;

    // Set icon based on status
    const statusIcon = getTaskStatusIcon(metadata.status);
    this.iconPath = new vscode.ThemeIcon(statusIcon);

    // Build description with priority indicator
    const priorityIndicator = this.getPriorityIndicator(metadata.priority);
    this.description = `${priorityIndicator}${metadata.status}`;

    // Build tooltip
    this.tooltip = this.buildTooltip();

    // Set command to open task file
    this.command = {
      command: 'vscode.open',
      title: 'Open Task',
      arguments: [vscode.Uri.file(this.taskFile.path)],
    };
  }

  private setupNoTasksItem(): void {
    this.label = 'No tasks found';
    this.description = 'Generate tasks from a plan';
    this.iconPath = new vscode.ThemeIcon('info');
    this.command = {
      command: 'specaiflow.generateTasks',
      title: 'Generate Tasks',
    };
  }

  private getPriorityIndicator(priority: TaskPriority): string {
    switch (priority) {
      case TaskPriority.Critical:
        return '🔥 ';
      case TaskPriority.High:
        return '⬆️ ';
      case TaskPriority.Medium:
        return '';
      case TaskPriority.Low:
        return '⬇️ ';
      default:
        return '';
    }
  }

  private buildTooltip(): string {
    if (!this.taskFile) {
      return '';
    }

    const { metadata } = this.taskFile;
    const lines: string[] = [
      `**${metadata.title}**`,
      '',
      `Status: ${metadata.status}`,
      `Priority: ${metadata.priority}`,
      `Type: ${metadata.type}`,
    ];

    if (metadata.assignee) {
      lines.push(`Assignee: ${metadata.assignee}`);
    }

    if (metadata.estimatedHours) {
      lines.push(`Estimated: ${metadata.estimatedHours}h`);
    }

    if (metadata.tags.length > 0) {
      lines.push(`Tags: ${metadata.tags.join(', ')}`);
    }

    if (metadata.planId) {
      lines.push(`Plan: ${metadata.planId}`);
    }

    return new vscode.MarkdownString(lines.join('\n')).value;
  }
}

/**
 * Tree data provider for tasks.
 */
export class TaskTreeProvider
  implements vscode.TreeDataProvider<TaskTreeItem>, IService
{
  private _onDidChangeTreeData = new vscode.EventEmitter<TaskTreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private grouping: TaskGrouping = TaskGrouping.Status;
  private cachedTasks: ITaskFile[] = [];

  constructor(
    private readonly taskService: TaskService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Refreshes the tree view.
   */
  async refresh(): Promise<void> {
    this.cachedTasks = await this.taskService.listAll();
    this._onDidChangeTreeData.fire(undefined);
    this.logger.debug(`Task tree refreshed: ${this.cachedTasks.length} tasks`);
  }

  /**
   * Sets the grouping mode.
   */
  setGrouping(grouping: TaskGrouping): void {
    this.grouping = grouping;
    this._onDidChangeTreeData.fire(undefined);
  }

  /**
   * Gets the current grouping mode.
   */
  getGrouping(): TaskGrouping {
    return this.grouping;
  }

  getTreeItem(element: TaskTreeItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: TaskTreeItem): Promise<TaskTreeItem[]> {
    if (!element) {
      // Root level - load and group tasks
      this.cachedTasks = await this.taskService.listAll();

      if (this.cachedTasks.length === 0) {
        return [new TaskTreeItem(TaskTreeItemType.NoTasks)];
      }

      return this.getGroupedTasks();
    }

    // Return children of category
    if (element.type === TaskTreeItemType.Category && element.children) {
      return element.children;
    }

    return [];
  }

  /**
   * Gets tasks grouped by the current grouping mode.
   */
  private getGroupedTasks(): TaskTreeItem[] {
    switch (this.grouping) {
      case TaskGrouping.Status:
        return this.groupByStatus();
      case TaskGrouping.Priority:
        return this.groupByPriority();
      case TaskGrouping.Type:
        return this.groupByType();
      case TaskGrouping.Plan:
        return this.groupByPlan();
      case TaskGrouping.None:
      default:
        return this.cachedTasks.map(
          task => new TaskTreeItem(TaskTreeItemType.Task, task)
        );
    }
  }

  /**
   * Groups tasks by status.
   */
  private groupByStatus(): TaskTreeItem[] {
    const groups = new Map<TaskStatus, ITaskFile[]>();

    // Initialize all status groups
    for (const status of Object.values(TaskStatus)) {
      groups.set(status, []);
    }

    // Group tasks
    for (const task of this.cachedTasks) {
      const statusTasks = groups.get(task.metadata.status) ?? [];
      statusTasks.push(task);
      groups.set(task.metadata.status, statusTasks);
    }

    // Create tree items for non-empty groups
    const result: TaskTreeItem[] = [];

    // Order: In Progress, Todo, Review, Blocked, Done, Cancelled
    const statusOrder = [
      TaskStatus.InProgress,
      TaskStatus.Todo,
      TaskStatus.Review,
      TaskStatus.Blocked,
      TaskStatus.Done,
      TaskStatus.Cancelled,
    ];

    for (const status of statusOrder) {
      const tasks = groups.get(status) ?? [];
      if (tasks.length > 0) {
        const children = tasks.map(
          task => new TaskTreeItem(TaskTreeItemType.Task, task)
        );
        result.push(
          new TaskTreeItem(
            TaskTreeItemType.Category,
            undefined,
            this.getStatusLabel(status),
            children
          )
        );
      }
    }

    return result;
  }

  /**
   * Groups tasks by priority.
   */
  private groupByPriority(): TaskTreeItem[] {
    const groups = new Map<TaskPriority, ITaskFile[]>();

    for (const priority of Object.values(TaskPriority)) {
      groups.set(priority, []);
    }

    for (const task of this.cachedTasks) {
      const priorityTasks = groups.get(task.metadata.priority) ?? [];
      priorityTasks.push(task);
      groups.set(task.metadata.priority, priorityTasks);
    }

    const result: TaskTreeItem[] = [];

    // Order: Critical, High, Medium, Low
    const priorityOrder = [
      TaskPriority.Critical,
      TaskPriority.High,
      TaskPriority.Medium,
      TaskPriority.Low,
    ];

    for (const priority of priorityOrder) {
      const tasks = groups.get(priority) ?? [];
      if (tasks.length > 0) {
        const children = tasks.map(
          task => new TaskTreeItem(TaskTreeItemType.Task, task)
        );
        result.push(
          new TaskTreeItem(
            TaskTreeItemType.Category,
            undefined,
            this.getPriorityLabel(priority),
            children
          )
        );
      }
    }

    return result;
  }

  /**
   * Groups tasks by type.
   */
  private groupByType(): TaskTreeItem[] {
    const groups = new Map<TaskType, ITaskFile[]>();

    for (const type of Object.values(TaskType)) {
      groups.set(type, []);
    }

    for (const task of this.cachedTasks) {
      const typeTasks = groups.get(task.metadata.type) ?? [];
      typeTasks.push(task);
      groups.set(task.metadata.type, typeTasks);
    }

    const result: TaskTreeItem[] = [];

    for (const type of Object.values(TaskType)) {
      const tasks = groups.get(type) ?? [];
      if (tasks.length > 0) {
        const children = tasks.map(
          task => new TaskTreeItem(TaskTreeItemType.Task, task)
        );
        result.push(
          new TaskTreeItem(
            TaskTreeItemType.Category,
            undefined,
            this.getTypeLabel(type),
            children
          )
        );
      }
    }

    return result;
  }

  /**
   * Groups tasks by plan.
   */
  private groupByPlan(): TaskTreeItem[] {
    const groups = new Map<string, ITaskFile[]>();

    for (const task of this.cachedTasks) {
      const planId = task.metadata.planId ?? 'No Plan';
      const planTasks = groups.get(planId) ?? [];
      planTasks.push(task);
      groups.set(planId, planTasks);
    }

    const result: TaskTreeItem[] = [];

    for (const [planId, tasks] of groups) {
      const children = tasks.map(
        task => new TaskTreeItem(TaskTreeItemType.Task, task)
      );
      result.push(
        new TaskTreeItem(TaskTreeItemType.Category, undefined, planId, children)
      );
    }

    return result;
  }

  /**
   * Gets a display label for a status.
   */
  private getStatusLabel(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.Todo:
        return '📋 To Do';
      case TaskStatus.InProgress:
        return '🔄 In Progress';
      case TaskStatus.Review:
        return '👁️ In Review';
      case TaskStatus.Done:
        return '✅ Done';
      case TaskStatus.Blocked:
        return '🚫 Blocked';
      case TaskStatus.Cancelled:
        return '⛔ Cancelled';
      default:
        return status;
    }
  }

  /**
   * Gets a display label for a priority.
   */
  private getPriorityLabel(priority: TaskPriority): string {
    switch (priority) {
      case TaskPriority.Critical:
        return '🔥 Critical';
      case TaskPriority.High:
        return '⬆️ High';
      case TaskPriority.Medium:
        return '➡️ Medium';
      case TaskPriority.Low:
        return '⬇️ Low';
      default:
        return priority;
    }
  }

  /**
   * Gets a display label for a type.
   */
  private getTypeLabel(type: TaskType): string {
    switch (type) {
      case TaskType.Feature:
        return '💡 Feature';
      case TaskType.Bug:
        return '🐛 Bug';
      case TaskType.Refactor:
        return '🔧 Refactor';
      case TaskType.Test:
        return '🧪 Test';
      case TaskType.Documentation:
        return '📖 Documentation';
      case TaskType.Research:
        return '🔍 Research';
      case TaskType.Setup:
        return '⚙️ Setup';
      default:
        return type;
    }
  }

  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}
