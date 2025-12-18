import { z } from 'zod';

/**
 * Specification status enum.
 */
export enum SpecificationStatus {
  Draft = 'draft',
  InReview = 'in-review',
  Approved = 'approved',
  Implemented = 'implemented',
  Deprecated = 'deprecated',
}

/**
 * Specification priority levels.
 */
export enum SpecificationPriority {
  Critical = 'critical',
  High = 'high',
  Medium = 'medium',
  Low = 'low',
}

/**
 * User story structure within a specification.
 */
export interface IUserStory {
  id: string;
  asA: string;
  iWant: string;
  soThat: string;
  acceptanceCriteria: string[];
  priority: SpecificationPriority;
}

/**
 * Acceptance criteria item.
 */
export interface IAcceptanceCriterion {
  id: string;
  description: string;
  completed: boolean;
}

/**
 * Technical requirement within a specification.
 */
export interface ITechnicalRequirement {
  id: string;
  description: string;
  category: 'functional' | 'non-functional' | 'constraint';
  priority: SpecificationPriority;
}

/**
 * Specification metadata.
 */
export interface ISpecificationMetadata {
  id: string;
  title: string;
  version: string;
  status: SpecificationStatus;
  priority: SpecificationPriority;
  createdAt: Date;
  updatedAt: Date;
  author: string;
  tags: string[];
  relatedSpecs: string[];
}

/**
 * Full specification document structure.
 */
export interface ISpecification {
  metadata: ISpecificationMetadata;
  overview: string;
  goals: string[];
  nonGoals: string[];
  userStories: IUserStory[];
  technicalRequirements: ITechnicalRequirement[];
  acceptanceCriteria: IAcceptanceCriterion[];
  dependencies: string[];
  risks: string[];
  openQuestions: string[];
}

/**
 * Options for creating a new specification.
 */
export interface ICreateSpecificationOptions {
  title: string;
  author?: string;
  priority?: SpecificationPriority;
  tags?: string[];
  overview?: string;
}

/**
 * Specification file information for tree view.
 * Optional content fields for when full spec is loaded.
 */
export interface ISpecificationFile {
  path: string;
  name: string;
  metadata: ISpecificationMetadata;
  // Optional content fields (populated when full spec is loaded)
  overview?: string;
  goals?: string[];
}

// ============================================================================
// Zod Schemas for Validation
// ============================================================================

/**
 * Zod schema for user story validation.
 */
export const UserStorySchema = z.object({
  id: z.string().min(1),
  asA: z.string().min(1, 'User role is required'),
  iWant: z.string().min(1, 'User want is required'),
  soThat: z.string().min(1, 'User goal is required'),
  acceptanceCriteria: z.array(z.string()).min(1, 'At least one acceptance criterion is required'),
  priority: z.nativeEnum(SpecificationPriority),
});

/**
 * Zod schema for acceptance criterion validation.
 */
export const AcceptanceCriterionSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1, 'Description is required'),
  completed: z.boolean(),
});

/**
 * Zod schema for technical requirement validation.
 */
export const TechnicalRequirementSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['functional', 'non-functional', 'constraint']),
  priority: z.nativeEnum(SpecificationPriority),
});

/**
 * Zod schema for specification metadata validation.
 */
export const SpecificationMetadataSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1, 'Title is required').max(100, 'Title must be under 100 characters'),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format (e.g., 1.0.0)'),
  status: z.nativeEnum(SpecificationStatus),
  priority: z.nativeEnum(SpecificationPriority),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  author: z.string().min(1, 'Author is required'),
  tags: z.array(z.string()),
  relatedSpecs: z.array(z.string()),
});

/**
 * Zod schema for full specification validation.
 */
export const SpecificationSchema = z.object({
  metadata: SpecificationMetadataSchema,
  overview: z.string().min(10, 'Overview must be at least 10 characters'),
  goals: z.array(z.string()).min(1, 'At least one goal is required'),
  nonGoals: z.array(z.string()),
  userStories: z.array(UserStorySchema).min(1, 'At least one user story is required'),
  technicalRequirements: z.array(TechnicalRequirementSchema),
  acceptanceCriteria: z.array(AcceptanceCriterionSchema),
  dependencies: z.array(z.string()),
  risks: z.array(z.string()),
  openQuestions: z.array(z.string()),
});

