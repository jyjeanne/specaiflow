import { z } from 'zod';

/**
 * UML diagram type enumeration.
 */
export enum DiagramType {
  Class = 'class',
  Component = 'component',
  Sequence = 'sequence',
  Activity = 'activity',
  State = 'state',
  UseCase = 'use-case',
}

/**
 * Visibility modifiers for class members.
 */
export enum Visibility {
  Public = '+',
  Private = '-',
  Protected = '#',
  Package = '~',
}

/**
 * Relationship types between UML elements.
 */
export enum RelationshipType {
  Association = 'association',
  Aggregation = 'aggregation',
  Composition = 'composition',
  Inheritance = 'inheritance',
  Implementation = 'implementation',
  Dependency = 'dependency',
  Usage = 'usage',
}

// ============================================================================
// Class Diagram Interfaces
// ============================================================================

/**
 * Property/field definition for a class.
 */
export interface IClassProperty {
  name: string;
  type: string;
  visibility: Visibility;
  isStatic: boolean;
  isReadonly: boolean;
  defaultValue?: string;
}

/**
 * Method parameter definition.
 */
export interface IMethodParameter {
  name: string;
  type: string;
  isOptional: boolean;
  defaultValue?: string;
}

/**
 * Method definition for a class.
 */
export interface IClassMethod {
  name: string;
  returnType: string;
  parameters: IMethodParameter[];
  visibility: Visibility;
  isStatic: boolean;
  isAbstract: boolean;
  isAsync: boolean;
}

/**
 * Interface definition (TypeScript interface).
 */
export interface IInterfaceDefinition {
  name: string;
  properties: IClassProperty[];
  methods: IClassMethod[];
  extends: string[];
  generics: string[];
  filePath?: string;
  documentation?: string;
}

/**
 * Enum member definition.
 */
export interface IEnumMember {
  name: string;
  value?: string | number;
}

/**
 * Enum definition.
 */
export interface IEnumDefinition {
  name: string;
  members: IEnumMember[];
  filePath?: string;
  documentation?: string;
}

/**
 * Class definition for UML diagrams.
 */
export interface IClassDefinition {
  name: string;
  properties: IClassProperty[];
  methods: IClassMethod[];
  isAbstract: boolean;
  extends?: string;
  implements: string[];
  generics: string[];
  filePath?: string;
  documentation?: string;
}

/**
 * Relationship between two classes/interfaces.
 */
export interface IRelationship {
  source: string;
  target: string;
  type: RelationshipType;
  label?: string;
  sourceCardinality?: string;
  targetCardinality?: string;
}

// ============================================================================
// Sequence Diagram Interfaces
// ============================================================================

/**
 * Participant in a sequence diagram.
 */
export interface ISequenceParticipant {
  id: string;
  name: string;
  type: 'actor' | 'participant' | 'boundary' | 'control' | 'entity' | 'database';
}

/**
 * Message in a sequence diagram.
 */
export interface ISequenceMessage {
  from: string;
  to: string;
  label: string;
  type: 'sync' | 'async' | 'return' | 'create' | 'destroy';
  order: number;
}

/**
 * Fragment in a sequence diagram (alt, loop, opt, etc.).
 */
export interface ISequenceFragment {
  type: 'alt' | 'opt' | 'loop' | 'par' | 'break' | 'critical' | 'ref';
  condition?: string;
  messages: ISequenceMessage[];
  alternatives?: { condition: string; messages: ISequenceMessage[] }[];
}

// ============================================================================
// Activity Diagram Interfaces
// ============================================================================

/**
 * Activity node types.
 */
export type ActivityNodeType =
  | 'initial'
  | 'final'
  | 'action'
  | 'decision'
  | 'merge'
  | 'fork'
  | 'join'
  | 'swimlane';

/**
 * Activity node in an activity diagram.
 */
export interface IActivityNode {
  id: string;
  type: ActivityNodeType;
  label: string;
  swimlane?: string;
}

/**
 * Transition between activity nodes.
 */
export interface IActivityTransition {
  from: string;
  to: string;
  guard?: string;
  label?: string;
}

