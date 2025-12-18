import * as vscode from 'vscode';

import { ServiceContainer } from '../services/ServiceContainer';
import { LoggingService } from '../services/LoggingService';
import { ErrorHandler, SpecAiFlowError } from '../utils/ErrorHandler';
import { ICommand, ICommandOptions } from './ICommand';

/**
 * Command execution result.
 */
export interface ICommandResult {
  success: boolean;
  commandId: string;
  duration: number;
  error?: SpecAiFlowError;
}

/**
 * Registry for managing VS Code commands.
 * Handles command registration, execution, and lifecycle.
 */
export class CommandRegistry {
  private commands: Map<string, ICommand> = new Map();
  private commandOptions: Map<string, ICommandOptions> = new Map();
  private executionHistory: ICommandResult[] = [];
  private readonly maxHistorySize = 100;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly _serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {}

  /**
   * Gets the service container for command access.
   */
  get serviceContainer(): ServiceContainer {
    return this._serviceContainer;
  }

  /**
   * Registers a command with VS Code.
   */
  register(command: ICommand, options: ICommandOptions = {}): void {
    if (this.commands.has(command.id)) {
      this.logger.warn(`Command '${command.id}' is already registered, skipping`);
      return;
    }

    const disposable = vscode.commands.registerCommand(command.id, async (...args: unknown[]) => {
      await this.executeCommand(command, args, options);
    });

    this.context.subscriptions.push(disposable);
    this.commands.set(command.id, command);
    this.commandOptions.set(command.id, options);
    this.logger.debug(`Registered command: ${command.id}`);
  }

  /**
   * Executes a command with proper error handling and progress reporting.
   */
  private async executeCommand(
    command: ICommand,
    args: unknown[],
    options: ICommandOptions
  ): Promise<void> {
    const startTime = Date.now();
    this.logger.info(`Executing command: ${command.id}`);

    try {
      if (options.showProgress) {
        await this.executeWithProgress(command, args, options);
      } else {
        await command.execute(...args);
      }

      const duration = Date.now() - startTime;
      this.recordExecution({
        success: true,
        commandId: command.id,
        duration,
      });

      this.logger.info(`Command '${command.id}' completed successfully in ${duration}ms`);
    } catch (error) {
      const duration = Date.now() - startTime;
      const specError = ErrorHandler.handle(error, {
        showMessage: true,
        context: `Command: ${command.id}`,
      });

      this.recordExecution({
        success: false,
        commandId: command.id,
        duration,
        error: specError,
      });

      this.logger.error(`Command '${command.id}' failed after ${duration}ms: ${specError.message}`);
    }
  }

  /**
   * Executes a command with VS Code progress indicator.
   */
  private async executeWithProgress(
    command: ICommand,
    args: unknown[],
    options: ICommandOptions
  ): Promise<void> {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: options.progressTitle || `Running ${command.id}...`,
        cancellable: options.cancellable ?? false,
      },
      async (progress, token) => {
        if (options.cancellable && token.isCancellationRequested) {
          return;
        }

        // Pass progress and token to command if it supports them
        if (this.isProgressAwareCommand(command)) {
          await command.executeWithProgress(progress, token, ...args);
        } else {
          await command.execute(...args);
        }
      }
    );
  }

  /**
   * Type guard for commands that support progress reporting.
   */
  private isProgressAwareCommand(
    command: ICommand
  ): command is ICommand & {
    executeWithProgress: (
      progress: vscode.Progress<{ message?: string; increment?: number }>,
      token: vscode.CancellationToken,
      ...args: unknown[]
    ) => Promise<void>;
  } {
    return 'executeWithProgress' in command;
  }

  /**
   * Records command execution in history.
   */
  private recordExecution(result: ICommandResult): void {
    this.executionHistory.push(result);

    // Trim history if needed
    if (this.executionHistory.length > this.maxHistorySize) {
      this.executionHistory = this.executionHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Unregisters a command.
   */
  unregister(commandId: string): void {
    if (this.commands.has(commandId)) {
      this.commands.delete(commandId);
      this.commandOptions.delete(commandId);
      this.logger.debug(`Unregistered command: ${commandId}`);
    }
  }

  /**
   * Gets all registered command IDs.
   */
  getRegisteredCommands(): string[] {
    return Array.from(this.commands.keys());
  }

  /**
   * Checks if a command is registered.
   */
  has(commandId: string): boolean {
    return this.commands.has(commandId);
  }

  /**
   * Gets a command by ID.
   */
  get(commandId: string): ICommand | undefined {
    return this.commands.get(commandId);
  }

  /**
   * Gets command execution history.
   */
  getExecutionHistory(): ReadonlyArray<ICommandResult> {
    return this.executionHistory;
  }

  /**
   * Gets statistics about command execution.
   */
  getStatistics(): {
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    averageDuration: number;
  } {
    const total = this.executionHistory.length;
    const successful = this.executionHistory.filter(r => r.success).length;
    const failed = total - successful;
    const totalDuration = this.executionHistory.reduce((sum, r) => sum + r.duration, 0);

    return {
      totalExecutions: total,
      successfulExecutions: successful,
      failedExecutions: failed,
      averageDuration: total > 0 ? totalDuration / total : 0,
    };
  }

  /**
   * Clears execution history.
   */
  clearHistory(): void {
    this.executionHistory = [];
  }
}
