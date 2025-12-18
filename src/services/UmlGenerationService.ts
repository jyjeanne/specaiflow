import * as path from 'path';

import { IService } from './IService';
import { FileSystemService } from './FileSystemService';
import { ConfigurationService } from './ConfigurationService';
import { LoggingService } from './LoggingService';
import { TypeScriptParser, IParseResult, IParseOptions } from './TypeScriptParser';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';
import {
  IUmlDiagram,
  IUmlDiagramFile,
  IUmlGenerationOptions,
  DiagramType,
  createUmlDiagram,
  classDiagramToPlantUml,
} from '../models/UmlDiagram';

/**
 * Service for generating UML diagrams.
 */
export class UmlGenerationService implements IService {
  private diagramsFolder: string = 'specs/diagrams';
  private cachedDiagrams: Map<string, IUmlDiagramFile> = new Map();

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly logger: LoggingService,
    private readonly parser: TypeScriptParser
  ) {}

  /**
   * Initializes the service.
   */
  initialize(): void {
    this.diagramsFolder = this.config.get<string>('diagramsFolder') ?? 'specs/diagrams';
    this.logger.debug(`UmlGenerationService initialized with folder: ${this.diagramsFolder}`);
  }

  /**
   * Disposes the service.
   */
  dispose(): void {
    this.cachedDiagrams.clear();
  }

  /**
   * Gets the diagrams folder path.
   */
  getDiagramsFolder(): string {
    return this.diagramsFolder;
  }

  /**
   * Gets the full path to the diagrams folder in the workspace.
   */
  getDiagramsFolderPath(): string | undefined {
    return this.fileSystem.resolveWorkspacePath(this.diagramsFolder);
  }

  /**
   * Generates a UML diagram from source files.
   */
  async generate(options: IUmlGenerationOptions): Promise<IUmlDiagram> {
    const {
      type,
      sourcePaths,
      title = this.generateDefaultTitle(type, sourcePaths),
      includePrivate = false,
      includeProtected = true,
      excludePatterns = ['node_modules', '*.test.ts', '*.spec.ts'],
      showRelationships = true,
      showMethods = true,
      showProperties = true,
    } = options;

    this.logger.info(`Generating ${type} diagram: ${title}`);

    // Resolve source paths
    const resolvedPaths = await this.resolveSourcePaths(sourcePaths);

    if (resolvedPaths.length === 0) {
      throw new SpecAiFlowError('No TypeScript files found in source paths', ErrorCode.FileNotFound);
    }

    // Parse TypeScript files
    const parseOptions: IParseOptions = {
      includePrivate,
      includeProtected,
      excludePatterns,
    };

    const parseResult = await this.parser.parse(resolvedPaths, parseOptions);

    // Create the diagram
    const diagram = this.createDiagramFromParseResult(type, title, parseResult, {
      showRelationships,
      showMethods,
      showProperties,
    });

    // Generate PlantUML
    if (type === DiagramType.Class) {
      diagram.plantUml = classDiagramToPlantUml(diagram);
    }

    this.logger.info(`Generated ${type} diagram with ${parseResult.classes.length} classes, ${parseResult.interfaces.length} interfaces`);

    return diagram;
  }

  /**
   * Saves a diagram to a file.
   */
  async save(diagram: IUmlDiagram): Promise<string> {
    const diagramsPath = this.getDiagramsFolderPath();
    if (!diagramsPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    // Ensure diagrams folder exists
    await this.fileSystem.createDirectory(diagramsPath);

    // Generate filename
    const fileName = this.getDiagramFileName(diagram.metadata.id);
    const filePath = path.join(diagramsPath, fileName);

    // Write PlantUML content
    if (diagram.plantUml) {
      await this.fileSystem.writeFile(filePath, diagram.plantUml);
    } else {
      throw new SpecAiFlowError('Diagram has no PlantUML content', ErrorCode.InvalidArgument);
    }

    // Update cache (deep copy dates to prevent mutation)
    this.cachedDiagrams.set(diagram.metadata.id, {
      path: filePath,
      name: fileName,
      metadata: {
        ...diagram.metadata,
        createdAt: new Date(diagram.metadata.createdAt.getTime()),
        updatedAt: new Date(diagram.metadata.updatedAt.getTime()),
      },
    });

    this.logger.info(`Saved diagram to: ${filePath}`);

    return filePath;
  }

  /**
   * Loads all diagrams from the diagrams folder.
   */
  async listAll(): Promise<IUmlDiagramFile[]> {
    const diagramsPath = this.getDiagramsFolderPath();
    if (!diagramsPath) {
      return [];
    }

    // Check if folder exists
    if (!(await this.fileSystem.exists(diagramsPath))) {
      return [];
    }

    // Get all .puml files
    const files = await this.fileSystem.readDirectory(diagramsPath);
    const pumlFiles = files.filter((f: string) => f.endsWith('.puml'));

    const diagrams: IUmlDiagramFile[] = [];

    for (const fileName of pumlFiles) {
      const filePath = path.join(diagramsPath, fileName);

      try {
        const metadata = await this.extractMetadataFromFile(filePath, fileName);
        diagrams.push({
          path: filePath,
          name: fileName,
          metadata,
        });
      } catch (error) {
        this.logger.warn(`Failed to parse diagram metadata: ${fileName}`);
      }
    }

    // Update cache
    this.cachedDiagrams.clear();
    for (const diagram of diagrams) {
      this.cachedDiagrams.set(diagram.metadata.id, diagram);
    }

    return diagrams;
  }

  /**
   * Gets a cached diagram file.
   */
  getCached(id: string): IUmlDiagramFile | undefined {
    return this.cachedDiagrams.get(id);
  }

  /**
   * Reads a diagram file content.
   */
  async readDiagramContent(filePath: string): Promise<string> {
    return this.fileSystem.readFile(filePath);
  }

  /**
   * Resolves source paths to actual TypeScript file paths.
   */
  private async resolveSourcePaths(sourcePaths: string[]): Promise<string[]> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();
    if (!workspaceRoot) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    const resolvedPaths: string[] = [];

    for (const sourcePath of sourcePaths) {
      // Resolve relative paths
      const fullPath = path.isAbsolute(sourcePath)
        ? sourcePath
        : path.join(workspaceRoot, sourcePath);

      if (await this.fileSystem.exists(fullPath)) {
        const stats = await this.fileSystem.stat(fullPath);

        if (stats.isDirectory()) {
          // Get all TypeScript files in directory
          const tsFiles = await this.findTypeScriptFiles(fullPath);
          resolvedPaths.push(...tsFiles);
        } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
          resolvedPaths.push(fullPath);
        }
      }
    }

    return resolvedPaths;
  }

  /**
   * Recursively finds TypeScript files in a directory.
   */
  private async findTypeScriptFiles(dirPath: string): Promise<string[]> {
    const files: string[] = [];
    const entries = await this.fileSystem.readDirectory(dirPath);

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry);

      // Skip node_modules and hidden directories
      if (entry === 'node_modules' || entry.startsWith('.')) {
        continue;
      }

      try {
        const stats = await this.fileSystem.stat(fullPath);

        if (stats.isDirectory()) {
          const subFiles = await this.findTypeScriptFiles(fullPath);
          files.push(...subFiles);
        } else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
          // Skip test files
          if (!entry.includes('.test.') && !entry.includes('.spec.')) {
            files.push(fullPath);
          }
        }
      } catch (error) {
        // Skip files we can't stat
        this.logger.debug(`Skipping file (stat failed): ${fullPath}`);
      }
    }

    return files;
  }

  /**
   * Creates a diagram from parse results.
   */
  private createDiagramFromParseResult(
    type: DiagramType,
    title: string,
    parseResult: IParseResult,
    options: { showRelationships: boolean; showMethods: boolean; showProperties: boolean }
  ): IUmlDiagram {
    const diagram = createUmlDiagram(type, title, parseResult.sourceFiles);

    if (type === DiagramType.Class) {
      // Filter classes based on options
      diagram.classes = parseResult.classes.map(c => ({
        ...c,
        properties: options.showProperties ? c.properties : [],
        methods: options.showMethods ? c.methods : [],
      }));

      diagram.interfaces = parseResult.interfaces.map(i => ({
        ...i,
        properties: options.showProperties ? i.properties : [],
        methods: options.showMethods ? i.methods : [],
      }));

      diagram.enums = parseResult.enums;
      diagram.relationships = options.showRelationships ? parseResult.relationships : [];
    }

    return diagram;
  }

  /**
   * Extracts metadata from a PlantUML file.
   */
  private async extractMetadataFromFile(
    filePath: string,
    fileName: string
  ): Promise<IUmlDiagramFile['metadata']> {
    const content = await this.fileSystem.readFile(filePath);

    // Extract title from PlantUML
    const titleMatch = content.match(/title\s+(.+)/);
    const title = titleMatch ? titleMatch[1] : fileName.replace('.puml', '');

    // Determine diagram type from content
    let type = DiagramType.Class;
    if (content.includes('participant') || content.includes('actor')) {
      type = DiagramType.Sequence;
    } else if (content.includes('(*) -->') || content.includes('start') && content.includes('stop')) {
      type = DiagramType.Activity;
    } else if (content.includes('[*] -->')) {
      type = DiagramType.State;
    } else if (content.includes('component') || content.includes('package')) {
      type = DiagramType.Component;
    }

    // Generate ID from filename
    const id = fileName.replace('.puml', '');

    return {
      id,
      title,
      type,
      version: '0.1.0',
      createdAt: new Date(),
      updatedAt: new Date(),
      author: 'Unknown',
      sourceFiles: [],
    };
  }

  /**
   * Generates a default title for a diagram.
   */
  private generateDefaultTitle(type: DiagramType, sourcePaths: string[]): string {
    if (sourcePaths.length === 1) {
      const baseName = path.basename(sourcePaths[0], path.extname(sourcePaths[0]));
      return `${baseName} ${this.getDiagramTypeName(type)}`;
    }
    return `Project ${this.getDiagramTypeName(type)}`;
  }

  /**
   * Gets human-readable name for diagram type.
   */
  private getDiagramTypeName(type: DiagramType): string {
    switch (type) {
      case DiagramType.Class:
        return 'Class Diagram';
      case DiagramType.Component:
        return 'Component Diagram';
      case DiagramType.Sequence:
        return 'Sequence Diagram';
      case DiagramType.Activity:
        return 'Activity Diagram';
      case DiagramType.State:
        return 'State Diagram';
      case DiagramType.UseCase:
        return 'Use Case Diagram';
      default:
        return 'UML Diagram';
    }
  }

  /**
   * Generates filename for a diagram.
   */
  private getDiagramFileName(id: string): string {
    return `${id}.puml`;
  }
}