// ============================================================================
// Component Diagram Interfaces
// ============================================================================

/**
 * Component in a component diagram.
 */
export interface IComponent {
  id: string;
  name: string;
  stereotype?: string;
  interfaces: {
    provided: string[];
    required: string[];
  };
  subComponents: IComponent[];
}

/**
 * Component relationship/connection.
 */
export interface IComponentConnection {
  from: string;
  to: string;
  interface?: string;
  type: 'uses' | 'provides' | 'depends';
}

// ============================================================================
// State Diagram Interfaces
// ============================================================================

/**
 * State type in a state diagram.
 */
export type StateType = 'initial' | 'final' | 'simple' | 'composite' | 'choice' | 'fork' | 'join' | 'history';

/**
 * State in a state diagram.
 */
export interface IState {
  id: string;
  name: string;
  type: StateType;
  description?: string;
  entryAction?: string;
  exitAction?: string;
  doActivity?: string;
  substates?: IState[];
}

/**
 * Transition between states.
 */
export interface IStateTransition {
  from: string;
  to: string;
  trigger?: string;
  guard?: string;
  action?: string;
}

// ============================================================================
// UML Diagram Metadata
// ============================================================================

/**
 * UML diagram metadata.
 */
export interface IUmlDiagramMetadata {
  id: string;
  title: string;
  type: DiagramType;
  version: string;
  createdAt: Date;
  updatedAt: Date;
  author: string;
  sourceFiles: string[];
  specificationId?: string;
  planId?: string;
}

/**
 * Complete UML diagram structure.
 */
export interface IUmlDiagram {
  metadata: IUmlDiagramMetadata;
  // Class diagram data
  classes?: IClassDefinition[];
  interfaces?: IInterfaceDefinition[];
  enums?: IEnumDefinition[];
  relationships?: IRelationship[];
  // Sequence diagram data
  participants?: ISequenceParticipant[];
  messages?: ISequenceMessage[];
  fragments?: ISequenceFragment[];
  // Activity diagram data
  activityNodes?: IActivityNode[];
  activityTransitions?: IActivityTransition[];
  // Component diagram data
  components?: IComponent[];
  componentConnections?: IComponentConnection[];
  // State diagram data
  states?: IState[];
  stateTransitions?: IStateTransition[];
  // Raw PlantUML output
  plantUml?: string;
}

/**
 * UML diagram file representation.
 */
export interface IUmlDiagramFile {
  path: string;
  name: string;
  metadata: IUmlDiagramMetadata;
}

/**
 * Options for generating UML diagrams.
 */
export interface IUmlGenerationOptions {
  type: DiagramType;
  sourcePaths: string[];
  outputPath?: string;
  title?: string;
  includePrivate?: boolean;
  includeProtected?: boolean;
  excludePatterns?: string[];
  maxDepth?: number;
  showRelationships?: boolean;
  showMethods?: boolean;
  showProperties?: boolean;
}

// ============================================================================
// Zod Schemas for Validation
// ============================================================================

/**
 * Class property schema.
 */
export const ClassPropertySchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  visibility: z.nativeEnum(Visibility),
  isStatic: z.boolean(),
  isReadonly: z.boolean(),
  defaultValue: z.string().optional(),
});

/**
 * Method parameter schema.
 */
export const MethodParameterSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  isOptional: z.boolean(),
  defaultValue: z.string().optional(),
});

/**
 * Class method schema.
 */
export const ClassMethodSchema = z.object({
  name: z.string().min(1),
  returnType: z.string().min(1),
  parameters: z.array(MethodParameterSchema),
  visibility: z.nativeEnum(Visibility),
  isStatic: z.boolean(),
  isAbstract: z.boolean(),
  isAsync: z.boolean(),
});

/**
 * Interface definition schema.
 */
export const InterfaceDefinitionSchema = z.object({
  name: z.string().min(1),
  properties: z.array(ClassPropertySchema),
  methods: z.array(ClassMethodSchema),
  extends: z.array(z.string()),
  generics: z.array(z.string()),
  filePath: z.string().optional(),
  documentation: z.string().optional(),
});

