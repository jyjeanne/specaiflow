import * as vscode from 'vscode';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { AnalysisService, IAnalysisResult, IAnalysisIssue } from '../services/AnalysisService';
import { LoggingService } from '../services/LoggingService';

/**
 * Command to analyze and validate all documents.
 */
export class AnalyzeCommand implements ICommand {
  readonly id = 'specaiflow.analyze';
  readonly title = 'Analyze Documents';

  readonly options: ICommandOptions = {
    showProgress: true,
    progressTitle: 'Analyzing Documents',
  };

  private readonly analysisService: AnalysisService;
  private outputChannel: vscode.OutputChannel | undefined;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.analysisService = serviceContainer.get<AnalysisService>('analysis');
  }

  async execute(): Promise<void> {
    // Run analysis
    const result = await this.analysisService.analyze();

    // Show results
    await this.showResults(result);

    this.logger.info('Document analysis completed');
  }

  /**
   * Shows analysis results in an output channel and notification.
   */
  private async showResults(result: IAnalysisResult): Promise<void> {
    // Reuse or create output channel
    if (!this.outputChannel) {
      this.outputChannel = vscode.window.createOutputChannel('SpecAiFlow Analysis');
    }
    const outputChannel = this.outputChannel;
    outputChannel.clear();

    // Write summary
    outputChannel.appendLine('═══════════════════════════════════════════════════════════════');
    outputChannel.appendLine('                    SpecAiFlow Document Analysis');
    outputChannel.appendLine('═══════════════════════════════════════════════════════════════');
    outputChannel.appendLine('');
    outputChannel.appendLine(`Analysis Time: ${result.timestamp.toLocaleString()}`);
    outputChannel.appendLine('');
    outputChannel.appendLine('Document Counts:');
    outputChannel.appendLine(`  • Specifications: ${result.totalSpecs}`);
    outputChannel.appendLine(`  • Plans: ${result.totalPlans}`);
    outputChannel.appendLine(`  • Contracts: ${result.totalContracts}`);
    outputChannel.appendLine('');
    outputChannel.appendLine('Issue Summary:');
    outputChannel.appendLine(`  • Errors: ${result.summary.errors}`);
    outputChannel.appendLine(`  • Warnings: ${result.summary.warnings}`);
    outputChannel.appendLine(`  • Infos: ${result.summary.infos}`);
    outputChannel.appendLine('');

    // Group issues by severity
    if (result.issues.length > 0) {
      outputChannel.appendLine('───────────────────────────────────────────────────────────────');
      outputChannel.appendLine('                           Issues');
      outputChannel.appendLine('───────────────────────────────────────────────────────────────');
      outputChannel.appendLine('');

      // Errors first
      const errors = result.issues.filter(i => i.severity === 'error');
      if (errors.length > 0) {
        outputChannel.appendLine('🔴 ERRORS:');
        for (const issue of errors) {
          this.appendIssue(outputChannel, issue);
        }
        outputChannel.appendLine('');
      }

      // Then warnings
      const warnings = result.issues.filter(i => i.severity === 'warning');
      if (warnings.length > 0) {
        outputChannel.appendLine('🟡 WARNINGS:');
        for (const issue of warnings) {
          this.appendIssue(outputChannel, issue);
        }
        outputChannel.appendLine('');
      }

      // Then infos
      const infos = result.issues.filter(i => i.severity === 'info');
      if (infos.length > 0) {
        outputChannel.appendLine('🔵 INFO:');
        for (const issue of infos) {
          this.appendIssue(outputChannel, issue);
        }
        outputChannel.appendLine('');
      }
    } else {
      outputChannel.appendLine('✅ No issues found. All documents are properly linked.');
      outputChannel.appendLine('');
    }

    // Show reference map
    if (result.references.length > 0) {
      outputChannel.appendLine('───────────────────────────────────────────────────────────────');
      outputChannel.appendLine('                      Document References');
      outputChannel.appendLine('───────────────────────────────────────────────────────────────');
      outputChannel.appendLine('');

      for (const ref of result.references) {
        const status = ref.valid ? '✓' : '✗';
        outputChannel.appendLine(
          `  ${status} ${ref.fromType}:${ref.fromId} → ${ref.toType}:${ref.toId}`
        );
      }
      outputChannel.appendLine('');
    }

    outputChannel.appendLine('═══════════════════════════════════════════════════════════════');

    // Show the output channel
    outputChannel.show(true);

    // Show notification with summary
    if (result.summary.errors > 0) {
      const action = await vscode.window.showErrorMessage(
        `Analysis found ${result.summary.errors} error(s) and ${result.summary.warnings} warning(s)`,
        'View Details'
      );
      if (action === 'View Details') {
        outputChannel.show(true);
      }
    } else if (result.summary.warnings > 0) {
      const action = await vscode.window.showWarningMessage(
        `Analysis found ${result.summary.warnings} warning(s)`,
        'View Details'
      );
      if (action === 'View Details') {
        outputChannel.show(true);
      }
    } else {
      void vscode.window.showInformationMessage(
        `Analysis complete: ${result.totalSpecs} specs, ${result.totalPlans} plans, ${result.totalContracts} contracts - No issues found`
      );
    }
  }

  /**
   * Appends an issue to the output channel.
   */
  private appendIssue(outputChannel: vscode.OutputChannel, issue: IAnalysisIssue): void {
    outputChannel.appendLine(`  [${issue.category}] ${issue.message}`);
    outputChannel.appendLine(`    Document: ${issue.documentType} - ${issue.documentTitle}`);
    if (issue.suggestion) {
      outputChannel.appendLine(`    Suggestion: ${issue.suggestion}`);
    }
    outputChannel.appendLine('');
  }
}

