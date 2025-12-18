import * as vscode from 'vscode';
import * as path from 'path';
import { spawn } from 'child_process';
import * as plantumlEncoder from 'plantuml-encoder';
import { LoggingService } from '../services/LoggingService';
import { FileSystemService } from '../services/FileSystemService';

/**
 * Export format options for UML diagrams.
 */
export type ExportFormat = 'png' | 'svg' | 'pdf' | 'txt';

/**
 * Configuration for PlantUML rendering.
 */
export interface IPlantUmlConfig {
  serverUrl: string;
  renderFormat: ExportFormat;
  useLocalJar: boolean;
  jarPath?: string;
}

/**
 * Provider for UML diagram preview WebView.
 */
export class UmlPreviewProvider implements vscode.Disposable {
  public static readonly viewType = 'specaiflow.umlPreview';

  private panel: vscode.WebviewPanel | undefined;
  private currentPlantUml: string = '';
  private currentTitle: string = 'UML Preview';
  private currentFilePath: string | undefined;
  private zoomLevel: number = 100;
  private autoRefreshEnabled: boolean = true;
  private useOfflineRendering: boolean = false;
  private jarPath: string | undefined;
  private disposables: vscode.Disposable[] = [];
  private fileWatcher: vscode.FileSystemWatcher | undefined;
  private documentSaveListener: vscode.Disposable | undefined;

