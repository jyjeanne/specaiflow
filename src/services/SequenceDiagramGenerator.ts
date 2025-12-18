import { IService } from './IService';
import { LoggingService } from './LoggingService';
import { SpecificationService } from './SpecificationService';
import {
  IUmlDiagram,
  ISequenceParticipant,
  ISequenceMessage,
  ISequenceFragment,
  DiagramType,
  createUmlDiagram,
  sequenceDiagramToPlantUml,
} from '../models/UmlDiagram';
import { IUserStory } from '../models/Specification';

/**
 * Options for generating sequence diagrams.
 */
export interface ISequenceGenerationOptions {
  specificationId: string;
  title?: string;
  includeFragments?: boolean;
  userStoryIds?: string[];
}

/**
 * Result of parsing a user story for sequence diagram.
 */
interface IParsedUserStory {
  actor: string;
  system: string;
  actions: string[];
  responses: string[];
}

/**
 * Service for generating sequence diagrams from specifications.
 */
export class SequenceDiagramGenerator implements IService {
  constructor(
    private readonly logger: LoggingService,
    private readonly specService: SpecificationService
  ) {}

  /**
   * Initializes the generator.
   */
  initialize(): void {
    this.logger.debug('SequenceDiagramGenerator initialized');
  }

  /**
   * Disposes the generator resources.
   */
  dispose(): void {
    // No resources to clean up
  }

  /**
   * Generates a sequence diagram from a specification.
   */
  async generate(options: ISequenceGenerationOptions): Promise<IUmlDiagram> {
    const { specificationId, title, includeFragments = true, userStoryIds } = options;

    this.logger.info(`Generating sequence diagram for spec: ${specificationId}`);

    // Get the specification
    const specFile = this.specService.getCached(specificationId);
    if (!specFile) {
      throw new Error(`Specification not found: ${specificationId}`);
    }

    // Load full specification
    const spec = await this.specService.load(specificationId);
    if (!spec) {
      throw new Error(`Could not load specification: ${specificationId}`);
    }

    // Filter user stories if specific IDs provided
    let userStories = spec.userStories;
    if (userStoryIds && userStoryIds.length > 0) {
      userStories = userStories.filter(us => userStoryIds.includes(us.id));
    }

    // Create diagram
    const diagramTitle = title || `${specFile.metadata.title} - Sequence Diagram`;
    const diagram = createUmlDiagram(DiagramType.Sequence, diagramTitle, [specFile.path]);

    // Extract participants and messages from user stories
    const { participants, messages, fragments } = this.extractFromUserStories(
      userStories,
      includeFragments
    );

    diagram.participants = participants;
    diagram.messages = messages;
    diagram.fragments = fragments;

    // Generate PlantUML
    diagram.plantUml = sequenceDiagramToPlantUml(diagram);

    this.logger.info(
      `Generated sequence diagram with ${participants.length} participants and ${messages.length} messages`
    );

    return diagram;
  }

  /**
   * Generates a sequence diagram from a custom flow definition.
   */
  generateFromFlow(
    title: string,
    participants: ISequenceParticipant[],
    messages: ISequenceMessage[],
    fragments?: ISequenceFragment[]
  ): IUmlDiagram {
    const diagram = createUmlDiagram(DiagramType.Sequence, title, []);

    diagram.participants = participants;
    diagram.messages = messages;
    diagram.fragments = fragments || [];
    diagram.plantUml = sequenceDiagramToPlantUml(diagram);

    return diagram;
  }

