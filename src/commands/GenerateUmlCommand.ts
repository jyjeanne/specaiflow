import * as vscode from 'vscode';
import * as path from 'path';

import { ICommand, ICommandOptions } from './ICommand';
import { ServiceContainer } from '../services/ServiceContainer';
import { UmlGenerationService } from '../services/UmlGenerationService';
import { SequenceDiagramGenerator } from '../services/SequenceDiagramGenerator';
import { ActivityDiagramGenerator } from '../services/ActivityDiagramGenerator';
import { StateDiagramGenerator } from '../services/StateDiagramGenerator';
import { SpecificationService } from '../services/SpecificationService';
import { PlanningService } from '../services/PlanningService';
import { FileSystemService } from '../services/FileSystemService';
import { LoggingService } from '../services/LoggingService';
import { DiagramType, IUmlGenerationOptions, IUmlDiagram, getDiagramTypeName } from '../models/UmlDiagram';
import { showInputBox, InputValidators } from '../utils/UIHelpers';

/**
 * QuickPick item for diagram type selection.
 */
interface IDiagramTypeItem extends vscode.QuickPickItem {
  type: DiagramType;
}

/**
 * QuickPick item for source selection.
 */
interface ISourceItem extends vscode.QuickPickItem {
  path: string;
}

/**
 * Command to generate UML diagrams from TypeScript source files.
 */
export class GenerateUmlCommand implements ICommand {
  readonly id = 'specaiflow.generateUML';
  readonly title = 'Generate UML Diagram';

  readonly options: ICommandOptions = {
    showProgress: true,
    progressTitle: 'Generating UML Diagram',
  };

  private readonly umlService: UmlGenerationService;
  private readonly sequenceGenerator: SequenceDiagramGenerator;
  private readonly activityGenerator: ActivityDiagramGenerator;
  private readonly stateGenerator: StateDiagramGenerator;
  private readonly specService: SpecificationService;
  private readonly planService: PlanningService;
  private readonly fileSystem: FileSystemService;

  constructor(
    serviceContainer: ServiceContainer,
    private readonly logger: LoggingService
  ) {
    this.umlService = serviceContainer.get<UmlGenerationService>('uml');
    this.sequenceGenerator = serviceContainer.get<SequenceDiagramGenerator>('sequenceGenerator');
    this.activityGenerator = serviceContainer.get<ActivityDiagramGenerator>('activityGenerator');
    this.stateGenerator = serviceContainer.get<StateDiagramGenerator>('stateGenerator');
    this.specService = serviceContainer.get<SpecificationService>('spec');
    this.planService = serviceContainer.get<PlanningService>('planning');
    this.fileSystem = serviceContainer.get<FileSystemService>('fileSystem');
  }

  async execute(): Promise<void> {
    // Step 1: Select diagram type
    const diagramType = await this.promptDiagramType();
    if (!diagramType) {
      return;
    }

    let diagram: IUmlDiagram;
    let title: string | undefined;

    // Handle different diagram types
    if (diagramType === DiagramType.Sequence) {
      // Generate sequence diagram from specification
      const seqDiagram = await this.generateSequenceDiagram();
      if (!seqDiagram) {
        return;
      }
      diagram = seqDiagram;
      title = diagram.metadata.title;
    } else if (diagramType === DiagramType.Activity) {
      // Generate activity diagram from plan
      const actDiagram = await this.generateActivityDiagram();
      if (!actDiagram) {
        return;
      }
      diagram = actDiagram;
      title = diagram.metadata.title;
    } else if (diagramType === DiagramType.State) {
      // Generate state diagram from source files
      const stateDiagram = await this.generateStateDiagram();
      if (!stateDiagram) {
        return;
      }
      diagram = stateDiagram;
      title = diagram.metadata.title;
    } else {
      // Generate class/component diagram from source files
      const sourcePaths = await this.promptSourcePaths();
      if (!sourcePaths || sourcePaths.length === 0) {
        return;
      }

      title = await this.promptTitle(diagramType, sourcePaths);
      if (!title) {
        return;
      }

      const advancedOptions = await this.promptAdvancedOptions();
      const options: IUmlGenerationOptions = {
        type: diagramType,
        sourcePaths,
        title,
        ...advancedOptions,
      };

      diagram = await this.umlService.generate(options);
    }

    // Save the diagram
    const filePath = await this.umlService.save(diagram);

    // Open the generated file
    await this.openDiagram(filePath);

    // Show success message
    void vscode.window
      .showInformationMessage(
        `Generated ${getDiagramTypeName(diagramType)}: ${title}`,
        'Open Preview',
        'Show in Explorer'
      )
      .then(selection => {
        if (selection === 'Open Preview') {
          void vscode.commands.executeCommand('specaiflow.previewUML');
        } else if (selection === 'Show in Explorer') {
          void vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(filePath));
        }
      });

