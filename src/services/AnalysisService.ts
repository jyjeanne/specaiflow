import { IService } from './IService';
import { SpecificationService } from './SpecificationService';
import { PlanningService } from './PlanningService';
import { ContractService } from './ContractService';
import { LoggingService } from './LoggingService';
import { ISpecificationFile } from '../models/Specification';
import { IPlanFile } from '../models/Plan';
import { IContractFile } from './ContractService';

/**
 * Analysis issue severity.
 */
export type IssueSeverity = 'error' | 'warning' | 'info';

/**
 * Issue category for grouping.
 */
export type IssueCategory =
  | 'missing-reference'
  | 'orphan-document'
  | 'inconsistency'
  | 'completeness'
  | 'validation';

/**
 * A single analysis issue.
 */
export interface IAnalysisIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  message: string;
  documentType: 'specification' | 'plan' | 'contract';
  documentId: string;
  documentTitle: string;
  suggestion?: string;
}

/**
 * Document reference for tracking relationships.
 */
export interface IDocumentReference {
  fromType: 'specification' | 'plan' | 'contract';
  fromId: string;
  toType: 'specification' | 'plan' | 'contract';
  toId: string;
  valid: boolean;
}

/**
 * Analysis result summary.
 */
export interface IAnalysisResult {
  timestamp: Date;
  totalSpecs: number;
  totalPlans: number;
  totalContracts: number;
  issues: IAnalysisIssue[];
  references: IDocumentReference[];
  summary: {
    errors: number;
    warnings: number;
    infos: number;
  };
}

/**
 * Document statistics.
 */
export interface IDocumentStats {
  specifications: {
    total: number;
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
    withPlans: number;
    withContracts: number;
  };
  plans: {
    total: number;
    byStatus: Record<string, number>;
    orphaned: number;
  };
  contracts: {
    total: number;
    byFormat: Record<string, number>;
    orphaned: number;
  };
}

/**
 * Service for analyzing and validating cross-references between documents.
 */
