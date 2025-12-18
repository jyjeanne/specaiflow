import { expect } from 'chai';
import * as sinon from 'sinon';
import { SequenceDiagramGenerator } from '../../../src/services/SequenceDiagramGenerator';
import { LoggingService } from '../../../src/services/LoggingService';
import { SpecificationService } from '../../../src/services/SpecificationService';
import { DiagramType } from '../../../src/models/UmlDiagram';
import { SpecificationStatus, SpecificationPriority } from '../../../src/models/Specification';

describe('SequenceDiagramGenerator', () => {
  let generator: SequenceDiagramGenerator;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;
  let mockSpecService: sinon.SinonStubbedInstance<SpecificationService>;

  beforeEach(() => {
    mockLogger = sinon.createStubInstance(LoggingService);
    mockSpecService = sinon.createStubInstance(SpecificationService);
    generator = new SequenceDiagramGenerator(
      mockLogger as unknown as LoggingService,
      mockSpecService as unknown as SpecificationService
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
    it('should throw error when specification not found', async () => {
      mockSpecService.getCached.returns(undefined);

      try {
        await generator.generate({ specificationId: 'unknown-id' });
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('Specification not found');
      }
    });

    it('should generate sequence diagram from specification', async () => {
      const mockSpec = {
        metadata: {
          id: 'spec-1',
          title: 'Test Spec',
          version: '1.0.0',
          status: SpecificationStatus.Draft,
          priority: SpecificationPriority.High,
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test Author',
          tags: [],
          relatedSpecs: [],
        },
        overview: 'Test overview',
        goals: ['Goal 1'],
        nonGoals: [],
        userStories: [
          {
            id: 'us-1',
            asA: 'user',
            iWant: 'login to the system',
            soThat: 'I can access my account',
            acceptanceCriteria: ['Given valid credentials, login succeeds'],
            priority: SpecificationPriority.High,
          },
        ],
        technicalRequirements: [],
        acceptanceCriteria: [],
        dependencies: [],
        risks: [],
        openQuestions: [],
      };

      mockSpecService.getCached.returns({
        path: '/path/to/spec.md',
        name: 'spec.md',
        metadata: mockSpec.metadata,
      });
      mockSpecService.load.resolves(mockSpec);

      const diagram = await generator.generate({
        specificationId: 'spec-1',
        title: 'Test Sequence Diagram',
      });

      expect(diagram).to.exist;
      expect(diagram.metadata.type).to.equal(DiagramType.Sequence);
      expect(diagram.metadata.title).to.equal('Test Sequence Diagram');
      expect(diagram.participants).to.exist;
      expect(diagram.participants!.length).to.be.greaterThan(0);
      expect(diagram.messages).to.exist;
      expect(diagram.messages!.length).to.be.greaterThan(0);
      expect(diagram.plantUml).to.include('@startuml');
      expect(diagram.plantUml).to.include('@enduml');
    });

    it('should extract actors from user stories', async () => {
      const mockSpec = {
        metadata: {
          id: 'spec-2',
          title: 'Multi-Actor Spec',
          version: '1.0.0',
          status: SpecificationStatus.Draft,
          priority: SpecificationPriority.High,
          createdAt: new Date(),
          updatedAt: new Date(),
          author: 'Test Author',
          tags: [],
          relatedSpecs: [],
        },
        overview: 'Test overview',
        goals: [],
        nonGoals: [],
        userStories: [
          {
            id: 'us-1',
            asA: 'customer',
            iWant: 'browse products',
            soThat: 'I can shop',
            acceptanceCriteria: [],
            priority: SpecificationPriority.High,
          },
          {
            id: 'us-2',
            asA: 'admin',
            iWant: 'manage inventory',
            soThat: 'products are available',
            acceptanceCriteria: [],
            priority: SpecificationPriority.Medium,
          },
        ],
        technicalRequirements: [],
        acceptanceCriteria: [],
        dependencies: [],
        risks: [],
        openQuestions: [],
      };

      mockSpecService.getCached.returns({
        path: '/path/to/spec.md',
        name: 'spec.md',
        metadata: mockSpec.metadata,
      });
      mockSpecService.load.resolves(mockSpec);

      const diagram = await generator.generate({
        specificationId: 'spec-2',
      });

      // Should have customer, admin, and System participants
      expect(diagram.participants!.length).to.be.at.least(3);
      const participantNames = diagram.participants!.map(p => p.name);
      expect(participantNames).to.include('customer');
      expect(participantNames).to.include('admin');
      expect(participantNames).to.include('System');
    });
  });

  describe('generateFromFlow', () => {
    it('should generate diagram from custom flow', () => {
      const participants = [
        { id: 'user', name: 'User', type: 'actor' as const },
        { id: 'api', name: 'API', type: 'participant' as const },
      ];

      const messages = [
        { from: 'user', to: 'api', label: 'Request data', type: 'sync' as const, order: 1 },
        { from: 'api', to: 'user', label: 'Return data', type: 'return' as const, order: 2 },
      ];

      const diagram = generator.generateFromFlow('Custom Flow', participants, messages);

      expect(diagram.metadata.title).to.equal('Custom Flow');
      expect(diagram.participants).to.deep.equal(participants);
      expect(diagram.messages).to.deep.equal(messages);
      expect(diagram.plantUml).to.include('@startuml');
      expect(diagram.plantUml).to.include('User');
      expect(diagram.plantUml).to.include('API');
    });
  });

  describe('createParticipant', () => {
    it('should create a participant with default type', () => {
      const participant = generator.createParticipant('user', 'User');
      expect(participant.id).to.equal('user');
      expect(participant.name).to.equal('User');
      expect(participant.type).to.equal('participant');
    });

    it('should create an actor participant', () => {
      const participant = generator.createParticipant('customer', 'Customer', 'actor');
      expect(participant.type).to.equal('actor');
    });
  });

  describe('createMessage', () => {
    it('should create a sync message by default', () => {
      const message = generator.createMessage('a', 'b', 'Test');
      expect(message.from).to.equal('a');
      expect(message.to).to.equal('b');
      expect(message.label).to.equal('Test');
      expect(message.type).to.equal('sync');
    });

    it('should create an async message', () => {
      const message = generator.createMessage('a', 'b', 'Async Test', 'async', 5);
      expect(message.type).to.equal('async');
      expect(message.order).to.equal(5);
    });
  });

  describe('createFragment', () => {
    it('should create a fragment', () => {
      const fragment = generator.createFragment('alt', 'condition');
      expect(fragment.type).to.equal('alt');
      expect(fragment.condition).to.equal('condition');
      expect(fragment.messages).to.deep.equal([]);
    });
  });
});