  private readonly defaultServerUrl = 'https://www.plantuml.com/plantuml';

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly logger: LoggingService,
    private readonly fileSystem: FileSystemService
  ) {
    // Set up document save listener for auto-refresh
    this.setupDocumentSaveListener();
  }

  /**
   * Shows the preview panel with the given PlantUML content.
   */
  public async show(plantUml: string, title?: string, filePath?: string): Promise<void> {
    this.currentPlantUml = plantUml;
    this.currentTitle = title || 'UML Preview';
    this.currentFilePath = filePath;

    if (this.panel) {
      // Update existing panel
      this.panel.title = this.currentTitle;
      this.panel.reveal(vscode.ViewColumn.Beside);
      await this.updatePreview();
    } else {
      // Create new panel
      this.panel = vscode.window.createWebviewPanel(
        UmlPreviewProvider.viewType,
        this.currentTitle,
        vscode.ViewColumn.Beside,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [this.extensionUri],
        }
      );

      this.panel.onDidDispose(() => this.onPanelDispose(), null, this.disposables);

      // Handle messages from the webview
      this.panel.webview.onDidReceiveMessage(
        (message) => this.handleWebviewMessage(message),
        null,
        this.disposables
      );

      await this.updatePreview();
    }

    // Set up file watcher if we have a file path
    if (filePath) {
      this.setupFileWatcher(filePath);
    }

    this.logger.info(`Showing UML preview: ${this.currentTitle}`);
  }

  /**
   * Updates the preview with the current PlantUML content.
   */
  public async updatePreview(): Promise<void> {
    if (!this.panel) {
      return;
    }

    const encodedDiagram = this.encodePlantUml(this.currentPlantUml);
    const imageUrl = this.getImageUrl(encodedDiagram, 'svg');

    this.panel.webview.html = this.getWebviewContent(imageUrl);
  }

  /**
   * Updates the PlantUML content and refreshes the preview.
   */
  public async update(plantUml: string, title?: string): Promise<void> {
    this.currentPlantUml = plantUml;
    if (title) {
      this.currentTitle = title;
      if (this.panel) {
        this.panel.title = title;
      }
    }
    await this.updatePreview();
  }

  /**
   * Sets the zoom level for the preview.
   */
  public setZoom(level: number): void {
    this.zoomLevel = Math.max(25, Math.min(400, level));
    if (this.panel) {
      void this.panel.webview.postMessage({
        type: 'setZoom',
        zoom: this.zoomLevel,
      });
    }
  }

  /**
   * Gets the current zoom level.
   */
  public getZoom(): number {
    return this.zoomLevel;
  }

  /**
   * Enables or disables auto-refresh on file save.
   */
  public setAutoRefresh(enabled: boolean): void {
    this.autoRefreshEnabled = enabled;
    this.logger.debug(`Auto-refresh ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Gets the auto-refresh status.
   */
  public isAutoRefreshEnabled(): boolean {
    return this.autoRefreshEnabled;
  }

  /**
   * Configures offline rendering with a local PlantUML JAR.
   */
  public configureOfflineRendering(jarPath: string | undefined): void {
    this.jarPath = jarPath;
    this.useOfflineRendering = !!jarPath;
    this.logger.info(`Offline rendering ${this.useOfflineRendering ? 'enabled' : 'disabled'}`);
  }

  /**
   * Checks if offline rendering is available.
   */
  public isOfflineRenderingEnabled(): boolean {
    return this.useOfflineRendering && !!this.jarPath;
  }

  /**
   * Exports the diagram to the specified format.
   */
  public async export(format: ExportFormat): Promise<string | undefined> {
    if (!this.currentPlantUml) {
      void vscode.window.showWarningMessage('No diagram to export');
      return undefined;
    }

    const encodedDiagram = this.encodePlantUml(this.currentPlantUml);
    const imageUrl = this.getImageUrl(encodedDiagram, format);

    // Show save dialog
    const defaultFileName = this.sanitizeFileName(this.currentTitle);
    const saveUri = await vscode.window.showSaveDialog({
      defaultUri: vscode.Uri.file(`${defaultFileName}.${format}`),
      filters: this.getExportFilters(format),
      title: `Export as ${format.toUpperCase()}`,
    });

    if (!saveUri) {
      return undefined;
    }

    try {
      if (format === 'txt') {
        // Export raw PlantUML text
        await this.fileSystem.writeFile(saveUri.fsPath, this.currentPlantUml);
      } else if (this.useOfflineRendering && this.jarPath) {
        // Use local JAR for rendering
        await this.renderWithLocalJar(this.currentPlantUml, saveUri.fsPath, format);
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
      void vscode.window.showInformationMessage(`Diagram exported to ${saveUri.fsPath}`);
      return saveUri.fsPath;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to export diagram: ${message}`);
      void vscode.window.showErrorMessage(`Failed to export diagram: ${message}`);
      return undefined;
    }
  }

  /**
   * Renders a diagram using the local PlantUML JAR.
   */
  private async renderWithLocalJar(
    plantUml: string,
    outputPath: string,
    format: ExportFormat
  ): Promise<void> {
    if (!this.jarPath) {
      throw new Error('PlantUML JAR path not configured');
    }

    return new Promise((resolve, reject) => {
      const formatArg = format === 'pdf' ? '-tpdf' : format === 'svg' ? '-tsvg' : '-tpng';
      const outputDir = path.dirname(outputPath);
      const outputName = path.basename(outputPath, path.extname(outputPath));

      // Create a temp file for the PlantUML input
      const tempInputPath = path.join(outputDir, `${outputName}.puml`);

      // Write PlantUML content to temp file
      this.fileSystem.writeFile(tempInputPath, plantUml)
        .then(() => {
          const process = spawn('java', [
            '-jar',
            this.jarPath!,
            formatArg,
            '-o',
            outputDir,
            tempInputPath,
          ]);

          let stderr = '';

          process.stderr.on('data', (data: Buffer) => {
            stderr += data.toString();
          });

          process.on('close', (code: number) => {
            // Clean up temp file
            this.fileSystem.deleteFile(tempInputPath).catch(() => {
              // Ignore cleanup errors
            });

            if (code === 0) {
              resolve();
            } else {
              reject(new Error(`PlantUML JAR exited with code ${code}: ${stderr}`));
            }
          });

          process.on('error', (err: Error) => {
            // Clean up temp file
            this.fileSystem.deleteFile(tempInputPath).catch(() => {
              // Ignore cleanup errors
            });
            reject(new Error(`Failed to run PlantUML JAR: ${err.message}`));
          });
        })
        .catch(reject);
    });
  }

  /**
   * Gets the current PlantUML content.
   */
  public getPlantUml(): string {
    return this.currentPlantUml;
  }

  /**
   * Gets the encoded PlantUML URL for the current diagram.
   */
  public getEncodedUrl(format: ExportFormat = 'svg'): string {
    const encodedDiagram = this.encodePlantUml(this.currentPlantUml);
    return this.getImageUrl(encodedDiagram, format);
  }

  /**
   * Disposes the preview provider.
   */
  public dispose(): void {
    if (this.panel) {
      this.panel.dispose();
    }

    if (this.fileWatcher) {
      this.fileWatcher.dispose();
    }

    if (this.documentSaveListener) {
      this.documentSaveListener.dispose();
    }

    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables = [];
  }

  /**
   * Sets up a listener for document save events to trigger auto-refresh.
   */
  private setupDocumentSaveListener(): void {
    this.documentSaveListener = vscode.workspace.onDidSaveTextDocument(async (document) => {
      if (!this.autoRefreshEnabled || !this.panel || !this.currentFilePath) {
        return;
      }

      // Check if the saved document is the one we're previewing
      if (document.uri.fsPath === this.currentFilePath) {
        this.logger.debug(`Document saved: ${document.uri.fsPath}, refreshing preview`);
        await this.refreshFromFile(this.currentFilePath);
      }
    });
    this.disposables.push(this.documentSaveListener);
  }

  /**
   * Sets up a file watcher for auto-refresh.
   */
  private setupFileWatcher(filePath: string): void {
    // Dispose existing watcher
    if (this.fileWatcher) {
      this.fileWatcher.dispose();
    }

    this.fileWatcher = vscode.workspace.createFileSystemWatcher(filePath);

    this.fileWatcher.onDidChange(async () => {
      this.logger.debug(`File changed: ${filePath}, refreshing preview`);
      await this.refreshFromFile(filePath);
    });

    this.disposables.push(this.fileWatcher);
  }

  /**
   * Refreshes the preview from a file.
   */
  private async refreshFromFile(filePath: string): Promise<void> {
    try {
      const content = await this.fileSystem.readFile(filePath);

      // Extract PlantUML content (assume it's in a code block or raw)
      const plantUmlMatch = content.match(/@startuml[\s\S]*?@enduml/);
      if (plantUmlMatch) {
        this.currentPlantUml = plantUmlMatch[0];
        await this.updatePreview();
      }
    } catch (error) {
      this.logger.error(`Failed to refresh from file: ${filePath}`);
    }
  }

  /**
   * Handles messages from the webview.
   */
  private handleWebviewMessage(message: { type: string; [key: string]: unknown }): void {
    switch (message.type) {
      case 'zoom':
        this.zoomLevel = message.level as number;
        break;
      case 'export':
        void this.export(message.format as ExportFormat);
        break;
      case 'copyUrl':
        void this.copyImageUrl();
        break;
      case 'refresh':
        void this.updatePreview();
        break;
      case 'fitToWindow':
        this.setZoom(100);
        break;
    }
  }

  /**
   * Copies the image URL to clipboard.
   */
  private async copyImageUrl(): Promise<void> {
    const url = this.getEncodedUrl('svg');
    await vscode.env.clipboard.writeText(url);
    void vscode.window.showInformationMessage('Image URL copied to clipboard');
  }

  /**
   * Called when the panel is disposed.
   */
  private onPanelDispose(): void {
    this.panel = undefined;
    this.currentPlantUml = '';
    this.currentTitle = 'UML Preview';

    if (this.fileWatcher) {
      this.fileWatcher.dispose();
      this.fileWatcher = undefined;
    }
  }

  /**
   * Encodes PlantUML content for URL usage.
   */
  private encodePlantUml(plantUml: string): string {
    return plantumlEncoder.encode(plantUml);
  }

  /**
   * Gets the PlantUML server URL for an encoded diagram.
   */
  private getImageUrl(encodedDiagram: string, format: ExportFormat): string {
    const serverUrl = this.getServerUrl();
    return `${serverUrl}/${format}/${encodedDiagram}`;
  }

  /**
   * Gets the configured PlantUML server URL.
   */
  private getServerUrl(): string {
    // Use default server URL - configuration can be added later
    return this.defaultServerUrl;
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
   * Sanitizes a string for use as a filename.
   */
  private sanitizeFileName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .toLowerCase()
      .substring(0, 50);
  }

  /**
   * Generates the WebView HTML content.
   */
  private getWebviewContent(imageUrl: string): string {
    const nonce = this.getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
    <title>${this.escapeHtml(this.currentTitle)}</title>
    <style>
        :root {
            --vscode-editor-background: var(--vscode-editor-background, #1e1e1e);
            --vscode-editor-foreground: var(--vscode-editor-foreground, #d4d4d4);
            --vscode-button-background: var(--vscode-button-background, #0e639c);
            --vscode-button-foreground: var(--vscode-button-foreground, #ffffff);
            --vscode-button-hoverBackground: var(--vscode-button-hoverBackground, #1177bb);
        }

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 0;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            font-family: var(--vscode-font-family, 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif);
            overflow: hidden;
            height: 100vh;
            display: flex;
            flex-direction: column;
        }

        .toolbar {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 12px;
            background: rgba(0, 0, 0, 0.2);
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            flex-shrink: 0;
        }

        .toolbar-group {
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .toolbar-separator {
            width: 1px;
            height: 24px;
            background: rgba(255, 255, 255, 0.2);
            margin: 0 8px;
        }

        button {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 4px 12px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            display: flex;
            align-items: center;
            gap: 4px;
        }

        button:hover {
            background: var(--vscode-button-hoverBackground);
        }

        button.icon-only {
            padding: 6px;
            min-width: 28px;
            justify-content: center;
        }

        .zoom-display {
            min-width: 50px;
            text-align: center;
            font-size: 12px;
            opacity: 0.8;
        }

        .preview-container {
            flex: 1;
            overflow: auto;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            cursor: grab;
        }

        .preview-container:active {
            cursor: grabbing;
        }

        .diagram-wrapper {
            transition: transform 0.1s ease;
            transform-origin: center center;
        }

        .diagram-wrapper img {
            max-width: none;
            display: block;
            background: white;
            border-radius: 4px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            color: var(--vscode-editor-foreground);
            opacity: 0.7;
        }

        .spinner {
            width: 32px;
            height: 32px;
            border: 3px solid rgba(255, 255, 255, 0.2);
            border-top-color: var(--vscode-button-background);
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            to { transform: rotate(360deg); }
        }

        .error {
            color: #f48771;
            text-align: center;
            padding: 20px;
        }

        .status-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 4px 12px;
            background: rgba(0, 0, 0, 0.2);
            border-top: 1px solid rgba(255, 255, 255, 0.1);
            font-size: 11px;
            opacity: 0.7;
            flex-shrink: 0;
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <div class="toolbar-group">
            <button onclick="zoomOut()" class="icon-only" title="Zoom Out">−</button>
            <span class="zoom-display" id="zoomLevel">${this.zoomLevel}%</span>
            <button onclick="zoomIn()" class="icon-only" title="Zoom In">+</button>
            <button onclick="fitToWindow()" title="Fit to Window">Fit</button>
            <button onclick="resetZoom()" title="Reset to 100%">100%</button>
        </div>

        <div class="toolbar-separator"></div>

        <div class="toolbar-group">
            <button onclick="refresh()" title="Refresh">↻ Refresh</button>
        </div>

        <div class="toolbar-separator"></div>

        <div class="toolbar-group">
            <button onclick="exportAs('png')" title="Export as PNG">PNG</button>
            <button onclick="exportAs('svg')" title="Export as SVG">SVG</button>
            <button onclick="exportAs('pdf')" title="Export as PDF">PDF</button>
            <button onclick="copyUrl()" title="Copy Image URL">Copy URL</button>
        </div>
    </div>

    <div class="preview-container" id="previewContainer">
        <div class="loading" id="loading">
            <div class="spinner"></div>
            <span>Loading diagram...</span>
        </div>
        <div class="diagram-wrapper" id="diagramWrapper" style="display: none;">
            <img id="diagramImage" src="${imageUrl}" alt="UML Diagram" onload="onImageLoad()" onerror="onImageError()">
        </div>
        <div class="error" id="error" style="display: none;">
            Failed to load diagram. Please check the PlantUML syntax.
        </div>
    </div>

    <div class="status-bar">
        <span id="statusText">Loading...</span>
        <span>PlantUML Server: ${this.getServerUrl()}</span>
    </div>

    <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        let zoom = ${this.zoomLevel};
        let isPanning = false;
        let startX, startY, scrollLeft, scrollTop;

        const container = document.getElementById('previewContainer');
        const wrapper = document.getElementById('diagramWrapper');
        const image = document.getElementById('diagramImage');
        const loading = document.getElementById('loading');
        const error = document.getElementById('error');
        const zoomDisplay = document.getElementById('zoomLevel');
        const statusText = document.getElementById('statusText');

        function updateZoom() {
            wrapper.style.transform = 'scale(' + (zoom / 100) + ')';
            zoomDisplay.textContent = zoom + '%';
            vscode.postMessage({ type: 'zoom', level: zoom });
        }

        function zoomIn() {
            zoom = Math.min(400, zoom + 25);
            updateZoom();
        }

        function zoomOut() {
            zoom = Math.max(25, zoom - 25);
            updateZoom();
        }

        function resetZoom() {
            zoom = 100;
            updateZoom();
        }

        function fitToWindow() {
            const containerRect = container.getBoundingClientRect();
            const imageWidth = image.naturalWidth;
            const imageHeight = image.naturalHeight;

            if (imageWidth && imageHeight) {
                const widthRatio = (containerRect.width - 40) / imageWidth;
                const heightRatio = (containerRect.height - 40) / imageHeight;
                zoom = Math.floor(Math.min(widthRatio, heightRatio, 1) * 100);
                updateZoom();
            }
            vscode.postMessage({ type: 'fitToWindow' });
        }

        function refresh() {
            loading.style.display = 'flex';
            wrapper.style.display = 'none';
            error.style.display = 'none';
            statusText.textContent = 'Refreshing...';

            // Force image reload
            const currentSrc = image.src;
            image.src = '';
            image.src = currentSrc + '&t=' + Date.now();

            vscode.postMessage({ type: 'refresh' });
        }

        function exportAs(format) {
            vscode.postMessage({ type: 'export', format: format });
        }

        function copyUrl() {
            vscode.postMessage({ type: 'copyUrl' });
        }

        function onImageLoad() {
            loading.style.display = 'none';
            wrapper.style.display = 'block';
            error.style.display = 'none';
            statusText.textContent = 'Diagram loaded (' + image.naturalWidth + 'x' + image.naturalHeight + ')';
            updateZoom();
        }

        function onImageError() {
            loading.style.display = 'none';
            wrapper.style.display = 'none';
            error.style.display = 'block';
            statusText.textContent = 'Error loading diagram';
        }

        // Pan functionality
        container.addEventListener('mousedown', (e) => {
            isPanning = true;
            startX = e.pageX - container.offsetLeft;
            startY = e.pageY - container.offsetTop;
            scrollLeft = container.scrollLeft;
            scrollTop = container.scrollTop;
        });

        container.addEventListener('mouseleave', () => {
            isPanning = false;
        });

        container.addEventListener('mouseup', () => {
            isPanning = false;
        });

        container.addEventListener('mousemove', (e) => {
            if (!isPanning) return;
            e.preventDefault();
            const x = e.pageX - container.offsetLeft;
            const y = e.pageY - container.offsetTop;
            const walkX = (x - startX) * 2;
            const walkY = (y - startY) * 2;
            container.scrollLeft = scrollLeft - walkX;
            container.scrollTop = scrollTop - walkY;
        });

        // Mouse wheel zoom
        container.addEventListener('wheel', (e) => {
            if (e.ctrlKey) {
                e.preventDefault();
                if (e.deltaY < 0) {
                    zoomIn();
                } else {
                    zoomOut();
                }
            }
        });

        // Handle messages from extension
        window.addEventListener('message', (event) => {
            const message = event.data;
            switch (message.type) {
                case 'setZoom':
                    zoom = message.zoom;
                    updateZoom();
                    break;
            }
        });
    </script>
</body>
</html>`;
  }

  /**
   * Generates a nonce for CSP.
   */
  private getNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
      text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
  }

  /**
   * Escapes HTML special characters.
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
