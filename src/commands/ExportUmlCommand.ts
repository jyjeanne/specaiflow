import * as vscode from 'vscode';
import * as path from 'path';
import * as plantumlEncoder from 'plantuml-encoder';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { LoggingService } from '../services/LoggingService';
import { FileSystemService } from '../services/FileSystemService';
import { ExportFormat } from '../providers/UmlPreviewProvider';

/**
 * QuickPick item for export format selection.
 */
interface IExportFormatItem extends vscode.QuickPickItem {
  format: ExportFormat;
}

/**
 * Command to export UML diagrams to various formats.
 */
export class ExportUmlCommand implements ICommand {
  readonly id = 'specaiflow.exportUML';
  readonly title = 'Export UML Diagram';

  readonly options: ICommandOptions = {
    showProgress: true,
    progressTitle: 'Exporting UML Diagram',
  };

  private readonly fileSystem: FileSystemService;
  private readonly defaultServerUrl = 'https://www.plantuml.com/plantuml';

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.fileSystem = serviceContainer.get<FileSystemService>('fileSystem');
  }

  async execute(): Promise<void> {
    // Check if there's an active PlantUML file
    const activeEditor = vscode.window.activeTextEditor;

    let plantUml: string | undefined;
    let defaultFileName = 'diagram';
    let sourceFilePath: string | undefined;

    if (activeEditor) {
      const document = activeEditor.document;
      const content = document.getText();

      // Check if the file contains PlantUML content
      if (this.containsPlantUml(content)) {
        plantUml = this.extractPlantUml(content);
        defaultFileName = path.basename(document.uri.fsPath, path.extname(document.uri.fsPath));
        sourceFilePath = document.uri.fsPath;
      }
    }

    if (!plantUml) {
      // Try to browse for a file
      const filePath = await this.browseForFile();
      if (!filePath) {
        return;
      }

      const content = await this.fileSystem.readFile(filePath);
      plantUml = this.extractPlantUml(content);
      defaultFileName = path.basename(filePath, path.extname(filePath));
      sourceFilePath = filePath;

      if (!plantUml) {
        void vscode.window.showWarningMessage('No PlantUML content found in the selected file');
        return;
      }
    }

    // Prompt for export format
    const format = await this.promptExportFormat();
    if (!format) {
      return;
    }

    // Export the diagram
    const exportedPath = await this.exportDiagram(plantUml, format, defaultFileName, sourceFilePath);

    if (exportedPath) {
      const action = await vscode.window.showInformationMessage(
        `Diagram exported to ${path.basename(exportedPath)}`,
        'Open File',
        'Show in Explorer'
      );

      if (action === 'Open File') {
        const uri = vscode.Uri.file(exportedPath);
        await vscode.commands.executeCommand('vscode.open', uri);
      } else if (action === 'Show in Explorer') {
        await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(exportedPath));
      }
    }
  }

  /**
   * Exports a PlantUML diagram to the specified format.
   */
  async exportDiagram(
    plantUml: string,
    format: ExportFormat,
    defaultFileName: string,
    sourceFilePath?: string
  ): Promise<string | undefined> {
    const encodedDiagram = plantumlEncoder.encode(plantUml);
    const serverUrl = this.getServerUrl();
    const imageUrl = `${serverUrl}/${format}/${encodedDiagram}`;

    // Determine default save location
    let defaultUri: vscode.Uri;
    if (sourceFilePath) {
      const sourceDir = path.dirname(sourceFilePath);
      defaultUri = vscode.Uri.file(path.join(sourceDir, `${defaultFileName}.${format}`));
    } else {
      const workspaceRoot = this.fileSystem.getWorkspaceRoot();
      if (workspaceRoot) {
        defaultUri = vscode.Uri.file(path.join(workspaceRoot, `${defaultFileName}.${format}`));
      } else {
        defaultUri = vscode.Uri.file(`${defaultFileName}.${format}`);
      }
    }

    // Show save dialog
    const saveUri = await vscode.window.showSaveDialog({
      defaultUri,
      filters: this.getExportFilters(format),
      title: `Export as ${format.toUpperCase()}`,
    });

    if (!saveUri) {
      return undefined;
    }

    try {
      if (format === 'txt') {
        // Export raw PlantUML text
        await this.fileSystem.writeFile(saveUri.fsPath, plantUml);
      } else {
        // Fetch and save image from PlantUML server
        const response = await fetch(imageUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch diagram: ${response.statusText}`);
        }

        const buffer = await response.arrayBuffer();
        await vscode.workspace.fs.writeFile(saveUri, new Uint8Array(buffer));
      }

      this.logger.info(`Exported diagram to: ${saveUri.fsPath}`);
      return saveUri.fsPath;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to export diagram: ${message}`);
      void vscode.window.showErrorMessage(`Failed to export diagram: ${message}`);
      return undefined;
    }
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
      title: 'Select PlantUML File to Export',
    });

    return uris?.[0]?.fsPath;
  }

  /**
   * Prompts user to select export format.
   */
  private async promptExportFormat(): Promise<ExportFormat | undefined> {
    const items: IExportFormatItem[] = [
      {
        label: '$(file-media) PNG',
        description: 'Portable Network Graphics',
        detail: 'Best for presentations and documents',
        format: 'png',
      },
      {
        label: '$(file-code) SVG',
        description: 'Scalable Vector Graphics',
        detail: 'Best for web and high-resolution displays',
        format: 'svg',
      },
      {
        label: '$(file-pdf) PDF',
        description: 'Portable Document Format',
        detail: 'Best for printing and archiving',
        format: 'pdf',
      },
      {
        label: '$(file) PlantUML Text',
        description: 'Raw PlantUML source',
        detail: 'Save the PlantUML code for later editing',
        format: 'txt',
      },
    ];

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select export format',
      title: 'Export UML Diagram',
    });

    return selected?.format;
  }

  /**
   * Gets file filters for export dialog.
   */
  private getExportFilters(format: ExportFormat): { [name: string]: string[] } {
    switch (format) {
      case 'png':
        return { 'PNG Image': ['png'] };
      case 'svg':
        return { 'SVG Image': ['svg'] };
      case 'pdf':
        return { 'PDF Document': ['pdf'] };
      case 'txt':
        return { 'PlantUML Text': ['puml', 'txt'] };
      default:
        return { 'All Files': ['*'] };
    }
  }

  /**
   * Gets the configured PlantUML server URL.
   */
  private getServerUrl(): string {
    // Use default server URL - configuration can be added later
    return this.defaultServerUrl;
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
}
