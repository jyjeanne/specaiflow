import { expect } from 'chai';
import * as sinon from 'sinon';
import { AnalysisService } from '../../../src/services/AnalysisService';
import { SpecificationService } from '../../../src/services/SpecificationService';
import { PlanningService } from '../../../src/services/PlanningService';
import { ContractService } from '../../../src/services/ContractService';
import { LoggingService } from '../../../src/services/LoggingService';
import { SpecificationStatus, SpecificationPriority, ISpecificationFile } from '../../../src/models/Specification';
import { PlanStatus, IPlanFile, PhaseStatus } from '../../../src/models/Plan';
import { IContractFile, ContractFormat } from '../../../src/services/ContractService';

describe('AnalysisService', () => {
  let analysisService: AnalysisService;
  let mockSpecService: sinon.SinonStubbedInstance<SpecificationService>;
  let mockPlanService: sinon.SinonStubbedInstance<PlanningService>;
  let mockContractService: sinon.SinonStubbedInstance<ContractService>;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;

  beforeEach(() => {
    mockSpecService = sinon.createStubInstance(SpecificationService);
    mockPlanService = sinon.createStubInstance(PlanningService);
    mockContractService = sinon.createStubInstance(ContractService);
    mockLogger = sinon.createStubInstance(LoggingService);

    analysisService = new AnalysisService(
      mockSpecService as unknown as SpecificationService,
      mockPlanService as unknown as PlanningService,
      mockContractService as unknown as ContractService,
      mockLogger as unknown as LoggingService
    );
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('analyze', () => {
    it('should return analysis result with correct document counts', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1'),
        createMockSpecFile('spec-2', 'Spec 2'),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'spec-1'),
      ]);
      mockContractService.listAll.resolves([]);

      const result = await analysisService.analyze();

      expect(result.totalSpecs).to.equal(2);
      expect(result.totalPlans).to.equal(1);
      expect(result.totalContracts).to.equal(0);
      expect(result.timestamp).to.be.instanceOf(Date);
    });

    it('should identify orphaned plans', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1'),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'non-existent-spec'),
      ]);
      mockContractService.listAll.resolves([]);

      const result = await analysisService.analyze();

      expect(result.issues.length).to.be.greaterThan(0);
      const orphanIssue = result.issues.find(
        i => i.category === 'orphan-document' || i.category === 'missing-reference'
      );
      expect(orphanIssue).to.exist;
    });

    it('should return empty issues when all documents are properly linked', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1', SpecificationStatus.Approved),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'spec-1'),
      ]);
      mockContractService.listAll.resolves([]);

      const result = await analysisService.analyze();

      // Should have info about spec not having plan if status is not draft
      // But should not have errors
      expect(result.summary.errors).to.equal(0);
    });

    it('should calculate summary correctly', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1'),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'non-existent-spec'),
      ]);
      mockContractService.listAll.resolves([]);

      const result = await analysisService.analyze();

      expect(result.summary.errors + result.summary.warnings + result.summary.infos).to.equal(
        result.issues.length
      );
    });

    it('should track references between documents', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1'),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'spec-1'),
      ]);
      mockContractService.listAll.resolves([]);

      const result = await analysisService.analyze();

      expect(result.references.length).to.be.greaterThan(0);
      const planToSpecRef = result.references.find(
        r => r.fromType === 'plan' && r.toType === 'specification'
      );
      expect(planToSpecRef).to.exist;
      expect(planToSpecRef?.valid).to.be.true;
    });
  });

  describe('getStats', () => {
    it('should return correct specification stats', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1', SpecificationStatus.Draft, SpecificationPriority.High),
        createMockSpecFile('spec-2', 'Spec 2', SpecificationStatus.Approved, SpecificationPriority.Medium),
        createMockSpecFile('spec-3', 'Spec 3', SpecificationStatus.Draft, SpecificationPriority.High),
      ]);
      mockPlanService.listAll.resolves([]);
      mockContractService.listAll.resolves([]);

      const stats = await analysisService.getStats();

      expect(stats.specifications.total).to.equal(3);
      expect(stats.specifications.byStatus[SpecificationStatus.Draft]).to.equal(2);
      expect(stats.specifications.byStatus[SpecificationStatus.Approved]).to.equal(1);
      expect(stats.specifications.byPriority[SpecificationPriority.High]).to.equal(2);
      expect(stats.specifications.byPriority[SpecificationPriority.Medium]).to.equal(1);
    });

    it('should count specs with plans', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1'),
        createMockSpecFile('spec-2', 'Spec 2'),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'spec-1'),
      ]);
      mockContractService.listAll.resolves([]);

      const stats = await analysisService.getStats();

      expect(stats.specifications.withPlans).to.equal(1);
    });

    it('should count orphaned plans', async () => {
      mockSpecService.listAll.resolves([
        createMockSpecFile('spec-1', 'Spec 1'),
      ]);
      mockPlanService.listAll.resolves([
        createMockPlanFile('plan-1', 'Plan 1', 'spec-1'),
        createMockPlanFile('plan-2', 'Plan 2', 'non-existent'),
      ]);
      mockContractService.listAll.resolves([]);

      const stats = await analysisService.getStats();

      expect(stats.plans.orphaned).to.equal(1);
    });

    it('should count contracts by format', async () => {
      mockSpecService.listAll.resolves([]);
      mockPlanService.listAll.resolves([]);
      mockContractService.listAll.resolves([
        createMockContractFile('contract-1', 'API Contract', 'openapi'),
        createMockContractFile('contract-2', 'GraphQL Schema', 'graphql'),
        createMockContractFile('contract-3', 'Another API', 'openapi'),
      ]);

      const stats = await analysisService.getStats();

      expect(stats.contracts.total).to.equal(3);
      expect(stats.contracts.byFormat['openapi']).to.equal(2);
      expect(stats.contracts.byFormat['graphql']).to.equal(1);
    });
  });

  describe('validateSpec', () => {
    it('should return error for non-existent spec', async () => {
      mockSpecService.load.resolves(undefined);

      const issues = await analysisService.validateSpec('non-existent');

      expect(issues.length).to.equal(1);
      expect(issues[0].severity).to.equal('error');
      expect(issues[0].message).to.include('not found');
    });

    it('should return warning for short overview', async () => {
      mockSpecService.load.resolves({
        metadata: {
          id: 'spec-1',
          title: 'Test Spec',
          version: '0.1.0',
          status: SpecificationStatus.Draft,
          priority: SpecificationPriority.Medium,
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test',
          tags: [],
          relatedSpecs: [],
        },
        overview: 'Short',
        goals: [],
        nonGoals: [],
        userStories: [],
        technicalRequirements: [],
        acceptanceCriteria: [],
        dependencies: [],
        risks: [],
        openQuestions: [],
      });

      const issues = await analysisService.validateSpec('spec-1');

      const overviewIssue = issues.find(i => i.message.includes('Overview'));
      expect(overviewIssue).to.exist;
      expect(overviewIssue?.severity).to.equal('warning');
    });

    it('should return warning for missing goals', async () => {
      mockSpecService.load.resolves({
        metadata: {
          id: 'spec-1',
          title: 'Test Spec',
          version: '0.1.0',
          status: SpecificationStatus.Draft,
          priority: SpecificationPriority.Medium,
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test',
          tags: [],
          relatedSpecs: [],
        },
        overview: 'This is a comprehensive overview with enough text to pass validation.',
        goals: [],
        nonGoals: [],
        userStories: [],
        technicalRequirements: [],
        acceptanceCriteria: [],
        dependencies: [],
        risks: [],
        openQuestions: [],
      });

      const issues = await analysisService.validateSpec('spec-1');

      const goalsIssue = issues.find(i => i.message.includes('goals'));
      expect(goalsIssue).to.exist;
    });
  });

  describe('validatePlan', () => {
    it('should return error for non-existent plan', async () => {
      mockPlanService.load.resolves(undefined);

      const issues = await analysisService.validatePlan('non-existent');

      expect(issues.length).to.equal(1);
      expect(issues[0].severity).to.equal('error');
      expect(issues[0].message).to.include('not found');
    });

    it('should return error when referenced spec does not exist', async () => {
      mockPlanService.load.resolves({
        metadata: {
          id: 'plan-1',
          title: 'Test Plan',
          specificationId: 'non-existent-spec',
          version: '0.1.0',
          status: PlanStatus.Draft,
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test',
          tags: [],
        },
        overview: 'This is a comprehensive plan overview with enough text.',
        objectives: ['Objective 1'],
        scope: { included: [], excluded: [] },
        phases: [{ id: 'phase-1', name: 'Setup', description: '', order: 0, status: PhaseStatus.NotStarted, dependencies: [], deliverables: ['Setup complete'] }],
        technicalDecisions: [],
        risks: [],
        dependencies: [],
        assumptions: [],
        constraints: [],
      });
      mockSpecService.load.resolves(undefined);

      const issues = await analysisService.validatePlan('plan-1');

      const specIssue = issues.find(i => i.message.includes('Specification') || i.message.includes('specification'));
      expect(specIssue).to.exist;
      expect(specIssue?.severity).to.equal('error');
    });
  });

  describe('dispose', () => {
    it('should not throw', () => {
      expect(() => analysisService.dispose()).not.to.throw();
    });
  });
});

// Helper functions to create mock data

function createMockSpecFile(
  id: string,
  title: string,
  status: SpecificationStatus = SpecificationStatus.Draft,
  priority: SpecificationPriority = SpecificationPriority.Medium
): ISpecificationFile {
  return {
    path: `/workspace/specs/${id}.md`,
    name: `${id}.md`,
    metadata: {
      id,
      title,
      version: '0.1.0',
      status,
      priority,
      createdAt: new Date(),
      updatedAt: new Date(),
      author: 'Test',
      tags: [],
      relatedSpecs: [],
    },
  };
}

function createMockPlanFile(id: string, title: string, specificationId: string): IPlanFile {
  return {
    path: `/workspace/plans/${id}.md`,
    name: `${id}.md`,
    metadata: {
      id,
      title,
      specificationId,
      version: '0.1.0',
      status: PlanStatus.Draft,
      createdAt: new Date(),
      updatedAt: new Date(),
      author: 'Test',
      tags: [],
    },
  };
}

function createMockContractFile(
  id: string,
  title: string,
  format: ContractFormat
): IContractFile {
  return {
    path: `/workspace/contracts/${id}.yaml`,
    name: `${id}.yaml`,
    metadata: {
      id,
      title,
      version: '0.1.0',
      format,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
}