  /**
   * Extracts participants, messages, and fragments from user stories.
   */
  private extractFromUserStories(
    userStories: IUserStory[],
    includeFragments: boolean
  ): {
    participants: ISequenceParticipant[];
    messages: ISequenceMessage[];
    fragments: ISequenceFragment[];
  } {
    const participantMap = new Map<string, ISequenceParticipant>();
    const messages: ISequenceMessage[] = [];
    const fragments: ISequenceFragment[] = [];
    let messageOrder = 1;

    // Always add a "System" participant
    const systemId = this.sanitizeId('System');
    participantMap.set('System', {
      id: systemId,
      name: 'System',
      type: 'participant',
    });

    for (const story of userStories) {
      const parsed = this.parseUserStory(story);

      // Add actor as participant if not exists
      if (!participantMap.has(parsed.actor)) {
        participantMap.set(parsed.actor, {
          id: this.sanitizeId(parsed.actor),
          name: parsed.actor,
          type: 'actor',
        });
      }

      // Add system participant if different from default
      if (parsed.system !== 'System' && !participantMap.has(parsed.system)) {
        participantMap.set(parsed.system, {
          id: this.sanitizeId(parsed.system),
          name: parsed.system,
          type: 'participant',
        });
      }

      const actorId = this.sanitizeId(parsed.actor);
      const systemId = this.sanitizeId(parsed.system);

      // Create messages from actions
      for (const action of parsed.actions) {
        messages.push({
          from: actorId,
          to: systemId,
          label: action,
          type: 'sync',
          order: messageOrder++,
        });
      }

      // Create return messages from responses
      for (const response of parsed.responses) {
        messages.push({
          from: systemId,
          to: actorId,
          label: response,
          type: 'return',
          order: messageOrder++,
        });
      }

      // Create fragments from acceptance criteria if enabled
      if (includeFragments && story.acceptanceCriteria.length > 0) {
        const fragmentMessages: ISequenceMessage[] = [];

        for (const criterion of story.acceptanceCriteria) {
          fragmentMessages.push({
            from: systemId,
            to: actorId,
            label: this.extractActionFromCriterion(criterion),
            type: 'sync',
            order: messageOrder++,
          });
        }

        if (fragmentMessages.length > 0) {
          fragments.push({
            type: 'alt',
            condition: 'Success Scenario',
            messages: fragmentMessages,
            alternatives: [
              {
                condition: 'Error Scenario',
                messages: [
                  {
                    from: systemId,
                    to: actorId,
                    label: 'Show error message',
                    type: 'return',
                    order: messageOrder++,
                  },
                ],
              },
            ],
          });
        }
      }
    }

    return {
      participants: Array.from(participantMap.values()),
      messages,
      fragments,
    };
  }

  /**
   * Parses a user story to extract actor, system, actions, and responses.
   */
  private parseUserStory(story: IUserStory): IParsedUserStory {
    // Extract actor from "As a <role>"
    const actor = story.asA || 'User';

    // The "I want" part describes the action
    const actions = [story.iWant];

    // The "So that" part describes expected outcome/response
    const responses = [story.soThat];

    return {
      actor,
      system: 'System',
      actions,
      responses,
    };
  }

  /**
   * Extracts an action description from an acceptance criterion.
   */
  private extractActionFromCriterion(criterion: string): string {
    // Remove common prefixes like "Given", "When", "Then"
    const cleaned = criterion
      .replace(/^(Given|When|Then|And|But)\s+/i, '')
      .replace(/^(I|the user|the system)\s+/i, '');

    // Capitalize first letter
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  /**
   * Sanitizes a string to be used as a PlantUML identifier.
   */
  private sanitizeId(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9]/g, '_')
      .replace(/^_+|_+$/g, '')
      .replace(/_+/g, '_');
  }

  /**
   * Creates a participant helper.
   */
  createParticipant(
    id: string,
    name: string,
    type: ISequenceParticipant['type'] = 'participant'
  ): ISequenceParticipant {
    return { id, name, type };
  }

  /**
   * Creates a message helper.
   */
  createMessage(
    from: string,
    to: string,
    label: string,
    type: ISequenceMessage['type'] = 'sync',
    order: number = 0
  ): ISequenceMessage {
    return { from, to, label, type, order };
  }

  /**
   * Creates a fragment helper.
   */
  createFragment(
    type: ISequenceFragment['type'],
    condition?: string,
    messages: ISequenceMessage[] = []
  ): ISequenceFragment {
    return { type, condition, messages };
  }
}
