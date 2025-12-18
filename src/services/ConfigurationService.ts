import * as vscode from 'vscode';

import { IService } from './IService';

export interface ISpecAiFlowConfig {
  defaultAgent: 'claude' | 'gpt4' | 'copilot' | 'codeium' | 'custom';
  specsFolder: string;
  plansFolder: string;
  tasksFolder: string;
  diagramsFolder: string;
  autoValidate: boolean;
  createGitBranch: boolean;
  plantUmlServer: string;
}

/**
 * Service for managing SpecAiFlow configuration settings.
 */
export class ConfigurationService implements IService {
  private readonly configSection = 'specaiflow';

  /**
   * Gets the full configuration object.
   */
  getConfig(): ISpecAiFlowConfig {
    const config = vscode.workspace.getConfiguration(this.configSection);
    return {
      defaultAgent: config.get<ISpecAiFlowConfig['defaultAgent']>('defaultAgent', 'claude'),
      specsFolder: config.get<string>('specsFolder', 'specs'),
      plansFolder: config.get<string>('plansFolder', 'plans'),
      tasksFolder: config.get<string>('tasksFolder', 'tasks'),
      diagramsFolder: config.get<string>('diagramsFolder', 'specs/diagrams'),
      autoValidate: config.get<boolean>('autoValidate', true),
      createGitBranch: config.get<boolean>('createGitBranch', true),
      plantUmlServer: config.get<string>('plantUmlServer', 'https://www.plantuml.com/plantuml'),
    };
  }

  /**
   * Gets a specific configuration value.
   */
  get<T>(key: keyof ISpecAiFlowConfig): T {
    const config = vscode.workspace.getConfiguration(this.configSection);
    return config.get<T>(key) as T;
  }

  /**
   * Updates a configuration value.
   */
  async update<T>(
    key: keyof ISpecAiFlowConfig,
    value: T,
    global = false
  ): Promise<void> {
    const config = vscode.workspace.getConfiguration(this.configSection);
    await config.update(
      key,
      value,
      global ? vscode.ConfigurationTarget.Global : vscode.ConfigurationTarget.Workspace
    );
  }

  /**
   * Gets the specs folder path for the current workspace.
   */
  getSpecsPath(): string | undefined {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      return undefined;
    }
    return vscode.Uri.joinPath(workspaceFolder.uri, this.get<string>('specsFolder')).fsPath;
  }

  /**
   * Gets the diagrams folder path for the current workspace.
   */
  getDiagramsPath(): string | undefined {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      return undefined;
    }
    return vscode.Uri.joinPath(workspaceFolder.uri, this.get<string>('diagramsFolder')).fsPath;
  }

  dispose(): void {
    // No cleanup needed
  }
}
