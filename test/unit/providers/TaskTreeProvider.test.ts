import { expect } from 'chai';
import * as sinon from 'sinon';
import {
  TaskTreeProvider,
  TaskTreeItem,
  TaskTreeItemType,
  TaskGrouping,
} from '../../../src/providers/TaskTreeProvider';
import { TaskService } from '../../../src/services/TaskService';
import { LoggingService } from '../../../src/services/LoggingService';
import { TaskStatus, TaskPriority, TaskType, ITaskFile, ITaskMetadata } from '../../../src/models/Task';

describe('TaskTreeProvider', () => {
  let taskTreeProvider: TaskTreeProvider;
  let mockTaskService: sinon.SinonStubbedInstance<TaskService>;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;

  beforeEach(() => {
    mockTaskService = sinon.createStubInstance(TaskService);
    mockLogger = sinon.createStubInstance(LoggingService);

    taskTreeProvider = new TaskTreeProvider(
      mockTaskService as unknown as TaskService,
      mockLogger as unknown as LoggingService
    );
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('TaskTreeItem', () => {
    describe('Category items', () => {
      it('should create a category tree item', () => {
        const item = new TaskTreeItem(TaskTreeItemType.Category, undefined, 'To Do', []);

        expect(item.type).to.equal(TaskTreeItemType.Category);
        expect(item.categoryName).to.equal('To Do');
        expect(item.label).to.equal('To Do');
      });

      it('should have folder icon for categories', () => {
        const item = new TaskTreeItem(TaskTreeItemType.Category, undefined, 'In Progress', []);

        expect(item.iconPath).to.exist;
      });

      it('should show child count in description', () => {
        const children = [
          new TaskTreeItem(TaskTreeItemType.Task, createMockTaskFile('task-1', 'Task 1')),
          new TaskTreeItem(TaskTreeItemType.Task, createMockTaskFile('task-2', 'Task 2')),
        ];
        const item = new TaskTreeItem(TaskTreeItemType.Category, undefined, 'To Do', children);

        expect(item.description).to.equal('(2)');
      });
    });

    describe('Task items', () => {
      it('should create a task tree item', () => {
        const taskFile = createMockTaskFile('task-test', 'Test Task');
        const item = new TaskTreeItem(TaskTreeItemType.Task, taskFile);

        expect(item.type).to.equal(TaskTreeItemType.Task);
        expect(item.taskFile).to.equal(taskFile);
        expect(item.label).to.equal('Test Task');
      });

      it('should have a command to open the task file', () => {
        const taskFile = createMockTaskFile('task-test', 'Test Task');
        const item = new TaskTreeItem(TaskTreeItemType.Task, taskFile);

        expect(item.command).to.exist;
        expect(item.command?.command).to.equal('vscode.open');
      });

      it('should show priority indicator for critical priority', () => {
        const taskFile = createMockTaskFile('task-critical', 'Critical Task', TaskStatus.Todo, TaskPriority.Critical);
        const item = new TaskTreeItem(TaskTreeItemType.Task, taskFile);

        expect(item.description).to.include('🔥');
      });

      it('should show priority indicator for high priority', () => {
        const taskFile = createMockTaskFile('task-high', 'High Task', TaskStatus.Todo, TaskPriority.High);
        const item = new TaskTreeItem(TaskTreeItemType.Task, taskFile);

        expect(item.description).to.include('⬆️');
      });

      it('should not show indicator for medium priority', () => {
        const taskFile = createMockTaskFile('task-medium', 'Medium Task', TaskStatus.Todo, TaskPriority.Medium);
        const item = new TaskTreeItem(TaskTreeItemType.Task, taskFile);

        expect(item.description).to.not.include('🔥');
        expect(item.description).to.not.include('⬆️');
        expect(item.description).to.not.include('⬇️');
      });
    });

    describe('NoTasks items', () => {
      it('should create a no-tasks placeholder item', () => {
        const item = new TaskTreeItem(TaskTreeItemType.NoTasks);

        expect(item.type).to.equal(TaskTreeItemType.NoTasks);
        expect(item.label).to.equal('No tasks found');
        expect(item.description).to.equal('Generate tasks from a plan');
      });

      it('should have command to generate tasks', () => {
        const item = new TaskTreeItem(TaskTreeItemType.NoTasks);

        expect(item.command).to.exist;
        expect(item.command?.command).to.equal('specaiflow.generateTasks');
      });
    });
  });

  describe('TaskTreeItemType', () => {
    it('should define all tree item types', () => {
      expect(TaskTreeItemType.Category).to.equal('category');
      expect(TaskTreeItemType.Task).to.equal('task');
      expect(TaskTreeItemType.NoTasks).to.equal('no-tasks');
    });
  });

  describe('TaskGrouping', () => {
    it('should define all grouping options', () => {
      expect(TaskGrouping.Status).to.equal('status');
      expect(TaskGrouping.Priority).to.equal('priority');
      expect(TaskGrouping.Type).to.equal('type');
      expect(TaskGrouping.Plan).to.equal('plan');
      expect(TaskGrouping.None).to.equal('none');
    });
  });

  describe('getChildren', () => {
    it('should return NoTasks item when no tasks exist', async () => {
      mockTaskService.listAll.resolves([]);

      const children = await taskTreeProvider.getChildren();

      expect(children.length).to.equal(1);
      expect(children[0].type).to.equal(TaskTreeItemType.NoTasks);
    });

    it('should return grouped tasks by status by default', async () => {
      mockTaskService.listAll.resolves([
        createMockTaskFile('task-1', 'Task 1', TaskStatus.Todo),
        createMockTaskFile('task-2', 'Task 2', TaskStatus.InProgress),
        createMockTaskFile('task-3', 'Task 3', TaskStatus.Todo),
      ]);

      const children = await taskTreeProvider.getChildren();

      // Should have category items
      expect(children.length).to.be.greaterThan(0);
      expect(children[0].type).to.equal(TaskTreeItemType.Category);
    });

    it('should return children of category', async () => {
      const taskFile = createMockTaskFile('task-1', 'Task 1');
      const childItem = new TaskTreeItem(TaskTreeItemType.Task, taskFile);
      const categoryItem = new TaskTreeItem(
        TaskTreeItemType.Category,
        undefined,
        'To Do',
        [childItem]
      );

      const children = await taskTreeProvider.getChildren(categoryItem);

      expect(children.length).to.equal(1);
      expect(children[0].type).to.equal(TaskTreeItemType.Task);
    });
  });

  describe('setGrouping', () => {
    it('should change grouping mode', () => {
      taskTreeProvider.setGrouping(TaskGrouping.Priority);

      expect(taskTreeProvider.getGrouping()).to.equal(TaskGrouping.Priority);
    });
  });

  describe('getGrouping', () => {
    it('should return status grouping by default', () => {
      expect(taskTreeProvider.getGrouping()).to.equal(TaskGrouping.Status);
    });
  });

  describe('refresh', () => {
    it('should refresh task list', async () => {
      mockTaskService.listAll.resolves([]);

      await taskTreeProvider.refresh();

      expect(mockTaskService.listAll.called).to.be.true;
    });
  });

  describe('dispose', () => {
    it('should not throw', () => {
      expect(() => taskTreeProvider.dispose()).not.to.throw();
    });
  });
});

// Helper function to create mock task files
function createMockTaskFile(
  id: string,
  title: string,
  status: TaskStatus = TaskStatus.Todo,
  priority: TaskPriority = TaskPriority.Medium,
  type: TaskType = TaskType.Feature
): ITaskFile {
  const metadata: ITaskMetadata = {
    id,
    title,
    version: '0.1.0',
    status,
    priority,
    type,
    createdAt: new Date(),
    updatedAt: new Date(),
    author: 'Test',
    tags: [],
  };

  return {
    path: `/workspace/tasks/${id}.md`,
    name: `${id}.md`,
    metadata,
  };
}
