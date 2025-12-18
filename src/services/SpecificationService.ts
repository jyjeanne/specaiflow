import * as path from 'path';
import * as yaml from 'js-yaml';
import { z } from 'zod';

import { IService } from './IService';
import { FileSystemService } from './FileSystemService';
import { LoggingService } from './LoggingService';
import { ConfigurationService } from './ConfigurationService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';
import {
  ISpecification,
  ISpecificationMetadata,
  ISpecificationFile,
  ICreateSpecificationOptions,
  SpecificationStatus,
  SpecificationPriority,
  createSpecification,
  specificationToMarkdown,
} from '../models/Specification';

/**
 * Frontmatter schema for parsing spec files.
 */
const FrontmatterSchema = z.object({
  id: z.string(),
  title: z.string(),
  version: z.string().optional().default('0.1.0'),
  status: z.nativeEnum(SpecificationStatus).optional().default(SpecificationStatus.Draft),
  priority: z.nativeEnum(SpecificationPriority).optional().default(SpecificationPriority.Medium),
  author: z.string().optional().default('Unknown'),
  created: z.string().optional(),
  updated: z.string().optional(),
  tags: z.array(z.string()).optional().default([]),
  related: z.array(z.string()).optional().default([]),
});

/**
 * Service for managing specifications.
 */
export class SpecificationService implements IService {
  private specsFolder: string = 'specs';
  private cachedSpecs: Map<string, ISpecificationFile> = new Map();

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Initializes the service and loads configuration.
   */
  initialize(): void {
    this.specsFolder = this.config.get<string>('specsFolder') ?? 'specs';
    this.logger.debug(`SpecificationService initialized with folder: ${this.specsFolder}`);
  }

  /**
   * Gets the specifications folder path.
   */
  getSpecsFolder(): string {
    return this.specsFolder;
  }

  /**
   * Gets the full path to the specs folder in the workspace.
   */
  getSpecsFolderPath(): string | undefined {
    return this.fileSystem.resolveWorkspacePath(this.specsFolder);
  }

  /**
   * Creates a new specification.
   */
  async create(options: ICreateSpecificationOptions): Promise<ISpecification> {
    const spec = createSpecification(options);

    // Save the specification
    await this.save(spec);

    this.logger.info(`Created specification: ${spec.metadata.title}`);
    return spec;
  }

