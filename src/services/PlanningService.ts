import * as path from 'path';
import * as yaml from 'js-yaml';
import { z } from 'zod';

import { IService } from './IService';
import { FileSystemService } from './FileSystemService';
import { LoggingService } from './LoggingService';
import { ConfigurationService } from './ConfigurationService';
import { SpecificationService } from './SpecificationService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';
import {
  IPlan,
  IPlanMetadata,
  IPlanFile,
  ICreatePlanOptions,
  PlanStatus,
  PhaseStatus,
  createPlan,
  planToMarkdown,
} from '../models/Plan';

/**
 * Frontmatter schema for parsing plan files.
 */
const PlanFrontmatterSchema = z.object({
  id: z.string(),
  title: z.string(),
  specificationId: z.string(),
  version: z.string().optional().default('0.1.0'),
  status: z.nativeEnum(PlanStatus).optional().default(PlanStatus.Draft),
  author: z.string().optional().default('Unknown'),
  created: z.string().optional(),
  updated: z.string().optional(),
  tags: z.array(z.string()).optional().default([]),
});

/**
 * Service for managing implementation plans.
 */
export class PlanningService implements IService {
  private plansFolder: string = 'plans';
  private cachedPlans: Map<string, IPlanFile> = new Map();

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly specService: SpecificationService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Initializes the service and loads configuration.
   */
  initialize(): void {
    this.plansFolder = this.config.get<string>('plansFolder') ?? 'plans';
    this.logger.debug(`PlanningService initialized with folder: ${this.plansFolder}`);
  }

  /**
   * Gets the plans folder path.
   */
  getPlansFolder(): string {
    return this.plansFolder;
  }

  /**
   * Gets the full path to the plans folder in the workspace.
   */
  getPlansFolderPath(): string | undefined {
    return this.fileSystem.resolveWorkspacePath(this.plansFolder);
  }

  /**
   * Creates a new plan from a specification.
   */
  async create(options: ICreatePlanOptions): Promise<IPlan> {
    // Verify specification exists
    const spec = await this.specService.load(options.specificationId);
    if (!spec) {
      throw new SpecAiFlowError(
        `Specification not found: ${options.specificationId}`,
        ErrorCode.SpecNotFound
      );
    }

    // Create plan with spec data
    const plan = createPlan({
      ...options,
      title: options.title || `Implementation Plan: ${spec.metadata.title}`,
      overview: options.overview || `Implementation plan for ${spec.metadata.title}`,
    });

    // Copy relevant data from spec
    if (spec.goals.length > 0) {
      plan.objectives = [...spec.goals];
    }

    // Save the plan
    await this.save(plan);

    this.logger.info(`Created plan: ${plan.metadata.title}`);
    return plan;
  }

