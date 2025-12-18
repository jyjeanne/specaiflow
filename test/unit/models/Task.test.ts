import { expect } from 'chai';
import {
  TaskStatus,
  TaskPriority,
  TaskType,
  createTask,
  createChecklistItem,
  createChecklistFromCriteria,
  taskToMarkdown,
  getTaskStatusIcon,
  getTaskStatusEmoji,
  getTaskPriorityIcon,
  getTaskPriorityEmoji,
  getTaskTypeIcon,
  calculateTaskProgress,
  isTaskComplete,
  TaskSchema,
} from '../../../src/models/Task';

describe('Task Model', () => {
  describe('Enums', () => {
    it('should define TaskStatus values', () => {
      expect(TaskStatus.Todo).to.equal('todo');
      expect(TaskStatus.InProgress).to.equal('in-progress');
      expect(TaskStatus.Review).to.equal('review');
      expect(TaskStatus.Done).to.equal('done');
      expect(TaskStatus.Blocked).to.equal('blocked');
      expect(TaskStatus.Cancelled).to.equal('cancelled');
    });

    it('should define TaskPriority values', () => {
      expect(TaskPriority.Critical).to.equal('critical');
      expect(TaskPriority.High).to.equal('high');
      expect(TaskPriority.Medium).to.equal('medium');
      expect(TaskPriority.Low).to.equal('low');
    });

    it('should define TaskType values', () => {
      expect(TaskType.Feature).to.equal('feature');
      expect(TaskType.Bug).to.equal('bug');
      expect(TaskType.Refactor).to.equal('refactor');
      expect(TaskType.Test).to.equal('test');
      expect(TaskType.Documentation).to.equal('documentation');
      expect(TaskType.Research).to.equal('research');
      expect(TaskType.Setup).to.equal('setup');
    });
  });

  describe('createTask', () => {
    it('should create a task with required options', () => {
      const task = createTask({ title: 'Test Task' });

      expect(task.metadata.title).to.equal('Test Task');
      expect(task.metadata.id).to.match(/^task-test-task-/);
      expect(task.metadata.status).to.equal(TaskStatus.Todo);
      expect(task.metadata.priority).to.equal(TaskPriority.Medium);
      expect(task.metadata.type).to.equal(TaskType.Feature);
    });

    it('should create a task with all options', () => {
      const task = createTask({
        title: 'Full Task',
        specificationId: 'spec-123',
        planId: 'plan-456',
        phaseId: 'phase-1',
        description: 'Task description',
        type: TaskType.Bug,
        priority: TaskPriority.High,
        author: 'Test Author',
        assignee: 'Developer',
        tags: ['bug', 'urgent'],
        estimatedHours: 4,
        acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
      });

      expect(task.metadata.title).to.equal('Full Task');
      expect(task.metadata.specificationId).to.equal('spec-123');
      expect(task.metadata.planId).to.equal('plan-456');
      expect(task.metadata.phaseId).to.equal('phase-1');
      expect(task.metadata.type).to.equal(TaskType.Bug);
      expect(task.metadata.priority).to.equal(TaskPriority.High);
      expect(task.metadata.author).to.equal('Test Author');
      expect(task.metadata.assignee).to.equal('Developer');
      expect(task.metadata.tags).to.deep.equal(['bug', 'urgent']);
      expect(task.metadata.estimatedHours).to.equal(4);
      expect(task.description).to.equal('Task description');
      expect(task.acceptanceCriteria).to.deep.equal(['Criterion 1', 'Criterion 2']);
    });

    it('should have timestamps', () => {
      const before = new Date();
      const task = createTask({ title: 'Timestamp Task' });
      const after = new Date();

      expect(task.metadata.createdAt.getTime()).to.be.at.least(before.getTime());
      expect(task.metadata.createdAt.getTime()).to.be.at.most(after.getTime());
      expect(task.metadata.updatedAt.getTime()).to.be.at.least(before.getTime());
    });

    it('should initialize empty arrays', () => {
      const task = createTask({ title: 'Empty Arrays Task' });

      expect(task.checklist).to.be.an('array').that.is.empty;
      expect(task.dependencies).to.be.an('array').that.is.empty;
      expect(task.blockedBy).to.be.an('array').that.is.empty;
    });
  });

  describe('createChecklistItem', () => {
    it('should create a checklist item', () => {
      const item = createChecklistItem('Do something');

      expect(item.text).to.equal('Do something');
      expect(item.id).to.match(/^check-/);
      expect(item.completed).to.be.false;
      expect(item.completedAt).to.be.undefined;
    });
  });

  describe('createChecklistFromCriteria', () => {
    it('should create checklist items from criteria', () => {
      const criteria = ['First criterion', 'Second criterion', 'Third criterion'];
      const checklist = createChecklistFromCriteria(criteria);

      expect(checklist).to.have.length(3);
      expect(checklist[0].text).to.equal('First criterion');
      expect(checklist[1].text).to.equal('Second criterion');
      expect(checklist[2].text).to.equal('Third criterion');
      checklist.forEach(item => {
        expect(item.completed).to.be.false;
      });
    });
  });

  describe('Zod Schemas', () => {
    describe('TaskSchema', () => {
      it('should validate a full task', () => {
        const task = createTask({
          title: 'Valid Task',
          description: 'This is a valid task description with enough text.',
        });
        task.description = 'This is a valid task description with enough text.';

        const result = TaskSchema.safeParse(task);
        expect(result.success).to.be.true;
      });

      it('should reject a task with short description', () => {
        const task = createTask({ title: 'Short Desc' });
        task.description = 'Short';

        const result = TaskSchema.safeParse(task);
        expect(result.success).to.be.false;
      });
    });
  });

  describe('taskToMarkdown', () => {
    it('should generate markdown with frontmatter', () => {
      const task = createTask({ title: 'Markdown Task' });
      const markdown = taskToMarkdown(task);

      expect(markdown).to.include('---');
      expect(markdown).to.include('id: "');
      expect(markdown).to.include('title: "Markdown Task"');
      expect(markdown).to.include('status: "todo"');
    });

    it('should include all sections', () => {
      const task = createTask({ title: 'Sections Task' });
      const markdown = taskToMarkdown(task);

      expect(markdown).to.include('## Description');
      expect(markdown).to.include('## Acceptance Criteria');
      expect(markdown).to.include('## Implementation Checklist');
      expect(markdown).to.include('## Notes');
    });

    it('should include checklist items with checkboxes', () => {
      const task = createTask({ title: 'Checklist Task' });
      task.checklist = [
        { id: 'check-1', text: 'First item', completed: false },
        { id: 'check-2', text: 'Second item', completed: true },
      ];
      const markdown = taskToMarkdown(task);

      expect(markdown).to.include('- [ ] First item');
      expect(markdown).to.include('- [x] Second item');
    });
  });

  describe('Icon helpers', () => {
    describe('getTaskStatusIcon', () => {
      it('should return correct icons for each status', () => {
        expect(getTaskStatusIcon(TaskStatus.Todo)).to.equal('circle-outline');
        expect(getTaskStatusIcon(TaskStatus.InProgress)).to.equal('sync~spin');
        expect(getTaskStatusIcon(TaskStatus.Review)).to.equal('eye');
        expect(getTaskStatusIcon(TaskStatus.Done)).to.equal('pass-filled');
        expect(getTaskStatusIcon(TaskStatus.Blocked)).to.equal('error');
        expect(getTaskStatusIcon(TaskStatus.Cancelled)).to.equal('circle-slash');
      });
    });

    describe('getTaskStatusEmoji', () => {
      it('should return correct emojis for each status', () => {
        expect(getTaskStatusEmoji(TaskStatus.Todo)).to.equal('⚪');
        expect(getTaskStatusEmoji(TaskStatus.InProgress)).to.equal('🔵');
        expect(getTaskStatusEmoji(TaskStatus.Done)).to.equal('✅');
        expect(getTaskStatusEmoji(TaskStatus.Blocked)).to.equal('🔴');
      });
    });

    describe('getTaskPriorityIcon', () => {
      it('should return correct icons for each priority', () => {
        expect(getTaskPriorityIcon(TaskPriority.Critical)).to.equal('flame');
        expect(getTaskPriorityIcon(TaskPriority.High)).to.equal('arrow-up');
        expect(getTaskPriorityIcon(TaskPriority.Medium)).to.equal('dash');
        expect(getTaskPriorityIcon(TaskPriority.Low)).to.equal('arrow-down');
      });
    });

    describe('getTaskPriorityEmoji', () => {
      it('should return correct emojis for each priority', () => {
        expect(getTaskPriorityEmoji(TaskPriority.Critical)).to.equal('🔥');
        expect(getTaskPriorityEmoji(TaskPriority.High)).to.equal('⬆️');
        expect(getTaskPriorityEmoji(TaskPriority.Medium)).to.equal('➡️');
        expect(getTaskPriorityEmoji(TaskPriority.Low)).to.equal('⬇️');
      });
    });

    describe('getTaskTypeIcon', () => {
      it('should return correct icons for each type', () => {
        expect(getTaskTypeIcon(TaskType.Feature)).to.equal('lightbulb');
        expect(getTaskTypeIcon(TaskType.Bug)).to.equal('bug');
        expect(getTaskTypeIcon(TaskType.Refactor)).to.equal('tools');
        expect(getTaskTypeIcon(TaskType.Test)).to.equal('beaker');
        expect(getTaskTypeIcon(TaskType.Documentation)).to.equal('book');
        expect(getTaskTypeIcon(TaskType.Research)).to.equal('search');
        expect(getTaskTypeIcon(TaskType.Setup)).to.equal('gear');
      });
    });
  });

  describe('Progress helpers', () => {
    describe('calculateTaskProgress', () => {
      it('should return 0 for task with no checklist and not done', () => {
        const task = createTask({ title: 'No Checklist' });
        expect(calculateTaskProgress(task)).to.equal(0);
      });

      it('should return 100 for done task with no checklist', () => {
        const task = createTask({ title: 'Done Task' });
        task.metadata.status = TaskStatus.Done;
        expect(calculateTaskProgress(task)).to.equal(100);
      });

      it('should calculate progress based on checklist', () => {
        const task = createTask({ title: 'Checklist Task' });
        task.checklist = [
          { id: 'check-1', text: 'Item 1', completed: true },
          { id: 'check-2', text: 'Item 2', completed: true },
          { id: 'check-3', text: 'Item 3', completed: false },
          { id: 'check-4', text: 'Item 4', completed: false },
        ];
        expect(calculateTaskProgress(task)).to.equal(50);
      });

      it('should return 100 for fully completed checklist', () => {
        const task = createTask({ title: 'All Done' });
        task.checklist = [
          { id: 'check-1', text: 'Item 1', completed: true },
          { id: 'check-2', text: 'Item 2', completed: true },
        ];
        expect(calculateTaskProgress(task)).to.equal(100);
      });
    });

    describe('isTaskComplete', () => {
      it('should return true for done status', () => {
        const task = createTask({ title: 'Done' });
        task.metadata.status = TaskStatus.Done;
        expect(isTaskComplete(task)).to.be.true;
      });

      it('should return false for non-done status without checklist', () => {
        const task = createTask({ title: 'Not Done' });
        expect(isTaskComplete(task)).to.be.false;
      });

      it('should return true when all checklist items completed', () => {
        const task = createTask({ title: 'Checklist Complete' });
        task.checklist = [
          { id: 'check-1', text: 'Item 1', completed: true },
          { id: 'check-2', text: 'Item 2', completed: true },
        ];
        expect(isTaskComplete(task)).to.be.true;
      });

      it('should return false when some checklist items incomplete', () => {
        const task = createTask({ title: 'Checklist Incomplete' });
        task.checklist = [
          { id: 'check-1', text: 'Item 1', completed: true },
          { id: 'check-2', text: 'Item 2', completed: false },
        ];
        expect(isTaskComplete(task)).to.be.false;
      });
    });
  });
});
