import { expect } from 'chai';
import {
  SpecificationStatus,
  SpecificationPriority,
  SpecificationSchema,
  UserStorySchema,
  createSpecification,
  createUserStory,
  createTechnicalRequirement,
  createAcceptanceCriterion,
  specificationToMarkdown,
  getStatusIcon,
  getPriorityIcon,
} from '../../../src/models/Specification';

describe('Specification Model', () => {
  describe('Enums', () => {
    it('should define SpecificationStatus values', () => {
      expect(SpecificationStatus.Draft).to.equal('draft');
      expect(SpecificationStatus.InReview).to.equal('in-review');
      expect(SpecificationStatus.Approved).to.equal('approved');
      expect(SpecificationStatus.Implemented).to.equal('implemented');
      expect(SpecificationStatus.Deprecated).to.equal('deprecated');
    });

    it('should define SpecificationPriority values', () => {
      expect(SpecificationPriority.Critical).to.equal('critical');
      expect(SpecificationPriority.High).to.equal('high');
      expect(SpecificationPriority.Medium).to.equal('medium');
      expect(SpecificationPriority.Low).to.equal('low');
    });
  });

  describe('createSpecification', () => {
    it('should create a specification with required options', () => {
      const spec = createSpecification({ title: 'Test Feature' });

      expect(spec.metadata.title).to.equal('Test Feature');
      expect(spec.metadata.status).to.equal(SpecificationStatus.Draft);
      expect(spec.metadata.priority).to.equal(SpecificationPriority.Medium);
      expect(spec.metadata.version).to.equal('0.1.0');
      expect(spec.metadata.id).to.match(/^spec-test-feature-/);
    });

    it('should create a specification with all options', () => {
      const spec = createSpecification({
        title: 'Full Feature',
        author: 'Test Author',
        priority: SpecificationPriority.High,
        tags: ['api', 'auth'],
        overview: 'A test overview',
      });

      expect(spec.metadata.title).to.equal('Full Feature');
      expect(spec.metadata.author).to.equal('Test Author');
      expect(spec.metadata.priority).to.equal(SpecificationPriority.High);
      expect(spec.metadata.tags).to.deep.equal(['api', 'auth']);
      expect(spec.overview).to.equal('A test overview');
    });

    it('should have timestamps', () => {
      const before = new Date();
      const spec = createSpecification({ title: 'Time Test' });
      const after = new Date();

      expect(spec.metadata.createdAt.getTime()).to.be.at.least(before.getTime());
      expect(spec.metadata.createdAt.getTime()).to.be.at.most(after.getTime());
      expect(spec.metadata.updatedAt.getTime()).to.be.at.least(before.getTime());
    });

    it('should initialize empty arrays', () => {
      const spec = createSpecification({ title: 'Empty Test' });

      expect(spec.goals).to.be.an('array').that.is.empty;
      expect(spec.nonGoals).to.be.an('array').that.is.empty;
      expect(spec.userStories).to.be.an('array').that.is.empty;
      expect(spec.technicalRequirements).to.be.an('array').that.is.empty;
      expect(spec.acceptanceCriteria).to.be.an('array').that.is.empty;
      expect(spec.dependencies).to.be.an('array').that.is.empty;
      expect(spec.risks).to.be.an('array').that.is.empty;
      expect(spec.openQuestions).to.be.an('array').that.is.empty;
    });
  });

  describe('createUserStory', () => {
    it('should create a user story with default priority', () => {
      const story = createUserStory(
        'developer',
        'create specifications',
        'I can document features'
      );

      expect(story.asA).to.equal('developer');
      expect(story.iWant).to.equal('create specifications');
      expect(story.soThat).to.equal('I can document features');
      expect(story.priority).to.equal(SpecificationPriority.Medium);
      expect(story.id).to.match(/^US-/);
      expect(story.acceptanceCriteria).to.be.an('array').that.is.empty;
    });

    it('should create a user story with custom priority', () => {
      const story = createUserStory(
        'admin',
        'manage users',
        'I can control access',
        SpecificationPriority.Critical
      );

      expect(story.priority).to.equal(SpecificationPriority.Critical);
    });
  });

  describe('createTechnicalRequirement', () => {
    it('should create a technical requirement with defaults', () => {
      const req = createTechnicalRequirement('Must support OAuth 2.0');

      expect(req.description).to.equal('Must support OAuth 2.0');
      expect(req.category).to.equal('functional');
      expect(req.priority).to.equal(SpecificationPriority.Medium);
      expect(req.id).to.match(/^TR-/);
    });

    it('should create a non-functional requirement', () => {
      const req = createTechnicalRequirement(
        'Response time < 100ms',
        'non-functional',
        SpecificationPriority.High
      );

      expect(req.category).to.equal('non-functional');
      expect(req.priority).to.equal(SpecificationPriority.High);
    });

    it('should create a constraint requirement', () => {
      const req = createTechnicalRequirement(
        'Must use existing database',
        'constraint'
      );

      expect(req.category).to.equal('constraint');
    });
  });

  describe('createAcceptanceCriterion', () => {
    it('should create an acceptance criterion', () => {
      const ac = createAcceptanceCriterion('User can log in with email');

      expect(ac.description).to.equal('User can log in with email');
      expect(ac.completed).to.be.false;
      expect(ac.id).to.match(/^AC-/);
    });
  });

  describe('Zod Schemas', () => {
    describe('UserStorySchema', () => {
      it('should validate a valid user story', () => {
        const story = {
          id: 'US-001',
          asA: 'user',
          iWant: 'to login',
          soThat: 'I can access my account',
          acceptanceCriteria: ['Can enter email', 'Can enter password'],
          priority: SpecificationPriority.High,
        };

        const result = UserStorySchema.safeParse(story);
        expect(result.success).to.be.true;
      });

      it('should reject a user story without acceptance criteria', () => {
        const story = {
          id: 'US-001',
          asA: 'user',
          iWant: 'to login',
          soThat: 'I can access my account',
          acceptanceCriteria: [],
          priority: SpecificationPriority.High,
        };

        const result = UserStorySchema.safeParse(story);
        expect(result.success).to.be.false;
      });
    });

    describe('SpecificationSchema', () => {
      it('should validate a full specification', () => {
        const spec = {
          metadata: {
            id: 'spec-test-123',
            title: 'Test Spec',
            version: '1.0.0',
            status: SpecificationStatus.Draft,
            priority: SpecificationPriority.Medium,
            createdAt: new Date(),
            updatedAt: new Date(),
            author: 'Test',
            tags: [],
            relatedSpecs: [],
          },
          overview: 'This is a test overview.',
          goals: ['Goal 1'],
          nonGoals: [],
          userStories: [
            {
              id: 'US-001',
              asA: 'user',
              iWant: 'feature',
              soThat: 'benefit',
              acceptanceCriteria: ['AC1'],
              priority: SpecificationPriority.Medium,
            },
          ],
          technicalRequirements: [],
          acceptanceCriteria: [],
          dependencies: [],
          risks: [],
          openQuestions: [],
        };

        const result = SpecificationSchema.safeParse(spec);
        expect(result.success).to.be.true;
      });

      it('should reject a spec with short overview', () => {
        const spec = {
          metadata: {
            id: 'spec-test-123',
            title: 'Test Spec',
            version: '1.0.0',
            status: SpecificationStatus.Draft,
            priority: SpecificationPriority.Medium,
            createdAt: new Date(),
            updatedAt: new Date(),
            author: 'Test',
            tags: [],
            relatedSpecs: [],
          },
          overview: 'Short', // Too short
          goals: ['Goal 1'],
          nonGoals: [],
          userStories: [
            {
              id: 'US-001',
              asA: 'user',
              iWant: 'feature',
              soThat: 'benefit',
              acceptanceCriteria: ['AC1'],
              priority: SpecificationPriority.Medium,
            },
          ],
          technicalRequirements: [],
          acceptanceCriteria: [],
          dependencies: [],
          risks: [],
          openQuestions: [],
        };

        const result = SpecificationSchema.safeParse(spec);
        expect(result.success).to.be.false;
      });
    });
  });

  describe('specificationToMarkdown', () => {
    it('should generate markdown with frontmatter', () => {
      const spec = createSpecification({
        title: 'Markdown Test',
        author: 'Test Author',
      });

      const markdown = specificationToMarkdown(spec);

      expect(markdown).to.include('---');
      expect(markdown).to.include('id: spec-markdown-test-');
      expect(markdown).to.include('title: "Markdown Test"');
      expect(markdown).to.include('author: Test Author');
      expect(markdown).to.include('# Markdown Test');
    });

    it('should include all sections', () => {
      const spec = createSpecification({ title: 'Sections Test' });
      const markdown = specificationToMarkdown(spec);

      expect(markdown).to.include('## Overview');
      expect(markdown).to.include('## Goals');
      expect(markdown).to.include('## Non-Goals');
      expect(markdown).to.include('## User Stories');
      expect(markdown).to.include('## Technical Requirements');
      expect(markdown).to.include('## Acceptance Criteria');
      expect(markdown).to.include('## Dependencies');
      expect(markdown).to.include('## Risks');
      expect(markdown).to.include('## Open Questions');
    });

    it('should include user stories when present', () => {
      const spec = createSpecification({ title: 'Stories Test' });
      spec.userStories.push(
        createUserStory('developer', 'write code', 'build features')
      );

      const markdown = specificationToMarkdown(spec);

      expect(markdown).to.include('**As a** developer');
      expect(markdown).to.include('**I want** write code');
      expect(markdown).to.include('**So that** build features');
    });
  });

  describe('Icon helpers', () => {
    describe('getStatusIcon', () => {
      it('should return correct icons for each status', () => {
        expect(getStatusIcon(SpecificationStatus.Draft)).to.equal('edit');
        expect(getStatusIcon(SpecificationStatus.InReview)).to.equal('eye');
        expect(getStatusIcon(SpecificationStatus.Approved)).to.equal('check');
        expect(getStatusIcon(SpecificationStatus.Implemented)).to.equal('check-all');
        expect(getStatusIcon(SpecificationStatus.Deprecated)).to.equal('archive');
      });
    });

    describe('getPriorityIcon', () => {
      it('should return correct icons for each priority', () => {
        expect(getPriorityIcon(SpecificationPriority.Critical)).to.equal('flame');
        expect(getPriorityIcon(SpecificationPriority.High)).to.equal('arrow-up');
        expect(getPriorityIcon(SpecificationPriority.Medium)).to.equal('dash');
        expect(getPriorityIcon(SpecificationPriority.Low)).to.equal('arrow-down');
      });
    });
  });
});
