import * as vscode from 'vscode';

import { CommandRegistry } from './commands/CommandRegistry';
import { InitCommand } from './commands/InitCommand';
import { SelectAgentCommand, ShowAgentCapabilitiesCommand } from './commands/SelectAgentCommand';
import { CreateSpecCommand } from './commands/CreateSpecCommand';
import { CreatePlanCommand } from './commands/CreatePlanCommand';
import { AnalyzeCommand, ShowStatsCommand } from './commands/AnalyzeCommand';
import { GenerateTasksCommand } from './commands/GenerateTasksCommand';
import { ImplementCommand } from './commands/ImplementCommand';
import { GenerateUmlCommand } from './commands/GenerateUmlCommand';
import { PreviewUmlCommand } from './commands/PreviewUmlCommand';
import { ExportUmlCommand } from './commands/ExportUmlCommand';
import { ServiceContainer } from './services/ServiceContainer';
import { ConfigurationService } from './services/ConfigurationService';
import { FileSystemService } from './services/FileSystemService';
import { LoggingService } from './services/LoggingService';
import { TemplateService } from './services/TemplateService';
import { GitService } from './services/GitService';
import { ProgressService } from './services/ProgressService';
import { SpecificationService } from './services/SpecificationService';
import { PlanningService } from './services/PlanningService';
import { ContractService } from './services/ContractService';
import { AnalysisService } from './services/AnalysisService';
import { TaskService } from './services/TaskService';
import { TypeScriptParser } from './services/TypeScriptParser';
import { UmlGenerationService } from './services/UmlGenerationService';
import { SequenceDiagramGenerator } from './services/SequenceDiagramGenerator';
import { ActivityDiagramGenerator } from './services/ActivityDiagramGenerator';
import { StateDiagramGenerator } from './services/StateDiagramGenerator';
import { StatusBarController } from './providers/StatusBarController';
import { SpecTreeProvider } from './providers/SpecTreeProvider';
import { TaskTreeProvider } from './providers/TaskTreeProvider';
import { ErrorHandler } from './utils/ErrorHandler';

let serviceContainer: ServiceContainer | undefined;

/**
 * Activates the SpecAiFlow extension.
 * Called when the extension is activated (first command execution or workspace contains .specaiflow)
 */
