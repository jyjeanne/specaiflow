import { expect } from 'chai';
import * as sinon from 'sinon';
import { TaskService } from '../../../src/services/TaskService';
import { FileSystemService } from '../../../src/services/FileSystemService';
import { ConfigurationService } from '../../../src/services/ConfigurationService';
import { PlanningService } from '../../../src/services/PlanningService';
import { LoggingService } from '../../../src/services/LoggingService';
import { TaskStatus, TaskPriority, TaskType, createTask } from '../../../src/models/Task';
import { PhaseStatus, createPlan } from '../../../src/models/Plan';

describe('TaskService', () => {
  let taskService: TaskService;
  let mockFileSystem: sinon.SinonStubbedInstance<FileSystemService>;
  let mockConfig: sinon.SinonStubbedInstance<ConfigurationService>;
  let mockPlanService: sinon.SinonStubbedInstance<PlanningService>;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;

  beforeEach(() => {
    mockFileSystem = sinon.createStubInstance(FileSystemService);
    mockConfig = sinon.createStubInstance(ConfigurationService);
    mockPlanService = sinon.createStubInstance(PlanningService);
    mockLogger = sinon.createStubInstance(LoggingService);

    // Default config values
    mockConfig.get.withArgs('tasksFolder').returns('tasks');

    taskService = new TaskService(
      mockFileSystem as unknown as FileSystemService,
      mockConfig as unknown as ConfigurationService,
      mockPlanService as unknown as PlanningService,
      mockLogger as unknown as LoggingService
    );
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('initialize', () => {
    it('should set tasksFolder from configuration', () => {
      mockConfig.get.withArgs('tasksFolder').returns('custom-tasks');

      taskService.initialize();

      expect(taskService.getTasksFolder()).to.equal('custom-tasks');
    });

    it('should use default folder when config is not set', () => {
      mockConfig.get.withArgs('tasksFolder').returns(undefined);

      taskService.initialize();

      expect(taskService.getTasksFolder()).to.equal('tasks');
    });
  });

  describe('getTasksFolder', () => {
    it('should return the tasks folder name', () => {
      taskService.initialize();

      expect(taskService.getTasksFolder()).to.equal('tasks');
    });
  });

  describe('getTasksFolderPath', () => {
    it('should return full path when workspace is available', () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');

      const result = taskService.getTasksFolderPath();

      expect(result).to.equal('/workspace/tasks');
    });

    it('should return undefined when no workspace is open', () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const result = taskService.getTasksFolderPath();

      expect(result).to.be.undefined;
    });
  });

  describe('create', () => {
    it('should create a new task', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const task = await taskService.create({
        title: 'Test Task',
        description: 'Test description',
        type: TaskType.Feature,
        priority: TaskPriority.High,
      });

      expect(task.metadata.title).to.equal('Test Task');
      expect(task.metadata.type).to.equal(TaskType.Feature);
      expect(task.metadata.priority).to.equal(TaskPriority.High);
      expect(task.metadata.status).to.equal(TaskStatus.Todo);
    });

    it('should save the task to disk', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      await taskService.create({ title: 'Save Task' });

      expect(mockFileSystem.writeFile.called).to.be.true;
    });
  });

  describe('generateFromPlan', () => {
    it('should throw error when plan is not found', async () => {
      mockPlanService.load.resolves(undefined);

      try {
        await taskService.generateFromPlan({ planId: 'non-existent' });
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Plan not found');
      }
    });

    it('should generate tasks from plan phases', async () => {
      const plan = createPlan({
        title: 'Test Plan',
        specificationId: 'spec-123',
      });
      plan.phases = [
        {
          id: 'phase-1',
          name: 'Setup',
          description: 'Initial setup',
          order: 0,
          status: PhaseStatus.NotStarted,
          dependencies: [],
          deliverables: ['Environment ready', 'Config complete'],
          estimatedHours: 8,
        },
        {
          id: 'phase-2',
          name: 'Implementation',
          description: 'Core implementation',
          order: 1,
          status: PhaseStatus.NotStarted,
          dependencies: ['phase-1'],
          deliverables: ['Feature complete'],
          estimatedHours: 16,
        },
      ];

      mockPlanService.load.resolves(plan);
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const tasks = await taskService.generateFromPlan({
        planId: plan.metadata.id,
        defaultPriority: TaskPriority.High,
      });

      expect(tasks.length).to.equal(2);
      expect(tasks[0].metadata.title).to.include('Phase 1');
      expect(tasks[0].metadata.title).to.include('Setup');
      expect(tasks[0].metadata.priority).to.equal(TaskPriority.High);
      expect(tasks[1].metadata.title).to.include('Phase 2');
    });

    it('should create single task when plan has no phases', async () => {
      const plan = createPlan({
        title: 'Simple Plan',
        specificationId: 'spec-123',
      });
      plan.phases = [];
      plan.overview = 'Plan overview';
      plan.objectives = ['Objective 1', 'Objective 2'];

      mockPlanService.load.resolves(plan);
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const tasks = await taskService.generateFromPlan({
        planId: plan.metadata.id,
      });

      expect(tasks.length).to.equal(1);
      expect(tasks[0].metadata.title).to.include('Implement');
      expect(tasks[0].acceptanceCriteria).to.deep.equal(['Objective 1', 'Objective 2']);
    });
  });

  describe('save', () => {
    it('should throw when no workspace is open', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const task = createTask({ title: 'No Workspace Task' });

      try {
        await taskService.save(task);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('No workspace');
      }
    });

    it('should create tasks directory if it does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const task = createTask({ title: 'Test Task' });
      await taskService.save(task);

      expect(mockFileSystem.createDirectory.calledWith('/workspace/tasks')).to.be.true;
    });

    it('should write task file with markdown content', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const task = createTask({ title: 'Markdown Task' });
      await taskService.save(task);

      const [, content] = mockFileSystem.writeFile.firstCall.args;
      expect(content).to.include('---');
      expect(content).to.include('title: "Markdown Task"');
      expect(content).to.include('## Description');
    });

    it('should update cache after saving', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const task = createTask({ title: 'Cached Task' });
      await taskService.save(task);

      const cached = taskService.getCached(task.metadata.id);
      expect(cached).to.exist;
      expect(cached?.metadata.title).to.equal('Cached Task');
    });
  });

  describe('listAll', () => {
    it('should return empty array when no workspace', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const result = await taskService.listAll();

      expect(result).to.be.an('array').that.is.empty;
    });

    it('should return empty array when tasks folder does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const result = await taskService.listAll();

      expect(result).to.be.an('array').that.is.empty;
    });

    it('should filter only markdown files', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(true);
      mockFileSystem.listAll.resolves([
        {
          path: '/workspace/tasks/task1.md',
          name: 'task1.md',
          extension: '.md',
          isDirectory: false,
          size: 1024,
          modifiedTime: new Date(),
        },
        {
          path: '/workspace/tasks/readme.txt',
          name: 'readme.txt',
          extension: '.txt',
          isDirectory: false,
          size: 512,
          modifiedTime: new Date(),
        },
      ]);
      mockFileSystem.readFile.resolves(`---
id: "task-test"
title: "Test Task"
status: "todo"
priority: "medium"
type: "feature"
author: "Test"
---
# Test Task
`);

      const result = await taskService.listAll();

      expect(result.length).to.equal(1);
      expect(result[0].name).to.equal('task1.md');
    });
  });

  describe('listByStatus', () => {
    it('should return empty array when no tasks exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const results = await taskService.listByStatus(TaskStatus.Todo);

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('listByPriority', () => {
    it('should return empty array when no tasks exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const results = await taskService.listByPriority(TaskPriority.High);

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('getCached', () => {
    it('should return cached task by ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const task = await taskService.create({ title: 'Cached Test' });
      const cached = taskService.getCached(task.metadata.id);

      expect(cached).to.exist;
      expect(cached?.metadata.id).to.equal(task.metadata.id);
    });

    it('should return undefined for unknown ID', () => {
      const result = taskService.getCached('unknown-id');

      expect(result).to.be.undefined;
    });
  });

  describe('updateStatus', () => {
    it('should return false for unknown task ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const result = await taskService.updateStatus('unknown-id', TaskStatus.Done);

      expect(result).to.be.false;
    });
  });

  describe('updateChecklistItem', () => {
    it('should return false for unknown task ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const result = await taskService.updateChecklistItem('unknown-task', 'check-1', true);

      expect(result).to.be.false;
    });
  });

  describe('delete', () => {
    it('should throw when no workspace is open', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      try {
        await taskService.delete('some-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).to.be.instanceOf(Error);
      }
    });

    it('should return false when task does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const result = await taskService.delete('unknown-id');

      expect(result).to.be.false;
    });

    it('should delete task file and remove from cache', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(true);
      mockFileSystem.deleteFile.resolves();

      const result = await taskService.delete('test-task-id');

      expect(result).to.be.true;
      expect(mockFileSystem.deleteFile.called).to.be.true;
    });
  });

  describe('search', () => {
    it('should return empty array when no tasks exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const results = await taskService.search('anything');

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('getStats', () => {
    it('should return stats with zero counts when no tasks', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/tasks');
      mockFileSystem.exists.resolves(false);

      const stats = await taskService.getStats();

      expect(stats.total).to.equal(0);
      expect(stats.completed).to.equal(0);
      expect(stats.inProgress).to.equal(0);
      expect(stats.blocked).to.equal(0);
    });
  });

  describe('dispose', () => {
    it('should clear cached tasks', () => {
      taskService.dispose();

      expect(taskService.getCached('any-id')).to.be.undefined;
    });
  });
});
