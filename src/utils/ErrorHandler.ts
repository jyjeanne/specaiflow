import * as vscode from 'vscode';

/**
 * Error codes for SpecAiFlow operations.
 */
export enum ErrorCode {
  // General errors (1xxx)
  Unknown = 1000,
  InvalidArgument = 1001,
  OperationCancelled = 1002,
  Timeout = 1003,

  // Workspace errors (2xxx)
  NoWorkspace = 2000,
  WorkspaceNotInitialized = 2001,
  ProjectAlreadyInitialized = 2002,

  // File system errors (3xxx)
  FileNotFound = 3000,
  FileAlreadyExists = 3001,
  DirectoryNotFound = 3002,
  PermissionDenied = 3003,
  InvalidPath = 3004,

  // Configuration errors (4xxx)
  ConfigNotFound = 4000,
  InvalidConfig = 4001,
  ConfigValidationFailed = 4002,

  // Git errors (5xxx)
  GitNotInstalled = 5000,
  GitNotInitialized = 5001,
  GitBranchExists = 5002,
  GitCommitFailed = 5003,

  // Specification errors (6xxx)
  SpecNotFound = 6000,
  SpecValidationFailed = 6001,
  SpecParseError = 6002,

  // Plan errors (6xxx - shared with Spec)
  PlanNotFound = 6100,
  PlanValidationFailed = 6101,
  PlanParseError = 6102,

  // Task errors (6xxx - shared with Spec)
  TaskNotFound = 6200,
  TaskValidationFailed = 6201,
  TaskParseError = 6202,

  // UML errors (7xxx)
  UmlGenerationFailed = 7000,
  UmlRenderFailed = 7001,
  PlantUmlServerError = 7002,
}

/**
 * Custom error class for SpecAiFlow operations.
 */
export class SpecAiFlowError extends Error {
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;
  readonly timestamp: Date;

  constructor(
    message: string,
    code: ErrorCode = ErrorCode.Unknown,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'SpecAiFlowError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date();

    // Maintains proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, SpecAiFlowError);
    }
  }

  /**
   * Creates a user-friendly error message.
   */
  toUserMessage(): string {
    return `${this.message} (Error code: ${this.code})`;
  }

  /**
   * Converts error to a loggable format.
   */
  toLogFormat(): string {
    return JSON.stringify({
      name: this.name,
      message: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp.toISOString(),
      stack: this.stack,
    });
  }
}

/**
 * Result type for operations that can fail.
 */
export type Result<T, E = SpecAiFlowError> =
  | { success: true; value: T }
  | { success: false; error: E };

/**
 * Creates a successful result.
 */
export function ok<T>(value: T): Result<T, never> {
  return { success: true, value };
}

/**
 * Creates a failed result.
 */
export function err<E>(error: E): Result<never, E> {
  return { success: false, error };
}

/**
 * Error handler utility for consistent error handling across the extension.
 */
export class ErrorHandler {
  private static outputChannel: vscode.OutputChannel | undefined;

  /**
   * Sets the output channel for logging errors.
   */
  static setOutputChannel(channel: vscode.OutputChannel): void {
    this.outputChannel = channel;
  }

  /**
   * Handles an error by logging it and optionally showing a message to the user.
   */
  static handle(
    error: unknown,
    options: {
      showMessage?: boolean;
      rethrow?: boolean;
      context?: string;
    } = {}
  ): SpecAiFlowError {
    const { showMessage = true, rethrow = false, context } = options;

    const specError = this.normalize(error);

    // Log the error
    this.log(specError, context);

    // Show message to user if requested
    if (showMessage) {
      this.showErrorMessage(specError);
    }

    // Rethrow if requested
    if (rethrow) {
      throw specError;
    }

    return specError;
  }

  /**
   * Normalizes any error into a SpecAiFlowError.
   */
  static normalize(error: unknown): SpecAiFlowError {
    if (error instanceof SpecAiFlowError) {
      return error;
    }

    if (error instanceof Error) {
      return new SpecAiFlowError(error.message, ErrorCode.Unknown, {
        originalName: error.name,
        originalStack: error.stack,
      });
    }

    if (typeof error === 'string') {
      return new SpecAiFlowError(error);
    }

    return new SpecAiFlowError('An unknown error occurred', ErrorCode.Unknown, {
      originalError: String(error),
    });
  }

  /**
   * Creates a SpecAiFlowError with the given parameters.
   */
  static create(
    message: string,
    code: ErrorCode,
    details?: Record<string, unknown>
  ): SpecAiFlowError {
    return new SpecAiFlowError(message, code, details);
  }

  /**
   * Wraps an async operation with error handling.
   */
  static async wrapAsync<T>(
    operation: () => Promise<T>,
    context?: string
  ): Promise<Result<T>> {
    try {
      const value = await operation();
      return ok(value);
    } catch (error) {
      const specError = this.handle(error, { showMessage: false, context });
      return err(specError);
    }
  }

  /**
   * Wraps a sync operation with error handling.
   */
  static wrap<T>(operation: () => T, context?: string): Result<T> {
    try {
      const value = operation();
      return ok(value);
    } catch (error) {
      const specError = this.handle(error, { showMessage: false, context });
      return err(specError);
    }
  }

  /**
   * Logs an error to the output channel.
   */
  private static log(error: SpecAiFlowError, context?: string): void {
    const contextStr = context ? ` [${context}]` : '';
    const message = `[ERROR]${contextStr} ${error.toLogFormat()}`;

    if (this.outputChannel) {
      this.outputChannel.appendLine(message);
    }
  }

  /**
   * Shows an error message to the user.
   */
  private static showErrorMessage(error: SpecAiFlowError): void {
    const message = error.toUserMessage();

    void vscode.window.showErrorMessage(message, 'Show Details').then(selection => {
      if (selection === 'Show Details' && this.outputChannel) {
        this.outputChannel.show();
      }
    });
  }

  /**
   * Asserts a condition, throwing a SpecAiFlowError if false.
   */
  static assert(
    condition: boolean,
    message: string,
    code: ErrorCode = ErrorCode.InvalidArgument
  ): asserts condition {
    if (!condition) {
      throw new SpecAiFlowError(message, code);
    }
  }

  /**
   * Asserts that a value is defined (not null or undefined).
   */
  static assertDefined<T>(
    value: T | null | undefined,
    message: string,
    code: ErrorCode = ErrorCode.InvalidArgument
  ): asserts value is T {
    if (value === null || value === undefined) {
      throw new SpecAiFlowError(message, code);
    }
  }
}