    this.logger.info(`Generated UML diagram: ${title}`);
  }

  /**
   * Generates a sequence diagram from a specification.
   */
  private async generateSequenceDiagram(): Promise<IUmlDiagram | undefined> {
    // Get available specifications
    const specs = await this.specService.listAll();
    if (specs.length === 0) {
      void vscode.window.showWarningMessage('No specifications found. Create a specification first.');
      return undefined;
    }

    // Prompt to select a specification
    const specItems = specs.map(spec => ({
      label: spec.metadata.title,
      description: `v${spec.metadata.version}`,
      detail: spec.path,
      id: spec.metadata.id,
    }));

    const selectedSpec = await vscode.window.showQuickPick(specItems, {
      placeHolder: 'Select a specification to generate sequence diagram from',
      title: 'Generate Sequence Diagram',
    });

    if (!selectedSpec) {
      return undefined;
    }

    // Get diagram title
    const title = await showInputBox({
      title: 'Diagram Title',
      prompt: 'Enter a title for the sequence diagram',
      value: `${selectedSpec.label} - Sequence Diagram`,
      validateInput: InputValidators.required('Title'),
    });

    if (!title) {
      return undefined;
    }

    // Generate the diagram
    return this.sequenceGenerator.generate({
      specificationId: selectedSpec.id,
      title,
      includeFragments: true,
    });
  }

  /**
   * Generates an activity diagram from a plan.
   */
  private async generateActivityDiagram(): Promise<IUmlDiagram | undefined> {
    // Get available plans
    const plans = await this.planService.listAll();
    if (plans.length === 0) {
      void vscode.window.showWarningMessage('No plans found. Create a plan first.');
      return undefined;
    }

    // Prompt to select a plan
    const planItems = plans.map(plan => ({
      label: plan.metadata.title,
      description: `v${plan.metadata.version}`,
      detail: plan.path,
      id: plan.metadata.id,
    }));

    const selectedPlan = await vscode.window.showQuickPick(planItems, {
      placeHolder: 'Select a plan to generate activity diagram from',
      title: 'Generate Activity Diagram',
    });

    if (!selectedPlan) {
      return undefined;
    }

    // Get diagram title
    const title = await showInputBox({
      title: 'Diagram Title',
      prompt: 'Enter a title for the activity diagram',
      value: `${selectedPlan.label} - Activity Diagram`,
      validateInput: InputValidators.required('Title'),
    });

    if (!title) {
      return undefined;
    }

    // Ask about swimlanes
    const useSwimlanes = await vscode.window.showQuickPick(
      [
        { label: 'No', value: false, description: 'Simple linear flow' },
        { label: 'Yes', value: true, description: 'Group activities by phase' },
      ],
      {
        placeHolder: 'Use swimlanes to group activities by phase?',
      }
    );

    // Generate the diagram
    return this.activityGenerator.generate({
      planId: selectedPlan.id,
      title,
      includeSwimlanes: useSwimlanes?.value ?? false,
      includeDecisions: true,
    });
  }

  /**
   * Generates a state diagram from source files.
   */
  private async generateStateDiagram(): Promise<IUmlDiagram | undefined> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();
    if (!workspaceRoot) {
      void vscode.window.showErrorMessage('No workspace folder open');
      return undefined;
    }

    // Get source paths
    const sourcePaths = await this.promptSourcePaths();
    if (!sourcePaths || sourcePaths.length === 0) {
      return undefined;
    }

    // List available state machines
    const stateMachines = await this.stateGenerator.listStateMachines(sourcePaths);

    if (stateMachines.length === 0) {
      void vscode.window.showWarningMessage(
        'No state machine patterns found. Looking for enums with state-like names (Status, State, Phase) or classes with status properties.'
      );
      return undefined;
    }

    // Let user select which state machine to diagram
    const machineItems = stateMachines.map(sm => ({
      label: sm.name,
      description: `${sm.type} with ${sm.states.length} states`,
      detail: sm.states.join(', '),
      machine: sm,
    }));

    const selectedMachine = await vscode.window.showQuickPick(machineItems, {
      placeHolder: 'Select a state machine to generate diagram from',
      title: 'Generate State Diagram',
    });

    if (!selectedMachine) {
      return undefined;
    }

    // Get diagram title
    const title = await showInputBox({
      title: 'Diagram Title',
      prompt: 'Enter a title for the state diagram',
      value: `${selectedMachine.label} State Diagram`,
      validateInput: InputValidators.required('Title'),
    });

    if (!title) {
      return undefined;
    }

    // Generate the diagram
    return this.stateGenerator.generate({
      sourcePaths,
      title,
      enumName: selectedMachine.machine.type === 'enum' ? selectedMachine.machine.name : undefined,
      className: selectedMachine.machine.type === 'class' ? selectedMachine.machine.name : undefined,
      includeActions: true,
    });
  }

  /**
   * Prompts to select a diagram type.
   */
  private async promptDiagramType(): Promise<DiagramType | undefined> {
    const items: IDiagramTypeItem[] = [
      {
        label: '$(symbol-class) Class Diagram',
        description: 'Generate from TypeScript classes and interfaces',
        detail: 'Shows classes, interfaces, enums, and their relationships',
        type: DiagramType.Class,
      },
      {
        label: '$(list-ordered) Sequence Diagram',
        description: 'Generate from specification user stories',
        detail: 'Shows interactions between actors and the system',
        type: DiagramType.Sequence,
      },
      {
        label: '$(git-merge) Activity Diagram',
        description: 'Generate from implementation plan',
        detail: 'Shows workflow and process flow from plan phases',
        type: DiagramType.Activity,
      },
      {
        label: '$(circle-outline) State Diagram',
        description: 'Generate from enums and status classes',
        detail: 'Shows state machine patterns and transitions',
        type: DiagramType.State,
      },
      {
        label: '$(extensions) Component Diagram',
        description: 'Generate from project structure',
        detail: 'Shows high-level component architecture',
        type: DiagramType.Component,
      },
    ];

    const result = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select diagram type to generate',
      title: 'Generate UML Diagram',
    });

    return result?.type;
  }

  /**
   * Prompts to select source files or folders.
   */
  private async promptSourcePaths(): Promise<string[] | undefined> {
    const workspaceRoot = this.fileSystem.getWorkspaceRoot();
    if (!workspaceRoot) {
      void vscode.window.showErrorMessage('No workspace folder open');
      return undefined;
    }

    // Get common source folders
    const commonFolders = await this.findCommonSourceFolders(workspaceRoot);

    const items: ISourceItem[] = [
      {
        label: '$(folder) Select folder...',
        description: 'Browse for a folder',
        path: '__browse_folder__',
      },
      {
        label: '$(file) Select files...',
        description: 'Browse for specific files',
        path: '__browse_files__',
      },
      {
        label: '$(folder) Current file\'s folder',
        description: 'Use the folder of the active editor',
        path: '__current_folder__',
      },
      ...commonFolders.map(folder => ({
        label: `$(folder) ${folder}`,
        description: path.join(workspaceRoot, folder),
        path: folder,
      })),
    ];

    const result = await vscode.window.showQuickPick(items, {
      placeHolder: 'Select source files or folder',
      title: 'Select Source',
    });

    if (!result) {
      return undefined;
    }

    // Handle special selections
    if (result.path === '__browse_folder__') {
      const uri = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        defaultUri: vscode.Uri.file(workspaceRoot),
        title: 'Select Source Folder',
      });
      return uri ? [uri[0].fsPath] : undefined;
    }

    if (result.path === '__browse_files__') {
      const uris = await vscode.window.showOpenDialog({
        canSelectFiles: true,
        canSelectFolders: false,
        canSelectMany: true,
        defaultUri: vscode.Uri.file(workspaceRoot),
        filters: { 'TypeScript': ['ts', 'tsx'] },
        title: 'Select TypeScript Files',
      });
      return uris ? uris.map(u => u.fsPath) : undefined;
    }

    if (result.path === '__current_folder__') {
      const activeEditor = vscode.window.activeTextEditor;
      if (activeEditor) {
        return [path.dirname(activeEditor.document.uri.fsPath)];
      }
      void vscode.window.showWarningMessage('No active editor');
      return undefined;
    }

    return [result.path];
  }

  /**
   * Finds common source folders in the workspace.
   */
  private async findCommonSourceFolders(workspaceRoot: string): Promise<string[]> {
    const folders: string[] = [];
    const commonPaths = ['src', 'lib', 'app', 'packages'];

    for (const folder of commonPaths) {
      const fullPath = path.join(workspaceRoot, folder);
      if (await this.fileSystem.exists(fullPath)) {
        folders.push(folder);
      }
    }

    return folders;
  }

  /**
   * Prompts for diagram title.
   */
  private async promptTitle(type: DiagramType, sourcePaths: string[]): Promise<string | undefined> {
    const defaultTitle = this.generateDefaultTitle(type, sourcePaths);

    return showInputBox({
      title: 'Diagram Title',
      prompt: 'Enter a title for the diagram',
      value: defaultTitle,
      validateInput: InputValidators.required('Title'),
    });
  }

  /**
   * Generates a default title based on source paths.
   */
  private generateDefaultTitle(type: DiagramType, sourcePaths: string[]): string {
    if (sourcePaths.length === 1) {
      const baseName = path.basename(sourcePaths[0]);
      return `${baseName} ${getDiagramTypeName(type)}`;
    }
    return `Project ${getDiagramTypeName(type)}`;
  }

  /**
   * Prompts for advanced options.
   */
  private async promptAdvancedOptions(): Promise<Partial<IUmlGenerationOptions>> {
    const configureAdvanced = await vscode.window.showQuickPick(
      [
        { label: 'Use defaults', description: 'Generate with default settings', configure: false },
        { label: 'Configure options', description: 'Customize generation settings', configure: true },
      ],
      {
        placeHolder: 'Would you like to configure advanced options?',
      }
    );

    if (!configureAdvanced || !configureAdvanced.configure) {
      return {};
    }

    // Ask about visibility
    const visibility = await vscode.window.showQuickPick(
      [
        { label: 'Public and protected members', includePrivate: false, includeProtected: true },
        { label: 'All members (including private)', includePrivate: true, includeProtected: true },
        { label: 'Public members only', includePrivate: false, includeProtected: false },
      ],
      {
        placeHolder: 'Which members should be included?',
      }
    );

    // Ask about relationships
    const showRelationships = await vscode.window.showQuickPick(
      [
        { label: 'Yes', description: 'Show inheritance, implementation, and associations', value: true },
        { label: 'No', description: 'Only show class definitions', value: false },
      ],
      {
        placeHolder: 'Show relationships between classes?',
      }
    );

    // Ask about members
    const showMembers = await vscode.window.showQuickPick(
      [
        { label: 'Properties and methods', showProperties: true, showMethods: true },
        { label: 'Properties only', showProperties: true, showMethods: false },
        { label: 'Methods only', showProperties: false, showMethods: true },
        { label: 'Class names only', showProperties: false, showMethods: false },
      ],
      {
        placeHolder: 'What should be shown for each class?',
      }
    );

    return {
      includePrivate: visibility?.includePrivate ?? false,
      includeProtected: visibility?.includeProtected ?? true,
      showRelationships: showRelationships?.value ?? true,
      showProperties: showMembers?.showProperties ?? true,
      showMethods: showMembers?.showMethods ?? true,
    };
  }

  /**
   * Opens a diagram file in the editor.
   */
  private async openDiagram(filePath: string): Promise<void> {
    const uri = vscode.Uri.file(filePath);
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document);
  }
}