/**
 * Enum member schema.
 */
export const EnumMemberSchema = z.object({
  name: z.string().min(1),
  value: z.union([z.string(), z.number()]).optional(),
});

/**
 * Enum definition schema.
 */
export const EnumDefinitionSchema = z.object({
  name: z.string().min(1),
  members: z.array(EnumMemberSchema),
  filePath: z.string().optional(),
  documentation: z.string().optional(),
});

/**
 * Class definition schema.
 */
export const ClassDefinitionSchema = z.object({
  name: z.string().min(1),
  properties: z.array(ClassPropertySchema),
  methods: z.array(ClassMethodSchema),
  isAbstract: z.boolean(),
  extends: z.string().optional(),
  implements: z.array(z.string()),
  generics: z.array(z.string()),
  filePath: z.string().optional(),
  documentation: z.string().optional(),
});

/**
 * Relationship schema.
 */
export const RelationshipSchema = z.object({
  source: z.string().min(1),
  target: z.string().min(1),
  type: z.nativeEnum(RelationshipType),
  label: z.string().optional(),
  sourceCardinality: z.string().optional(),
  targetCardinality: z.string().optional(),
});

/**
 * UML diagram metadata schema.
 */
export const UmlDiagramMetadataSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.nativeEnum(DiagramType),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  createdAt: z.date(),
  updatedAt: z.date(),
  author: z.string(),
  sourceFiles: z.array(z.string()),
  specificationId: z.string().optional(),
  planId: z.string().optional(),
});

/**
 * UML diagram schema.
 */
export const UmlDiagramSchema = z.object({
  metadata: UmlDiagramMetadataSchema,
  classes: z.array(ClassDefinitionSchema).optional(),
  interfaces: z.array(InterfaceDefinitionSchema).optional(),
  enums: z.array(EnumDefinitionSchema).optional(),
  relationships: z.array(RelationshipSchema).optional(),
  plantUml: z.string().optional(),
});

/**
 * Validated UML diagram type.
 */
export type ValidatedUmlDiagram = z.infer<typeof UmlDiagramSchema>;

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Generates a unique diagram ID.
 */
function generateDiagramId(title: string, type: DiagramType): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .substring(0, 30);
  const timestamp = Date.now().toString(36);
  return `uml-${type}-${slug}-${timestamp}`;
}

/**
 * Creates a new UML diagram with default values.
 */
export function createUmlDiagram(
  type: DiagramType,
  title: string,
  sourceFiles: string[] = [],
  author = 'Unknown'
): IUmlDiagram {
  const now = new Date();
  const id = generateDiagramId(title, type);

  return {
    metadata: {
      id,
      title,
      type,
      version: '0.1.0',
      createdAt: now,
      updatedAt: now,
      author,
      sourceFiles,
    },
    classes: type === DiagramType.Class ? [] : undefined,
    interfaces: type === DiagramType.Class ? [] : undefined,
    enums: type === DiagramType.Class ? [] : undefined,
    relationships: type === DiagramType.Class ? [] : undefined,
    participants: type === DiagramType.Sequence ? [] : undefined,
    messages: type === DiagramType.Sequence ? [] : undefined,
    fragments: type === DiagramType.Sequence ? [] : undefined,
    activityNodes: type === DiagramType.Activity ? [] : undefined,
    activityTransitions: type === DiagramType.Activity ? [] : undefined,
    components: type === DiagramType.Component ? [] : undefined,
    componentConnections: type === DiagramType.Component ? [] : undefined,
    states: type === DiagramType.State ? [] : undefined,
    stateTransitions: type === DiagramType.State ? [] : undefined,
  };
}

/**
 * Creates a class definition.
 */
export function createClassDefinition(
  name: string,
  options: Partial<Omit<IClassDefinition, 'name'>> = {}
): IClassDefinition {
  return {
    name,
    properties: options.properties ?? [],
    methods: options.methods ?? [],
    isAbstract: options.isAbstract ?? false,
    extends: options.extends,
    implements: options.implements ?? [],
    generics: options.generics ?? [],
    filePath: options.filePath,
    documentation: options.documentation,
  };
}