export class AnalysisService implements IService {
  constructor(
    private readonly specService: SpecificationService,
    private readonly planService: PlanningService,
    private readonly contractService: ContractService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Runs a full analysis of all documents.
   */
  async analyze(): Promise<IAnalysisResult> {
    this.logger.info('Starting document analysis...');

    const specs = await this.specService.listAll();
    const plans = await this.planService.listAll();
    const contracts = await this.contractService.listAll();

    const issues: IAnalysisIssue[] = [];
    const references: IDocumentReference[] = [];

    // Analyze plan references
    for (const plan of plans) {
      const planRefs = await this.analyzePlanReferences(plan, specs);
      references.push(...planRefs.references);
      issues.push(...planRefs.issues);
    }

    // Analyze contract references
    for (const contract of contracts) {
      const contractRefs = this.analyzeContractReferences(contract, specs, plans);
      references.push(...contractRefs.references);
      issues.push(...contractRefs.issues);
    }

    // Check for orphaned documents
    issues.push(...this.findOrphanedPlans(plans, specs));
    issues.push(...this.findOrphanedContracts(contracts, specs, plans));

    // Check specification completeness
    for (const spec of specs) {
      const completenessIssues = await this.checkSpecificationCompleteness(spec, plans);
      issues.push(...completenessIssues);
    }

    const result: IAnalysisResult = {
      timestamp: new Date(),
      totalSpecs: specs.length,
      totalPlans: plans.length,
      totalContracts: contracts.length,
      issues,
      references,
      summary: {
        errors: issues.filter(i => i.severity === 'error').length,
        warnings: issues.filter(i => i.severity === 'warning').length,
        infos: issues.filter(i => i.severity === 'info').length,
      },
    };

    this.logger.info(
      `Analysis complete: ${result.summary.errors} errors, ${result.summary.warnings} warnings, ${result.summary.infos} infos`
    );

    return result;
  }

  /**
   * Gets document statistics.
   */
  async getStats(): Promise<IDocumentStats> {
    const specs = await this.specService.listAll();
    const plans = await this.planService.listAll();
    const contracts = await this.contractService.listAll();

    // Count specs by status and priority
    const specsByStatus: Record<string, number> = {};
    const specsByPriority: Record<string, number> = {};
    const specsWithPlans = new Set<string>();
    const specsWithContracts = new Set<string>();

    for (const spec of specs) {
      specsByStatus[spec.metadata.status] = (specsByStatus[spec.metadata.status] || 0) + 1;
      specsByPriority[spec.metadata.priority] = (specsByPriority[spec.metadata.priority] || 0) + 1;
    }

    // Count plans by status and check for orphans
    const plansByStatus: Record<string, number> = {};
    let orphanedPlans = 0;

    for (const plan of plans) {
      plansByStatus[plan.metadata.status] = (plansByStatus[plan.metadata.status] || 0) + 1;

      const specExists = specs.some(s => s.metadata.id === plan.metadata.specificationId);
      if (specExists) {
        specsWithPlans.add(plan.metadata.specificationId);
      } else {
        orphanedPlans++;
      }
    }

    // Count contracts by format and check for orphans
    const contractsByFormat: Record<string, number> = {};
    let orphanedContracts = 0;

    for (const contract of contracts) {
      contractsByFormat[contract.metadata.format] =
        (contractsByFormat[contract.metadata.format] || 0) + 1;

      if (contract.metadata.specificationId) {
        const specExists = specs.some(s => s.metadata.id === contract.metadata.specificationId);
        if (specExists) {
          specsWithContracts.add(contract.metadata.specificationId);
        } else {
          orphanedContracts++;
        }
      } else if (contract.metadata.planId) {
        const planExists = plans.some(p => p.metadata.id === contract.metadata.planId);
        if (!planExists) {
          orphanedContracts++;
        }
      }
    }

    return {
      specifications: {
        total: specs.length,
        byStatus: specsByStatus,
        byPriority: specsByPriority,
        withPlans: specsWithPlans.size,
        withContracts: specsWithContracts.size,
      },
      plans: {
        total: plans.length,
        byStatus: plansByStatus,
        orphaned: orphanedPlans,
      },
      contracts: {
        total: contracts.length,
        byFormat: contractsByFormat,
        orphaned: orphanedContracts,
      },
    };
  }

  /**
   * Validates a specific specification.
   */
  async validateSpec(specId: string): Promise<IAnalysisIssue[]> {
    const spec = await this.specService.load(specId);
    if (!spec) {
      return [
        {
          id: `issue-${Date.now().toString(36)}`,
          severity: 'error',
          category: 'validation',
          message: 'Specification not found',
          documentType: 'specification',
          documentId: specId,
          documentTitle: specId,
        },
      ];
    }

    const issues: IAnalysisIssue[] = [];

    // Check for empty sections
    if (!spec.overview || spec.overview.trim().length < 20) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-1`,
        severity: 'warning',
        category: 'completeness',
        message: 'Overview section is missing or too short',
        documentType: 'specification',
        documentId: specId,
        documentTitle: spec.metadata.title,
        suggestion: 'Add a comprehensive overview describing the feature or requirement',
      });
    }

    if (spec.goals.length === 0) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-2`,
        severity: 'warning',
        category: 'completeness',
        message: 'No goals defined',
        documentType: 'specification',
        documentId: specId,
        documentTitle: spec.metadata.title,
        suggestion: 'Define clear goals for this specification',
      });
    }

    if (spec.userStories.length === 0) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-3`,
        severity: 'info',
        category: 'completeness',
        message: 'No user stories defined',
        documentType: 'specification',
        documentId: specId,
        documentTitle: spec.metadata.title,
        suggestion: 'Consider adding user stories to clarify requirements',
      });
    }

    if (spec.technicalRequirements.length === 0) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-4`,
        severity: 'warning',
        category: 'completeness',
        message: 'No technical requirements defined',
        documentType: 'specification',
        documentId: specId,
        documentTitle: spec.metadata.title,
        suggestion: 'Add technical requirements to guide implementation',
      });
    }

    return issues;
  }

  /**
   * Validates a specific plan.
   */
  async validatePlan(planId: string): Promise<IAnalysisIssue[]> {
    const plan = await this.planService.load(planId);
    if (!plan) {
      return [
        {
          id: `issue-${Date.now().toString(36)}`,
          severity: 'error',
          category: 'validation',
          message: 'Plan not found',
          documentType: 'plan',
          documentId: planId,
          documentTitle: planId,
        },
      ];
    }

    const issues: IAnalysisIssue[] = [];

    // Check for spec reference
    const spec = await this.specService.load(plan.metadata.specificationId);
    if (!spec) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-1`,
        severity: 'error',
        category: 'missing-reference',
        message: `Referenced specification not found: ${plan.metadata.specificationId}`,
        documentType: 'plan',
        documentId: planId,
        documentTitle: plan.metadata.title,
        suggestion: 'Update the plan to reference an existing specification',
      });
    }

    // Check for empty sections
    if (!plan.overview || plan.overview.trim().length < 20) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-2`,
        severity: 'warning',
        category: 'completeness',
        message: 'Overview section is missing or too short',
        documentType: 'plan',
        documentId: planId,
        documentTitle: plan.metadata.title,
      });
    }

    if (plan.objectives.length === 0) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-3`,
        severity: 'warning',
        category: 'completeness',
        message: 'No objectives defined',
        documentType: 'plan',
        documentId: planId,
        documentTitle: plan.metadata.title,
      });
    }

    if (plan.phases.length === 0) {
      issues.push({
        id: `issue-${Date.now().toString(36)}-4`,
        severity: 'warning',
        category: 'completeness',
        message: 'No implementation phases defined',
        documentType: 'plan',
        documentId: planId,
        documentTitle: plan.metadata.title,
      });
    }

    return issues;
  }

  /**
   * Analyzes references from a plan to specifications.
   */
  private async analyzePlanReferences(
    plan: IPlanFile,
    specs: ISpecificationFile[]
  ): Promise<{ references: IDocumentReference[]; issues: IAnalysisIssue[] }> {
    const references: IDocumentReference[] = [];
    const issues: IAnalysisIssue[] = [];

    const specExists = specs.some(s => s.metadata.id === plan.metadata.specificationId);

    references.push({
      fromType: 'plan',
      fromId: plan.metadata.id,
      toType: 'specification',
      toId: plan.metadata.specificationId,
      valid: specExists,
    });

    if (!specExists) {
      issues.push({
        id: `issue-${Date.now().toString(36)}`,
        severity: 'error',
        category: 'missing-reference',
        message: `Plan references non-existent specification: ${plan.metadata.specificationId}`,
        documentType: 'plan',
        documentId: plan.metadata.id,
        documentTitle: plan.metadata.title,
        suggestion: 'Create the referenced specification or update the plan',
      });
    }

    return { references, issues };
  }

  /**
   * Analyzes references from a contract to specs/plans.
   */
  private analyzeContractReferences(
    contract: IContractFile,
    specs: ISpecificationFile[],
    plans: IPlanFile[]
  ): { references: IDocumentReference[]; issues: IAnalysisIssue[] } {
    const references: IDocumentReference[] = [];
    const issues: IAnalysisIssue[] = [];

    if (contract.metadata.specificationId) {
      const specExists = specs.some(s => s.metadata.id === contract.metadata.specificationId);
      references.push({
        fromType: 'contract',
        fromId: contract.metadata.id,
        toType: 'specification',
        toId: contract.metadata.specificationId,
        valid: specExists,
      });

      if (!specExists) {
        issues.push({
          id: `issue-${Date.now().toString(36)}-spec`,
          severity: 'warning',
          category: 'missing-reference',
          message: `Contract references non-existent specification`,
          documentType: 'contract',
          documentId: contract.metadata.id,
          documentTitle: contract.metadata.title,
        });
      }
    }

    if (contract.metadata.planId) {
      const planExists = plans.some(p => p.metadata.id === contract.metadata.planId);
      references.push({
        fromType: 'contract',
        fromId: contract.metadata.id,
        toType: 'plan',
        toId: contract.metadata.planId,
        valid: planExists,
      });

      if (!planExists) {
        issues.push({
          id: `issue-${Date.now().toString(36)}-plan`,
          severity: 'warning',
          category: 'missing-reference',
          message: `Contract references non-existent plan`,
          documentType: 'contract',
          documentId: contract.metadata.id,
          documentTitle: contract.metadata.title,
        });
      }
    }

    return { references, issues };
  }

  /**
   * Finds orphaned plans.
   */
  private findOrphanedPlans(
    plans: IPlanFile[],
    specs: ISpecificationFile[]
  ): IAnalysisIssue[] {
    const issues: IAnalysisIssue[] = [];

    for (const plan of plans) {
      const specExists = specs.some(s => s.metadata.id === plan.metadata.specificationId);
      if (!specExists) {
        issues.push({
          id: `issue-orphan-plan-${plan.metadata.id}`,
          severity: 'warning',
          category: 'orphan-document',
          message: 'Plan has no valid specification reference',
          documentType: 'plan',
          documentId: plan.metadata.id,
          documentTitle: plan.metadata.title,
          suggestion: 'Link this plan to an existing specification or delete it',
        });
      }
    }

    return issues;
  }

  /**
   * Finds orphaned contracts.
   */
  private findOrphanedContracts(
    contracts: IContractFile[],
    specs: ISpecificationFile[],
    plans: IPlanFile[]
  ): IAnalysisIssue[] {
    const issues: IAnalysisIssue[] = [];

    for (const contract of contracts) {
      let hasValidRef = false;

      if (contract.metadata.specificationId) {
        hasValidRef = specs.some(s => s.metadata.id === contract.metadata.specificationId);
      }

      if (!hasValidRef && contract.metadata.planId) {
        hasValidRef = plans.some(p => p.metadata.id === contract.metadata.planId);
      }

      if (!hasValidRef && (contract.metadata.specificationId || contract.metadata.planId)) {
        issues.push({
          id: `issue-orphan-contract-${contract.metadata.id}`,
          severity: 'info',
          category: 'orphan-document',
          message: 'Contract has no valid document reference',
          documentType: 'contract',
          documentId: contract.metadata.id,
          documentTitle: contract.metadata.title,
          suggestion: 'Link this contract to a specification or plan',
        });
      }
    }

    return issues;
  }

  /**
   * Checks specification completeness.
   */
  private async checkSpecificationCompleteness(
    spec: ISpecificationFile,
    plans: IPlanFile[]
  ): Promise<IAnalysisIssue[]> {
    const issues: IAnalysisIssue[] = [];

    // Check if specification has a plan
    const hasPlans = plans.some(p => p.metadata.specificationId === spec.metadata.id);

    if (!hasPlans && spec.metadata.status !== 'draft') {
      issues.push({
        id: `issue-no-plan-${spec.metadata.id}`,
        severity: 'info',
        category: 'completeness',
        message: 'Specification has no implementation plan',
        documentType: 'specification',
        documentId: spec.metadata.id,
        documentTitle: spec.metadata.title,
        suggestion: 'Create an implementation plan for this specification',
      });
    }

    return issues;
  }

  dispose(): void {
    // No cleanup needed
  }
}
