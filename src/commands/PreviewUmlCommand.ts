import * as vscode from 'vscode';
import * as path from 'path';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { LoggingService } from '../services/LoggingService';
import { UmlPreviewProvider } from '../providers/UmlPreviewProvider';
import { FileSystemService } from '../services/FileSystemService';

/**
 * QuickPick item for selecting a diagram file.
 */
interface IDiagramItem extends vscode.QuickPickItem {
  filePath: string;
}

/**
 * Command to preview UML diagrams in a WebView panel.
 */
export class PreviewUmlCommand implements ICommand {
  readonly id = 'specaiflow.previewUML';
  readonly title = 'Preview UML Diagram';

  readonly options: ICommandOptions = {
    showProgress: false,
  };

  private readonly fileSystem: FileSystemService;
  private previewProvider: UmlPreviewProvider | undefined;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService,
    private readonly extensionUri: vscode.Uri
  ) {
    this.fileSystem = serviceContainer.get<FileSystemService>('fileSystem');
  }

  /**
   * Gets or creates the preview provider.
   */
  private getPreviewProvider(): UmlPreviewProvider {
    if (!this.previewProvider) {
      this.previewProvider = new UmlPreviewProvider(
        this.extensionUri,
        this.logger,
        this.fileSystem
      );
    }
    return this.previewProvider;
  }

  async execute(): Promise<void> {
    // Check if there's an active PlantUML file
    const activeEditor = vscode.window.activeTextEditor;

    if (activeEditor) {
      const document = activeEditor.document;
      const content = document.getText();

      // Check if the file contains PlantUML content
      if (this.containsPlantUml(content)) {
        const plantUml = this.extractPlantUml(content);
        if (plantUml) {
          const title = this.getTitleFromPath(document.uri.fsPath);
          await this.getPreviewProvider().show(plantUml, title, document.uri.fsPath);
          return;
        }
      }
    }

    // No active PlantUML file, show picker
    const selectedFile = await this.promptSelectDiagramFile();
    if (!selectedFile) {
      return;
    }

    const content = await this.fileSystem.readFile(selectedFile);
    const plantUml = this.extractPlantUml(content);

    if (!plantUml) {
      void vscode.window.showWarningMessage('No PlantUML content found in the selected file');
      return;
    }

    const title = this.getTitleFromPath(selectedFile);
    await this.getPreviewProvider().show(plantUml, title, selectedFile);

    this.logger.info(`Previewing UML diagram: ${title}`);
  }

  /**
   * Shows preview for specific PlantUML content.
   */
  async showPreview(plantUml: string, title?: string): Promise<void> {
    await this.getPreviewProvider().show(plantUml, title);
  }

  /**
   * Prompts user to select a diagram file.
   */
  private async promptSelectDiagramFile(): Promise<string | undefined> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();
    if (!workspaceRoot) {
      void vscode.window.showErrorMessage('No workspace folder open');
      return undefined;
    }

    // Find all .puml files in the workspace
    const diagramFiles = await this.findDiagramFiles(workspaceRoot);

    if (diagramFiles.length === 0) {
      const result = await vscode.window.showQuickPick(
        [
          { label: '$(file) Browse for file...', description: 'Select a PlantUML file', browse: true },
        ],
        {
          placeHolder: 'No diagram files found. Select a file to preview.',
          title: 'Preview UML Diagram',
        }
      );

      if (result && (result as { browse?: boolean }).browse) {
        return this.browseForFile();
      }
      return undefined;
    }

    // Build quick pick items
    const items: IDiagramItem[] = diagramFiles.map(filePath => ({
      label: `$(file) ${path.basename(filePath)}`,
      description: path.dirname(filePath).replace(workspaceRoot, '.'),
      detail: filePath,
      filePath,
    }));

    // Add browse option
    items.unshift({
      label: '$(folder-opened) Browse for file...',
      description: 'Select a different file',
      filePath: '__browse__',
    });

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select a diagram file to preview',
      title: 'Preview UML Diagram',
    });

    if (!selected) {
      return undefined;
    }

    if (selected.filePath === '__browse__') {
      return this.browseForFile();
    }

    return selected.filePath;
  }

  /**
   * Opens a file browser dialog.
   */
  private async browseForFile(): Promise<string | undefined> {
    const uris = await vscode.window.showOpenDialog({
      canSelectFiles: true,
      canSelectFolders: false,
      canSelectMany: false,
      filters: {
        'PlantUML Files': ['puml', 'plantuml', 'wsd', 'pu'],
        'Markdown Files': ['md'],
        'All Files': ['*'],
      },
      title: 'Select PlantUML File',
    });

    return uris?.[0]?.fsPath;
  }

  /**
   * Finds all diagram files in the workspace.
   */
  private async findDiagramFiles(rootPath: string): Promise<string[]> {
    const files: string[] = [];
    const diagramExtensions = ['.puml', '.plantuml', '.wsd', '.pu'];
    const diagramFolders = ['diagrams', 'uml', 'specs', 'docs'];

    // Search in common diagram folders
    for (const folder of diagramFolders) {
      const folderPath = path.join(rootPath, folder);
      if (await this.fileSystem.exists(folderPath)) {
        const folderFiles = await this.findFilesInFolder(folderPath, diagramExtensions);
        files.push(...folderFiles);
      }
    }

    // Also check root for .puml files
    try {
      const rootFiles = await vscode.workspace.findFiles('*.puml', '**/node_modules/**', 10);
      files.push(...rootFiles.map(uri => uri.fsPath));
    } catch {
      // Ignore errors
    }

    return [...new Set(files)]; // Remove duplicates
  }

  /**
   * Finds files with specific extensions in a folder.
   */
  private async findFilesInFolder(folderPath: string, extensions: string[]): Promise<string[]> {
    const files: string[] = [];

    try {
      const pattern = new vscode.RelativePattern(folderPath, '**/*');
      const foundFiles = await vscode.workspace.findFiles(pattern, '**/node_modules/**', 50);

      for (const file of foundFiles) {
        const ext = path.extname(file.fsPath).toLowerCase();
        if (extensions.includes(ext) || ext === '.md') {
          files.push(file.fsPath);
        }
      }
    } catch {
      // Ignore errors
    }

    return files;
  }

  /**
   * Checks if content contains PlantUML.
   */
  private containsPlantUml(content: string): boolean {
    return content.includes('@startuml');
  }

  /**
   * Extracts PlantUML content from a file.
   */
  private extractPlantUml(content: string): string | undefined {
    // Match @startuml...@enduml blocks
    const match = content.match(/@startuml[\s\S]*?@enduml/);
    return match?.[0];
  }

  /**
   * Gets a display title from a file path.
   */
  private getTitleFromPath(filePath: string): string {
    const baseName = path.basename(filePath, path.extname(filePath));
    // Convert kebab-case or snake_case to Title Case
    return baseName
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  /**
   * Disposes the command resources.
   */
  dispose(): void {
    if (this.previewProvider) {
      this.previewProvider.dispose();
      this.previewProvider = undefined;
    }
  }
}