/**
 * Creates an interface definition.
 */
export function createInterfaceDefinition(
  name: string,
  options: Partial<Omit<IInterfaceDefinition, 'name'>> = {}
): IInterfaceDefinition {
  return {
    name,
    properties: options.properties ?? [],
    methods: options.methods ?? [],
    extends: options.extends ?? [],
    generics: options.generics ?? [],
    filePath: options.filePath,
    documentation: options.documentation,
  };
}

/**
 * Creates a class property.
 */
export function createClassProperty(
  name: string,
  type: string,
  visibility: Visibility = Visibility.Public,
  options: Partial<Omit<IClassProperty, 'name' | 'type' | 'visibility'>> = {}
): IClassProperty {
  return {
    name,
    type,
    visibility,
    isStatic: options.isStatic ?? false,
    isReadonly: options.isReadonly ?? false,
    defaultValue: options.defaultValue,
  };
}

/**
 * Creates a class method.
 */
export function createClassMethod(
  name: string,
  returnType: string,
  parameters: IMethodParameter[] = [],
  visibility: Visibility = Visibility.Public,
  options: Partial<Omit<IClassMethod, 'name' | 'returnType' | 'parameters' | 'visibility'>> = {}
): IClassMethod {
  return {
    name,
    returnType,
    parameters,
    visibility,
    isStatic: options.isStatic ?? false,
    isAbstract: options.isAbstract ?? false,
    isAsync: options.isAsync ?? false,
  };
}

/**
 * Creates a relationship between classes/interfaces.
 */
export function createRelationship(
  source: string,
  target: string,
  type: RelationshipType,
  options: Partial<Omit<IRelationship, 'source' | 'target' | 'type'>> = {}
): IRelationship {
  return {
    source,
    target,
    type,
    label: options.label,
    sourceCardinality: options.sourceCardinality,
    targetCardinality: options.targetCardinality,
  };
}

// ============================================================================
// PlantUML Conversion Functions
// ============================================================================

/**
 * Escapes special characters for PlantUML compatibility.
 * PlantUML has issues with certain characters in names and types.
 */
export function escapePlantUmlString(str: string): string {
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;');
}

/**
 * Escapes type strings for PlantUML (preserves generic syntax).
 * Only escapes braces, not angle brackets (used for generics).
 */
export function escapePlantUmlType(type: string): string {
  return type
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;');
}

/**
 * Converts visibility to PlantUML symbol.
 */
export function visibilityToPlantUml(visibility: Visibility): string {
  return visibility;
}

/**
 * Converts a class definition to PlantUML syntax.
 */
export function classToPlantUml(classDef: IClassDefinition): string {
  const lines: string[] = [];

  // Class declaration
  const abstractPrefix = classDef.isAbstract ? 'abstract ' : '';
  const generics = classDef.generics.length > 0 ? `<${classDef.generics.join(', ')}>` : '';
  lines.push(`${abstractPrefix}class ${classDef.name}${generics} {`);

  // Properties
  for (const prop of classDef.properties) {
    const staticPrefix = prop.isStatic ? '{static} ' : '';
    const readonlyPrefix = prop.isReadonly ? '{readonly} ' : '';
    lines.push(`  ${visibilityToPlantUml(prop.visibility)}${staticPrefix}${readonlyPrefix}${prop.name}: ${escapePlantUmlType(prop.type)}`);
  }

  // Separator if both properties and methods exist
  if (classDef.properties.length > 0 && classDef.methods.length > 0) {
    lines.push('  --');
  }

  // Methods
  for (const method of classDef.methods) {
    const staticPrefix = method.isStatic ? '{static} ' : '';
    const abstractPrefix = method.isAbstract ? '{abstract} ' : '';
    const params = method.parameters
      .map(p => `${p.name}${p.isOptional ? '?' : ''}: ${escapePlantUmlType(p.type)}`)
      .join(', ');
    lines.push(
      `  ${visibilityToPlantUml(method.visibility)}${staticPrefix}${abstractPrefix}${method.name}(${params}): ${escapePlantUmlType(method.returnType)}`
    );
  }

  lines.push('}');

  return lines.join('\n');
}

