import * as vscode from 'vscode';

import { IService } from './IService';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Logging service for the SpecAiFlow extension.
 * Outputs messages to the VS Code Output Channel.
 */
export class LoggingService implements IService {
  private outputChannel: vscode.OutputChannel;
  private logLevel: LogLevel = 'info';

  constructor(channelName: string) {
    this.outputChannel = vscode.window.createOutputChannel(channelName);
  }

  /**
   * Gets the underlying output channel.
   * Useful for passing to other components that need direct access.
   */
  getOutputChannel(): vscode.OutputChannel {
    return this.outputChannel;
  }

  /**
   * Sets the minimum log level to display.
   */
  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  /**
   * Logs a debug message.
   */
  debug(message: string, ...args: unknown[]): void {
    this.log('debug', message, ...args);
  }

  /**
   * Logs an informational message.
   */
  info(message: string, ...args: unknown[]): void {
    this.log('info', message, ...args);
  }

  /**
   * Logs a warning message.
   */
  warn(message: string, ...args: unknown[]): void {
    this.log('warn', message, ...args);
  }

  /**
   * Logs an error message.
   */
  error(message: string, ...args: unknown[]): void {
    this.log('error', message, ...args);
  }

  /**
   * Shows the output channel in VS Code.
   */
  show(): void {
    this.outputChannel.show();
  }

  /**
   * Clears the output channel.
   */
  clear(): void {
    this.outputChannel.clear();
  }

  /**
   * Disposes the output channel.
   */
  dispose(): void {
    this.outputChannel.dispose();
  }

  private log(level: LogLevel, message: string, ...args: unknown[]): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = new Date().toISOString();
    const levelStr = level.toUpperCase().padEnd(5);
    const formattedArgs = args.length > 0 ? ' ' + JSON.stringify(args) : '';

    this.outputChannel.appendLine(`[${timestamp}] [${levelStr}] ${message}${formattedArgs}`);
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    return levels.indexOf(level) >= levels.indexOf(this.logLevel);
  }
}
