import { expect } from 'chai';
import * as sinon from 'sinon';
import { StateDiagramGenerator } from '../../../src/services/StateDiagramGenerator';
import { LoggingService } from '../../../src/services/LoggingService';
import { TypeScriptParser, IParseResult } from '../../../src/services/TypeScriptParser';
import { DiagramType } from '../../../src/models/UmlDiagram';

describe('StateDiagramGenerator', () => {
  let generator: StateDiagramGenerator;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;
  let mockTsParser: sinon.SinonStubbedInstance<TypeScriptParser>;

  beforeEach(() => {
    mockLogger = sinon.createStubInstance(LoggingService);
    mockTsParser = sinon.createStubInstance(TypeScriptParser);
    generator = new StateDiagramGenerator(
      mockLogger as unknown as LoggingService,
      mockTsParser as unknown as TypeScriptParser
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
    it('should throw error when no state machines detected', async () => {
      const emptyResult: IParseResult = {
        classes: [],
        interfaces: [],
        enums: [],
        relationships: [],
        sourceFiles: [],
      };
      mockTsParser.parse.resolves(emptyResult);

      try {
        await generator.generate({ sourcePaths: ['/path/to/src'] });
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('No state machine patterns detected');
      }
    });

    it('should generate state diagram from enum', async () => {
      const parseResult: IParseResult = {
        classes: [],
        interfaces: [],
        enums: [
          {
            name: 'TaskStatus',
            members: [
              { name: 'Pending' },
              { name: 'Active' },
              { name: 'Complete' },
            ],
            filePath: '/path/to/status.ts',
          },
        ],
        relationships: [],
        sourceFiles: ['/path/to/status.ts'],
      };
      mockTsParser.parse.resolves(parseResult);

      const diagram = await generator.generate({
        sourcePaths: ['/path/to/src'],
        title: 'Task Status State Diagram',
      });

      expect(diagram).to.exist;
      expect(diagram.metadata.type).to.equal(DiagramType.State);
      expect(diagram.metadata.title).to.equal('Task Status State Diagram');
      expect(diagram.states).to.exist;
      expect(diagram.states!.length).to.equal(3);
      expect(diagram.stateTransitions).to.exist;
      expect(diagram.plantUml).to.include('@startuml');
      expect(diagram.plantUml).to.include('@enduml');
    });

    it('should detect state-like enums by name', async () => {
      const parseResult: IParseResult = {
        classes: [],
        interfaces: [],
        enums: [
          {
            name: 'OrderStatus',
            members: [
              { name: 'Draft' },
              { name: 'Submitted' },
              { name: 'Approved' },
              { name: 'Rejected' },
            ],
            filePath: '/path/to/order.ts',
          },
        ],
        relationships: [],
        sourceFiles: ['/path/to/order.ts'],
      };
      mockTsParser.parse.resolves(parseResult);

      const diagram = await generator.generate({
        sourcePaths: ['/path/to/src'],
      });

      expect(diagram.states!.length).to.equal(4);
      const stateNames = diagram.states!.map(s => s.name);
      expect(stateNames).to.include('Draft');
      expect(stateNames).to.include('Approved');
    });

    it('should infer transitions from state patterns', async () => {
      const parseResult: IParseResult = {
        classes: [],
        interfaces: [],
        enums: [
          {
            name: 'WorkflowState',
            members: [
              { name: 'Pending' },
              { name: 'Active' },
              { name: 'Complete' },
            ],
            filePath: '/path/to/workflow.ts',
          },
        ],
        relationships: [],
        sourceFiles: ['/path/to/workflow.ts'],
      };
      mockTsParser.parse.resolves(parseResult);

      const diagram = await generator.generate({
        sourcePaths: ['/path/to/src'],
      });

      // Should have transitions inferred from common patterns
      expect(diagram.stateTransitions!.length).to.be.greaterThan(0);
    });

    it('should filter by enum name when specified', async () => {
      const parseResult: IParseResult = {
        classes: [],
        interfaces: [],
        enums: [
          {
            name: 'TaskStatus',
            members: [{ name: 'Pending' }, { name: 'Active' }],
            filePath: '/path/to/task.ts',
          },
          {
            name: 'UserRole',
            members: [{ name: 'Admin' }, { name: 'User' }],
            filePath: '/path/to/user.ts',
          },
        ],
        relationships: [],
        sourceFiles: ['/path/to/task.ts', '/path/to/user.ts'],
      };
      mockTsParser.parse.resolves(parseResult);

      const diagram = await generator.generate({
        sourcePaths: ['/path/to/src'],
        enumName: 'TaskStatus',
      });

      expect(diagram.metadata.title).to.include('TaskStatus');
    });
  });

  describe('generateFromFlow', () => {
    it('should generate diagram from custom states and transitions', () => {
      const states = [
        { id: 'idle', name: 'Idle', type: 'simple' as const },
        { id: 'running', name: 'Running', type: 'simple' as const },
        { id: 'stopped', name: 'Stopped', type: 'simple' as const },
      ];

      const transitions = [
        { from: '[*]', to: 'idle' },
        { from: 'idle', to: 'running', trigger: 'start' },
        { from: 'running', to: 'stopped', trigger: 'stop' },
        { from: 'stopped', to: '[*]' },
      ];

      const diagram = generator.generateFromFlow('Process States', states, transitions);

      expect(diagram.metadata.title).to.equal('Process States');
      expect(diagram.states).to.deep.equal(states);
      expect(diagram.stateTransitions).to.deep.equal(transitions);
      expect(diagram.plantUml).to.include('@startuml');
      expect(diagram.plantUml).to.include('Idle');
    });
  });

  describe('createState', () => {
    it('should create a simple state by default', () => {
      const state = generator.createState('idle', 'Idle');
      expect(state.id).to.equal('idle');
      expect(state.name).to.equal('Idle');
      expect(state.type).to.equal('simple');
    });

    it('should create state with custom type', () => {
      const state = generator.createState('start', 'Start', 'initial');
      expect(state.type).to.equal('initial');
    });

    it('should create state with options', () => {
      const state = generator.createState('active', 'Active', 'simple', {
        entryAction: 'log("entering active")',
        exitAction: 'cleanup()',
      });
      expect(state.entryAction).to.equal('log("entering active")');
      expect(state.exitAction).to.equal('cleanup()');
    });
  });

  describe('createTransition', () => {
    it('should create a simple transition', () => {
      const transition = generator.createTransition('a', 'b');
      expect(transition.from).to.equal('a');
      expect(transition.to).to.equal('b');
    });

    it('should create transition with trigger and guard', () => {
      const transition = generator.createTransition('idle', 'running', {
        trigger: 'start',
        guard: 'canStart',
        action: 'initialize()',
      });
      expect(transition.trigger).to.equal('start');
      expect(transition.guard).to.equal('canStart');
      expect(transition.action).to.equal('initialize()');
    });
  });

  describe('listStateMachines', () => {
    it('should return detected state machines', async () => {
      const parseResult: IParseResult = {
        classes: [],
        interfaces: [],
        enums: [
          {
            name: 'TaskStatus',
            members: [{ name: 'Pending' }, { name: 'Active' }, { name: 'Done' }],
            filePath: '/path/to/task.ts',
          },
          {
            name: 'Priority',
            members: [{ name: 'Low' }, { name: 'Medium' }, { name: 'High' }],
            filePath: '/path/to/priority.ts',
          },
        ],
        relationships: [],
        sourceFiles: ['/path/to/task.ts', '/path/to/priority.ts'],
      };
      mockTsParser.parse.resolves(parseResult);

      const machines = await generator.listStateMachines(['/path/to/src']);

      // Only TaskStatus should be detected (state-like name and members)
      expect(machines.length).to.be.greaterThanOrEqual(1);
      const taskStatusMachine = machines.find(m => m.name === 'TaskStatus');
      expect(taskStatusMachine).to.exist;
    });
  });
});
