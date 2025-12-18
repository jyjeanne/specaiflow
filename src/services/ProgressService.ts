import * as vscode from 'vscode';

import { IService } from './IService';
import { LoggingService } from './LoggingService';

/**
 * Progress location options.
 */
export type ProgressLocation = 'notification' | 'window' | 'statusbar';

/**
 * Progress options.
 */
export interface IProgressOptions {
  /** Title shown in the progress UI */
  title: string;
  /** Location for the progress indicator */
  location?: ProgressLocation;
  /** Whether the operation can be cancelled */
  cancellable?: boolean;
}

/**
 * Progress reporter interface.
 */
export interface IProgressReporter {
  /** Reports progress update */
  report(message: string, increment?: number): void;
  /** Checks if cancellation was requested */
  isCancelled(): boolean;
}

/**
 * Task with progress function signature.
 */
export type ProgressTask<T> = (reporter: IProgressReporter) => Promise<T>;

/**
 * Service for managing progress indicators.
 */
export class ProgressService implements IService {
  constructor(private readonly logger: LoggingService) {}

  /**
   * Runs a task with progress indicator.
   */
  async withProgress<T>(options: IProgressOptions, task: ProgressTask<T>): Promise<T> {
    const location = this.mapLocation(options.location);

    return vscode.window.withProgress(
      {
        location,
        title: options.title,
        cancellable: options.cancellable ?? false,
      },
      async (progress, token) => {
        const reporter: IProgressReporter = {
          report: (message: string, increment?: number) => {
            progress.report({ message, increment });
            this.logger.debug(`Progress: ${message}`);
          },
          isCancelled: () => token.isCancellationRequested,
        };

        return task(reporter);
      }
    );
  }

  /**
   * Runs a task with notification progress.
   */
  async withNotificationProgress<T>(title: string, task: ProgressTask<T>): Promise<T> {
    return this.withProgress({ title, location: 'notification' }, task);
  }

  /**
   * Runs a cancellable task with notification progress.
   */
  async withCancellableProgress<T>(
    title: string,
    task: ProgressTask<T>
  ): Promise<T | undefined> {
    try {
      return await this.withProgress(
        { title, location: 'notification', cancellable: true },
        async reporter => {
          const result = await task(reporter);
          if (reporter.isCancelled()) {
            return undefined as T;
          }
          return result;
        }
      );
    } catch (error) {
      if (this.isCancellationError(error)) {
        this.logger.debug(`Operation cancelled: ${title}`);
        return undefined;
      }
      throw error;
    }
  }

  /**
   * Runs a task with window progress (source control view style).
   */
  async withWindowProgress<T>(title: string, task: ProgressTask<T>): Promise<T> {
    return this.withProgress({ title, location: 'window' }, task);
  }

  /**
   * Runs a quick task that shows a simple message.
   */
  async withQuickProgress<T>(message: string, task: () => Promise<T>): Promise<T> {
    return vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Window,
        title: message,
      },
      async () => task()
    );
  }

  /**
   * Shows a progress notification that auto-closes on completion.
   */
  async showProgressMessage(
    message: string,
    task: () => Promise<void>
  ): Promise<void> {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: message,
      },
      async () => {
        await task();
      }
    );
  }

  /**
   * Creates a manual progress reporter for complex scenarios.
   */
  createManualProgress(
    options: IProgressOptions
  ): {
    reporter: IProgressReporter;
    done: () => void;
  } {
    let progressResolve: () => void;
    let cancelled = false;

    const location = this.mapLocation(options.location);

    void vscode.window.withProgress(
      {
        location,
        title: options.title,
        cancellable: options.cancellable ?? false,
      },
      async (_progress, token) => {
        return new Promise<void>(resolve => {
          progressResolve = resolve;

          token.onCancellationRequested(() => {
            cancelled = true;
          });
        });
      }
    );

    const reporter: IProgressReporter = {
      report: (message: string, increment?: number) => {
        // Note: This approach has limitations - progress may not show
        // For most cases, use withProgress instead
        this.logger.debug(`Manual progress: ${message} (${increment}%)`);
      },
      isCancelled: () => cancelled,
    };

    return {
      reporter,
      done: () => {
        if (progressResolve) {
          progressResolve();
        }
      },
    };
  }

  /**
   * Maps location string to VS Code ProgressLocation.
   */
  private mapLocation(location?: ProgressLocation): vscode.ProgressLocation {
    switch (location) {
      case 'window':
        return vscode.ProgressLocation.Window;
      case 'statusbar':
        return vscode.ProgressLocation.Window; // StatusBar not available, use Window
      case 'notification':
      default:
        return vscode.ProgressLocation.Notification;
    }
  }

  /**
   * Checks if an error is a cancellation error.
   */
  private isCancellationError(error: unknown): boolean {
    if (error instanceof Error) {
      return (
        error.message.includes('cancelled') ||
        error.message.includes('canceled') ||
        error.name === 'CancellationError'
      );
    }
    return false;
  }

  dispose(): void {
    // Nothing to dispose
  }
}
