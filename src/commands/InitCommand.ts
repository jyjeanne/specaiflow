import * as vscode from 'vscode';
import * as path from 'path';

import { ServiceContainer } from '../services/ServiceContainer';
import { LoggingService } from '../services/LoggingService';
import { FileSystemService } from '../services/FileSystemService';
import { ConfigurationService } from '../services/ConfigurationService';
import { TemplateService } from '../services/TemplateService';
import { GitService } from '../services/GitService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';
import { ICommand } from './ICommand';

/**
 * Command to initialize a new SpecAiFlow project.
 * Creates the necessary folder structure and configuration files.
 */
export class InitCommand implements ICommand {
  readonly id = 'specaiflow.init';

  private readonly fileSystem: FileSystemService;
  private readonly config: ConfigurationService;
  private readonly templateService: TemplateService;
  private readonly gitService: GitService | undefined;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.fileSystem = serviceContainer.get<FileSystemService>('fileSystem');
    this.config = serviceContainer.get<ConfigurationService>('configuration');
    this.templateService = serviceContainer.get<TemplateService>('template');
    this.gitService = serviceContainer.tryGet<GitService>('git');
  }

  /**
   * Executes the init command.
   */
  async execute(): Promise<void> {
    const workspaceRoot = this.fileSystem.requireWorkspace();

    // Check if already initialized
    const specaiflowDir = path.join(workspaceRoot, '.specaiflow');
    if (await this.fileSystem.exists(specaiflowDir)) {
      const choice = await vscode.window.showWarningMessage(
        'SpecAiFlow is already initialized in this workspace. Reinitialize?',
        'Yes',
        'No'
      );
      if (choice !== 'Yes') {
        this.logger.info('Initialization cancelled by user');
        return;
      }
    }

    // Get project name
    const projectName = await this.promptProjectName(workspaceRoot);
    if (!projectName) {
      this.logger.info('Initialization cancelled - no project name provided');
      return;
    }

    // Execute with progress
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Initializing SpecAiFlow',
        cancellable: false,
      },
      async progress => {
        await this.initializeProject(workspaceRoot, projectName, progress);
      }
    );

    // Show success message with options
    const action = await vscode.window.showInformationMessage(
      `SpecAiFlow project "${projectName}" initialized successfully!`,
      'Open Specification',
      'View Structure'
    );

    if (action === 'Open Specification') {
      await this.openSpecificationTemplate(workspaceRoot);
    } else if (action === 'View Structure') {
      await this.revealInExplorer(workspaceRoot);
    }

    this.logger.info(`Project "${projectName}" initialized at: ${workspaceRoot}`);
  }

  /**
   * Executes the init command with progress reporting.
   */
  async executeWithProgress(
    progress: vscode.Progress<{ message?: string; increment?: number }>,
    _token: vscode.CancellationToken
  ): Promise<void> {
    const workspaceRoot = this.fileSystem.requireWorkspace();

    // Check if already initialized
    const specaiflowDir = path.join(workspaceRoot, '.specaiflow');
    if (await this.fileSystem.exists(specaiflowDir)) {
      throw new SpecAiFlowError(
        'SpecAiFlow is already initialized in this workspace',
        ErrorCode.ProjectAlreadyInitialized
      );
    }

    const projectName = path.basename(workspaceRoot);
    await this.initializeProject(workspaceRoot, projectName, progress);
  }

  /**
   * Prompts the user for a project name.
   */
  private async promptProjectName(workspaceRoot: string): Promise<string | undefined> {
    const defaultName = path.basename(workspaceRoot);

    return vscode.window.showInputBox({
      prompt: 'Enter the project name',
      value: defaultName,
      validateInput: value => {
        if (!value || value.trim().length === 0) {
          return 'Project name is required';
        }
        if (!/^[a-zA-Z0-9_-]+$/.test(value.trim())) {
          return 'Project name can only contain letters, numbers, hyphens, and underscores';
        }
        return undefined;
      },
    });
  }

  /**
   * Initializes the project structure.
   */
  private async initializeProject(
    workspaceRoot: string,
    projectName: string,
    progress: vscode.Progress<{ message?: string; increment?: number }>
  ): Promise<void> {
    progress.report({ message: 'Creating folder structure...', increment: 0 });

    // Create project structure using template service
    await this.templateService.createProjectStructure(workspaceRoot, (message, _increment) => {
      progress.report({ message, increment: 10 });
    });

    progress.report({ message: 'Updating configuration...', increment: 40 });

    // Update state with project name
    await this.updateProjectState(workspaceRoot, projectName);

    progress.report({ message: 'Creating specification...', increment: 60 });

    // Create initial specification from template
    await this.createInitialSpecification(workspaceRoot, projectName);

    // Initialize Git repository if enabled
    const createGitBranch = this.config.get<boolean>('createGitBranch');
    if (createGitBranch && this.gitService) {
      await this.initializeGit(projectName, progress);
    }

    progress.report({ message: 'Done!', increment: 100 });
  }

  /**
   * Initializes Git repository and creates spec branch.
   */
  private async initializeGit(
    projectName: string,
    progress: vscode.Progress<{ message?: string; increment?: number }>
  ): Promise<void> {
    if (!this.gitService) {
      return;
    }

    try {
      // Initialize Git repo if not already one
      if (!this.gitService.isRepository()) {
        progress.report({ message: 'Initializing Git repository...', increment: 70 });
        await this.gitService.init();
        this.logger.info('Initialized new Git repository');
      }

      // Check if we should create a spec branch
      progress.report({ message: 'Setting up Git branch...', increment: 80 });

      // Stage and commit initial files
      if (await this.gitService.hasChanges()) {
        await this.gitService.add('.');
        await this.gitService.commit(`Initialize SpecAiFlow project: ${projectName}`);
        this.logger.info('Created initial commit');
      }

      // Create spec branch
      progress.report({ message: 'Creating specification branch...', increment: 90 });
      const branchName = await this.gitService.createSpecBranch(projectName);
      this.logger.info(`Created spec branch: ${branchName}`);
    } catch (error) {
      // Git initialization is optional, log warning but don't fail
      this.logger.warn(`Git initialization skipped: ${String(error)}`);
    }
  }

  /**
   * Updates the project state file with project information.
   */
  private async updateProjectState(workspaceRoot: string, projectName: string): Promise<void> {
    const statePath = path.join(workspaceRoot, '.specaiflow', 'state.json');

    const state = {
      initialized: true,
      projectName,
      currentSpec: null,
      currentPlan: null,
      currentAgent: this.config.get<string>('defaultAgent'),
      tasks: [],
      recentFiles: [],
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };

    await this.fileSystem.writeJson(statePath, state);
  }

  /**
   * Creates an initial specification file from template.
   */
  private async createInitialSpecification(
    workspaceRoot: string,
    projectName: string
  ): Promise<void> {
    const specsFolder = this.config.get<string>('specsFolder');
    const specPath = path.join(workspaceRoot, specsFolder, `${projectName}-SPEC.md`);

    const variables = {
      PROJECT_NAME: projectName,
      DATE: new Date().toISOString().split('T')[0],
      AUTHOR: 'Developer',
      SPEC_NAME: `${projectName}-SPEC.md`,
      PHASE_NAME: 'Initial Setup',
    };

    await this.templateService.createFromTemplate('specification', specPath, variables);

    // Update state with current spec
    const statePath = path.join(workspaceRoot, '.specaiflow', 'state.json');
    const state = await this.fileSystem.readJson<Record<string, unknown>>(statePath);
    state.currentSpec = `${projectName}-SPEC.md`;
    state.lastUpdated = new Date().toISOString();
    await this.fileSystem.writeJson(statePath, state);
  }

  /**
   * Opens the specification template in the editor.
   */
  private async openSpecificationTemplate(workspaceRoot: string): Promise<void> {
    const specsFolder = this.config.get<string>('specsFolder');
    const statePath = path.join(workspaceRoot, '.specaiflow', 'state.json');

    try {
      const state = await this.fileSystem.readJson<{ currentSpec?: string }>(statePath);
      if (state.currentSpec) {
        const specPath = path.join(workspaceRoot, specsFolder, state.currentSpec);
        const document = await vscode.workspace.openTextDocument(specPath);
        await vscode.window.showTextDocument(document);
      }
    } catch (error) {
      this.logger.warn('Could not open specification file');
    }
  }

  /**
   * Reveals the specs folder in the explorer.
   */
  private async revealInExplorer(workspaceRoot: string): Promise<void> {
    const specsFolder = this.config.get<string>('specsFolder');
    const specsFolderUri = vscode.Uri.file(path.join(workspaceRoot, specsFolder));

    await vscode.commands.executeCommand('revealInExplorer', specsFolderUri);
  }
}