/**
 * Converts an interface definition to PlantUML syntax.
 */
export function interfaceToPlantUml(interfaceDef: IInterfaceDefinition): string {
  const lines: string[] = [];

  // Interface declaration
  const generics = interfaceDef.generics.length > 0 ? `<${interfaceDef.generics.join(', ')}>` : '';
  lines.push(`interface ${interfaceDef.name}${generics} {`);

  // Properties
  for (const prop of interfaceDef.properties) {
    lines.push(`  ${visibilityToPlantUml(prop.visibility)}${prop.name}: ${escapePlantUmlType(prop.type)}`);
  }

  // Methods
  for (const method of interfaceDef.methods) {
    const params = method.parameters
      .map(p => `${p.name}${p.isOptional ? '?' : ''}: ${escapePlantUmlType(p.type)}`)
      .join(', ');
    lines.push(`  ${visibilityToPlantUml(method.visibility)}${method.name}(${params}): ${escapePlantUmlType(method.returnType)}`);
  }

  lines.push('}');

  return lines.join('\n');
}

/**
 * Converts an enum definition to PlantUML syntax.
 */
export function enumToPlantUml(enumDef: IEnumDefinition): string {
  const lines: string[] = [];

  lines.push(`enum ${enumDef.name} {`);

  for (const member of enumDef.members) {
    if (member.value !== undefined) {
      lines.push(`  ${member.name} = ${member.value}`);
    } else {
      lines.push(`  ${member.name}`);
    }
  }

  lines.push('}');

  return lines.join('\n');
}

/**
 * Converts a relationship to PlantUML syntax.
 */
export function relationshipToPlantUml(rel: IRelationship): string {
  let arrow: string;

  switch (rel.type) {
    case RelationshipType.Inheritance:
      arrow = '--|>';
      break;
    case RelationshipType.Implementation:
      arrow = '..|>';
      break;
    case RelationshipType.Composition:
      arrow = '*--';
      break;
    case RelationshipType.Aggregation:
      arrow = 'o--';
      break;
    case RelationshipType.Association:
      arrow = '-->';
      break;
    case RelationshipType.Dependency:
      arrow = '..>';
      break;
    case RelationshipType.Usage:
      arrow = '..>';
      break;
    default:
      arrow = '-->';
  }

  const sourceCard = rel.sourceCardinality ? `"${rel.sourceCardinality}" ` : '';
  const targetCard = rel.targetCardinality ? ` "${rel.targetCardinality}"` : '';
  const label = rel.label ? ` : ${rel.label}` : '';

  return `${rel.source} ${sourceCard}${arrow}${targetCard} ${rel.target}${label}`;
}

/**
 * Converts a complete class diagram to PlantUML.
 */
export function classDiagramToPlantUml(diagram: IUmlDiagram): string {
  const lines: string[] = [];

  lines.push('@startuml');
  lines.push(`title ${escapePlantUmlString(diagram.metadata.title)}`);
  lines.push('');

  // Styling
  lines.push('skinparam classAttributeIconSize 0');
  lines.push('skinparam classFontStyle bold');
  lines.push('');

  // Enums
  if (diagram.enums && diagram.enums.length > 0) {
    for (const enumDef of diagram.enums) {
      lines.push(enumToPlantUml(enumDef));
      lines.push('');
    }
  }

  // Interfaces
  if (diagram.interfaces && diagram.interfaces.length > 0) {
    for (const interfaceDef of diagram.interfaces) {
      lines.push(interfaceToPlantUml(interfaceDef));
      lines.push('');
    }
  }

  // Classes
  if (diagram.classes && diagram.classes.length > 0) {
    for (const classDef of diagram.classes) {
      lines.push(classToPlantUml(classDef));
      lines.push('');
    }
  }

  // Relationships
  if (diagram.relationships && diagram.relationships.length > 0) {
    lines.push("' Relationships");
    for (const rel of diagram.relationships) {
      lines.push(relationshipToPlantUml(rel));
    }
    lines.push('');
  }

  lines.push('@enduml');

  return lines.join('\n');
}

