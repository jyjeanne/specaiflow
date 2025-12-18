import { z } from 'zod';

/**
 * Plan status enumeration.
 */
export enum PlanStatus {
  Draft = 'draft',
  Ready = 'ready',
  InProgress = 'in-progress',
  Completed = 'completed',
  OnHold = 'on-hold',
}

/**
 * Plan phase status.
 */
export enum PhaseStatus {
  NotStarted = 'not-started',
  InProgress = 'in-progress',
  Completed = 'completed',
  Blocked = 'blocked',
}

/**
 * Implementation phase in a plan.
 */
export interface IPhase {
  id: string;
  name: string;
  description: string;
  order: number;
  status: PhaseStatus;
  dependencies: string[];
  deliverables: string[];
  estimatedHours?: number;
  actualHours?: number;
}

/**
 * Technical decision in a plan.
 */
export interface ITechnicalDecision {
  id: string;
  title: string;
  description: string;
  rationale: string;
  alternatives: string[];
  chosenOption: string;
  status: 'proposed' | 'approved' | 'rejected';
}

/**
 * Risk assessment entry.
 */
export interface IRiskAssessment {
  id: string;
  description: string;
  probability: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  mitigation: string;
  owner?: string;
}

/**
 * Plan metadata.
 */
export interface IPlanMetadata {
  id: string;
  title: string;
  specificationId: string;
  version: string;
  status: PlanStatus;
  createdAt: Date;
  updatedAt: Date;
  author: string;
  tags: string[];
}

/**
 * Full implementation plan interface.
 */
export interface IPlan {
  metadata: IPlanMetadata;
  overview: string;
  objectives: string[];
  scope: {
    included: string[];
    excluded: string[];
  };
  phases: IPhase[];
  technicalDecisions: ITechnicalDecision[];
  risks: IRiskAssessment[];
  dependencies: string[];
  assumptions: string[];
  constraints: string[];
}

/**
 * Plan file representation.
 * Optional content fields for when full plan is loaded.
 */
export interface IPlanFile {
  path: string;
  name: string;
  metadata: IPlanMetadata;
  // Optional content fields (populated when full plan is loaded)
  phases?: IPhase[];
}

/**
 * Options for creating a new plan.
 */
export interface ICreatePlanOptions {
  title: string;
  specificationId: string;
  author?: string;
  overview?: string;
  objectives?: string[];
  tags?: string[];
}

// ============================================================================
// Zod Schemas for Validation
// ============================================================================

/**
 * Phase schema.
 */
export const PhaseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  order: z.number().int().min(0),
  status: z.nativeEnum(PhaseStatus),
  dependencies: z.array(z.string()),
  deliverables: z.array(z.string()).min(1),
  estimatedHours: z.number().positive().optional(),
  actualHours: z.number().min(0).optional(),
});

/**
 * Technical decision schema.
 */
export const TechnicalDecisionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(10),
  rationale: z.string().min(10),
  alternatives: z.array(z.string()),
  chosenOption: z.string(),
  status: z.enum(['proposed', 'approved', 'rejected']),
});

/**
 * Risk assessment schema.
 */
export const RiskAssessmentSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(10),
  probability: z.enum(['low', 'medium', 'high']),
  impact: z.enum(['low', 'medium', 'high']),
  mitigation: z.string().min(10),
  owner: z.string().optional(),
});

/**
 * Plan metadata schema.
 */
export const PlanMetadataSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(3),
  specificationId: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  status: z.nativeEnum(PlanStatus),
  createdAt: z.date(),
  updatedAt: z.date(),
  author: z.string(),
  tags: z.array(z.string()),
});

/**
 * Full plan schema.
 */
export const PlanSchema = z.object({
  metadata: PlanMetadataSchema,
  overview: z.string().min(20),
  objectives: z.array(z.string()).min(1),
  scope: z.object({
    included: z.array(z.string()).min(1),
    excluded: z.array(z.string()),
  }),
  phases: z.array(PhaseSchema).min(1),
  technicalDecisions: z.array(TechnicalDecisionSchema),
  risks: z.array(RiskAssessmentSchema),
  dependencies: z.array(z.string()),
  assumptions: z.array(z.string()),
  constraints: z.array(z.string()),
});

/**
 * Validated plan type.
 */