export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const logger = new LoggingService('SpecAiFlow');
  logger.info('Activating SpecAiFlow extension...');

  // Set error handler output channel
  ErrorHandler.setOutputChannel(logger.getOutputChannel());

  try {
    // Initialize service container
    serviceContainer = new ServiceContainer();

    // Register core services
    const configService = new ConfigurationService();
    const fileSystemService = new FileSystemService();

    serviceContainer.register('logging', logger);
    serviceContainer.register('configuration', configService);
    serviceContainer.register('fileSystem', fileSystemService);

    // Register services that depend on other services
    serviceContainer.register(
      'template',
      new TemplateService(fileSystemService, configService, logger)
    );

    // Register Git service
    serviceContainer.register('git', new GitService(fileSystemService, logger));

    // Register Progress service
    serviceContainer.register('progress', new ProgressService(logger));

    // Register Specification service (with 'spec' alias for easier access)
    const specService = new SpecificationService(fileSystemService, configService, logger);
    serviceContainer.register('specification', specService);
    serviceContainer.register('spec', specService);

    // Register Planning service
    const planningService = new PlanningService(fileSystemService, configService, specService, logger);
    serviceContainer.register('planning', planningService);

    // Register Contract service
    const contractService = new ContractService(fileSystemService, configService, logger);
    serviceContainer.register('contract', contractService);

    // Register Analysis service
    const analysisService = new AnalysisService(specService, planningService, contractService, logger);
    serviceContainer.register('analysis', analysisService);

    // Register Task service
    const taskService = new TaskService(fileSystemService, configService, planningService, logger);
    serviceContainer.register('task', taskService);

    // Register TypeScript Parser
    const tsParser = new TypeScriptParser(logger);
    serviceContainer.register('tsParser', tsParser);

    // Register UML Generation service
    const umlService = new UmlGenerationService(fileSystemService, configService, logger, tsParser);
    serviceContainer.register('uml', umlService);

    // Register Sequence Diagram Generator
    const sequenceGenerator = new SequenceDiagramGenerator(logger, specService);
    serviceContainer.register('sequenceGenerator', sequenceGenerator);

    // Register Activity Diagram Generator
    const activityGenerator = new ActivityDiagramGenerator(logger, planningService);
    serviceContainer.register('activityGenerator', activityGenerator);

    // Register State Diagram Generator
    const stateGenerator = new StateDiagramGenerator(logger, tsParser);
    serviceContainer.register('stateGenerator', stateGenerator);

    // Register Status Bar Controller
    const statusBarController = new StatusBarController(fileSystemService, configService, logger);
    serviceContainer.register('statusBar', statusBarController);

    // Initialize all services
    await serviceContainer.initializeAll();

    // Initialize specification service
    specService.initialize();

    // Initialize planning service
    planningService.initialize();

    // Initialize contract service
    contractService.initialize();

    // Initialize task service
    taskService.initialize();

    // Initialize TypeScript parser
    tsParser.initialize();

    // Initialize UML service
    umlService.initialize();

    // Initialize diagram generators
    sequenceGenerator.initialize();
    activityGenerator.initialize();
    stateGenerator.initialize();

    // Initialize status bar
    await statusBarController.initialize();

    // Initialize command registry
    const commandRegistry = new CommandRegistry(context, serviceContainer, logger);

    // Register commands with options
    commandRegistry.register(new InitCommand(serviceContainer, logger), {
      showProgress: false, // InitCommand handles its own progress
      progressTitle: 'Initializing SpecAiFlow Project',
    });

    // Register SelectAgentCommand
    commandRegistry.register(new SelectAgentCommand(serviceContainer, logger), {
      showProgress: false,
    });

    // Register ShowAgentCapabilitiesCommand
    commandRegistry.register(new ShowAgentCapabilitiesCommand(serviceContainer, logger), {
      showProgress: false,
    });

    // Register CreateSpecCommand
    commandRegistry.register(new CreateSpecCommand(serviceContainer, logger), {
      showProgress: false, // CreateSpecCommand handles its own flow
    });

    // Register CreatePlanCommand
    commandRegistry.register(new CreatePlanCommand(serviceContainer, logger), {
      showProgress: false, // CreatePlanCommand handles its own flow
    });

    // Register AnalyzeCommand
    commandRegistry.register(new AnalyzeCommand(serviceContainer, logger), {
      showProgress: true,
      progressTitle: 'Analyzing Documents',
    });

    // Register ShowStatsCommand
    commandRegistry.register(new ShowStatsCommand(serviceContainer, logger), {
      showProgress: false,
    });

    // Register GenerateTasksCommand
    commandRegistry.register(new GenerateTasksCommand(serviceContainer, logger), {
      showProgress: true,
      progressTitle: 'Generating Tasks',
    });

    // Register ImplementCommand
    commandRegistry.register(new ImplementCommand(serviceContainer, logger), {
      showProgress: false,
    });

    // Register GenerateUmlCommand
    commandRegistry.register(new GenerateUmlCommand(serviceContainer, logger), {
      showProgress: true,
      progressTitle: 'Generating UML Diagram',
    });

    // Register PreviewUmlCommand
    const previewUmlCommand = new PreviewUmlCommand(serviceContainer, logger, context.extensionUri);
    commandRegistry.register(previewUmlCommand, {
      showProgress: false,
    });
    context.subscriptions.push({ dispose: () => previewUmlCommand.dispose() });

    // Register ExportUmlCommand
    commandRegistry.register(new ExportUmlCommand(serviceContainer, logger), {
      showProgress: true,
      progressTitle: 'Exporting UML Diagram',
    });

    // Register Specification Tree View
    const specTreeProvider = new SpecTreeProvider(specService, logger);
    const specTreeView = vscode.window.createTreeView('specaiflow.specifications', {
      treeDataProvider: specTreeProvider,
      showCollapseAll: true,
    });
    context.subscriptions.push(specTreeView);
    context.subscriptions.push({ dispose: () => specTreeProvider.dispose() });

    // Register tree view commands
    context.subscriptions.push(
      vscode.commands.registerCommand('specaiflow.refreshSpecs', () => {
        void specTreeProvider.refresh();
      })
    );

    // Register Task Tree View
    const taskTreeProvider = new TaskTreeProvider(taskService, logger);
    const taskTreeView = vscode.window.createTreeView('specaiflow.tasks', {
      treeDataProvider: taskTreeProvider,
      showCollapseAll: true,
    });
    context.subscriptions.push(taskTreeView);
    context.subscriptions.push({ dispose: () => taskTreeProvider.dispose() });

    // Register task tree view commands
    context.subscriptions.push(
      vscode.commands.registerCommand('specaiflow.refreshTasks', () => {
        void taskTreeProvider.refresh();
      })
    );

    // Register placeholder commands for future implementation
    registerPlaceholderCommands(context, logger);

    // Add status bar controller to subscriptions
    context.subscriptions.push({ dispose: () => statusBarController.dispose() });

    logger.info('SpecAiFlow extension activated successfully');
    logger.info(`Registered services: ${serviceContainer.getServiceNames().join(', ')}`);
  } catch (error) {
    const specError = ErrorHandler.handle(error, {
      showMessage: true,
      context: 'Extension Activation',
    });
    logger.error(`Failed to activate SpecAiFlow: ${specError.message}`);
  }
}

/**
 * Deactivates the SpecAiFlow extension.
 * Called when the extension is deactivated (VS Code shutdown or extension disabled)
 */
export function deactivate(): void {
  // Dispose static resources
  ImplementCommand.disposeOutputChannel();

  if (serviceContainer) {
    serviceContainer.dispose();
    serviceContainer = undefined;
  }
}

/**
 * Registers placeholder commands for features not yet implemented.
 * These will be replaced with actual implementations in future sprints.
 */
function registerPlaceholderCommands(
  context: vscode.ExtensionContext,
  logger: LoggingService
): void {
  const placeholderCommands = [
    { id: 'specaiflow.openSettings', title: 'Open Settings' },
  ];

  for (const cmd of placeholderCommands) {
    const disposable = vscode.commands.registerCommand(cmd.id, () => {
      logger.info(`Command ${cmd.id} invoked (not yet implemented)`);
      void vscode.window.showInformationMessage(
        `"${cmd.title}" will be available in a future release.`
      );
    });
    context.subscriptions.push(disposable);
  }
}

