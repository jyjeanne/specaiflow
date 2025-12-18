import * as path from 'path';
import * as yaml from 'js-yaml';
import { z } from 'zod';

import { IService } from './IService';
import { FileSystemService } from './FileSystemService';
import { LoggingService } from './LoggingService';
import { ConfigurationService } from './ConfigurationService';
import { PlanningService } from './PlanningService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';
import {
  ITask,
  ITaskMetadata,
  ITaskFile,
  ICreateTaskOptions,
  ITaskGenerationOptions,
  TaskStatus,
  TaskPriority,
  TaskType,
  createTask,
  createChecklistItem,
  taskToMarkdown,
} from '../models/Task';
import { IPlan, IPhase } from '../models/Plan';

/**
 * Frontmatter schema for parsing task files.
 */
const TaskFrontmatterSchema = z.object({
  id: z.string(),
  title: z.string(),
  specificationId: z.string().optional(),
  planId: z.string().optional(),
  phaseId: z.string().optional(),
  version: z.string().optional().default('0.1.0'),
  status: z.nativeEnum(TaskStatus).optional().default(TaskStatus.Todo),
  priority: z.nativeEnum(TaskPriority).optional().default(TaskPriority.Medium),
  type: z.nativeEnum(TaskType).optional().default(TaskType.Feature),
  author: z.string().optional().default('Unknown'),
  assignee: z.string().optional(),
  created: z.string().optional(),
  updated: z.string().optional(),
  completed: z.string().optional(),
  estimatedHours: z.number().optional(),
  actualHours: z.number().optional(),
  tags: z.array(z.string()).optional().default([]),
});

/**
 * Service for managing tasks.
 */
export class TaskService implements IService {
  private tasksFolder: string = 'tasks';
  private cachedTasks: Map<string, ITaskFile> = new Map();

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly planService: PlanningService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Initializes the service and loads configuration.
   */
  initialize(): void {
    this.tasksFolder = this.config.get<string>('tasksFolder') ?? 'tasks';
    this.logger.debug(`TaskService initialized with folder: ${this.tasksFolder}`);
  }

  /**
   * Gets the tasks folder name.
   */
  getTasksFolder(): string {
    return this.tasksFolder;
  }

  /**
   * Gets the full path to the tasks folder in the workspace.
   */
  getTasksFolderPath(): string | undefined {
    return this.fileSystem.resolveWorkspacePath(this.tasksFolder);
  }

  /**
   * Creates a new task.
   */
  async create(options: ICreateTaskOptions): Promise<ITask> {
    const task = createTask(options);
    await this.save(task);
    this.logger.info(`Created task: ${task.metadata.title}`);
    return task;
  }

  /**
   * Generates tasks from a plan.
   */
  async generateFromPlan(options: ITaskGenerationOptions): Promise<ITask[]> {
    const plan = await this.planService.load(options.planId);
    if (!plan) {
      throw new SpecAiFlowError(
        `Plan not found: ${options.planId}`,
        ErrorCode.PlanNotFound
      );
    }

    const tasks: ITask[] = [];

    // Generate tasks from phases
    if (options.includePhases !== false && plan.phases.length > 0) {
      for (const phase of plan.phases) {
        const phaseTasks = this.generateTasksFromPhase(
          phase,
          plan,
          options.defaultPriority,
          options.assignee
        );
        tasks.push(...phaseTasks);
      }
    }

    // If no phases, generate a single task for the plan
    if (tasks.length === 0) {
      const planTask = createTask({
        title: `Implement: ${plan.metadata.title}`,
        planId: plan.metadata.id,
        specificationId: plan.metadata.specificationId,
        description: plan.overview,
        type: TaskType.Feature,
        priority: options.defaultPriority ?? TaskPriority.Medium,
        assignee: options.assignee,
        acceptanceCriteria: plan.objectives,
      });

      // Add checklist items from scope
      for (const item of plan.scope.included) {
        planTask.checklist.push(createChecklistItem(item));
      }

      tasks.push(planTask);
    }

    // Save all tasks
    for (const task of tasks) {
      await this.save(task);
    }

    this.logger.info(`Generated ${tasks.length} tasks from plan: ${plan.metadata.title}`);
    return tasks;
  }

