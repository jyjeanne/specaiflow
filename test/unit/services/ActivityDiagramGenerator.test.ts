import { expect } from 'chai';
import * as sinon from 'sinon';
import { ActivityDiagramGenerator } from '../../../src/services/ActivityDiagramGenerator';
import { LoggingService } from '../../../src/services/LoggingService';
import { PlanningService } from '../../../src/services/PlanningService';
import { DiagramType } from '../../../src/models/UmlDiagram';
import { PlanStatus, PhaseStatus } from '../../../src/models/Plan';

describe('ActivityDiagramGenerator', () => {
  let generator: ActivityDiagramGenerator;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;
  let mockPlanService: sinon.SinonStubbedInstance<PlanningService>;

  beforeEach(() => {
    mockLogger = sinon.createStubInstance(LoggingService);
    mockPlanService = sinon.createStubInstance(PlanningService);
    generator = new ActivityDiagramGenerator(
      mockLogger as unknown as LoggingService,
      mockPlanService as unknown as PlanningService
    );
  });

  afterEach(() => {
    generator.dispose();
    sinon.restore();
  });

  describe('initialize', () => {
    it('should initialize without errors', () => {
      expect(() => generator.initialize()).to.not.throw();
    });

    it('should log debug message on initialization', () => {
      generator.initialize();
      expect(mockLogger.debug.calledOnce).to.be.true;
    });
  });

  describe('dispose', () => {
    it('should dispose without errors', () => {
      generator.initialize();
      expect(() => generator.dispose()).to.not.throw();
    });
  });

  describe('generate', () => {
    it('should throw error when plan not found', async () => {
      mockPlanService.getCached.returns(undefined);

      try {
        await generator.generate({ planId: 'unknown-id' });
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Plan not found');
      }
    });

    it('should generate activity diagram from plan', async () => {
      const mockPlan = {
        metadata: {
          id: 'plan-1',
          title: 'Test Plan',
          version: '1.0.0',
          status: PlanStatus.Draft,
          specificationId: 'spec-1',
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test Author',
          tags: [],
        },
        overview: 'Test overview',
        objectives: ['Objective 1'],
        scope: { included: [], excluded: [] },
        phases: [
          {
            id: 'phase-1',
            name: 'Phase 1: Setup',
            description: 'Initial setup phase',
            order: 1,
            status: PhaseStatus.NotStarted,
            dependencies: [],
            deliverables: ['Setup complete'],
          },
          {
            id: 'phase-2',
            name: 'Phase 2: Implementation',
            description: 'Main implementation phase',
            order: 2,
            status: PhaseStatus.NotStarted,
            dependencies: ['phase-1'],
            deliverables: ['Feature implemented', 'Tests written'],
          },
        ],
        technicalDecisions: [],
        risks: [],
        dependencies: [],
        assumptions: [],
        constraints: [],
      };

      mockPlanService.getCached.returns({
        path: '/path/to/plan.md',
        name: 'plan.md',
        metadata: mockPlan.metadata,
      });
      mockPlanService.load.resolves(mockPlan);

      const diagram = await generator.generate({
        planId: 'plan-1',
        title: 'Test Activity Diagram',
      });

      expect(diagram).to.exist;
      expect(diagram.metadata.type).to.equal(DiagramType.Activity);
      expect(diagram.metadata.title).to.equal('Test Activity Diagram');
      expect(diagram.activityNodes).to.exist;
      expect(diagram.activityNodes!.length).to.be.greaterThan(0);
      expect(diagram.plantUml).to.include('@startuml');
      expect(diagram.plantUml).to.include('@enduml');
      expect(diagram.plantUml).to.include('start');
      expect(diagram.plantUml).to.include('stop');
    });

    it('should include swimlanes when option is enabled', async () => {
      const mockPlan = {
        metadata: {
          id: 'plan-2',
          title: 'Swimlane Plan',
          version: '1.0.0',
          status: PlanStatus.Draft,
          specificationId: 'spec-1',
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test Author',
          tags: [],
        },
        overview: 'Test overview',
        objectives: [],
        scope: { included: [], excluded: [] },
        phases: [
          {
            id: 'phase-1',
            name: 'Design',
            description: 'Design phase',
            order: 1,
            status: PhaseStatus.NotStarted,
            dependencies: [],
            deliverables: ['Design document'],
          },
          {
            id: 'phase-2',
            name: 'Development',
            description: 'Development phase',
            order: 2,
            status: PhaseStatus.NotStarted,
            dependencies: [],
            deliverables: ['Code'],
          },
        ],
        technicalDecisions: [],
        risks: [],
        dependencies: [],
        assumptions: [],
        constraints: [],
      };

      mockPlanService.getCached.returns({
        path: '/path/to/plan.md',
        name: 'plan.md',
        metadata: mockPlan.metadata,
      });
      mockPlanService.load.resolves(mockPlan);

      const diagram = await generator.generate({
        planId: 'plan-2',
        includeSwimlanes: true,
      });

      // Check that swimlane nodes are created
      const swimlaneNodes = diagram.activityNodes!.filter(n => n.swimlane);
      expect(swimlaneNodes.length).to.be.greaterThan(0);
    });
  });

  describe('generateFromFlow', () => {
    it('should generate diagram from custom flow', () => {
      const nodes = [
        { id: 'start', type: 'initial' as const, label: 'Start' },
        { id: 'action1', type: 'action' as const, label: 'Do something' },
        { id: 'end', type: 'final' as const, label: 'End' },
      ];

      const transitions = [
        { from: 'start', to: 'action1' },
        { from: 'action1', to: 'end' },
      ];

      const diagram = generator.generateFromFlow('Custom Activity', nodes, transitions);

      expect(diagram.metadata.title).to.equal('Custom Activity');
      expect(diagram.activityNodes).to.deep.equal(nodes);
      expect(diagram.activityTransitions).to.deep.equal(transitions);
      expect(diagram.plantUml).to.include('@startuml');
    });
  });

  describe('generateSimple', () => {
    it('should generate a simple sequential activity diagram', () => {
      const activities = ['Step 1', 'Step 2', 'Step 3'];
      const diagram = generator.generateSimple('Simple Flow', activities);

      expect(diagram.metadata.title).to.equal('Simple Flow');
      // Should have start + 3 activities + end = 5 nodes
      expect(diagram.activityNodes!.length).to.equal(5);
      // Should have 4 transitions
      expect(diagram.activityTransitions!.length).to.equal(4);
    });
  });

  describe('createNode', () => {
    it('should create a node with all properties', () => {
      const node = generator.createNode('n1', 'action', 'My Action', 'Phase1');
      expect(node.id).to.equal('n1');
      expect(node.type).to.equal('action');
      expect(node.label).to.equal('My Action');
      expect(node.swimlane).to.equal('Phase1');
    });

    it('should create a node without swimlane', () => {
      const node = generator.createNode('n2', 'decision', 'Check');
      expect(node.swimlane).to.be.undefined;
    });
  });

  describe('createTransition', () => {
    it('should create a simple transition', () => {
      const transition = generator.createTransition('a', 'b');
      expect(transition.from).to.equal('a');
      expect(transition.to).to.equal('b');
      expect(transition.guard).to.be.undefined;
      expect(transition.label).to.be.undefined;
    });

    it('should create a transition with guard and label', () => {
      const transition = generator.createTransition('a', 'b', 'condition', 'action');
      expect(transition.guard).to.equal('condition');
      expect(transition.label).to.equal('action');
    });
  });
});
