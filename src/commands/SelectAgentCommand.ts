import * as vscode from 'vscode';
import * as path from 'path';

import { ServiceContainer } from '../services/ServiceContainer';
import { LoggingService } from '../services/LoggingService';
import { FileSystemService } from '../services/FileSystemService';
import { ConfigurationService } from '../services/ConfigurationService';
import { ICommand } from './ICommand';
import {
  AgentType,
  IAgentConfig,
  getEnabledAgents,
} from '../models/AgentConfig';

/**
 * QuickPick item for agent selection.
 */
interface IAgentQuickPickItem extends vscode.QuickPickItem {
  agentId: AgentType;
}

/**
 * Command to select the active AI agent.
 */
export class SelectAgentCommand implements ICommand {
  readonly id = 'specaiflow.selectAgent';

  private readonly fileSystem: FileSystemService;
  private readonly config: ConfigurationService;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.fileSystem = serviceContainer.get<FileSystemService>('fileSystem');
    this.config = serviceContainer.get<ConfigurationService>('configuration');
  }

  /**
   * Executes the select agent command.
   */
  async execute(): Promise<void> {
    const currentAgent = await this.getCurrentAgent();
    const agents = getEnabledAgents();

    const items: IAgentQuickPickItem[] = agents.map(agent =>
      this.createQuickPickItem(agent, agent.id === currentAgent)
    );

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select an AI agent',
      title: 'SpecAiFlow: Select AI Agent',
      matchOnDescription: true,
      matchOnDetail: true,
    });

    if (selected) {
      await this.setAgent(selected.agentId);
      this.logger.info(`Selected AI agent: ${selected.label}`);

      void vscode.window.showInformationMessage(
        `AI Agent set to: ${selected.label}`
      );
    }
  }

  /**
   * Creates a QuickPick item for an agent.
   */
  private createQuickPickItem(
    agent: IAgentConfig,
    isCurrent: boolean
  ): IAgentQuickPickItem {
    const capabilities = this.getCapabilitySummary(agent);

    return {
      label: `$(${agent.icon}) ${agent.name}`,
      description: isCurrent ? '(current)' : undefined,
      detail: `${agent.description} | ${capabilities}`,
      agentId: agent.id,
      picked: isCurrent,
    };
  }

  /**
   * Gets a summary of agent capabilities.
   */
  private getCapabilitySummary(agent: IAgentConfig): string {
    const caps: string[] = [];

    if (agent.capabilities.codeGeneration) {
      caps.push('Code Gen');
    }
    if (agent.capabilities.planGeneration) {
      caps.push('Planning');
    }
    if (agent.capabilities.diagramGeneration) {
      caps.push('Diagrams');
    }
    if (agent.capabilities.testGeneration) {
      caps.push('Tests');
    }

    return caps.join(', ') || 'Basic';
  }

  /**
   * Gets the current agent from project state or configuration.
   */
  private async getCurrentAgent(): Promise<AgentType> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();

    if (workspaceRoot) {
      const statePath = path.join(workspaceRoot, '.specaiflow', 'state.json');

      if (await this.fileSystem.exists(statePath)) {
        try {
          const state = await this.fileSystem.readJson<{ currentAgent?: string }>(statePath);
          if (state.currentAgent && this.isValidAgentType(state.currentAgent)) {
            return state.currentAgent as AgentType;
          }
        } catch {
          // Fall through to default
        }
      }
    }

    return (this.config.get<string>('defaultAgent') as AgentType) || 'claude';
  }

  /**
   * Sets the current agent in project state and configuration.
   */
  private async setAgent(agentId: AgentType): Promise<void> {
    // Update VS Code setting
    await this.config.update('defaultAgent', agentId, true);

    // Update project state if workspace exists
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();
    if (workspaceRoot) {
      const statePath = path.join(workspaceRoot, '.specaiflow', 'state.json');

      if (await this.fileSystem.exists(statePath)) {
        try {
          const state = await this.fileSystem.readJson<Record<string, unknown>>(statePath);
          state.currentAgent = agentId;
          state.lastUpdated = new Date().toISOString();
          await this.fileSystem.writeJson(statePath, state);
        } catch (error) {
          this.logger.warn('Could not update project state with agent selection');
        }
      }
    }
  }

  /**
   * Validates if a string is a valid agent type.
   */
  private isValidAgentType(value: string): boolean {
    const validTypes: AgentType[] = ['claude', 'gpt4', 'copilot', 'codeium', 'custom'];
    return validTypes.includes(value as AgentType);
  }
}

/**
 * Command to show agent capabilities.
 */
export class ShowAgentCapabilitiesCommand implements ICommand {
  readonly id = 'specaiflow.showAgentCapabilities';

  constructor(
    _serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    // serviceContainer available for future use
  }

  /**
   * Executes the show capabilities command.
   */
  async execute(): Promise<void> {
    const agents = getEnabledAgents();

    const items: vscode.QuickPickItem[] = agents.map(agent => ({
      label: `$(${agent.icon}) ${agent.name}`,
      description: agent.description,
      detail: this.formatCapabilities(agent),
    }));

    await vscode.window.showQuickPick(items, {
      placeHolder: 'View agent capabilities',
      title: 'SpecAiFlow: Agent Capabilities',
      matchOnDescription: true,
      matchOnDetail: true,
    });

    this.logger.debug('Displayed agent capabilities');
  }

  /**
   * Formats capabilities for display.
   */
  private formatCapabilities(agent: IAgentConfig): string {
    const caps = agent.capabilities;
    const enabled: string[] = [];
    const disabled: string[] = [];

    const capLabels: Record<string, string> = {
      codeGeneration: 'Code Generation',
      codeAnalysis: 'Code Analysis',
      codeExplanation: 'Code Explanation',
      diagramGeneration: 'Diagram Generation',
      planGeneration: 'Plan Generation',
      taskGeneration: 'Task Generation',
      refactoring: 'Refactoring',
      testGeneration: 'Test Generation',
    };

    for (const [key, label] of Object.entries(capLabels)) {
      if (caps[key as keyof typeof caps]) {
        enabled.push(`$(check) ${label}`);
      } else {
        disabled.push(`$(x) ${label}`);
      }
    }

    return [...enabled, ...disabled].join(' | ');
  }
}
