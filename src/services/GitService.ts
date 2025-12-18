import simpleGit, { SimpleGit, StatusResult, BranchSummary } from 'simple-git';

import { IService, IAsyncInitializableService } from './IService';
import { FileSystemService } from './FileSystemService';
import { LoggingService } from './LoggingService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';

/**
 * Git repository status.
 */
export interface IGitStatus {
  isRepo: boolean;
  branch: string;
  ahead: number;
  behind: number;
  staged: number;
  modified: number;
  untracked: number;
  conflicted: number;
}

/**
 * Branch information.
 */
export interface IBranchInfo {
  name: string;
  current: boolean;
  commit: string;
  label?: string;
}

/**
 * Service for Git operations using simple-git.
 */
export class GitService implements IService, IAsyncInitializableService {
  private git: SimpleGit | null = null;
  private workspaceRoot: string | undefined;
  private isGitRepo: boolean = false;

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Initializes the Git service.
   */
  async initializeAsync(): Promise<void> {
    this.workspaceRoot = this.fileSystem.getWorkspaceRoot();

    if (!this.workspaceRoot) {
      this.logger.debug('No workspace root, GitService not initialized');
      return;
    }

    this.git = simpleGit(this.workspaceRoot);

    try {
      this.isGitRepo = await this.git.checkIsRepo();
      this.logger.debug(`GitService initialized, isRepo: ${this.isGitRepo}`);
    } catch (error) {
      this.logger.warn('Failed to check if directory is a git repo');
      this.isGitRepo = false;
    }
  }

  /**
   * Checks if the current workspace is a Git repository.
   */
  isRepository(): boolean {
    return this.isGitRepo;
  }

  /**
   * Initializes a new Git repository.
   */
  async init(): Promise<void> {
    this.ensureGit();

    if (this.isGitRepo) {
      throw new SpecAiFlowError(
        'Directory is already a Git repository',
        ErrorCode.GitNotInitialized
      );
    }

    await this.git!.init();
    this.isGitRepo = true;
    this.logger.info('Initialized new Git repository');
  }

