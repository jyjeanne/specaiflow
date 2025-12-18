import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import { Stats } from 'fs';
import * as path from 'path';
import { ZodType } from 'zod';

import { IService } from './IService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';

/**
 * File information structure.
 */
export interface IFileInfo {
  path: string;
  name: string;
  extension: string;
  isDirectory: boolean;
  size: number;
  modifiedTime: Date;
}

/**
 * Service for file system operations.
 * Provides abstracted file operations for the extension.
 */
export class FileSystemService implements IService {
  /**
   * Checks if a file or directory exists.
   */
  async exists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Checks if a path is a directory.
   */
  async isDirectory(filePath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(filePath);
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  /**
   * Checks if a path is a file.
   */
  async isFile(filePath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(filePath);
      return stats.isFile();
    } catch {
      return false;
    }
  }

  /**
   * Gets file information.
   */
  async getFileInfo(filePath: string): Promise<IFileInfo> {
    try {
      const stats = await fs.stat(filePath);
      const parsed = path.parse(filePath);

      return {
        path: filePath,
        name: parsed.name,
        extension: parsed.ext,
        isDirectory: stats.isDirectory(),
        size: stats.size,
        modifiedTime: stats.mtime,
      };
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to get file info: ${filePath}`,
        ErrorCode.FileNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Creates a directory recursively.
   */
  async createDirectory(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to create directory: ${dirPath}`,
        ErrorCode.PermissionDenied,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Reads a file as text.
   */
  async readFile(filePath: string): Promise<string> {
    try {
      return await fs.readFile(filePath, 'utf-8');
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to read file: ${filePath}`,
        ErrorCode.FileNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Reads a file as JSON with optional schema validation.
   * @param filePath - Path to the JSON file
   * @param schema - Optional Zod schema for validation
   */
  async readJson<T>(filePath: string, schema?: ZodType<T>): Promise<T> {
    const content = await this.readFile(filePath);
    try {
      const parsed = JSON.parse(content);

      if (schema) {
        const result = schema.safeParse(parsed);
        if (!result.success) {
          throw new SpecAiFlowError(
            `JSON validation failed: ${filePath}`,
            ErrorCode.ConfigValidationFailed,
            { validationErrors: result.error.flatten() }
          );
        }
        return result.data;
      }

      return parsed as T;
    } catch (error) {
      if (error instanceof SpecAiFlowError) {
        throw error;
      }
      throw new SpecAiFlowError(
        `Failed to parse JSON: ${filePath}`,
        ErrorCode.InvalidConfig,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Writes content to a file.
   */
  async writeFile(filePath: string, content: string): Promise<void> {
    try {
      const dir = path.dirname(filePath);
      await this.createDirectory(dir);
      await fs.writeFile(filePath, content, 'utf-8');
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to write file: ${filePath}`,
        ErrorCode.PermissionDenied,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Writes JSON to a file.
   */
  async writeJson(filePath: string, data: unknown, pretty = true): Promise<void> {
    const content = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
    await this.writeFile(filePath, content);
  }

  /**
   * Appends content to a file.
   */
  async appendFile(filePath: string, content: string): Promise<void> {
    try {
      await fs.appendFile(filePath, content, 'utf-8');
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to append to file: ${filePath}`,
        ErrorCode.PermissionDenied,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Deletes a file.
   */
  async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to delete file: ${filePath}`,
        ErrorCode.FileNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Deletes a directory recursively.
   */
  async deleteDirectory(dirPath: string): Promise<void> {
    try {
      await fs.rm(dirPath, { recursive: true, force: true });
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to delete directory: ${dirPath}`,
        ErrorCode.DirectoryNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Reads directory entries (returns array of entry names).
   */
  async readDirectory(dirPath: string): Promise<string[]> {
    try {
      return await fs.readdir(dirPath);
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to read directory: ${dirPath}`,
        ErrorCode.DirectoryNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Gets file/directory stats.
   */
  async stat(filePath: string): Promise<Stats> {
    try {
      return await fs.stat(filePath);
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to stat: ${filePath}`,
        ErrorCode.FileNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Lists files in a directory.
   */
  async listFiles(dirPath: string, pattern?: string): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      let files = entries
        .filter(entry => entry.isFile())
        .map(entry => path.join(dirPath, entry.name));

      if (pattern) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        files = files.filter(file => regex.test(path.basename(file)));
      }

      return files;
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to list files: ${dirPath}`,
        ErrorCode.DirectoryNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Lists directories in a directory.
   */
  async listDirectories(dirPath: string): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      return entries
        .filter(entry => entry.isDirectory())
        .map(entry => path.join(dirPath, entry.name));
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to list directories: ${dirPath}`,
        ErrorCode.DirectoryNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Lists all entries (files and directories) in a directory.
   */
  async listAll(dirPath: string): Promise<IFileInfo[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      // Use Promise.all for parallel stat calls
      const results = await Promise.all(
        entries.map(async entry => {
          const fullPath = path.join(dirPath, entry.name);
          const stats = await fs.stat(fullPath);
          const parsed = path.parse(fullPath);

          return {
            path: fullPath,
            name: parsed.name,
            extension: parsed.ext,
            isDirectory: entry.isDirectory(),
            size: stats.size,
            modifiedTime: stats.mtime,
          };
        })
      );

      return results;
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to list directory: ${dirPath}`,
        ErrorCode.DirectoryNotFound,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Copies a file.
   */
  async copyFile(src: string, dest: string): Promise<void> {
    try {
      const dir = path.dirname(dest);
      await this.createDirectory(dir);
      await fs.copyFile(src, dest);
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to copy file: ${src} -> ${dest}`,
        ErrorCode.PermissionDenied,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Moves/renames a file.
   */
  async moveFile(src: string, dest: string): Promise<void> {
    try {
      const dir = path.dirname(dest);
      await this.createDirectory(dir);
      await fs.rename(src, dest);
    } catch (error) {
      throw new SpecAiFlowError(
        `Failed to move file: ${src} -> ${dest}`,
        ErrorCode.PermissionDenied,
        { originalError: String(error) }
      );
    }
  }

  /**
   * Gets the workspace root path.
   */
  getWorkspaceRoot(): string | undefined {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  }

  /**
   * Resolves a path relative to the workspace root.
   * Includes path traversal protection to prevent directory escape attacks.
   */
  resolveWorkspacePath(...segments: string[]): string | undefined {
    const root = this.getWorkspaceRoot();
    if (!root) {
      return undefined;
    }

    // Validate segments don't contain path traversal attempts
    for (const segment of segments) {
      if (segment.includes('..') || path.isAbsolute(segment)) {
        throw new SpecAiFlowError(
          'Invalid path segment detected: path traversal not allowed',
          ErrorCode.InvalidPath
        );
      }
    }

    const resolved = path.join(root, ...segments);
    const normalized = path.normalize(resolved);
    const normalizedRoot = path.normalize(root);

    // Ensure resolved path is still within workspace
    if (!normalized.startsWith(normalizedRoot + path.sep) && normalized !== normalizedRoot) {
      throw new SpecAiFlowError(
        'Path escapes workspace directory',
        ErrorCode.InvalidPath
      );
    }

    return normalized;
  }

  /**
   * Ensures a workspace is open, throws if not.
   */
  requireWorkspace(): string {
    const root = this.getWorkspaceRoot();
    if (!root) {
      throw new SpecAiFlowError(
        'No workspace folder open. Please open a folder first.',
        ErrorCode.NoWorkspace
      );
    }
    return root;
  }

  /**
   * Watches a file or directory for changes.
   */
  watchPath(
    globPattern: string,
    onChange: (uri: vscode.Uri) => void,
    onCreate?: (uri: vscode.Uri) => void,
    onDelete?: (uri: vscode.Uri) => void
  ): vscode.Disposable {
    const watcher = vscode.workspace.createFileSystemWatcher(globPattern);

    watcher.onDidChange(onChange);
    if (onCreate) {
      watcher.onDidCreate(onCreate);
    }
    if (onDelete) {
      watcher.onDidDelete(onDelete);
    }

    return watcher;
  }

  dispose(): void {
    // No cleanup needed
  }
}