  /**
   * Saves a specification to disk.
   */
  async save(spec: ISpecification): Promise<string> {
    const specsPath = this.getSpecsFolderPath();
    if (!specsPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    // Ensure specs folder exists
    await this.fileSystem.createDirectory(specsPath);

    // Generate filename from spec ID
    const fileName = this.getSpecFileName(spec.metadata.id);
    const filePath = path.join(specsPath, fileName);

    // Update the updatedAt timestamp
    spec.metadata.updatedAt = new Date();

    // Convert to markdown and save
    const content = specificationToMarkdown(spec);
    await this.fileSystem.writeFile(filePath, content);

    // Update cache
    this.cachedSpecs.set(spec.metadata.id, {
      path: filePath,
      name: fileName,
      metadata: spec.metadata,
    });

    this.logger.debug(`Saved specification to: ${filePath}`);
    return filePath;
  }

  /**
   * Loads a specification from disk by ID.
   */
  async load(specId: string): Promise<ISpecification | undefined> {
    const specsPath = this.getSpecsFolderPath();
    if (!specsPath) {
      return undefined;
    }

    const fileName = this.getSpecFileName(specId);
    const filePath = path.join(specsPath, fileName);

    if (!(await this.fileSystem.exists(filePath))) {
      return undefined;
    }

    return this.loadFromPath(filePath);
  }

  /**
   * Loads a specification from a file path.
   */
  async loadFromPath(filePath: string): Promise<ISpecification> {
    const content = await this.fileSystem.readFile(filePath);
    return this.parseSpecification(content, filePath);
  }

  /**
   * Lists all specifications in the workspace.
   */
  async listAll(): Promise<ISpecificationFile[]> {
    const specsPath = this.getSpecsFolderPath();
    if (!specsPath || !(await this.fileSystem.exists(specsPath))) {
      return [];
    }

    const files = await this.fileSystem.listFiles(specsPath, '*.md');
    const specs: ISpecificationFile[] = [];

    for (const filePath of files) {
      try {
        const metadata = await this.loadMetadata(filePath);
        if (metadata) {
          specs.push({
            path: filePath,
            name: path.basename(filePath),
            metadata,
          });
        }
      } catch (error) {
        this.logger.warn(`Failed to load spec metadata from: ${filePath}`);
      }
    }

    // Update cache
    this.cachedSpecs.clear();
    specs.forEach(spec => this.cachedSpecs.set(spec.metadata.id, spec));

    return specs;
  }

  /**
   * Lists specifications by status.
   */
  async listByStatus(status: SpecificationStatus): Promise<ISpecificationFile[]> {
    const allSpecs = await this.listAll();
    return allSpecs.filter(spec => spec.metadata.status === status);
  }

  /**
   * Lists specifications by priority.
   */
  async listByPriority(priority: SpecificationPriority): Promise<ISpecificationFile[]> {
    const allSpecs = await this.listAll();
    return allSpecs.filter(spec => spec.metadata.priority === priority);
  }

  /**
   * Lists specifications by tag.
   */
  async listByTag(tag: string): Promise<ISpecificationFile[]> {
    const allSpecs = await this.listAll();
    return allSpecs.filter(spec => spec.metadata.tags.includes(tag));
  }

  /**
   * Deletes a specification.
   */
  async delete(specId: string): Promise<boolean> {
    const specsPath = this.getSpecsFolderPath();
    if (!specsPath) {
      return false;
    }

    const fileName = this.getSpecFileName(specId);
    const filePath = path.join(specsPath, fileName);

    if (!(await this.fileSystem.exists(filePath))) {
      return false;
    }

    await this.fileSystem.deleteFile(filePath);
    this.cachedSpecs.delete(specId);

    this.logger.info(`Deleted specification: ${specId}`);
    return true;
  }

  /**
   * Updates a specification's status.
   */
  async updateStatus(specId: string, status: SpecificationStatus): Promise<boolean> {
    const spec = await this.load(specId);
    if (!spec) {
      return false;
    }

    spec.metadata.status = status;
    await this.save(spec);

    this.logger.info(`Updated specification status: ${specId} -> ${status}`);
    return true;
  }

  /**
   * Checks if a specification exists.
   */
  async exists(specId: string): Promise<boolean> {
    const specsPath = this.getSpecsFolderPath();
    if (!specsPath) {
      return false;
    }

    const fileName = this.getSpecFileName(specId);
    const filePath = path.join(specsPath, fileName);

    return this.fileSystem.exists(filePath);
  }

  /**
   * Gets all unique tags from specifications.
   */
  async getAllTags(): Promise<string[]> {
    const allSpecs = await this.listAll();
    const tagsSet = new Set<string>();

    allSpecs.forEach(spec => {
      spec.metadata.tags.forEach(tag => tagsSet.add(tag));
    });

    return Array.from(tagsSet).sort();
  }

  /**
   * Searches specifications by title or content.
   */
  async search(query: string): Promise<ISpecificationFile[]> {
    const allSpecs = await this.listAll();
    const lowerQuery = query.toLowerCase();

    return allSpecs.filter(spec => {
      const titleMatch = spec.metadata.title.toLowerCase().includes(lowerQuery);
      const tagMatch = spec.metadata.tags.some(tag => tag.toLowerCase().includes(lowerQuery));
      return titleMatch || tagMatch;
    });
  }

  /**
   * Gets a cached specification file by ID.
   */
  getCached(specId: string): ISpecificationFile | undefined {
    return this.cachedSpecs.get(specId);
  }

  /**
   * Clears the specification cache.
   */
  clearCache(): void {
    this.cachedSpecs.clear();
  }

  /**
   * Loads only the metadata from a spec file.
   */
  private async loadMetadata(filePath: string): Promise<ISpecificationMetadata | undefined> {
    const content = await this.fileSystem.readFile(filePath);
    const frontmatter = this.extractFrontmatter(content);

    if (!frontmatter) {
      return undefined;
    }

    const result = FrontmatterSchema.safeParse(frontmatter);
    if (!result.success) {
      this.logger.warn(`Invalid frontmatter in ${filePath}: ${result.error.message}`);
      return undefined;
    }

    const data = result.data;
    return {
      id: data.id,
      title: data.title,
      version: data.version,
      status: data.status,
      priority: data.priority,
      createdAt: data.created ? new Date(data.created) : new Date(),
      updatedAt: data.updated ? new Date(data.updated) : new Date(),
      author: data.author,
      tags: data.tags,
      relatedSpecs: data.related,
    };
  }

  /**
   * Extracts frontmatter from markdown content using js-yaml.
   */
  private extractFrontmatter(content: string): Record<string, unknown> | undefined {
    const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---/;
    const match = content.match(frontmatterRegex);

    if (!match) {
      return undefined;
    }

    const frontmatterText = match[1];

    try {
      const parsed = yaml.load(frontmatterText);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed as Record<string, unknown>;
      }
      return undefined;
    } catch (error) {
      this.logger.warn(`Failed to parse YAML frontmatter: ${String(error)}`);
      return undefined;
    }
  }

