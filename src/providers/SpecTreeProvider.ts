import * as vscode from 'vscode';

import { IService } from '../services/IService';
import { SpecificationService } from '../services/SpecificationService';
import { LoggingService } from '../services/LoggingService';
import {
  ISpecificationFile,
  SpecificationStatus,
  SpecificationPriority,
  getStatusIcon,
  getPriorityIcon,
} from '../models/Specification';

/**
 * Tree item types for specifications.
 */
export enum SpecTreeItemType {
  Category = 'category',
  Specification = 'specification',
  NoSpecs = 'no-specs',
}

/**
 * Tree item for specification tree view.
 */
export class SpecTreeItem extends vscode.TreeItem {
  public readonly type: SpecTreeItemType;
  public readonly specFile?: ISpecificationFile;

  constructor(
    label: string,
    type: SpecTreeItemType,
    specFile?: ISpecificationFile,
    collapsibleState: vscode.TreeItemCollapsibleState = vscode.TreeItemCollapsibleState.None
  ) {
    super(label, collapsibleState);
    this.type = type;
    this.specFile = specFile;
    this.setupItem();
  }

  private setupItem(): void {
    switch (this.type) {
      case SpecTreeItemType.Category:
        this.setupCategoryItem();
        break;
      case SpecTreeItemType.Specification:
        this.setupSpecificationItem();
        break;
      case SpecTreeItemType.NoSpecs:
        this.setupNoSpecsItem();
        break;
    }
  }

  private setupCategoryItem(): void {
    this.contextValue = 'specCategory';
    this.iconPath = new vscode.ThemeIcon('folder');
  }

  private setupSpecificationItem(): void {
    if (!this.specFile) {
      return;
    }

    this.contextValue = 'specification';
    this.tooltip = this.buildTooltip();
    this.description = this.buildDescription();
    this.iconPath = new vscode.ThemeIcon(getStatusIcon(this.specFile.metadata.status));

    // Command to open the spec file
    this.command = {
      command: 'vscode.open',
      title: 'Open Specification',
      arguments: [vscode.Uri.file(this.specFile.path)],
    };

    // Resource URI for file decorations
    this.resourceUri = vscode.Uri.file(this.specFile.path);
  }

  private setupNoSpecsItem(): void {
    this.contextValue = 'noSpecs';
    this.iconPath = new vscode.ThemeIcon('info');
    this.description = 'Click + to create one';
  }

  private buildTooltip(): string {
    if (!this.specFile) {
      return '';
    }

    const meta = this.specFile.metadata;
    const lines = [
      `**${meta.title}**`,
      '',
      `Status: ${meta.status}`,
      `Priority: ${meta.priority}`,
      `Version: ${meta.version}`,
      `Author: ${meta.author}`,
      '',
      `Created: ${meta.createdAt.toLocaleDateString()}`,
      `Updated: ${meta.updatedAt.toLocaleDateString()}`,
    ];

    if (meta.tags.length > 0) {
      lines.push('', `Tags: ${meta.tags.join(', ')}`);
    }

    return lines.join('\n');
  }

  private buildDescription(): string {
    if (!this.specFile) {
      return '';
    }

    const meta = this.specFile.metadata;
    const parts: string[] = [];

    // Add version
    parts.push(`v${meta.version}`);

    // Add priority indicator
    if (meta.priority === SpecificationPriority.Critical) {
      parts.push('$(flame)');
    } else if (meta.priority === SpecificationPriority.High) {
      parts.push('$(arrow-up)');
    }

    return parts.join(' ');
  }
}

/**
 * Grouping options for specifications.
 */
export enum SpecGrouping {
  None = 'none',
  Status = 'status',
  Priority = 'priority',
  Tag = 'tag',
}

/**
 * Tree data provider for specifications.
 */