// ============================================================================
// Sequence Diagram PlantUML Conversion
// ============================================================================

/**
 * Converts a participant to PlantUML syntax.
 */
export function participantToPlantUml(participant: ISequenceParticipant): string {
  const typeKeyword = participant.type === 'actor' ? 'actor' : participant.type;
  const name = escapePlantUmlString(participant.name);
  return `${typeKeyword} "${name}" as ${participant.id}`;
}

/**
 * Converts a message to PlantUML syntax.
 */
export function messageToPlantUml(message: ISequenceMessage): string {
  let arrow: string;
  switch (message.type) {
    case 'sync':
      arrow = '->';
      break;
    case 'async':
      arrow = '->>';
      break;
    case 'return':
      arrow = '-->';
      break;
    case 'create':
      arrow = '->*';
      break;
    case 'destroy':
      arrow = '->x';
      break;
    default:
      arrow = '->';
  }
  const label = escapePlantUmlString(message.label);
  return `${message.from} ${arrow} ${message.to}: ${label}`;
}

/**
 * Converts a fragment to PlantUML syntax.
 */
export function fragmentToPlantUml(fragment: ISequenceFragment): string[] {
  const lines: string[] = [];
  const condition = fragment.condition ? ` ${escapePlantUmlString(fragment.condition)}` : '';

  lines.push(`${fragment.type}${condition}`);

  for (const message of fragment.messages) {
    lines.push(`  ${messageToPlantUml(message)}`);
  }

  if (fragment.alternatives) {
    for (const alt of fragment.alternatives) {
      lines.push(`else ${escapePlantUmlString(alt.condition)}`);
      for (const message of alt.messages) {
        lines.push(`  ${messageToPlantUml(message)}`);
      }
    }
  }

  lines.push('end');

  return lines;
}

/**
 * Converts a complete sequence diagram to PlantUML.
 */
export function sequenceDiagramToPlantUml(diagram: IUmlDiagram): string {
  const lines: string[] = [];

  lines.push('@startuml');
  lines.push(`title ${escapePlantUmlString(diagram.metadata.title)}`);
  lines.push('');

  // Styling
  lines.push('skinparam sequenceMessageAlign center');
  lines.push('skinparam responseMessageBelowArrow true');
  lines.push('');

  // Participants
  if (diagram.participants && diagram.participants.length > 0) {
    for (const participant of diagram.participants) {
      lines.push(participantToPlantUml(participant));
    }
    lines.push('');
  }

  // Messages (sorted by order)
  if (diagram.messages && diagram.messages.length > 0) {
    const sortedMessages = [...diagram.messages].sort((a, b) => a.order - b.order);
    for (const message of sortedMessages) {
      lines.push(messageToPlantUml(message));
    }
    lines.push('');
  }

  // Fragments
  if (diagram.fragments && diagram.fragments.length > 0) {
    for (const fragment of diagram.fragments) {
      lines.push(...fragmentToPlantUml(fragment));
    }
    lines.push('');
  }

  lines.push('@enduml');

  return lines.join('\n');
}

// ============================================================================
// Activity Diagram PlantUML Conversion
// ============================================================================

/**
 * Converts an activity node to PlantUML syntax.
 */
export function activityNodeToPlantUml(node: IActivityNode): string {
  const label = escapePlantUmlString(node.label);

  switch (node.type) {
    case 'initial':
      return '(*) --> ';
    case 'final':
      return '--> (*)';
    case 'action':
      return `:${label};`;
    case 'decision':
      return `if (${label}) then (yes)`;
    case 'merge':
      return 'endif';
    case 'fork':
      return 'fork';
    case 'join':
      return 'end fork';
    case 'swimlane':
      return `|${label}|`;
    default:
      return `:${label};`;
  }
}