  /**
   * Parses a full specification from markdown content.
   */
  private parseSpecification(content: string, filePath: string): ISpecification {
    const metadata = this.extractFrontmatter(content);
    if (!metadata) {
      throw new SpecAiFlowError(
        `No frontmatter found in specification: ${filePath}`,
        ErrorCode.SpecParseError
      );
    }

    const metadataResult = FrontmatterSchema.safeParse(metadata);
    if (!metadataResult.success) {
      throw new SpecAiFlowError(
        `Invalid specification metadata: ${metadataResult.error.message}`,
        ErrorCode.SpecValidationFailed
      );
    }

    const data = metadataResult.data;

    // Extract sections from content (basic parsing)
    const sections = this.extractSections(content);

    // Helper to safely get string value
    const getString = (key: string): string => {
      const value = sections[key];
      return typeof value === 'string' ? value : '';
    };

    // Helper to safely get string array value
    const getStringArray = (key: string): string[] => {
      const value = sections[key];
      return Array.isArray(value) ? value : [];
    };

    return {
      metadata: {
        id: data.id,
        title: data.title,
        version: data.version,
        status: data.status,
        priority: data.priority,
        createdAt: data.created ? new Date(data.created) : new Date(),
        updatedAt: data.updated ? new Date(data.updated) : new Date(),
        author: data.author,
        tags: data.tags,
        relatedSpecs: data.related,
      },
      overview: getString('overview'),
      goals: getStringArray('goals'),
      nonGoals: getStringArray('nongoals'),
      userStories: [],
      technicalRequirements: [],
      acceptanceCriteria: [],
      dependencies: getStringArray('dependencies'),
      risks: getStringArray('risks'),
      openQuestions: getStringArray('openquestions'),
    };
  }

  /**
   * Extracts sections from markdown content.
   */
  private extractSections(content: string): Record<string, string | string[]> {
    const sections: Record<string, string | string[]> = {};
    const sectionRegex = /^## (.+)$/gm;

    let lastSection = '';
    let lastIndex = 0;

    // Remove frontmatter
    const contentWithoutFrontmatter = content.replace(/^---[\s\S]*?---\r?\n/, '');

    let match;
    while ((match = sectionRegex.exec(contentWithoutFrontmatter)) !== null) {
      if (lastSection) {
        const sectionContent = contentWithoutFrontmatter
          .substring(lastIndex, match.index)
          .trim();
        sections[lastSection] = this.parseSectionContent(lastSection, sectionContent);
      }

      lastSection = this.normalizeSectionName(match[1]);
      lastIndex = match.index + match[0].length;
    }

    // Handle last section
    if (lastSection) {
      const sectionContent = contentWithoutFrontmatter.substring(lastIndex).trim();
      sections[lastSection] = this.parseSectionContent(lastSection, sectionContent);
    }

    return sections;
  }

  /**
   * Normalizes a section name.
   */
  private normalizeSectionName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .replace(/^(non)([a-z])/i, (_, prefix, char) => prefix + char.toUpperCase());
  }

  /**
   * Parses section content based on section type.
   */
  private parseSectionContent(
    sectionName: string,
    content: string
  ): string | string[] {
    // Sections that should be arrays (list items)
    const listSections = [
      'goals',
      'nongoals',
      'dependencies',
      'risks',
      'openquestions',
    ];

    if (listSections.includes(sectionName.toLowerCase())) {
      return this.parseListItems(content);
    }

    return content;
  }

  /**
   * Parses list items from markdown.
   */
  private parseListItems(content: string): string[] {
    const items: string[] = [];
    const listItemRegex = /^[-*]\s+(.+)$/gm;

    let match;
    while ((match = listItemRegex.exec(content)) !== null) {
      const item = match[1].trim();
      if (item && !item.startsWith('_')) {
        items.push(item);
      }
    }

    return items;
  }

  /**
   * Gets the filename for a specification ID.
   * Keeps the unique identifier to prevent filename collisions.
   */
  private getSpecFileName(specId: string): string {
    // Keep the full ID (without 'spec-' prefix) to ensure uniqueness
    // This prevents collisions when two specs have the same title
    const cleanId = specId.replace(/^spec-/, '');
    return `${cleanId}.md`;
  }

  dispose(): void {
    this.cachedSpecs.clear();
  }
}