export type ValidatedPlan = z.infer<typeof PlanSchema>;

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Generates a unique plan ID.
 */
function generatePlanId(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .substring(0, 30);
  const timestamp = Date.now().toString(36);
  return `plan-${slug}-${timestamp}`;
}

/**
 * Creates a new plan with default values.
 */
export function createPlan(options: ICreatePlanOptions): IPlan {
  const now = new Date();
  const id = generatePlanId(options.title);

  return {
    metadata: {
      id,
      title: options.title,
      specificationId: options.specificationId,
      version: '0.1.0',
      status: PlanStatus.Draft,
      createdAt: now,
      updatedAt: now,
      author: options.author ?? 'Unknown',
      tags: options.tags ?? [],
    },
    overview: options.overview ?? '',
    objectives: options.objectives ?? [],
    scope: {
      included: [],
      excluded: [],
    },
    phases: [],
    technicalDecisions: [],
    risks: [],
    dependencies: [],
    assumptions: [],
    constraints: [],
  };
}

/**
 * Creates a new phase.
 */
export function createPhase(
  name: string,
  order: number,
  description: string = '',
  deliverables: string[] = []
): IPhase {
  const id = `phase-${order}-${Date.now().toString(36)}`;
  return {
    id,
    name,
    description,
    order,
    status: PhaseStatus.NotStarted,
    dependencies: [],
    deliverables,
  };
}

/**
 * Creates a new technical decision.
 */
export function createTechnicalDecision(
  title: string,
  description: string,
  rationale: string
): ITechnicalDecision {
  const id = `decision-${Date.now().toString(36)}`;
  return {
    id,
    title,
    description,
    rationale,
    alternatives: [],
    chosenOption: '',
    status: 'proposed',
  };
}

/**
 * Creates a new risk assessment.
 */
export function createRiskAssessment(
  description: string,
  probability: 'low' | 'medium' | 'high',
  impact: 'low' | 'medium' | 'high',
  mitigation: string
): IRiskAssessment {
  const id = `risk-${Date.now().toString(36)}`;
  return {
    id,
    description,
    probability,
    impact,
    mitigation,
  };
}

// ============================================================================
// Conversion Functions
// ============================================================================

/**
 * Converts a plan to markdown format.
 */
