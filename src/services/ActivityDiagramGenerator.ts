import { IService } from './IService';
import { LoggingService } from './LoggingService';
import { PlanningService } from './PlanningService';
import {
  IUmlDiagram,
  IActivityNode,
  IActivityTransition,
  ActivityNodeType,
  DiagramType,
  createUmlDiagram,
  activityDiagramToPlantUml,
} from '../models/UmlDiagram';
import { IPhase } from '../models/Plan';

/**
 * Options for generating activity diagrams.
 */
export interface IActivityGenerationOptions {
  planId: string;
  title?: string;
  includeSwimlanes?: boolean;
  includeDecisions?: boolean;
  phaseIds?: string[];
}

/**
 * Service for generating activity diagrams from plans.
 */
export class ActivityDiagramGenerator implements IService {
  constructor(
    private readonly logger: LoggingService,
    private readonly planService: PlanningService
  ) {}

  /**
   * Initializes the generator.
   */
  initialize(): void {
    this.logger.debug('ActivityDiagramGenerator initialized');
  }

  /**
   * Disposes the generator resources.
   */
  dispose(): void {
    // No resources to clean up
  }

  /**
   * Generates an activity diagram from a plan.
   */
  async generate(options: IActivityGenerationOptions): Promise<IUmlDiagram> {
    const { planId, title, includeSwimlanes = false, includeDecisions = true, phaseIds } = options;

    this.logger.info(`Generating activity diagram for plan: ${planId}`);

    // Get the plan
    const planFile = this.planService.getCached(planId);
    if (!planFile) {
      throw new Error(`Plan not found: ${planId}`);
    }

    // Load full plan
    const plan = await this.planService.load(planId);
    if (!plan) {
      throw new Error(`Could not load plan: ${planId}`);
    }

    // Filter phases if specific IDs provided
    let phases = plan.phases;
    if (phaseIds && phaseIds.length > 0) {
      phases = phases.filter(p => phaseIds.includes(p.id));
    }

    // Create diagram
    const diagramTitle = title || `${planFile.metadata.title} - Activity Diagram`;
    const diagram = createUmlDiagram(DiagramType.Activity, diagramTitle, [planFile.path]);

    // Extract nodes and transitions from phases
    const { nodes, transitions } = this.extractFromPhases(phases, includeSwimlanes, includeDecisions);

    diagram.activityNodes = nodes;
    diagram.activityTransitions = transitions;

    // Generate PlantUML
    diagram.plantUml = activityDiagramToPlantUml(diagram);

    this.logger.info(
      `Generated activity diagram with ${nodes.length} nodes and ${transitions.length} transitions`
    );

    return diagram;
  }

  /**
   * Generates an activity diagram from a custom flow definition.
   */
  generateFromFlow(
    title: string,
    nodes: IActivityNode[],
    transitions: IActivityTransition[]
  ): IUmlDiagram {
    const diagram = createUmlDiagram(DiagramType.Activity, title, []);

    diagram.activityNodes = nodes;
    diagram.activityTransitions = transitions;
    diagram.plantUml = activityDiagramToPlantUml(diagram);

    return diagram;
  }

  /**
   * Extracts nodes and transitions from plan phases.
   */
  private extractFromPhases(
    phases: IPhase[],
    includeSwimlanes: boolean,
    includeDecisions: boolean
  ): {
    nodes: IActivityNode[];
    transitions: IActivityTransition[];
  } {
    const nodes: IActivityNode[] = [];
    const transitions: IActivityTransition[] = [];
    let nodeIndex = 0;

    // Add initial node
    const initialNode: IActivityNode = {
      id: 'start',
      type: 'initial',
      label: 'Start',
    };
    nodes.push(initialNode);

    let previousNodeId = 'start';

    for (const phase of phases) {
      // Create swimlane if enabled
      if (includeSwimlanes) {
        const swimlaneNode: IActivityNode = {
          id: `swimlane_${nodeIndex}`,
          type: 'swimlane',
          label: phase.name,
        };
        nodes.push(swimlaneNode);
      }

      // Create action node for the phase
      const phaseNode: IActivityNode = {
        id: `phase_${nodeIndex}`,
        type: 'action',
        label: phase.name,
        swimlane: includeSwimlanes ? phase.name : undefined,
      };
      nodes.push(phaseNode);

      // Add transition from previous node
      transitions.push({
        from: previousNodeId,
        to: phaseNode.id,
      });

      previousNodeId = phaseNode.id;
      nodeIndex++;

      // Add deliverables as sub-actions
      if (phase.deliverables && phase.deliverables.length > 0) {
        for (const deliverable of phase.deliverables) {
          const deliverableNode: IActivityNode = {
            id: `deliverable_${nodeIndex}`,
            type: 'action',
            label: deliverable,
            swimlane: includeSwimlanes ? phase.name : undefined,
          };
          nodes.push(deliverableNode);

          transitions.push({
            from: previousNodeId,
            to: deliverableNode.id,
          });

          previousNodeId = deliverableNode.id;
          nodeIndex++;
        }
      }

      // Add decision node after phase if enabled and has deliverables (potential review point)
      if (includeDecisions && phase.deliverables && phase.deliverables.length > 0) {
        const decisionNode: IActivityNode = {
          id: `decision_${nodeIndex}`,
          type: 'decision',
          label: 'Phase Review',
          swimlane: includeSwimlanes ? phase.name : undefined,
        };
        nodes.push(decisionNode);

        transitions.push({
          from: previousNodeId,
          to: decisionNode.id,
        });

        // Add merge node after decision
        const mergeNode: IActivityNode = {
          id: `merge_${nodeIndex}`,
          type: 'merge',
          label: '',
          swimlane: includeSwimlanes ? phase.name : undefined,
        };
        nodes.push(mergeNode);

        // Success path
        transitions.push({
          from: decisionNode.id,
          to: mergeNode.id,
          guard: 'approved',
        });

        // Failure path (loops back)
        transitions.push({
          from: decisionNode.id,
          to: phaseNode.id,
          guard: 'needs revision',
        });

        previousNodeId = mergeNode.id;
        nodeIndex++;
      }
    }

    // Add final node
    const finalNode: IActivityNode = {
      id: 'end',
      type: 'final',
      label: 'End',
    };
    nodes.push(finalNode);

    transitions.push({
      from: previousNodeId,
      to: finalNode.id,
    });

    return { nodes, transitions };
  }

  /**
   * Creates a node helper.
   */
  createNode(
    id: string,
    type: ActivityNodeType,
    label: string,
    swimlane?: string
  ): IActivityNode {
    return { id, type, label, swimlane };
  }

  /**
   * Creates a transition helper.
   */
  createTransition(
    from: string,
    to: string,
    guard?: string,
    label?: string
  ): IActivityTransition {
    return { from, to, guard, label };
  }

  /**
   * Generates a simple sequential activity diagram.
   */
  generateSimple(title: string, activities: string[]): IUmlDiagram {
    const nodes: IActivityNode[] = [];
    const transitions: IActivityTransition[] = [];

    // Initial node
    nodes.push({ id: 'start', type: 'initial', label: 'Start' });

    let previousId = 'start';

    // Activity nodes
    activities.forEach((activity, index) => {
      const nodeId = `activity_${index}`;
      nodes.push({ id: nodeId, type: 'action', label: activity });
      transitions.push({ from: previousId, to: nodeId });
      previousId = nodeId;
    });

    // Final node
    nodes.push({ id: 'end', type: 'final', label: 'End' });
    transitions.push({ from: previousId, to: 'end' });

    return this.generateFromFlow(title, nodes, transitions);
  }
}
