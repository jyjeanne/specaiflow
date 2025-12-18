import { z } from 'zod';

/**
 * Task status enumeration.
 */
export enum TaskStatus {
  Todo = 'todo',
  InProgress = 'in-progress',
  Review = 'review',
  Done = 'done',
  Blocked = 'blocked',
  Cancelled = 'cancelled',
}

/**
 * Task priority enumeration.
 */
export enum TaskPriority {
  Critical = 'critical',
  High = 'high',
  Medium = 'medium',
  Low = 'low',
}

/**
 * Task type enumeration.
 */
export enum TaskType {
  Feature = 'feature',
  Bug = 'bug',
  Refactor = 'refactor',
  Test = 'test',
  Documentation = 'documentation',
  Research = 'research',
  Setup = 'setup',
}

/**
 * Checklist item for task completion tracking.
 */
export interface IChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  completedAt?: Date;
}

/**
 * Task metadata.
 */
export interface ITaskMetadata {
  id: string;
  title: string;
  specificationId?: string;
  planId?: string;
  phaseId?: string;
  version: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  author: string;
  assignee?: string;
  tags: string[];
  estimatedHours?: number;
  actualHours?: number;
}

/**
 * Full task interface.
 */
export interface ITask {
  metadata: ITaskMetadata;
  description: string;
  acceptanceCriteria: string[];
  checklist: IChecklistItem[];
  dependencies: string[];
  blockedBy: string[];
  notes: string;
}

/**
 * Task file representation.
 */
export interface ITaskFile {
  path: string;
  name: string;
  metadata: ITaskMetadata;
}

/**
 * Options for creating a new task.
 */
export interface ICreateTaskOptions {
  title: string;
  specificationId?: string;
  planId?: string;
  phaseId?: string;
  description?: string;
  type?: TaskType;
  priority?: TaskPriority;
  author?: string;
  assignee?: string;
  tags?: string[];
  estimatedHours?: number;
  acceptanceCriteria?: string[];
}

/**
 * Task generation options from a plan.
 */
export interface ITaskGenerationOptions {
  planId: string;
  includePhases?: boolean;
  includeDeliverables?: boolean;
  defaultPriority?: TaskPriority;
  assignee?: string;
}

// ============================================================================
// Zod Schemas for Validation
// ============================================================================

/**
 * Checklist item schema.
 */
export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  completed: z.boolean(),
  completedAt: z.date().optional(),
});

/**
 * Task metadata schema.
 */
export const TaskMetadataSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(3),
  specificationId: z.string().optional(),
  planId: z.string().optional(),
  phaseId: z.string().optional(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  status: z.nativeEnum(TaskStatus),
  priority: z.nativeEnum(TaskPriority),
  type: z.nativeEnum(TaskType),
  createdAt: z.date(),
  updatedAt: z.date(),
  completedAt: z.date().optional(),
  author: z.string(),
  assignee: z.string().optional(),
  tags: z.array(z.string()),
  estimatedHours: z.number().positive().optional(),
  actualHours: z.number().min(0).optional(),
});

/**
 * Full task schema.
 */
export const TaskSchema = z.object({
  metadata: TaskMetadataSchema,
  description: z.string().min(10),
  acceptanceCriteria: z.array(z.string()),
  checklist: z.array(ChecklistItemSchema),
  dependencies: z.array(z.string()),
  blockedBy: z.array(z.string()),
  notes: z.string(),
});

/**
 * Validated task type.
 */
export type ValidatedTask = z.infer<typeof TaskSchema>;

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Generates a unique task ID.
 */
function generateTaskId(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .substring(0, 30);
  const timestamp = Date.now().toString(36);
  return `task-${slug}-${timestamp}`;
}

/**
 * Creates a new task with default values.
 */