export function planToMarkdown(plan: IPlan): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push('---');
  lines.push(`id: "${plan.metadata.id}"`);
  lines.push(`title: "${plan.metadata.title}"`);
  lines.push(`specificationId: "${plan.metadata.specificationId}"`);
  lines.push(`version: "${plan.metadata.version}"`);
  lines.push(`status: "${plan.metadata.status}"`);
  lines.push(`author: "${plan.metadata.author}"`);
  lines.push(`created: "${plan.metadata.createdAt.toISOString()}"`);
  lines.push(`updated: "${plan.metadata.updatedAt.toISOString()}"`);
  if (plan.metadata.tags.length > 0) {
    lines.push(`tags: [${plan.metadata.tags.join(', ')}]`);
  }
  lines.push('---');
  lines.push('');

  // Title
  lines.push(`# ${plan.metadata.title}`);
  lines.push('');

  // Overview
  lines.push('## Overview');
  lines.push('');
  lines.push(plan.overview || '_Add implementation overview here..._');
  lines.push('');

  // Objectives
  lines.push('## Objectives');
  lines.push('');
  if (plan.objectives.length > 0) {
    for (const objective of plan.objectives) {
      lines.push(`- ${objective}`);
    }
  } else {
    lines.push('- _Define implementation objectives..._');
  }
  lines.push('');

  // Scope
  lines.push('## Scope');
  lines.push('');
  lines.push('### Included');
  lines.push('');
  if (plan.scope.included.length > 0) {
    for (const item of plan.scope.included) {
      lines.push(`- ${item}`);
    }
  } else {
    lines.push('- _Define what is included in this plan..._');
  }
  lines.push('');
  lines.push('### Excluded');
  lines.push('');
  if (plan.scope.excluded.length > 0) {
    for (const item of plan.scope.excluded) {
      lines.push(`- ${item}`);
    }
  } else {
    lines.push('- _Define what is explicitly excluded..._');
  }
  lines.push('');

  // Phases
  lines.push('## Implementation Phases');
  lines.push('');
  if (plan.phases.length > 0) {
    for (const phase of plan.phases) {
      lines.push(`### Phase ${phase.order + 1}: ${phase.name}`);
      lines.push('');
      lines.push(`**Status:** ${phase.status}`);
      if (phase.estimatedHours) {
        lines.push(`**Estimated:** ${phase.estimatedHours}h`);
      }
      lines.push('');
      lines.push(phase.description || '_Add phase description..._');
      lines.push('');
      lines.push('**Deliverables:**');
      for (const deliverable of phase.deliverables) {
        lines.push(`- ${deliverable}`);
      }
      if (phase.dependencies.length > 0) {
        lines.push('');
        lines.push('**Dependencies:**');
        for (const dep of phase.dependencies) {
          lines.push(`- ${dep}`);
        }
      }
      lines.push('');
    }
  } else {
    lines.push('_Define implementation phases..._');
    lines.push('');
  }

  // Technical Decisions
  lines.push('## Technical Decisions');
  lines.push('');
  if (plan.technicalDecisions.length > 0) {
    for (const decision of plan.technicalDecisions) {
      lines.push(`### ${decision.title}`);
      lines.push('');
      lines.push(`**Status:** ${decision.status}`);
      lines.push('');
      lines.push(decision.description);
      lines.push('');
      lines.push('**Rationale:**');
      lines.push(decision.rationale);
      if (decision.alternatives.length > 0) {
        lines.push('');
        lines.push('**Alternatives Considered:**');
        for (const alt of decision.alternatives) {
          lines.push(`- ${alt}`);
        }
      }
      if (decision.chosenOption) {
        lines.push('');
        lines.push(`**Chosen:** ${decision.chosenOption}`);
      }
      lines.push('');
    }
  } else {
    lines.push('_Document technical decisions here..._');
    lines.push('');
  }

  // Risks
  lines.push('## Risk Assessment');
  lines.push('');
  if (plan.risks.length > 0) {
    lines.push('| Risk | Probability | Impact | Mitigation |');
    lines.push('|------|-------------|--------|------------|');
    for (const risk of plan.risks) {
      lines.push(
        `| ${risk.description} | ${risk.probability} | ${risk.impact} | ${risk.mitigation} |`
      );
    }
  } else {
    lines.push('_Identify and assess risks..._');
  }
  lines.push('');

  // Dependencies
  lines.push('## Dependencies');
  lines.push('');
  if (plan.dependencies.length > 0) {
    for (const dep of plan.dependencies) {
      lines.push(`- ${dep}`);
    }
  } else {
    lines.push('- _List external dependencies..._');
  }
  lines.push('');

  // Assumptions
  lines.push('## Assumptions');
  lines.push('');
  if (plan.assumptions.length > 0) {
    for (const assumption of plan.assumptions) {
      lines.push(`- ${assumption}`);
    }
  } else {
    lines.push('- _Document assumptions..._');
  }
  lines.push('');

  // Constraints
  lines.push('## Constraints');
  lines.push('');
  if (plan.constraints.length > 0) {
    for (const constraint of plan.constraints) {
      lines.push(`- ${constraint}`);
    }
  } else {
    lines.push('- _Document constraints..._');
  }
  lines.push('');

  return lines.join('\n');
}

// ============================================================================
// Icon Helpers
// ============================================================================

/**
 * Gets the icon for a plan status.
 */
export function getPlanStatusIcon(status: PlanStatus): string {
  switch (status) {
    case PlanStatus.Draft:
      return 'edit';
    case PlanStatus.Ready:
      return 'check';
    case PlanStatus.InProgress:
      return 'sync~spin';
    case PlanStatus.Completed:
      return 'check-all';
    case PlanStatus.OnHold:
      return 'debug-pause';
    default:
      return 'file';
  }
}

/**
 * Gets the icon for a phase status.
 */
export function getPhaseStatusIcon(status: PhaseStatus): string {
  switch (status) {
    case PhaseStatus.NotStarted:
      return 'circle-outline';
    case PhaseStatus.InProgress:
      return 'sync~spin';
    case PhaseStatus.Completed:
      return 'pass-filled';
    case PhaseStatus.Blocked:
      return 'error';
    default:
      return 'circle-outline';
  }
}
