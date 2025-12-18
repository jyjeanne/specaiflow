import * as vscode from 'vscode';

import { IService } from '../services/IService';
import { FileSystemService } from '../services/FileSystemService';
import { ConfigurationService } from '../services/ConfigurationService';
import { LoggingService } from '../services/LoggingService';

/**
 * Status bar state information.
 */
export interface IStatusBarState {
  initialized: boolean;
  projectName?: string;
  currentSpec?: string;
  currentAgent?: string;
  taskCount?: number;
  pendingTasks?: number;
}

/**
 * Controller for managing the VS Code status bar items.
 */
export class StatusBarController implements IService {
  private mainStatusBarItem: vscode.StatusBarItem;
  private agentStatusBarItem: vscode.StatusBarItem;
  private taskStatusBarItem: vscode.StatusBarItem;
  private disposables: vscode.Disposable[] = [];
  private state: IStatusBarState = { initialized: false };
  private messageTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly logger: LoggingService
  ) {
    // Main status bar item (leftmost)
    this.mainStatusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      100
    );
    this.mainStatusBarItem.command = 'specaiflow.openSettings';
    this.mainStatusBarItem.tooltip = 'SpecAiFlow - Click to open settings';

    // Agent status bar item
    this.agentStatusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      99
    );
    this.agentStatusBarItem.command = 'specaiflow.selectAgent';
    this.agentStatusBarItem.tooltip = 'Click to select AI agent';

    // Task status bar item
    this.taskStatusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      98
    );
    this.taskStatusBarItem.command = 'specaiflow.generateTasks';
    this.taskStatusBarItem.tooltip = 'Click to view tasks';

    this.setupWatchers();
  }

  /**
   * Initializes the status bar and shows items.
   */
  async initialize(): Promise<void> {
    await this.refresh();
    this.mainStatusBarItem.show();
    this.logger.debug('StatusBarController initialized');
  }

  /**
   * Refreshes the status bar state from the workspace.
   */
  async refresh(): Promise<void> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();

    if (!workspaceRoot) {
      this.updateNotInitializedState();
      return;
    }

    const statePath = this.fileSystem.resolveWorkspacePath('.specaiflow', 'state.json');

    if (!statePath || !(await this.fileSystem.exists(statePath))) {
      this.updateNotInitializedState();
      return;
    }

    try {
      const stateData = await this.fileSystem.readJson<{
        initialized?: boolean;
        projectName?: string;
        currentSpec?: string;
        currentAgent?: string;
        tasks?: Array<{ status: string }>;
      }>(statePath);

      this.state = {
        initialized: stateData.initialized ?? false,
        projectName: stateData.projectName,
        currentSpec: stateData.currentSpec,
        currentAgent: stateData.currentAgent || this.config.get<string>('defaultAgent'),
        taskCount: stateData.tasks?.length ?? 0,
        pendingTasks: stateData.tasks?.filter(t => t.status === 'pending').length ?? 0,
      };

      this.updateInitializedState();
    } catch (error) {
      this.logger.warn('Failed to read project state, showing not initialized');
      this.updateNotInitializedState();
    }
  }

  /**
   * Updates the status bar to show not initialized state.
   */
  private updateNotInitializedState(): void {
    this.state = { initialized: false };

    this.mainStatusBarItem.text = '$(file-code) SpecAiFlow';
    this.mainStatusBarItem.tooltip = 'SpecAiFlow - Click to initialize project';
    this.mainStatusBarItem.command = 'specaiflow.init';
    this.mainStatusBarItem.backgroundColor = new vscode.ThemeColor(
      'statusBarItem.warningBackground'
    );

    this.agentStatusBarItem.hide();
    this.taskStatusBarItem.hide();
  }

  /**
   * Updates the status bar to show initialized state.
   */
  private updateInitializedState(): void {
    // Main status bar
    const projectLabel = this.state.projectName || 'Project';
    const specLabel = this.state.currentSpec
      ? ` | ${this.state.currentSpec.replace('.md', '')}`
      : '';

    this.mainStatusBarItem.text = `$(file-code) ${projectLabel}${specLabel}`;
    this.mainStatusBarItem.tooltip = `SpecAiFlow: ${projectLabel}\nCurrent Spec: ${this.state.currentSpec || 'None'}\nClick to open settings`;
    this.mainStatusBarItem.command = 'specaiflow.openSettings';
    this.mainStatusBarItem.backgroundColor = undefined;

    // Agent status bar
    const agentName = this.getAgentDisplayName(this.state.currentAgent);
    this.agentStatusBarItem.text = `$(hubot) ${agentName}`;
    this.agentStatusBarItem.tooltip = `AI Agent: ${agentName}\nClick to change`;
    this.agentStatusBarItem.show();

    // Task status bar
    if (this.state.taskCount && this.state.taskCount > 0) {
      const pendingLabel = this.state.pendingTasks
        ? `${this.state.pendingTasks}/${this.state.taskCount}`
        : `${this.state.taskCount}`;
      this.taskStatusBarItem.text = `$(checklist) ${pendingLabel}`;
      this.taskStatusBarItem.tooltip = `Tasks: ${this.state.taskCount} total, ${this.state.pendingTasks || 0} pending`;
      this.taskStatusBarItem.show();
    } else {
      this.taskStatusBarItem.hide();
    }
  }

  /**
   * Gets display name for an agent.
   */
  private getAgentDisplayName(agentId?: string): string {
    const agentNames: Record<string, string> = {
      claude: 'Claude',
      gpt4: 'GPT-4',
      copilot: 'Copilot',
      codeium: 'Codeium',
      custom: 'Custom',
    };
    return agentNames[agentId || 'claude'] || agentId || 'Claude';
  }

  /**
   * Updates the current specification display.
   */
  setCurrentSpec(specName: string | undefined): void {
    this.state.currentSpec = specName;
    if (this.state.initialized) {
      this.updateInitializedState();
    }
  }

  /**
   * Updates the current agent display.
   */
  setCurrentAgent(agentId: string): void {
    this.state.currentAgent = agentId;
    if (this.state.initialized) {
      this.updateInitializedState();
    }
  }

  /**
   * Updates the task count display.
   */
  setTaskCount(total: number, pending: number): void {
    this.state.taskCount = total;
    this.state.pendingTasks = pending;
    if (this.state.initialized) {
      this.updateInitializedState();
    }
  }

  /**
   * Shows a temporary message in the status bar.
   */
  showMessage(message: string, icon: string = 'info', timeout: number = 3000): void {
    // Clear any existing message timeout
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
    }

    const originalText = this.mainStatusBarItem.text;
    this.mainStatusBarItem.text = `$(${icon}) ${message}`;

    this.messageTimeout = setTimeout(() => {
      this.mainStatusBarItem.text = originalText;
      this.messageTimeout = undefined;
    }, timeout);
  }

  /**
   * Shows loading state in the status bar.
   */
  showLoading(message: string = 'Loading...'): void {
    this.mainStatusBarItem.text = `$(loading~spin) ${message}`;
  }

  /**
   * Hides loading state and restores normal display.
   */
  hideLoading(): void {
    if (this.state.initialized) {
      this.updateInitializedState();
    } else {
      this.updateNotInitializedState();
    }
  }

  /**
   * Sets up file watchers to auto-refresh status bar.
   */
  private setupWatchers(): void {
    // Watch for .specaiflow folder changes
    const stateWatcher = vscode.workspace.createFileSystemWatcher('**/.specaiflow/state.json');
    stateWatcher.onDidChange(() => void this.refresh());
    stateWatcher.onDidCreate(() => void this.refresh());
    stateWatcher.onDidDelete(() => void this.refresh());
    this.disposables.push(stateWatcher);

    // Watch for workspace changes
    this.disposables.push(
      vscode.workspace.onDidChangeWorkspaceFolders(() => void this.refresh())
    );

    // Watch for configuration changes
    this.disposables.push(
      vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('specaiflow')) {
          void this.refresh();
        }
      })
    );
  }

  /**
   * Gets the current state.
   */
  getState(): Readonly<IStatusBarState> {
    return { ...this.state };
  }

  /**
   * Disposes all status bar items and watchers.
   */
  dispose(): void {
    // Clear any pending message timeout
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
      this.messageTimeout = undefined;
    }

    this.mainStatusBarItem.dispose();
    this.agentStatusBarItem.dispose();
    this.taskStatusBarItem.dispose();
    this.disposables.forEach(d => d.dispose());
    this.disposables = [];
  }
}