/**
 * Converts an activity transition to PlantUML syntax.
 */
export function activityTransitionToPlantUml(transition: IActivityTransition): string {
  const guard = transition.guard ? `[${escapePlantUmlString(transition.guard)}]` : '';
  const label = transition.label ? `: ${escapePlantUmlString(transition.label)}` : '';
  return `${guard}${label}`;
}

/**
 * Converts a complete activity diagram to PlantUML.
 */
export function activityDiagramToPlantUml(diagram: IUmlDiagram): string {
  const lines: string[] = [];

  lines.push('@startuml');
  lines.push(`title ${escapePlantUmlString(diagram.metadata.title)}`);
  lines.push('');

  // Styling
  lines.push('skinparam activityFontSize 14');
  lines.push('skinparam activityArrowFontSize 12');
  lines.push('');

  // Start
  lines.push('start');
  lines.push('');

  // Process nodes and transitions using the transition graph
  if (diagram.activityNodes && diagram.activityNodes.length > 0 && diagram.activityTransitions) {
    // Build a map of nodes for lookup
    const nodeMap = new Map<string, IActivityNode>();
    for (const node of diagram.activityNodes) {
      nodeMap.set(node.id, node);
    }

    // Build adjacency list from transitions
    const outgoing = new Map<string, IActivityTransition[]>();
    for (const transition of diagram.activityTransitions) {
      const existing = outgoing.get(transition.from) || [];
      existing.push(transition);
      outgoing.set(transition.from, existing);
    }

    // Track rendered nodes to avoid duplicates
    const rendered = new Set<string>();

    // Get the first transition from 'start'
    const startTransitions = outgoing.get('start') || [];

    // Linear traversal following transitions
    let currentNodeId = startTransitions.length > 0 ? startTransitions[0].to : null;
    let currentSwimlane: string | undefined;

    while (currentNodeId) {
      const node = nodeMap.get(currentNodeId);
      if (!node || rendered.has(currentNodeId)) {
        break;
      }

      // Handle swimlane change
      if (node.swimlane && node.swimlane !== currentSwimlane) {
        lines.push(`|${escapePlantUmlString(node.swimlane)}|`);
        currentSwimlane = node.swimlane;
      }

      rendered.add(currentNodeId);

      // Render based on type
      if (node.type === 'final') {
        // Will add stop at end
        break;
      } else if (node.type === 'action') {
        lines.push(`:${escapePlantUmlString(node.label)};`);
      } else if (node.type === 'decision') {
        const transitions = outgoing.get(currentNodeId) || [];
        const approvedTransition = transitions.find(t => t.guard === 'approved');
        const revisionTransition = transitions.find(t => t.guard === 'needs revision');

        if (approvedTransition && revisionTransition) {
          lines.push(`if (${escapePlantUmlString(node.label)}?) then (approved)`);
          // Continue with approved path after endif
          lines.push('else (needs revision)');
          lines.push('  :Revise;');
          lines.push('endif');
          // Continue to the approved path
          currentNodeId = approvedTransition.to;
          continue;
        }
      } else if (node.type === 'merge') {
        // Skip merge nodes - they're implicit
      }

      // Move to next node
      const nextTransitions = outgoing.get(currentNodeId) || [];
      currentNodeId = nextTransitions.length > 0 ? nextTransitions[0].to : null;
    }

    lines.push('');
  }

  // End
  lines.push('stop');
  lines.push('');

  lines.push('@enduml');

  return lines.join('\n');
}

// ============================================================================
// State Diagram PlantUML Conversion
// ============================================================================

/**
 * Converts a state to PlantUML syntax.
 */
