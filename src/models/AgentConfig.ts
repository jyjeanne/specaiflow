/**
 * Supported AI agent types.
 */
export type AgentType = 'claude' | 'gpt4' | 'copilot' | 'codeium' | 'custom';

/**
 * Agent capability keys.
 */
export type AgentCapability = keyof IAgentCapabilities;

/**
 * Agent capability flags.
 */
export interface IAgentCapabilities {
  /** Can generate code from specifications */
  codeGeneration: boolean;
  /** Can analyze existing code */
  codeAnalysis: boolean;
  /** Can explain code functionality */
  codeExplanation: boolean;
  /** Can generate UML diagrams */
  diagramGeneration: boolean;
  /** Can generate implementation plans */
  planGeneration: boolean;
  /** Can generate tasks from plans */
  taskGeneration: boolean;
  /** Can refactor code */
  refactoring: boolean;
  /** Can generate tests */
  testGeneration: boolean;
}

/**
 * Configuration for an AI agent.
 */
export interface IAgentConfig {
  /** Unique identifier for the agent */
  id: AgentType;
  /** Display name */
  name: string;
  /** Description of the agent */
  description: string;
  /** Icon for VS Code UI (Codicon name) */
  icon: string;
  /** Whether the agent is enabled */
  enabled: boolean;
  /** Agent capabilities */
  capabilities: IAgentCapabilities;
  /** API endpoint (if applicable) */
  apiEndpoint?: string;
  /** Model identifier (if applicable) */
  modelId?: string;
  /** Maximum context tokens */
  maxTokens?: number;
  /** Custom configuration options */
  customOptions?: Record<string, unknown>;
}

/**
 * Default capabilities - all enabled.
 */
const DEFAULT_CAPABILITIES: IAgentCapabilities = {
  codeGeneration: true,
  codeAnalysis: true,
  codeExplanation: true,
  diagramGeneration: true,
  planGeneration: true,
  taskGeneration: true,
  refactoring: true,
  testGeneration: true,
};

/**
 * Predefined agent configurations.
 */
export const AGENT_CONFIGS: Record<AgentType, IAgentConfig> = {
  claude: {
    id: 'claude',
    name: 'Claude',
    description: 'Anthropic Claude - Advanced reasoning and code generation',
    icon: 'hubot',
    enabled: true,
    capabilities: { ...DEFAULT_CAPABILITIES },
    modelId: 'claude-3-sonnet-20240229',
    maxTokens: 200000,
  },
  gpt4: {
    id: 'gpt4',
    name: 'GPT-4',
    description: 'OpenAI GPT-4 - Powerful language model with coding abilities',
    icon: 'hubot',
    enabled: true,
    capabilities: { ...DEFAULT_CAPABILITIES },
    modelId: 'gpt-4-turbo-preview',
    maxTokens: 128000,
  },
  copilot: {
    id: 'copilot',
    name: 'GitHub Copilot',
    description: 'GitHub Copilot - AI pair programmer',
    icon: 'github',
    enabled: true,
    capabilities: {
      ...DEFAULT_CAPABILITIES,
      diagramGeneration: false,
      planGeneration: false,
      taskGeneration: false,
    },
  },
  codeium: {
    id: 'codeium',
    name: 'Codeium',
    description: 'Codeium - Free AI coding assistant',
    icon: 'code',
    enabled: true,
    capabilities: {
      ...DEFAULT_CAPABILITIES,
      diagramGeneration: false,
      planGeneration: false,
      taskGeneration: false,
    },
  },
  custom: {
    id: 'custom',
    name: 'Custom Agent',
    description: 'Custom AI agent with user-defined configuration',
    icon: 'settings-gear',
    enabled: false,
    capabilities: { ...DEFAULT_CAPABILITIES },
  },
};

/**
 * Gets the configuration for an agent by ID.
 */
export function getAgentConfig(agentId: AgentType): IAgentConfig {
  return AGENT_CONFIGS[agentId] || AGENT_CONFIGS.claude;
}

/**
 * Gets all enabled agents.
 */
export function getEnabledAgents(): IAgentConfig[] {
  return Object.values(AGENT_CONFIGS).filter(agent => agent.enabled);
}

/**
 * Checks if an agent supports a specific capability.
 */
export function agentHasCapability(
  agentId: AgentType,
  capability: keyof IAgentCapabilities
): boolean {
  const config = getAgentConfig(agentId);
  return config.capabilities[capability];
}

/**
 * Gets agents that support a specific capability.
 */
export function getAgentsWithCapability(capability: keyof IAgentCapabilities): IAgentConfig[] {
  return getEnabledAgents().filter(agent => agent.capabilities[capability]);
}