/**
 * Type alias for validated specification.
 */
export type ValidatedSpecification = z.infer<typeof SpecificationSchema>;

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Creates a new specification with default values.
 */
export function createSpecification(options: ICreateSpecificationOptions): ISpecification {
  const now = new Date();
  const id = generateSpecId(options.title);

  return {
    metadata: {
      id,
      title: options.title,
      version: '0.1.0',
      status: SpecificationStatus.Draft,
      priority: options.priority ?? SpecificationPriority.Medium,
      createdAt: now,
      updatedAt: now,
      author: options.author ?? 'Unknown',
      tags: options.tags ?? [],
      relatedSpecs: [],
    },
    overview: options.overview ?? '',
    goals: [],
    nonGoals: [],
    userStories: [],
    technicalRequirements: [],
    acceptanceCriteria: [],
    dependencies: [],
    risks: [],
    openQuestions: [],
  };
}

/**
 * Creates a new user story with default values.
 */
export function createUserStory(
  asA: string,
  iWant: string,
  soThat: string,
  priority: SpecificationPriority = SpecificationPriority.Medium
): IUserStory {
  return {
    id: generateId('US'),
    asA,
    iWant,
    soThat,
    acceptanceCriteria: [],
    priority,
  };
}

/**
 * Creates a new technical requirement.
 */
export function createTechnicalRequirement(
  description: string,
  category: 'functional' | 'non-functional' | 'constraint' = 'functional',
  priority: SpecificationPriority = SpecificationPriority.Medium
): ITechnicalRequirement {
  return {
    id: generateId('TR'),
    description,
    category,
    priority,
  };
}

/**
 * Creates a new acceptance criterion.
 */
export function createAcceptanceCriterion(description: string): IAcceptanceCriterion {
  return {
    id: generateId('AC'),
    description,
    completed: false,
  };
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generates a unique ID with a prefix.
 */
function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6);
  return `${prefix}-${timestamp}-${random}`;
}

/**
 * Generates a specification ID from title.
 */
function generateSpecId(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 50);
  const timestamp = Date.now().toString(36);
  return `spec-${slug}-${timestamp}`;
}

/**
 * Converts a specification to markdown format.
 */