  /**
   * Gets the current repository status.
   */
  async getStatus(): Promise<IGitStatus> {
    this.ensureGit();

    if (!this.isGitRepo) {
      return {
        isRepo: false,
        branch: '',
        ahead: 0,
        behind: 0,
        staged: 0,
        modified: 0,
        untracked: 0,
        conflicted: 0,
      };
    }

    try {
      const status: StatusResult = await this.git!.status();

      return {
        isRepo: true,
        branch: status.current || 'HEAD',
        ahead: status.ahead,
        behind: status.behind,
        staged: status.staged.length,
        modified: status.modified.length,
        untracked: status.not_added.length,
        conflicted: status.conflicted.length,
      };
    } catch (error) {
      this.logger.error('Failed to get git status');
      throw new SpecAiFlowError(
        'Failed to get Git status',
        ErrorCode.GitNotInitialized,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Gets the current branch name.
   */
  async getCurrentBranch(): Promise<string> {
    this.ensureRepo();

    const status = await this.git!.status();
    return status.current || 'HEAD';
  }

  /**
   * Gets all branches.
   */
  async getBranches(): Promise<IBranchInfo[]> {
    this.ensureRepo();

    const summary: BranchSummary = await this.git!.branch();

    return Object.entries(summary.branches).map(([name, branch]) => ({
      name,
      current: branch.current,
      commit: branch.commit,
      label: branch.label,
    }));
  }

  /**
   * Creates a new branch.
   */
  async createBranch(branchName: string, checkout: boolean = true): Promise<void> {
    this.ensureRepo();

    // Validate branch name
    if (!this.isValidBranchName(branchName)) {
      throw new SpecAiFlowError(
        `Invalid branch name: ${branchName}`,
        ErrorCode.InvalidArgument
      );
    }

    // Check if branch already exists
    const branches = await this.getBranches();
    if (branches.some(b => b.name === branchName)) {
      throw new SpecAiFlowError(
        `Branch '${branchName}' already exists`,
        ErrorCode.GitBranchExists
      );
    }

    if (checkout) {
      await this.git!.checkoutLocalBranch(branchName);
      this.logger.info(`Created and checked out branch: ${branchName}`);
    } else {
      await this.git!.branch([branchName]);
      this.logger.info(`Created branch: ${branchName}`);
    }
  }

  /**
   * Checks out an existing branch.
   */
  async checkout(branchName: string): Promise<void> {
    this.ensureRepo();

    await this.git!.checkout(branchName);
    this.logger.info(`Checked out branch: ${branchName}`);
  }

  /**
   * Creates a branch for a specification.
   */
  async createSpecBranch(specName: string): Promise<string> {
    const sanitizedName = this.sanitizeBranchName(specName);
    const branchName = `spec/${sanitizedName}`;

    try {
      await this.createBranch(branchName, true);
      return branchName;
    } catch (error) {
      if (error instanceof SpecAiFlowError && error.code === ErrorCode.GitBranchExists) {
        // Branch exists, just checkout
        await this.checkout(branchName);
        return branchName;
      }
      throw error;
    }
  }

  /**
   * Creates a branch for a feature.
   */
  async createFeatureBranch(featureName: string): Promise<string> {
    const sanitizedName = this.sanitizeBranchName(featureName);
    const branchName = `feature/${sanitizedName}`;

    await this.createBranch(branchName, true);
    return branchName;
  }

  /**
   * Stages files for commit.
   */
  async add(files: string | string[] = '.'): Promise<void> {
    this.ensureRepo();

    const fileList = Array.isArray(files) ? files : [files];
    await this.git!.add(fileList);
    this.logger.debug(`Staged files: ${fileList.join(', ')}`);
  }

  /**
   * Creates a commit.
   */
  async commit(message: string, options: { amend?: boolean } = {}): Promise<string> {
    this.ensureRepo();

    if (!message || message.trim().length === 0) {
      throw new SpecAiFlowError('Commit message cannot be empty', ErrorCode.InvalidArgument);
    }

    try {
      const commitOptions = options.amend ? ['--amend'] : [];
      const result = await this.git!.commit(message, commitOptions);
      this.logger.info(`Created commit: ${result.commit}`);
      return result.commit;
    } catch (error) {
      throw new SpecAiFlowError(
        'Failed to create commit',
        ErrorCode.GitCommitFailed,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Creates a commit for a specification.
   */
  async commitSpec(specName: string, action: 'create' | 'update' = 'create'): Promise<string> {
    const actionVerb = action === 'create' ? 'Add' : 'Update';
    const message = `${actionVerb} specification: ${specName}`;

    await this.add('.');
    return this.commit(message);
  }

  /**
   * Gets the commit log.
   */
  async getLog(maxCount: number = 10): Promise<Array<{
    hash: string;
    date: string;
    message: string;
    author: string;
  }>> {
    this.ensureRepo();

    const log = await this.git!.log({ maxCount });

    return log.all.map(entry => ({
      hash: entry.hash,
      date: entry.date,
      message: entry.message,
      author: entry.author_name,
    }));
  }

  /**
   * Checks if there are uncommitted changes.
   */
  async hasChanges(): Promise<boolean> {
    const status = await this.getStatus();
    return status.staged > 0 || status.modified > 0 || status.untracked > 0;
  }

  /**
   * Gets a git config value.
   */
  async getConfig(key: string): Promise<string | undefined> {
    if (!this.git) {
      return undefined;
    }

    try {
      const result = await this.git.getConfig(key);
      return result.value || undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Gets the git user name from config.
   */
  async getUserName(): Promise<string | undefined> {
    return this.getConfig('user.name');
  }

  /**
   * Gets the git user email from config.
   */
  async getUserEmail(): Promise<string | undefined> {
    return this.getConfig('user.email');
  }

  /**
   * Gets diff for staged changes.
   */
  async getDiffStaged(): Promise<string> {
    this.ensureRepo();
    return this.git!.diff(['--cached']);
  }

  /**
   * Gets diff for unstaged changes.
   */
  async getDiff(): Promise<string> {
    this.ensureRepo();
    return this.git!.diff();
  }

  /**
   * Validates a branch name.
   */
  private isValidBranchName(name: string): boolean {
    // Git branch naming rules
    const invalidPatterns = [
      /^\./, // Cannot start with .
      /\.\.$/, // Cannot end with ..
      /\.lock$/, // Cannot end with .lock
      /[\s~^:?*[\]\\]/, // Cannot contain these characters
      /\/\//, // Cannot contain consecutive slashes
      /^\//, // Cannot start with /
      /\/$/, // Cannot end with /
    ];

    return !invalidPatterns.some(pattern => pattern.test(name));
  }

  /**
   * Sanitizes a name for use as a branch name.
   */
  private sanitizeBranchName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9-_/]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Ensures git is initialized.
   */
  private ensureGit(): void {
    if (!this.git) {
      throw new SpecAiFlowError(
        'GitService not initialized. No workspace folder open.',
        ErrorCode.NoWorkspace
      );
    }
  }

  /**
   * Ensures we're in a git repository.
   */
  private ensureRepo(): void {
    this.ensureGit();

    if (!this.isGitRepo) {
      throw new SpecAiFlowError(
        'Not a Git repository. Run "git init" or "SpecAiFlow: Initialize Project" first.',
        ErrorCode.GitNotInitialized
      );
    }
  }

  dispose(): void {
    this.git = null;
  }
}
