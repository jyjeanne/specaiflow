import { IService } from './IService';
import { LoggingService } from './LoggingService';
import { TypeScriptParser, IParseResult } from './TypeScriptParser';
import {
  IUmlDiagram,
  IState,
  IStateTransition,
  StateType,
  DiagramType,
  createUmlDiagram,
  stateDiagramToPlantUml,
} from '../models/UmlDiagram';

/**
 * Options for generating state diagrams.
 */
export interface IStateGenerationOptions {
  sourcePaths: string[];
  title?: string;
  enumName?: string;
  className?: string;
  includeActions?: boolean;
}

/**
 * Detected state machine pattern.
 */
interface IDetectedStateMachine {
  name: string;
  type: 'enum' | 'class' | 'interface';
  states: string[];
  transitions: Array<{ from: string; to: string; trigger?: string }>;
  sourceFile: string;
}

/**
 * Service for generating state diagrams from TypeScript source code.
 * Detects state machine patterns in enums, classes, and interfaces.
 */
export class StateDiagramGenerator implements IService {
  constructor(
    private readonly logger: LoggingService,
    private readonly tsParser: TypeScriptParser
  ) {}

  /**
   * Initializes the generator.
   */
  initialize(): void {
    this.logger.debug('StateDiagramGenerator initialized');
  }

  /**
   * Disposes the generator resources.
   */
  dispose(): void {
    // No resources to clean up
  }

  /**
   * Generates a state diagram from TypeScript source files.
   */
  async generate(options: IStateGenerationOptions): Promise<IUmlDiagram> {
    const { sourcePaths, title, enumName, className, includeActions = true } = options;

    this.logger.info(`Generating state diagram from ${sourcePaths.length} source paths`);

    // Parse the source files
    const parseResult = await this.tsParser.parse(sourcePaths);

    // Detect state machines
    const stateMachines = this.detectStateMachines(parseResult, enumName, className);

    if (stateMachines.length === 0) {
      throw new Error('No state machine patterns detected in the source files');
    }

    // Use the first detected state machine (or the one matching the specified name)
    const stateMachine = stateMachines[0];

    // Create diagram
    const diagramTitle = title || `${stateMachine.name} State Diagram`;
    const diagram = createUmlDiagram(DiagramType.State, diagramTitle, sourcePaths);

    // Convert to states and transitions
    const { states, transitions } = this.convertToStates(stateMachine, includeActions);

    diagram.states = states;
    diagram.stateTransitions = transitions;

    // Generate PlantUML
    diagram.plantUml = stateDiagramToPlantUml(diagram);

    this.logger.info(
      `Generated state diagram with ${states.length} states and ${transitions.length} transitions`
    );

    return diagram;
  }

  /**
   * Generates a state diagram from a custom flow definition.
   */
  generateFromFlow(
    title: string,
    states: IState[],
    transitions: IStateTransition[]
  ): IUmlDiagram {
    const diagram = createUmlDiagram(DiagramType.State, title, []);

    diagram.states = states;
    diagram.stateTransitions = transitions;
    diagram.plantUml = stateDiagramToPlantUml(diagram);

    return diagram;
  }

  /**
   * Detects state machine patterns in parsed TypeScript code.
   */
  private detectStateMachines(
    parseResult: IParseResult,
    enumName?: string,
    className?: string
  ): IDetectedStateMachine[] {
    const stateMachines: IDetectedStateMachine[] = [];

    // Look for state-like enums
    for (const enumDef of parseResult.enums) {
      // Filter by name if specified
      if (enumName && enumDef.name !== enumName) {
        continue;
      }

      // Check if it looks like a state enum
      if (this.isStateEnum(enumDef.name, enumDef.members.map(m => m.name))) {
        const states = enumDef.members.map(m => m.name);
        const transitions = this.inferTransitionsFromStates(states);

        stateMachines.push({
          name: enumDef.name,
          type: 'enum',
          states,
          transitions,
          sourceFile: enumDef.filePath || '',
        });
      }
    }

    // Look for classes with state properties
    for (const classDef of parseResult.classes) {
      // Filter by name if specified
      if (className && classDef.name !== className) {
        continue;
      }

      // Check for state/status properties
      const stateProperty = classDef.properties.find(
        p =>
          p.name.toLowerCase().includes('state') ||
          p.name.toLowerCase().includes('status') ||
          p.name.toLowerCase() === 'phase'
      );

      if (stateProperty) {
        // Try to extract states from the property type
        const states = this.extractStatesFromType(stateProperty.type);
        if (states.length > 0) {
          const transitions = this.inferTransitionsFromMethods(classDef, states);

          stateMachines.push({
            name: classDef.name,
            type: 'class',
            states,
            transitions,
            sourceFile: classDef.filePath || '',
          });
        }
      }
    }

    return stateMachines;
  }