export function createTask(options: ICreateTaskOptions): ITask {
  const now = new Date();
  const id = generateTaskId(options.title);

  return {
    metadata: {
      id,
      title: options.title,
      specificationId: options.specificationId,
      planId: options.planId,
      phaseId: options.phaseId,
      version: '0.1.0',
      status: TaskStatus.Todo,
      priority: options.priority ?? TaskPriority.Medium,
      type: options.type ?? TaskType.Feature,
      createdAt: now,
      updatedAt: now,
      author: options.author ?? 'Unknown',
      assignee: options.assignee,
      tags: options.tags ?? [],
      estimatedHours: options.estimatedHours,
    },
    description: options.description ?? '',
    acceptanceCriteria: options.acceptanceCriteria ?? [],
    checklist: [],
    dependencies: [],
    blockedBy: [],
    notes: '',
  };
}

/**
 * Creates a checklist item.
 */
export function createChecklistItem(text: string): IChecklistItem {
  return {
    id: `check-${Date.now().toString(36)}`,
    text,
    completed: false,
  };
}

/**
 * Generates checklist items from acceptance criteria.
 * Uses index and timestamp combination to ensure unique IDs.
 */
export function createChecklistFromCriteria(criteria: string[]): IChecklistItem[] {
  const baseTimestamp = Date.now().toString(36);
  return criteria.map((criterion, index) => ({
    id: `check-${baseTimestamp}-${index}`,
    text: criterion,
    completed: false,
  }));
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a task to markdown format.
 */
export function taskToMarkdown(task: ITask): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push('---');
  lines.push(`id: "${task.metadata.id}"`);
  lines.push(`title: "${task.metadata.title}"`);
  if (task.metadata.specificationId) {
    lines.push(`specificationId: "${task.metadata.specificationId}"`);
  }
  if (task.metadata.planId) {
    lines.push(`planId: "${task.metadata.planId}"`);
  }
  if (task.metadata.phaseId) {
    lines.push(`phaseId: "${task.metadata.phaseId}"`);
  }
  lines.push(`version: "${task.metadata.version}"`);
  lines.push(`status: "${task.metadata.status}"`);
  lines.push(`priority: "${task.metadata.priority}"`);
  lines.push(`type: "${task.metadata.type}"`);
  lines.push(`author: "${task.metadata.author}"`);
  if (task.metadata.assignee) {
    lines.push(`assignee: "${task.metadata.assignee}"`);
  }
  lines.push(`created: "${task.metadata.createdAt.toISOString()}"`);
  lines.push(`updated: "${task.metadata.updatedAt.toISOString()}"`);
  if (task.metadata.completedAt) {
    lines.push(`completed: "${task.metadata.completedAt.toISOString()}"`);
  }
  if (task.metadata.estimatedHours) {
    lines.push(`estimatedHours: ${task.metadata.estimatedHours}`);
  }
  if (task.metadata.actualHours) {
    lines.push(`actualHours: ${task.metadata.actualHours}`);
  }
  if (task.metadata.tags.length > 0) {
    // Quote tags to handle special characters properly
    const quotedTags = task.metadata.tags.map(tag => `"${tag.replace(/"/g, '\\"')}"`);
    lines.push(`tags: [${quotedTags.join(', ')}]`);
  }
  lines.push('---');
  lines.push('');

  // Title
  lines.push(`# ${task.metadata.title}`);
  lines.push('');

  // Status badge
  const statusIcon = getTaskStatusIcon(task.metadata.status);
  const priorityIcon = getTaskPriorityIcon(task.metadata.priority);
  lines.push(`**Status:** ${statusIcon} ${task.metadata.status} | **Priority:** ${priorityIcon} ${task.metadata.priority} | **Type:** ${task.metadata.type}`);
  lines.push('');

  // Description
  lines.push('## Description');
  lines.push('');
  lines.push(task.description || '_Add task description here..._');
  lines.push('');

  // Acceptance Criteria
  lines.push('## Acceptance Criteria');
  lines.push('');
  if (task.acceptanceCriteria.length > 0) {
    for (const criterion of task.acceptanceCriteria) {
      lines.push(`- [ ] ${criterion}`);
    }
  } else {
    lines.push('- [ ] _Define acceptance criteria..._');
  }
  lines.push('');

  // Checklist
  lines.push('## Implementation Checklist');
  lines.push('');
  if (task.checklist.length > 0) {
    for (const item of task.checklist) {
      const checkbox = item.completed ? '[x]' : '[ ]';
      lines.push(`- ${checkbox} ${item.text}`);
    }
  } else {
    lines.push('- [ ] _Add implementation steps..._');
  }
  lines.push('');

  // Dependencies
  if (task.dependencies.length > 0 || task.blockedBy.length > 0) {
    lines.push('## Dependencies');
    lines.push('');
    if (task.dependencies.length > 0) {
      lines.push('### Depends On');
      for (const dep of task.dependencies) {
        lines.push(`- ${dep}`);
      }
      lines.push('');
    }
    if (task.blockedBy.length > 0) {
      lines.push('### Blocked By');
      for (const blocker of task.blockedBy) {
        lines.push(`- ${blocker}`);
      }
      lines.push('');
    }
  }

  // Notes
  lines.push('## Notes');
  lines.push('');
  lines.push(task.notes || '_Add implementation notes here..._');
  lines.push('');

  return lines.join('\n');
}

