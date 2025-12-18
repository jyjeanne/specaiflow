/**
 * Options for command execution.
 */
export interface ICommandOptions {
  /**
   * Whether to show progress indicator.
   */
  showProgress?: boolean;

  /**
   * Title to display in progress notification.
   */
  progressTitle?: string;

  /**
   * Whether the operation can be cancelled.
   */
  cancellable?: boolean;
}

/**
 * Interface for all commands in the SpecAiFlow extension.
 */
export interface ICommand {
  /**
   * The VS Code command identifier (e.g., 'specaiflow.init')
   */
  readonly id: string;

  /**
   * Optional display title for the command.
   */
  readonly title?: string;

  /**
   * Optional command options.
   */
  readonly options?: ICommandOptions;

  /**
   * Executes the command.
   * @param args - Optional arguments passed to the command
   */
  execute(...args: unknown[]): Promise<void>;
}