  /**
   * Checks if an enum looks like a state enum.
   */
  private isStateEnum(enumName: string, memberNames: string[]): boolean {
    // Check if the enum name suggests states
    const stateKeywords = ['state', 'status', 'phase', 'stage', 'step', 'mode'];
    const nameMatches = stateKeywords.some(kw =>
      enumName.toLowerCase().includes(kw)
    );

    if (nameMatches) {
      return true;
    }

    // Check if member names suggest states
    const statePatterns = [
      /pending/i,
      /active/i,
      /complete/i,
      /done/i,
      /started/i,
      /finished/i,
      /idle/i,
      /running/i,
      /stopped/i,
      /paused/i,
      /draft/i,
      /published/i,
      /approved/i,
      /rejected/i,
      /initial/i,
      /final/i,
    ];

    const matchCount = memberNames.filter(name =>
      statePatterns.some(pattern => pattern.test(name))
    ).length;

    // If more than half the members match state patterns, it's likely a state enum
    return matchCount >= memberNames.length / 2;
  }

  /**
   * Extracts state names from a type string.
   */
  private extractStatesFromType(type: string): string[] {
    // Handle union types like "'pending' | 'active' | 'complete'"
    if (type.includes('|')) {
      const states = type
        .split('|')
        .map(s => s.trim().replace(/['"]/g, ''))
        .filter(s => s && !s.includes('(') && !s.includes('{'));
      return states;
    }

    // Handle enum references like "TaskStatus"
    // These would need to be resolved from the parse result
    return [];
  }

  /**
   * Infers transitions from state names based on common patterns.
   */
  private inferTransitionsFromStates(
    states: string[]
  ): Array<{ from: string; to: string; trigger?: string }> {
    const transitions: Array<{ from: string; to: string; trigger?: string }> = [];

    // Create a linear flow through states
    for (let i = 0; i < states.length - 1; i++) {
      transitions.push({
        from: states[i],
        to: states[i + 1],
      });
    }

    // Add common patterns
    const stateSet = new Set(states.map(s => s.toLowerCase()));

    // Pending -> Active pattern
    if (stateSet.has('pending') && stateSet.has('active')) {
      const pendingState = states.find(s => s.toLowerCase() === 'pending')!;
      const activeState = states.find(s => s.toLowerCase() === 'active')!;
      if (!transitions.some(t => t.from === pendingState && t.to === activeState)) {
        transitions.push({ from: pendingState, to: activeState, trigger: 'start' });
      }
    }

    // Active -> Complete pattern
    if (stateSet.has('active') && (stateSet.has('complete') || stateSet.has('completed') || stateSet.has('done'))) {
      const activeState = states.find(s => s.toLowerCase() === 'active')!;
      const completeState = states.find(s =>
        ['complete', 'completed', 'done'].includes(s.toLowerCase())
      )!;
      if (!transitions.some(t => t.from === activeState && t.to === completeState)) {
        transitions.push({ from: activeState, to: completeState, trigger: 'finish' });
      }
    }

    // Draft -> Published pattern
    if (stateSet.has('draft') && stateSet.has('published')) {
      const draftState = states.find(s => s.toLowerCase() === 'draft')!;
      const publishedState = states.find(s => s.toLowerCase() === 'published')!;
      if (!transitions.some(t => t.from === draftState && t.to === publishedState)) {
        transitions.push({ from: draftState, to: publishedState, trigger: 'publish' });
      }
    }

    // In Review -> Approved/Rejected pattern
    if (stateSet.has('inreview') || stateSet.has('in_review') || stateSet.has('review')) {
      const reviewState = states.find(s =>
        ['inreview', 'in_review', 'review'].includes(s.toLowerCase().replace(/[^a-z]/g, ''))
      );
      if (reviewState) {
        if (stateSet.has('approved')) {
          const approvedState = states.find(s => s.toLowerCase() === 'approved')!;
          transitions.push({ from: reviewState, to: approvedState, trigger: 'approve' });
        }
        if (stateSet.has('rejected')) {
          const rejectedState = states.find(s => s.toLowerCase() === 'rejected')!;
          transitions.push({ from: reviewState, to: rejectedState, trigger: 'reject' });
        }
      }
    }

    return transitions;
  }

  /**
   * Infers transitions from class methods.
   */
  private inferTransitionsFromMethods(
    classDef: { methods: Array<{ name: string; parameters: Array<{ type: string }> }> },
    states: string[]
  ): Array<{ from: string; to: string; trigger?: string }> {
    const transitions: Array<{ from: string; to: string; trigger?: string }> = [];

    // Look for methods that might trigger state transitions
    const transitionPatterns = [
      /^set(\w+)$/i,
      /^change(\w+)$/i,
      /^transition(\w*)$/i,
      /^moveTo(\w+)$/i,
      /^(\w+)To(\w+)$/i,
    ];

    for (const method of classDef.methods) {
      for (const pattern of transitionPatterns) {
        const match = method.name.match(pattern);
        if (match) {
          // Try to extract target state from method name
          const targetWord = match[1] || match[2];
          if (targetWord) {
            const targetState = states.find(
              s => s.toLowerCase() === targetWord.toLowerCase()
            );
            if (targetState) {
              // Add transition from all other states to this state
              for (const fromState of states) {
                if (fromState !== targetState) {
                  transitions.push({
                    from: fromState,
                    to: targetState,
                    trigger: method.name,
                  });
                }
              }
            }
          }
        }
      }
    }

    // If no transitions found from methods, use linear flow
    if (transitions.length === 0) {
      return this.inferTransitionsFromStates(states);
    }

    return transitions;
  }

  /**
   * Converts a detected state machine to IState and IStateTransition.
   */
  private convertToStates(
    stateMachine: IDetectedStateMachine,
    _includeActions: boolean
  ): {
    states: IState[];
    transitions: IStateTransition[];
  } {
    const states: IState[] = [];
    const transitions: IStateTransition[] = [];

    // Determine initial and final states
    const initialPatterns = [/^initial$/i, /^pending$/i, /^draft$/i, /^idle$/i, /^new$/i, /^notstarted$/i];
    const finalPatterns = [/^final$/i, /^complete$/i, /^completed$/i, /^done$/i, /^finished$/i, /^closed$/i];

    let hasInitial = false;
    let hasFinal = false;

    for (const stateName of stateMachine.states) {
      const isInitial = initialPatterns.some(p => p.test(stateName.replace(/[^a-z]/gi, '')));
      const isFinal = finalPatterns.some(p => p.test(stateName.replace(/[^a-z]/gi, '')));

      const stateType: StateType = isInitial && !hasInitial
        ? 'initial'
        : isFinal && !hasFinal
          ? 'final'
          : 'simple';

      if (isInitial) {
        hasInitial = true;
      }
      if (isFinal) {
        hasFinal = true;
      }

      states.push({
        id: this.sanitizeId(stateName),
        name: stateName,
        type: stateType,
      });
    }

    // Add initial state marker if we found one
    if (hasInitial) {
      const initialState = states.find(s => s.type === 'initial');
      if (initialState) {
        transitions.push({
          from: '[*]',
          to: initialState.id,
        });
        initialState.type = 'simple'; // Reset to simple after adding initial transition
      }
    }

    // Add final state marker if we found one
    if (hasFinal) {
      const finalState = states.find(s => s.type === 'final');
      if (finalState) {
        transitions.push({
          from: finalState.id,
          to: '[*]',
        });
        finalState.type = 'simple'; // Reset to simple after adding final transition
      }
    }

    // Convert detected transitions
    for (const t of stateMachine.transitions) {
      transitions.push({
        from: this.sanitizeId(t.from),
        to: this.sanitizeId(t.to),
        trigger: t.trigger,
      });
    }

    return { states, transitions };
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
   * Creates a state helper.
   */
  createState(
    id: string,
    name: string,
    type: StateType = 'simple',
    options?: Partial<IState>
  ): IState {
    return { id, name, type, ...options };
  }

  /**
   * Creates a transition helper.
   */
  createTransition(
    from: string,
    to: string,
    options?: Partial<IStateTransition>
  ): IStateTransition {
    return { from, to, ...options };
  }

  /**
   * Lists available state machines in the source files.
   */
  async listStateMachines(sourcePaths: string[]): Promise<IDetectedStateMachine[]> {
    const parseResult = await this.tsParser.parse(sourcePaths);
    return this.detectStateMachines(parseResult);
  }
}