// ============================================================================
// Icon Helpers
// ============================================================================

/**
 * Gets the icon for a task status.
 */
export function getTaskStatusIcon(status: TaskStatus): string {
  switch (status) {
    case TaskStatus.Todo:
      return 'circle-outline';
    case TaskStatus.InProgress:
      return 'sync~spin';
    case TaskStatus.Review:
      return 'eye';
    case TaskStatus.Done:
      return 'pass-filled';
    case TaskStatus.Blocked:
      return 'error';
    case TaskStatus.Cancelled:
      return 'circle-slash';
    default:
      return 'circle-outline';
  }
}

/**
 * Gets the emoji icon for a task status (for markdown).
 */
export function getTaskStatusEmoji(status: TaskStatus): string {
  switch (status) {
    case TaskStatus.Todo:
      return '⚪';
    case TaskStatus.InProgress:
      return '🔵';
    case TaskStatus.Review:
      return '👁️';
    case TaskStatus.Done:
      return '✅';
    case TaskStatus.Blocked:
      return '🔴';
    case TaskStatus.Cancelled:
      return '⛔';
    default:
      return '⚪';
  }
}

/**
 * Gets the icon for a task priority.
 */
export function getTaskPriorityIcon(priority: TaskPriority): string {
  switch (priority) {
    case TaskPriority.Critical:
      return 'flame';
    case TaskPriority.High:
      return 'arrow-up';
    case TaskPriority.Medium:
      return 'dash';
    case TaskPriority.Low:
      return 'arrow-down';
    default:
      return 'dash';
  }
}

/**
 * Gets the emoji icon for a task priority (for markdown).
 */
export function getTaskPriorityEmoji(priority: TaskPriority): string {
  switch (priority) {
    case TaskPriority.Critical:
      return '🔥';
    case TaskPriority.High:
      return '⬆️';
    case TaskPriority.Medium:
      return '➡️';
    case TaskPriority.Low:
      return '⬇️';
    default:
      return '➡️';
  }
}

/**
 * Gets the icon for a task type.
 */
export function getTaskTypeIcon(type: TaskType): string {
  switch (type) {
    case TaskType.Feature:
      return 'lightbulb';
    case TaskType.Bug:
      return 'bug';
    case TaskType.Refactor:
      return 'tools';
    case TaskType.Test:
      return 'beaker';
    case TaskType.Documentation:
      return 'book';
    case TaskType.Research:
      return 'search';
    case TaskType.Setup:
      return 'gear';
    default:
      return 'file';
  }
}

/**
 * Calculates task progress based on checklist completion.
 */
export function calculateTaskProgress(task: ITask): number {
  if (task.checklist.length === 0) {
    return task.metadata.status === TaskStatus.Done ? 100 : 0;
  }
  const completed = task.checklist.filter(item => item.completed).length;
  return Math.round((completed / task.checklist.length) * 100);
}

/**
 * Checks if a task is complete based on status and checklist.
 */
export function isTaskComplete(task: ITask): boolean {
  if (task.metadata.status === TaskStatus.Done) {
    return true;
  }
  if (task.checklist.length > 0) {
    return task.checklist.every(item => item.completed);
  }
  return false;
}