export function specificationToMarkdown(spec: ISpecification): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push('---');
  lines.push(`id: ${spec.metadata.id}`);
  lines.push(`title: "${spec.metadata.title}"`);
  lines.push(`version: ${spec.metadata.version}`);
  lines.push(`status: ${spec.metadata.status}`);
  lines.push(`priority: ${spec.metadata.priority}`);
  lines.push(`author: ${spec.metadata.author}`);
  lines.push(`created: ${spec.metadata.createdAt.toISOString()}`);
  lines.push(`updated: ${spec.metadata.updatedAt.toISOString()}`);
  if (spec.metadata.tags.length > 0) {
    lines.push(`tags: [${spec.metadata.tags.join(', ')}]`);
  }
  if (spec.metadata.relatedSpecs.length > 0) {
    lines.push(`related: [${spec.metadata.relatedSpecs.join(', ')}]`);
  }
  lines.push('---');
  lines.push('');

  // Title
  lines.push(`# ${spec.metadata.title}`);
  lines.push('');

  // Overview
  lines.push('## Overview');
  lines.push('');
  lines.push(spec.overview || '_No overview provided._');
  lines.push('');

  // Goals
  lines.push('## Goals');
  lines.push('');
  if (spec.goals.length > 0) {
    spec.goals.forEach(goal => lines.push(`- ${goal}`));
  } else {
    lines.push('_No goals defined._');
  }
  lines.push('');

  // Non-Goals
  lines.push('## Non-Goals');
  lines.push('');
  if (spec.nonGoals.length > 0) {
    spec.nonGoals.forEach(nonGoal => lines.push(`- ${nonGoal}`));
  } else {
    lines.push('_No non-goals defined._');
  }
  lines.push('');

  // User Stories
  lines.push('## User Stories');
  lines.push('');
  if (spec.userStories.length > 0) {
    spec.userStories.forEach((story, index) => {
      lines.push(`### ${index + 1}. ${story.id}`);
      lines.push('');
      lines.push(`**As a** ${story.asA}`);
      lines.push(`**I want** ${story.iWant}`);
      lines.push(`**So that** ${story.soThat}`);
      lines.push('');
      lines.push(`**Priority:** ${story.priority}`);
      lines.push('');
      if (story.acceptanceCriteria.length > 0) {
        lines.push('**Acceptance Criteria:**');
        story.acceptanceCriteria.forEach(ac => lines.push(`- [ ] ${ac}`));
      }
      lines.push('');
    });
  } else {
    lines.push('_No user stories defined._');
    lines.push('');
  }

  // Technical Requirements
  lines.push('## Technical Requirements');
  lines.push('');
  if (spec.technicalRequirements.length > 0) {
    const categories = ['functional', 'non-functional', 'constraint'] as const;
    categories.forEach(category => {
      const requirements = spec.technicalRequirements.filter(r => r.category === category);
      if (requirements.length > 0) {
        lines.push(`### ${category.charAt(0).toUpperCase() + category.slice(1)}`);
        lines.push('');
        requirements.forEach(req => {
          lines.push(`- **[${req.priority.toUpperCase()}]** ${req.description} _(${req.id})_`);
        });
        lines.push('');
      }
    });
  } else {
    lines.push('_No technical requirements defined._');
    lines.push('');
  }

  // Acceptance Criteria
  lines.push('## Acceptance Criteria');
  lines.push('');
  if (spec.acceptanceCriteria.length > 0) {
    spec.acceptanceCriteria.forEach(ac => {
      const checkbox = ac.completed ? '[x]' : '[ ]';
      lines.push(`- ${checkbox} ${ac.description} _(${ac.id})_`);
    });
  } else {
    lines.push('_No acceptance criteria defined._');
  }
  lines.push('');

  // Dependencies
  lines.push('## Dependencies');
  lines.push('');
  if (spec.dependencies.length > 0) {
    spec.dependencies.forEach(dep => lines.push(`- ${dep}`));
  } else {
    lines.push('_No dependencies._');
  }
  lines.push('');

  // Risks
  lines.push('## Risks');
  lines.push('');
  if (spec.risks.length > 0) {
    spec.risks.forEach(risk => lines.push(`- ${risk}`));
  } else {
    lines.push('_No risks identified._');
  }
  lines.push('');

  // Open Questions
  lines.push('## Open Questions');
  lines.push('');
  if (spec.openQuestions.length > 0) {
    spec.openQuestions.forEach((question, index) => {
      lines.push(`${index + 1}. ${question}`);
    });
  } else {
    lines.push('_No open questions._');
  }
  lines.push('');

  return lines.join('\n');
}

/**
 * Gets the status icon for a specification.
 */
export function getStatusIcon(status: SpecificationStatus): string {
  switch (status) {
    case SpecificationStatus.Draft:
      return 'edit';
    case SpecificationStatus.InReview:
      return 'eye';
    case SpecificationStatus.Approved:
      return 'check';
    case SpecificationStatus.Implemented:
      return 'check-all';
    case SpecificationStatus.Deprecated:
      return 'archive';
    default:
      return 'file';
  }
}

/**
 * Gets the priority icon for a specification.
 */
export function getPriorityIcon(priority: SpecificationPriority): string {
  switch (priority) {
    case SpecificationPriority.Critical:
      return 'flame';
    case SpecificationPriority.High:
      return 'arrow-up';
    case SpecificationPriority.Medium:
      return 'dash';
    case SpecificationPriority.Low:
      return 'arrow-down';
    default:
      return 'dash';
  }
}