  /**
   * Saves a plan to disk.
   */
  async save(plan: IPlan): Promise<string> {
    const plansPath = this.getPlansFolderPath();
    if (!plansPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    // Ensure plans folder exists
    await this.fileSystem.createDirectory(plansPath);

    // Generate filename from plan ID
    const fileName = this.getPlanFileName(plan.metadata.id);
    const filePath = path.join(plansPath, fileName);

    // Update the updatedAt timestamp
    plan.metadata.updatedAt = new Date();

    // Convert to markdown and save
    const content = planToMarkdown(plan);
    await this.fileSystem.writeFile(filePath, content);

    // Update cache
    this.cachedPlans.set(plan.metadata.id, {
      path: filePath,
      name: fileName,
      metadata: plan.metadata,
    });

    this.logger.debug(`Saved plan: ${filePath}`);
    return filePath;
  }

  /**
   * Loads a plan from disk.
   */
  async load(planId: string): Promise<IPlan | undefined> {
    const plansPath = this.getPlansFolderPath();
    if (!plansPath) {
      return undefined;
    }

    // Check cache first
    const cached = this.cachedPlans.get(planId);
    if (cached) {
      const content = await this.fileSystem.readFile(cached.path);
      return this.parsePlan(content, cached.path);
    }

    // Try to find the file
    const fileName = this.getPlanFileName(planId);
    const filePath = path.join(plansPath, fileName);

    if (!(await this.fileSystem.exists(filePath))) {
      return undefined;
    }

    const content = await this.fileSystem.readFile(filePath);
    return this.parsePlan(content, filePath);
  }

  /**
   * Lists all plans.
   */
  async listAll(): Promise<IPlanFile[]> {
    const plansPath = this.getPlansFolderPath();
    if (!plansPath) {
      return [];
    }

    if (!(await this.fileSystem.exists(plansPath))) {
      return [];
    }

    const files = await this.fileSystem.listAll(plansPath);
    const mdFiles = files.filter(f => f.name.endsWith('.md') && !f.isDirectory);
    const plans: IPlanFile[] = [];

    for (const fileInfo of mdFiles) {
      try {
        const content = await this.fileSystem.readFile(fileInfo.path);
        const metadata = this.extractMetadata(content);

        if (metadata) {
          const planFile: IPlanFile = {
            path: fileInfo.path,
            name: fileInfo.name,
            metadata,
          };
          plans.push(planFile);
          this.cachedPlans.set(metadata.id, planFile);
        }
      } catch (error) {
        this.logger.warn(`Failed to read plan file ${fileInfo.name}: ${String(error)}`);
      }
    }

    return plans;
  }

  /**
   * Lists plans by specification ID.
   */
  async listBySpec(specificationId: string): Promise<IPlanFile[]> {
    const allPlans = await this.listAll();
    return allPlans.filter(p => p.metadata.specificationId === specificationId);
  }

  /**
   * Lists plans by status.
   */
  async listByStatus(status: PlanStatus): Promise<IPlanFile[]> {
    const allPlans = await this.listAll();
    return allPlans.filter(p => p.metadata.status === status);
  }

  /**
   * Gets a cached plan by ID.
   */
  getCached(planId: string): IPlanFile | undefined {
    return this.cachedPlans.get(planId);
  }

  /**
   * Updates a plan's status.
   */
  async updateStatus(planId: string, status: PlanStatus): Promise<boolean> {
    const plan = await this.load(planId);
    if (!plan) {
      return false;
    }

    plan.metadata.status = status;
    await this.save(plan);

    this.logger.info(`Updated plan status: ${planId} -> ${status}`);
    return true;
  }

  /**
   * Updates a phase's status.
   */
  async updatePhaseStatus(
    planId: string,
    phaseId: string,
    status: PhaseStatus
  ): Promise<boolean> {
    const plan = await this.load(planId);
    if (!plan) {
      return false;
    }

    const phase = plan.phases.find(p => p.id === phaseId);
    if (!phase) {
      return false;
    }

    phase.status = status;
    await this.save(plan);

    this.logger.info(`Updated phase status: ${phaseId} -> ${status}`);
    return true;
  }

  /**
   * Deletes a plan.
   */
  async delete(planId: string): Promise<boolean> {
    const plansPath = this.getPlansFolderPath();
    if (!plansPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    const fileName = this.getPlanFileName(planId);
    const filePath = path.join(plansPath, fileName);

    if (!(await this.fileSystem.exists(filePath))) {
      return false;
    }

    await this.fileSystem.deleteFile(filePath);
    this.cachedPlans.delete(planId);

    this.logger.info(`Deleted plan: ${planId}`);
    return true;
  }

  /**
   * Searches plans by title or tags.
   */
  async search(query: string): Promise<IPlanFile[]> {
    const allPlans = await this.listAll();
    const lowerQuery = query.toLowerCase();

    return allPlans.filter(plan => {
      const titleMatch = plan.metadata.title.toLowerCase().includes(lowerQuery);
      const tagMatch = plan.metadata.tags.some(tag =>
        tag.toLowerCase().includes(lowerQuery)
      );
      return titleMatch || tagMatch;
    });
  }

  /**
   * Extracts metadata from plan content.
   */
  private extractMetadata(content: string): IPlanMetadata | undefined {
    const frontmatter = this.extractFrontmatter(content);
    if (!frontmatter) {
      return undefined;
    }

    const result = PlanFrontmatterSchema.safeParse(frontmatter);
    if (!result.success) {
      this.logger.warn(`Invalid plan frontmatter: ${result.error.message}`);
      return undefined;
    }

    const data = result.data;
    return {
      id: data.id,
      title: data.title,
      specificationId: data.specificationId,
      version: data.version,
      status: data.status,
      createdAt: data.created ? new Date(data.created) : new Date(),
      updatedAt: data.updated ? new Date(data.updated) : new Date(),
      author: data.author,
      tags: data.tags,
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
   * Parses a full plan from markdown content.
   */
  private parsePlan(content: string, filePath: string): IPlan {
    const metadata = this.extractMetadata(content);
    if (!metadata) {
      throw new SpecAiFlowError(
        `No frontmatter found in plan: ${filePath}`,
        ErrorCode.SpecParseError
      );
    }

    // Extract sections from content (basic parsing)
    const sections = this.extractSections(content);

    return {
      metadata,
      overview: this.getString(sections, 'overview'),
      objectives: this.getStringArray(sections, 'objectives'),
      scope: {
        included: this.getStringArray(sections, 'included'),
        excluded: this.getStringArray(sections, 'excluded'),
      },
      phases: [], // Would need more complex parsing
      technicalDecisions: [],
      risks: [],
      dependencies: this.getStringArray(sections, 'dependencies'),
      assumptions: this.getStringArray(sections, 'assumptions'),
      constraints: this.getStringArray(sections, 'constraints'),
    };
  }

  /**
   * Extracts sections from markdown content.
   */
  private extractSections(content: string): Record<string, string | string[]> {
    const sections: Record<string, string | string[]> = {};
    const sectionRegex = /^##\s+(.+?)$\n([\s\S]*?)(?=^##\s|$)/gm;

    let match;
    while ((match = sectionRegex.exec(content)) !== null) {
      const sectionName = match[1].toLowerCase().replace(/[^a-z0-9]+/g, '');
      const sectionContent = match[2].trim();
      sections[sectionName] = this.parseSectionContent(sectionName, sectionContent);
    }

    return sections;
  }

  /**
   * Parses section content based on section type.
   */
  private parseSectionContent(sectionName: string, content: string): string | string[] {
    const listSections = [
      'objectives',
      'included',
      'excluded',
      'dependencies',
      'assumptions',
      'constraints',
    ];

    if (listSections.includes(sectionName)) {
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
   * Helper to safely get string value from sections.
   */
  private getString(sections: Record<string, string | string[]>, key: string): string {
    const value = sections[key];
    return typeof value === 'string' ? value : '';
  }

  /**
   * Helper to safely get string array value from sections.
   */
  private getStringArray(sections: Record<string, string | string[]>, key: string): string[] {
    const value = sections[key];
    return Array.isArray(value) ? value : [];
  }

  /**
   * Gets the filename for a plan ID.
   */
  private getPlanFileName(planId: string): string {
    const cleanId = planId.replace(/^plan-/, '');
    return `${cleanId}.md`;
  }

  dispose(): void {
    this.cachedPlans.clear();
  }
}
