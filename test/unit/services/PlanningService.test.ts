import { expect } from 'chai';
import * as sinon from 'sinon';
import { PlanningService } from '../../../src/services/PlanningService';
import { FileSystemService } from '../../../src/services/FileSystemService';
import { ConfigurationService } from '../../../src/services/ConfigurationService';
import { SpecificationService } from '../../../src/services/SpecificationService';
import { LoggingService } from '../../../src/services/LoggingService';
import {
  PlanStatus,
  PhaseStatus,
  createPlan,
} from '../../../src/models/Plan';
import { createSpecification } from '../../../src/models/Specification';

describe('PlanningService', () => {
  let planService: PlanningService;
  let mockFileSystem: sinon.SinonStubbedInstance<FileSystemService>;
  let mockConfig: sinon.SinonStubbedInstance<ConfigurationService>;
  let mockSpecService: sinon.SinonStubbedInstance<SpecificationService>;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;

  beforeEach(() => {
    mockFileSystem = sinon.createStubInstance(FileSystemService);
    mockConfig = sinon.createStubInstance(ConfigurationService);
    mockSpecService = sinon.createStubInstance(SpecificationService);
    mockLogger = sinon.createStubInstance(LoggingService);

    // Default config values
    mockConfig.get.withArgs('plansFolder').returns('plans');

    planService = new PlanningService(
      mockFileSystem as unknown as FileSystemService,
      mockConfig as unknown as ConfigurationService,
      mockSpecService as unknown as SpecificationService,
      mockLogger as unknown as LoggingService
    );
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('initialize', () => {
    it('should set plansFolder from configuration', () => {
      mockConfig.get.withArgs('plansFolder').returns('custom-plans');

      planService.initialize();

      expect(planService.getPlansFolder()).to.equal('custom-plans');
    });

    it('should use default folder when config is not set', () => {
      mockConfig.get.withArgs('plansFolder').returns(undefined);

      planService.initialize();

      expect(planService.getPlansFolder()).to.equal('plans');
    });
  });

  describe('getPlansFolder', () => {
    it('should return the plans folder name', () => {
      planService.initialize();

      expect(planService.getPlansFolder()).to.equal('plans');
    });
  });

  describe('getPlansFolderPath', () => {
    it('should return full path when workspace is available', () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');

      const result = planService.getPlansFolderPath();

      expect(result).to.equal('/workspace/plans');
    });

    it('should return undefined when no workspace is open', () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const result = planService.getPlansFolderPath();

      expect(result).to.be.undefined;
    });
  });

  describe('create', () => {
    it('should create a new plan linked to a specification', async () => {
      const spec = createSpecification({ title: 'Test Spec' });
      mockSpecService.load.resolves(spec);
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const options = {
        title: 'Test Implementation Plan',
        specificationId: spec.metadata.id,
        author: 'Test Author',
      };

      const plan = await planService.create(options);

      expect(plan.metadata.title).to.equal('Test Implementation Plan');
      expect(plan.metadata.specificationId).to.equal(spec.metadata.id);
      expect(plan.metadata.author).to.equal('Test Author');
      expect(plan.metadata.status).to.equal(PlanStatus.Draft);
    });

    it('should throw error when specification is not found', async () => {
      mockSpecService.load.resolves(undefined);

      const options = {
        title: 'Test Plan',
        specificationId: 'non-existent-spec',
      };

      try {
        await planService.create(options);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Specification not found');
      }
    });

    it('should copy goals from spec to plan objectives', async () => {
      const spec = createSpecification({
        title: 'Test Spec',
      });
      // Manually add goals to spec (not part of ICreateSpecificationOptions)
      spec.goals = ['Goal 1', 'Goal 2'];
      mockSpecService.load.resolves(spec);
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const plan = await planService.create({
        title: 'Test Plan',
        specificationId: spec.metadata.id,
      });

      expect(plan.objectives).to.deep.equal(['Goal 1', 'Goal 2']);
    });

    it('should use spec title in default plan title', async () => {
      const spec = createSpecification({ title: 'Authentication Feature' });
      mockSpecService.load.resolves(spec);
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const plan = await planService.create({
        specificationId: spec.metadata.id,
        title: '', // empty title
      });

      expect(plan.metadata.title).to.include('Authentication Feature');
    });
  });

  describe('save', () => {
    it('should throw when no workspace is open', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const plan = createPlan({
        title: 'Test Plan',
        specificationId: 'spec-123',
      });

      try {
        await planService.save(plan);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('No workspace');
      }
    });

    it('should create plans directory if it does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const plan = createPlan({
        title: 'Test Plan',
        specificationId: 'spec-123',
      });
      await planService.save(plan);

      expect(mockFileSystem.createDirectory.calledWith('/workspace/plans')).to.be.true;
    });

    it('should write plan file with markdown content', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const plan = createPlan({
        title: 'Test Implementation Plan',
        specificationId: 'spec-123',
      });
      await planService.save(plan);

      const [, content] = mockFileSystem.writeFile.firstCall.args;
      expect(content).to.include('---'); // Frontmatter
      expect(content).to.include('title: "Test Implementation Plan"');
      expect(content).to.include('## Overview');
    });

    it('should update cache after saving', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const plan = createPlan({
        title: 'Cached Plan',
        specificationId: 'spec-123',
      });
      await planService.save(plan);

      const cached = planService.getCached(plan.metadata.id);
      expect(cached).to.exist;
      expect(cached?.metadata.title).to.equal('Cached Plan');
    });

    it('should update timestamp when saving', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const plan = createPlan({
        title: 'Test Plan',
        specificationId: 'spec-123',
      });
      const originalUpdatedAt = plan.metadata.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));

      await planService.save(plan);

      expect(plan.metadata.updatedAt.getTime()).to.be.greaterThan(
        originalUpdatedAt.getTime()
      );
    });
  });

  describe('listAll', () => {
    it('should return empty array when no workspace', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const result = await planService.listAll();

      expect(result).to.be.an('array').that.is.empty;
    });

    it('should return empty array when plans folder does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const result = await planService.listAll();

      expect(result).to.be.an('array').that.is.empty;
    });

    it('should filter only markdown files', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(true);
      mockFileSystem.listAll.resolves([
        {
          path: '/workspace/plans/plan1.md',
          name: 'plan1.md',
          extension: '.md',
          isDirectory: false,
          size: 1024,
          modifiedTime: new Date(),
        },
        {
          path: '/workspace/plans/readme.txt',
          name: 'readme.txt',
          extension: '.txt',
          isDirectory: false,
          size: 512,
          modifiedTime: new Date(),
        },
        {
          path: '/workspace/plans/subfolder',
          name: 'subfolder',
          extension: '',
          isDirectory: true,
          size: 0,
          modifiedTime: new Date(),
        },
      ]);
      mockFileSystem.readFile.resolves(`---
id: "plan-test"
title: "Test Plan"
specificationId: "spec-123"
status: "draft"
author: "Test"
---
# Test Plan
`);

      const result = await planService.listAll();

      expect(result.length).to.equal(1);
      expect(result[0].name).to.equal('plan1.md');
    });
  });

  describe('listBySpec', () => {
    it('should return empty array when no plans exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const results = await planService.listBySpec('spec-123');

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('listByStatus', () => {
    it('should return empty array when no plans exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const results = await planService.listByStatus(PlanStatus.Draft);

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('getCached', () => {
    it('should return cached plan by ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const spec = createSpecification({ title: 'Test Spec' });
      mockSpecService.load.resolves(spec);

      const plan = await planService.create({
        title: 'Cached Test',
        specificationId: spec.metadata.id,
      });

      const cached = planService.getCached(plan.metadata.id);

      expect(cached).to.exist;
      expect(cached?.metadata.id).to.equal(plan.metadata.id);
    });

    it('should return undefined for unknown ID', () => {
      const result = planService.getCached('unknown-id');

      expect(result).to.be.undefined;
    });
  });

  describe('updateStatus', () => {
    it('should return false for unknown plan ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const result = await planService.updateStatus('unknown-id', PlanStatus.Ready);

      expect(result).to.be.false;
    });
  });

  describe('updatePhaseStatus', () => {
    it('should return false for unknown plan ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const result = await planService.updatePhaseStatus(
        'unknown-plan',
        'unknown-phase',
        PhaseStatus.InProgress
      );

      expect(result).to.be.false;
    });
  });

  describe('delete', () => {
    it('should throw when no workspace is open', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      try {
        await planService.delete('some-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).to.be.instanceOf(Error);
      }
    });

    it('should return false when plan does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const result = await planService.delete('unknown-id');

      expect(result).to.be.false;
    });

    it('should delete plan file and remove from cache', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(true);
      mockFileSystem.deleteFile.resolves();

      const result = await planService.delete('test-plan-id');

      expect(result).to.be.true;
      expect(mockFileSystem.deleteFile.called).to.be.true;
    });
  });

  describe('search', () => {
    it('should return empty array when no plans exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/plans');
      mockFileSystem.exists.resolves(false);

      const results = await planService.search('anything');

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('dispose', () => {
    it('should clear cached plans', () => {
      planService.dispose();

      // After dispose, cache should be empty
      expect(planService.getCached('any-id')).to.be.undefined;
    });
  });
});