  /**
   * Generates tasks from a phase.
   */
  private generateTasksFromPhase(
    phase: IPhase,
    plan: IPlan,
    defaultPriority?: TaskPriority,
    assignee?: string
  ): ITask[] {
    const tasks: ITask[] = [];

    // Create main phase task
    const phaseTask = createTask({
      title: `Phase ${phase.order + 1}: ${phase.name}`,
      planId: plan.metadata.id,
      specificationId: plan.metadata.specificationId,
      phaseId: phase.id,
      description: phase.description,
      type: TaskType.Feature,
      priority: defaultPriority ?? TaskPriority.Medium,
      assignee,
      estimatedHours: phase.estimatedHours,
      acceptanceCriteria: phase.deliverables,
    });

    // Add deliverables as checklist items
    for (const deliverable of phase.deliverables) {
      phaseTask.checklist.push(createChecklistItem(deliverable));
    }

    // Add dependencies
    phaseTask.dependencies = [...phase.dependencies];

    tasks.push(phaseTask);

    return tasks;
  }

  /**
   * Saves a task to disk.
   * Note: This method updates the task's updatedAt timestamp in place.
   */
  async save(task: ITask): Promise<string> {
    const tasksPath = this.getTasksFolderPath();
    if (!tasksPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    // Ensure tasks folder exists
    await this.fileSystem.createDirectory(tasksPath);

    // Generate filename from task ID
    const fileName = this.getTaskFileName(task.metadata.id);
    const filePath = path.join(tasksPath, fileName);

    // Update the updatedAt timestamp
    task.metadata.updatedAt = new Date();

    // Convert to markdown and save
    const content = taskToMarkdown(task);
    await this.fileSystem.writeFile(filePath, content);

    // Update cache with a cloned metadata to prevent external mutations
    this.cachedTasks.set(task.metadata.id, {
      path: filePath,
      name: fileName,
      metadata: {
        ...task.metadata,
        createdAt: new Date(task.metadata.createdAt.getTime()),
        updatedAt: new Date(task.metadata.updatedAt.getTime()),
        completedAt: task.metadata.completedAt
          ? new Date(task.metadata.completedAt.getTime())
          : undefined,
        tags: [...task.metadata.tags],
      },
    });

    this.logger.debug(`Saved task: ${filePath}`);
    return filePath;
  }

  /**
   * Loads a task from disk.
   */
  async load(taskId: string): Promise<ITask | undefined> {
    const tasksPath = this.getTasksFolderPath();
    if (!tasksPath) {
      return undefined;
    }

    // Check cache first
    const cached = this.cachedTasks.get(taskId);
    if (cached) {
      const content = await this.fileSystem.readFile(cached.path);
      return this.parseTask(content, cached.path);
    }

    // Try to find the file
    const fileName = this.getTaskFileName(taskId);
    const filePath = path.join(tasksPath, fileName);

    if (!(await this.fileSystem.exists(filePath))) {
      return undefined;
    }

    const content = await this.fileSystem.readFile(filePath);
    return this.parseTask(content, filePath);
  }

  /**
   * Lists all tasks.
   */
  async listAll(): Promise<ITaskFile[]> {
    const tasksPath = this.getTasksFolderPath();
    if (!tasksPath) {
      return [];
    }

    if (!(await this.fileSystem.exists(tasksPath))) {
      return [];
    }

    const files = await this.fileSystem.listAll(tasksPath);
    const mdFiles = files.filter(f => f.name.endsWith('.md') && !f.isDirectory);
    const tasks: ITaskFile[] = [];

    for (const fileInfo of mdFiles) {
      try {
        const content = await this.fileSystem.readFile(fileInfo.path);
        const metadata = this.extractMetadata(content);

        if (metadata) {
          // Clone metadata to prevent external mutations
          const clonedMetadata: ITaskMetadata = {
            ...metadata,
            createdAt: new Date(metadata.createdAt.getTime()),
            updatedAt: new Date(metadata.updatedAt.getTime()),
            completedAt: metadata.completedAt
              ? new Date(metadata.completedAt.getTime())
              : undefined,
            tags: [...metadata.tags],
          };
          const taskFile: ITaskFile = {
            path: fileInfo.path,
            name: fileInfo.name,
            metadata: clonedMetadata,
          };
          tasks.push(taskFile);
          this.cachedTasks.set(metadata.id, taskFile);
        }
      } catch (error) {
        this.logger.warn(`Failed to read task file ${fileInfo.name}: ${String(error)}`);
      }
    }

    return tasks;
  }

  /**
   * Lists tasks by plan ID.
   */
  async listByPlan(planId: string): Promise<ITaskFile[]> {
    const allTasks = await this.listAll();
    return allTasks.filter(t => t.metadata.planId === planId);
  }

  /**
   * Lists tasks by specification ID.
   */
  async listBySpec(specificationId: string): Promise<ITaskFile[]> {
    const allTasks = await this.listAll();
    return allTasks.filter(t => t.metadata.specificationId === specificationId);
  }

  /**
   * Lists tasks by status.
   */
  async listByStatus(status: TaskStatus): Promise<ITaskFile[]> {
    const allTasks = await this.listAll();
    return allTasks.filter(t => t.metadata.status === status);
  }

  /**
   * Lists tasks by priority.
   */
  async listByPriority(priority: TaskPriority): Promise<ITaskFile[]> {
    const allTasks = await this.listAll();
    return allTasks.filter(t => t.metadata.priority === priority);
  }

  /**
   * Gets a cached task by ID.
   */
  getCached(taskId: string): ITaskFile | undefined {
    return this.cachedTasks.get(taskId);
  }

  /**
   * Updates a task's status.
   */
  async updateStatus(taskId: string, status: TaskStatus): Promise<boolean> {
    const task = await this.load(taskId);
    if (!task) {
      return false;
    }

    task.metadata.status = status;

    // Set completedAt if marking as done
    if (status === TaskStatus.Done && !task.metadata.completedAt) {
      task.metadata.completedAt = new Date();
    } else if (status !== TaskStatus.Done) {
      task.metadata.completedAt = undefined;
    }

    await this.save(task);
    this.logger.info(`Updated task status: ${taskId} -> ${status}`);
    return true;
  }

  /**
   * Updates a checklist item's completion status.
   */
  async updateChecklistItem(
    taskId: string,
    checklistItemId: string,
    completed: boolean
  ): Promise<boolean> {
    const task = await this.load(taskId);
    if (!task) {
      return false;
    }

    const item = task.checklist.find(i => i.id === checklistItemId);
    if (!item) {
      return false;
    }

    item.completed = completed;
    item.completedAt = completed ? new Date() : undefined;

    // Auto-update task status based on checklist
    const allCompleted = task.checklist.every(i => i.completed);
    if (allCompleted && task.checklist.length > 0) {
      task.metadata.status = TaskStatus.Done;
      task.metadata.completedAt = new Date();
    } else if (task.checklist.some(i => i.completed)) {
      if (task.metadata.status === TaskStatus.Todo) {
        task.metadata.status = TaskStatus.InProgress;
      }
    }

    await this.save(task);
    this.logger.debug(`Updated checklist item: ${checklistItemId} -> ${completed}`);
    return true;
  }

  /**
   * Adds a checklist item to a task.
   */
  async addChecklistItem(taskId: string, text: string): Promise<boolean> {
    const task = await this.load(taskId);
    if (!task) {
      return false;
    }

    task.checklist.push(createChecklistItem(text));
    await this.save(task);

    this.logger.debug(`Added checklist item to task: ${taskId}`);
    return true;
  }

  /**
   * Deletes a task.
   */
  async delete(taskId: string): Promise<boolean> {
    const tasksPath = this.getTasksFolderPath();
    if (!tasksPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    const fileName = this.getTaskFileName(taskId);
    const filePath = path.join(tasksPath, fileName);

    if (!(await this.fileSystem.exists(filePath))) {
      return false;
    }

    await this.fileSystem.deleteFile(filePath);
    this.cachedTasks.delete(taskId);

    this.logger.info(`Deleted task: ${taskId}`);
    return true;
  }

  /**
   * Searches tasks by title or tags.
   */
  async search(query: string): Promise<ITaskFile[]> {
    const allTasks = await this.listAll();
    const lowerQuery = query.toLowerCase();

    return allTasks.filter(task => {
      const titleMatch = task.metadata.title.toLowerCase().includes(lowerQuery);
      const tagMatch = task.metadata.tags.some(tag =>
        tag.toLowerCase().includes(lowerQuery)
      );
      return titleMatch || tagMatch;
    });
  }

  /**
   * Gets task statistics.
   */
  async getStats(): Promise<{
    total: number;
    byStatus: Record<TaskStatus, number>;
    byPriority: Record<TaskPriority, number>;
    byType: Record<TaskType, number>;
    completed: number;
    inProgress: number;
    blocked: number;
  }> {
    const tasks = await this.listAll();

    const byStatus: Record<TaskStatus, number> = {
      [TaskStatus.Todo]: 0,
      [TaskStatus.InProgress]: 0,
      [TaskStatus.Review]: 0,
      [TaskStatus.Done]: 0,
      [TaskStatus.Blocked]: 0,
      [TaskStatus.Cancelled]: 0,
    };

    const byPriority: Record<TaskPriority, number> = {
      [TaskPriority.Critical]: 0,
      [TaskPriority.High]: 0,
      [TaskPriority.Medium]: 0,
      [TaskPriority.Low]: 0,
    };

    const byType: Record<TaskType, number> = {
      [TaskType.Feature]: 0,
      [TaskType.Bug]: 0,
      [TaskType.Refactor]: 0,
      [TaskType.Test]: 0,
      [TaskType.Documentation]: 0,
      [TaskType.Research]: 0,
      [TaskType.Setup]: 0,
    };

    for (const task of tasks) {
      byStatus[task.metadata.status]++;
      byPriority[task.metadata.priority]++;
      byType[task.metadata.type]++;
    }

    return {
      total: tasks.length,
      byStatus,
      byPriority,
      byType,
      completed: byStatus[TaskStatus.Done],
      inProgress: byStatus[TaskStatus.InProgress],
      blocked: byStatus[TaskStatus.Blocked],
    };
  }

  /**
   * Extracts metadata from task content.
   */
  private extractMetadata(content: string): ITaskMetadata | undefined {
    const frontmatter = this.extractFrontmatter(content);
    if (!frontmatter) {
      return undefined;
    }

    const result = TaskFrontmatterSchema.safeParse(frontmatter);
    if (!result.success) {
      this.logger.warn(`Invalid task frontmatter: ${result.error.message}`);
      return undefined;
    }

    const data = result.data;
    return {
      id: data.id,
      title: data.title,
      specificationId: data.specificationId,
      planId: data.planId,
      phaseId: data.phaseId,
      version: data.version,
      status: data.status,
      priority: data.priority,
      type: data.type,
      createdAt: data.created ? new Date(data.created) : new Date(),
      updatedAt: data.updated ? new Date(data.updated) : new Date(),
      completedAt: data.completed ? new Date(data.completed) : undefined,
      author: data.author,
      assignee: data.assignee,
      tags: data.tags,
      estimatedHours: data.estimatedHours,
      actualHours: data.actualHours,
    };
  }

  /**
   * Extracts frontmatter from markdown content.
   */
  private extractFrontmatter(content: string): Record<string, unknown> | undefined {
    const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---/;
    const match = content.match(frontmatterRegex);

    if (!match) {
      return undefined;
    }

    const frontmatterText = match[1];

    try {
      const parsed = yaml.load(frontmatterText);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed as Record<string, unknown>;
      }
      return undefined;
    } catch (error) {
      this.logger.warn(`Failed to parse YAML frontmatter: ${String(error)}`);
      return undefined;
    }
  }

  /**
   * Parses a full task from markdown content.
   */
  private parseTask(content: string, filePath: string): ITask {
    const metadata = this.extractMetadata(content);
    if (!metadata) {
      throw new SpecAiFlowError(
        `No frontmatter found in task: ${filePath}`,
        ErrorCode.TaskParseError
      );
    }

    // Extract sections from content
    const sections = this.extractSections(content);

    // Parse checklist items from markdown
    const checklist = this.parseChecklist(sections['implementationchecklist'] ?? '');

    return {
      metadata,
      description: this.getString(sections, 'description'),
      acceptanceCriteria: this.parseListItems(sections['acceptancecriteria'] ?? ''),
      checklist,
      dependencies: this.parseListItems(sections['dependson'] ?? ''),
      blockedBy: this.parseListItems(sections['blockedby'] ?? ''),
      notes: this.getString(sections, 'notes'),
    };
  }

  /**
   * Extracts sections from markdown content.
   * Only matches top-level sections (##) and captures content until the next ## section.
   */
  private extractSections(content: string): Record<string, string> {
    const sections: Record<string, string> = {};
    // Match ## sections but stop at the next ## (not ###)
    const sectionRegex = /^##\s+([^#\n]+)$\n([\s\S]*?)(?=^##\s[^#]|$(?![\s\S]))/gm;

    let match;
    while ((match = sectionRegex.exec(content)) !== null) {
      const sectionName = match[1].trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
      const sectionContent = match[2].trim();
      sections[sectionName] = sectionContent;
    }

    return sections;
  }

  /**
   * Parses list items from markdown.
   */
  private parseListItems(content: string): string[] {
    const items: string[] = [];
    // Match both checkbox items and regular list items
    const listItemRegex = /^[-*]\s+(?:\[[ x]\]\s+)?(.+)$/gm;

    let match;
    while ((match = listItemRegex.exec(content)) !== null) {
      const item = match[1].trim();
      if (item && !item.startsWith('_')) {
        items.push(item);
      }
    }

    return items;
  }

  /**
   * Parses checklist items from markdown.
   */
  private parseChecklist(content: string): Array<{
    id: string;
    text: string;
    completed: boolean;
    completedAt?: Date;
  }> {
    const items: Array<{
      id: string;
      text: string;
      completed: boolean;
      completedAt?: Date;
    }> = [];

    const checkboxRegex = /^[-*]\s+\[([ x])\]\s+(.+)$/gm;

    let match;
    let index = 0;
    while ((match = checkboxRegex.exec(content)) !== null) {
      const completed = match[1] === 'x';
      const text = match[2].trim();
      if (text && !text.startsWith('_')) {
        items.push({
          id: `check-${index}-parsed`,
          text,
          completed,
        });
        index++;
      }
    }

    return items;
  }

  /**
   * Helper to safely get string value from sections.
   */
  private getString(sections: Record<string, string>, key: string): string {
    return sections[key] ?? '';
  }

  /**
   * Gets the filename for a task ID.
   */
  private getTaskFileName(taskId: string): string {
    const cleanId = taskId.replace(/^task-/, '');
    return `${cleanId}.md`;
  }

  dispose(): void {
    this.cachedTasks.clear();
  }
}