export function stateToPlantUml(state: IState): string[] {
  const lines: string[] = [];
  const name = escapePlantUmlString(state.name);

  switch (state.type) {
    case 'initial':
      lines.push(`[*] --> ${state.id}`);
      break;
    case 'final':
      lines.push(`${state.id} --> [*]`);
      break;
    case 'choice':
      lines.push(`state ${state.id} <<choice>>`);
      break;
    case 'fork':
      lines.push(`state ${state.id} <<fork>>`);
      break;
    case 'join':
      lines.push(`state ${state.id} <<join>>`);
      break;
    case 'history':
      lines.push(`state ${state.id} <<history>>`);
      break;
    case 'composite':
      lines.push(`state "${name}" as ${state.id} {`);
      if (state.substates) {
        for (const substate of state.substates) {
          const substateLines = stateToPlantUml(substate);
          for (const line of substateLines) {
            lines.push(`  ${line}`);
          }
        }
      }
      lines.push('}');
      break;
    default: // simple state
      lines.push(`state "${name}" as ${state.id}`);
      if (state.description) {
        lines.push(`${state.id} : ${escapePlantUmlString(state.description)}`);
      }
      if (state.entryAction) {
        lines.push(`${state.id} : entry / ${escapePlantUmlString(state.entryAction)}`);
      }
      if (state.doActivity) {
        lines.push(`${state.id} : do / ${escapePlantUmlString(state.doActivity)}`);
      }
      if (state.exitAction) {
        lines.push(`${state.id} : exit / ${escapePlantUmlString(state.exitAction)}`);
      }
  }

  return lines;
}

/**
 * Converts a state transition to PlantUML syntax.
 */
export function stateTransitionToPlantUml(transition: IStateTransition): string {
  let label = '';

  if (transition.trigger || transition.guard || transition.action) {
    const parts: string[] = [];
    if (transition.trigger) {
      parts.push(escapePlantUmlString(transition.trigger));
    }
    if (transition.guard) {
      parts.push(`[${escapePlantUmlString(transition.guard)}]`);
    }
    if (transition.action) {
      parts.push(`/ ${escapePlantUmlString(transition.action)}`);
    }
    label = ` : ${parts.join(' ')}`;
  }

  return `${transition.from} --> ${transition.to}${label}`;
}

/**
 * Converts a complete state diagram to PlantUML.
 */
export function stateDiagramToPlantUml(diagram: IUmlDiagram): string {
  const lines: string[] = [];

  lines.push('@startuml');
  lines.push(`title ${escapePlantUmlString(diagram.metadata.title)}`);
  lines.push('');

  // Styling
  lines.push('skinparam state {');
  lines.push('  BackgroundColor LightBlue');
  lines.push('  BorderColor DarkBlue');
  lines.push('  FontSize 12');
  lines.push('}');
  lines.push('');

  // States
  if (diagram.states && diagram.states.length > 0) {
    for (const state of diagram.states) {
      const stateLines = stateToPlantUml(state);
      lines.push(...stateLines);
    }
    lines.push('');
  }

  // Transitions
  if (diagram.stateTransitions && diagram.stateTransitions.length > 0) {
    for (const transition of diagram.stateTransitions) {
      lines.push(stateTransitionToPlantUml(transition));
    }
    lines.push('');
  }

  lines.push('@enduml');

  return lines.join('\n');
}

// ============================================================================
// Icon Helpers
// ============================================================================

/**
 * Gets the VS Code icon for a diagram type.
 */
export function getDiagramTypeIcon(type: DiagramType): string {
  switch (type) {
    case DiagramType.Class:
      return 'symbol-class';
    case DiagramType.Component:
      return 'extensions';
    case DiagramType.Sequence:
      return 'list-ordered';
    case DiagramType.Activity:
      return 'git-merge';
    case DiagramType.State:
      return 'circle-outline';
    case DiagramType.UseCase:
      return 'person';
    default:
      return 'file';
  }
}

/**
 * Gets human-readable name for diagram type.
 */
export function getDiagramTypeName(type: DiagramType): string {
  switch (type) {
    case DiagramType.Class:
      return 'Class Diagram';
    case DiagramType.Component:
      return 'Component Diagram';
    case DiagramType.Sequence:
      return 'Sequence Diagram';
    case DiagramType.Activity:
      return 'Activity Diagram';
    case DiagramType.State:
      return 'State Diagram';
    case DiagramType.UseCase:
      return 'Use Case Diagram';
    default:
      return 'UML Diagram';
  }
}