export class SpecTreeProvider
  implements vscode.TreeDataProvider<SpecTreeItem>, IService
{
  private _onDidChangeTreeData = new vscode.EventEmitter<
    SpecTreeItem | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private grouping: SpecGrouping = SpecGrouping.Status;
  private cachedSpecs: ISpecificationFile[] = [];
  private isLoading: boolean = false;
  private refreshVersion: number = 0;

  constructor(
    private readonly specService: SpecificationService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Refreshes the tree view.
   * Increments version to cancel any in-flight operations.
   */
  async refresh(): Promise<void> {
    this.logger.debug('Refreshing spec tree view');
    this.refreshVersion++;
    this.cachedSpecs = [];
    this._onDidChangeTreeData.fire();
  }

  /**
   * Sets the grouping mode.
   */
  setGrouping(grouping: SpecGrouping): void {
    this.grouping = grouping;
    this.refresh();
  }

  /**
   * Gets the current grouping mode.
   */
  getGrouping(): SpecGrouping {
    return this.grouping;
  }

  /**
   * Gets the tree item for display.
   */
  getTreeItem(element: SpecTreeItem): vscode.TreeItem {
    return element;
  }

  /**
   * Gets children for a tree item.
   */
  async getChildren(element?: SpecTreeItem): Promise<SpecTreeItem[]> {
    if (this.isLoading) {
      return [];
    }

    // Root level
    if (!element) {
      return this.getRootChildren();
    }

    // Category children
    if (element.type === SpecTreeItemType.Category) {
      const label = typeof element.label === 'string' ? element.label : String(element.label ?? '');
      return this.getCategoryChildren(label);
    }

    return [];
  }

  /**
   * Gets root level children.
   * Uses version checking to prevent race conditions from concurrent refreshes.
   */
  private async getRootChildren(): Promise<SpecTreeItem[]> {
    // Capture current version to detect if a new refresh started
    const currentVersion = this.refreshVersion;

    try {
      this.isLoading = true;

      // Load all specs
      const specs = await this.specService.listAll();

      // Check if a new refresh started while we were loading
      if (currentVersion !== this.refreshVersion) {
        this.logger.debug('Discarding stale spec list due to new refresh');
        return [];
      }

      // Update cache only if version is still current
      this.cachedSpecs = specs;

      if (this.cachedSpecs.length === 0) {
        return [
          new SpecTreeItem(
            'No specifications found',
            SpecTreeItemType.NoSpecs
          ),
        ];
      }

      // Return based on grouping
      switch (this.grouping) {
        case SpecGrouping.Status:
          return this.getStatusCategories();
        case SpecGrouping.Priority:
          return this.getPriorityCategories();
        case SpecGrouping.Tag:
          return this.getTagCategories();
        case SpecGrouping.None:
        default:
          return this.getUngroupedSpecs();
      }
    } catch (error) {
      this.logger.error(`Failed to load specifications: ${String(error)}`);
      return [
        new SpecTreeItem(
          'Failed to load specifications',
          SpecTreeItemType.NoSpecs
        ),
      ];
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Gets category children.
   */
  private getCategoryChildren(categoryLabel: string): SpecTreeItem[] {
    let filteredSpecs: ISpecificationFile[] = [];

    switch (this.grouping) {
      case SpecGrouping.Status:
        filteredSpecs = this.cachedSpecs.filter(
          spec => this.formatStatus(spec.metadata.status) === categoryLabel
        );
        break;
      case SpecGrouping.Priority:
        filteredSpecs = this.cachedSpecs.filter(
          spec => this.formatPriority(spec.metadata.priority) === categoryLabel
        );
        break;
      case SpecGrouping.Tag:
        filteredSpecs = this.cachedSpecs.filter(spec =>
          spec.metadata.tags.includes(categoryLabel)
        );
        break;
    }

    return filteredSpecs.map(
      spec =>
        new SpecTreeItem(
          spec.metadata.title,
          SpecTreeItemType.Specification,
          spec
        )
    );
  }

  /**
   * Gets status category items.
   */
  private getStatusCategories(): SpecTreeItem[] {
    const statuses = Object.values(SpecificationStatus);
    const categories: SpecTreeItem[] = [];

    for (const status of statuses) {
      const count = this.cachedSpecs.filter(
        spec => spec.metadata.status === status
      ).length;

      if (count > 0) {
        const item = new SpecTreeItem(
          this.formatStatus(status),
          SpecTreeItemType.Category,
          undefined,
          vscode.TreeItemCollapsibleState.Expanded
        );
        item.description = `(${count})`;
        item.iconPath = new vscode.ThemeIcon(getStatusIcon(status));
        categories.push(item);
      }
    }

    return categories;
  }

  /**
   * Gets priority category items.
   */
  private getPriorityCategories(): SpecTreeItem[] {
    const priorities = Object.values(SpecificationPriority);
    const categories: SpecTreeItem[] = [];

    for (const priority of priorities) {
      const count = this.cachedSpecs.filter(
        spec => spec.metadata.priority === priority
      ).length;

      if (count > 0) {
        const item = new SpecTreeItem(
          this.formatPriority(priority),
          SpecTreeItemType.Category,
          undefined,
          vscode.TreeItemCollapsibleState.Expanded
        );
        item.description = `(${count})`;
        item.iconPath = new vscode.ThemeIcon(getPriorityIcon(priority));
        categories.push(item);
      }
    }

    return categories;
  }

  /**
   * Gets tag category items.
   */
  private getTagCategories(): SpecTreeItem[] {
    const tagsMap = new Map<string, number>();

    for (const spec of this.cachedSpecs) {
      for (const tag of spec.metadata.tags) {
        tagsMap.set(tag, (tagsMap.get(tag) ?? 0) + 1);
      }
    }

    // Add untagged category
    const untaggedCount = this.cachedSpecs.filter(
      spec => spec.metadata.tags.length === 0
    ).length;

    const categories: SpecTreeItem[] = [];

    // Sort tags alphabetically
    const sortedTags = Array.from(tagsMap.keys()).sort();

    for (const tag of sortedTags) {
      const count = tagsMap.get(tag) ?? 0;
      const item = new SpecTreeItem(
        tag,
        SpecTreeItemType.Category,
        undefined,
        vscode.TreeItemCollapsibleState.Collapsed
      );
      item.description = `(${count})`;
      item.iconPath = new vscode.ThemeIcon('tag');
      categories.push(item);
    }

    if (untaggedCount > 0) {
      const item = new SpecTreeItem(
        'Untagged',
        SpecTreeItemType.Category,
        undefined,
        vscode.TreeItemCollapsibleState.Collapsed
      );
      item.description = `(${untaggedCount})`;
      item.iconPath = new vscode.ThemeIcon('question');
      categories.push(item);
    }

    return categories;
  }

  /**
   * Gets ungrouped specification items.
   */
  private getUngroupedSpecs(): SpecTreeItem[] {
    return this.cachedSpecs.map(
      spec =>
        new SpecTreeItem(
          spec.metadata.title,
          SpecTreeItemType.Specification,
          spec
        )
    );
  }

  /**
   * Formats a status for display.
   */
  private formatStatus(status: SpecificationStatus): string {
    switch (status) {
      case SpecificationStatus.Draft:
        return 'Draft';
      case SpecificationStatus.InReview:
        return 'In Review';
      case SpecificationStatus.Approved:
        return 'Approved';
      case SpecificationStatus.Implemented:
        return 'Implemented';
      case SpecificationStatus.Deprecated:
        return 'Deprecated';
      default:
        return status;
    }
  }

  /**
   * Formats a priority for display.
   */
  private formatPriority(priority: SpecificationPriority): string {
    switch (priority) {
      case SpecificationPriority.Critical:
        return 'Critical';
      case SpecificationPriority.High:
        return 'High';
      case SpecificationPriority.Medium:
        return 'Medium';
      case SpecificationPriority.Low:
        return 'Low';
      default:
        return priority;
    }
  }

  /**
   * Gets the parent of a tree item.
   */
  getParent(element: SpecTreeItem): vscode.ProviderResult<SpecTreeItem> {
    // Root items have no parent
    if (element.type === SpecTreeItemType.Category) {
      return undefined;
    }

    // For specs, find the category based on grouping
    if (element.type === SpecTreeItemType.Specification && element.specFile) {
      switch (this.grouping) {
        case SpecGrouping.Status:
          return new SpecTreeItem(
            this.formatStatus(element.specFile.metadata.status),
            SpecTreeItemType.Category,
            undefined,
            vscode.TreeItemCollapsibleState.Expanded
          );
        case SpecGrouping.Priority:
          return new SpecTreeItem(
            this.formatPriority(element.specFile.metadata.priority),
            SpecTreeItemType.Category,
            undefined,
            vscode.TreeItemCollapsibleState.Expanded
          );
        default:
          return undefined;
      }
    }

    return undefined;
  }

  /**
   * Resolves a tree item with additional details.
   */
  resolveTreeItem(
    item: SpecTreeItem,
    _element: SpecTreeItem,
    _token: vscode.CancellationToken
  ): vscode.ProviderResult<SpecTreeItem> {
    // Add additional resolution if needed
    return item;
  }

  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}