/**
 * Command to show document statistics.
 */
export class ShowStatsCommand implements ICommand {
  readonly id = 'specaiflow.showStats';
  readonly title = 'Show Document Statistics';

  readonly options: ICommandOptions = {
    showProgress: false,
  };

  private readonly analysisService: AnalysisService;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.analysisService = serviceContainer.get<AnalysisService>('analysis');
  }

  async execute(): Promise<void> {
    const stats = await this.analysisService.getStats();

    // Create webview panel for stats
    const panel = vscode.window.createWebviewPanel(
      'specaiflowStats',
      'SpecAiFlow Statistics',
      vscode.ViewColumn.One,
      { enableScripts: false }
    );

    panel.webview.html = this.getStatsHtml(stats);

    this.logger.info('Displayed document statistics');
  }

  /**
   * Generates HTML for stats display.
   */
  private getStatsHtml(stats: {
    specifications: {
      total: number;
      byStatus: Record<string, number>;
      byPriority: Record<string, number>;
      withPlans: number;
      withContracts: number;
    };
    plans: {
      total: number;
      byStatus: Record<string, number>;
      orphaned: number;
    };
    contracts: {
      total: number;
      byFormat: Record<string, number>;
      orphaned: number;
    };
  }): string {
    const statusRows = Object.entries(stats.specifications.byStatus)
      .map(([status, count]) => `<tr><td>${status}</td><td>${count}</td></tr>`)
      .join('');

    const priorityRows = Object.entries(stats.specifications.byPriority)
      .map(([priority, count]) => `<tr><td>${priority}</td><td>${count}</td></tr>`)
      .join('');

    const planStatusRows = Object.entries(stats.plans.byStatus)
      .map(([status, count]) => `<tr><td>${status}</td><td>${count}</td></tr>`)
      .join('');

    const contractFormatRows = Object.entries(stats.contracts.byFormat)
      .map(([format, count]) => `<tr><td>${format}</td><td>${count}</td></tr>`)
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SpecAiFlow Statistics</title>
  <style>
    body {
      font-family: var(--vscode-font-family);
      color: var(--vscode-foreground);
      background-color: var(--vscode-editor-background);
      padding: 20px;
    }
    h1 { color: var(--vscode-textLink-foreground); }
    h2 {
      color: var(--vscode-textPreformat-foreground);
      border-bottom: 1px solid var(--vscode-panel-border);
      padding-bottom: 5px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }
    .stats-card {
      background: var(--vscode-editor-inactiveSelectionBackground);
      border-radius: 8px;
      padding: 15px;
    }
    .stat-number {
      font-size: 2em;
      font-weight: bold;
      color: var(--vscode-textLink-foreground);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    th, td {
      text-align: left;
      padding: 8px;
      border-bottom: 1px solid var(--vscode-panel-border);
    }
    th {
      background: var(--vscode-editor-selectionBackground);
    }
    .warning {
      color: var(--vscode-editorWarning-foreground);
    }
  </style>
</head>
<body>
  <h1>📊 SpecAiFlow Statistics</h1>

  <div class="stats-grid">
    <div class="stats-card">
      <h2>📋 Specifications</h2>
      <p class="stat-number">${stats.specifications.total}</p>
      <p>${stats.specifications.withPlans} with plans, ${stats.specifications.withContracts} with contracts</p>

      <h3>By Status</h3>
      <table>
        <tr><th>Status</th><th>Count</th></tr>
        ${statusRows || '<tr><td colspan="2">No data</td></tr>'}
      </table>

      <h3>By Priority</h3>
      <table>
        <tr><th>Priority</th><th>Count</th></tr>
        ${priorityRows || '<tr><td colspan="2">No data</td></tr>'}
      </table>
    </div>

    <div class="stats-card">
      <h2>📅 Plans</h2>
      <p class="stat-number">${stats.plans.total}</p>
      ${stats.plans.orphaned > 0 ? `<p class="warning">⚠️ ${stats.plans.orphaned} orphaned</p>` : ''}

      <h3>By Status</h3>
      <table>
        <tr><th>Status</th><th>Count</th></tr>
        ${planStatusRows || '<tr><td colspan="2">No data</td></tr>'}
      </table>
    </div>

    <div class="stats-card">
      <h2>📜 Contracts</h2>
      <p class="stat-number">${stats.contracts.total}</p>
      ${stats.contracts.orphaned > 0 ? `<p class="warning">⚠️ ${stats.contracts.orphaned} orphaned</p>` : ''}

      <h3>By Format</h3>
      <table>
        <tr><th>Format</th><th>Count</th></tr>
        ${contractFormatRows || '<tr><td colspan="2">No data</td></tr>'}
      </table>
    </div>
  </div>
</body>
</html>`;
  }
}
