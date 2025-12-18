# SpecAiFlow

A VS Code extension for Spec-Driven Development (SDD) with AI agent integration and UML diagram generation.

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)]()
[![Tests](https://img.shields.io/badge/tests-414%20passing-brightgreen)]()
[![Version](https://img.shields.io/badge/version-0.5.0--beta-blue)]()
[![License](https://img.shields.io/badge/license-MIT-green)]()

## Project Status

| Sprint | Status | Progress |
|--------|--------|----------|
| Sprint 1: Project Setup | ✅ Complete | 100% |
| Sprint 2: Core Services | ✅ Complete | 100% |
| Sprint 3: UI & Git | ✅ Complete | 100% |
| Sprint 4: Specifications | ✅ Complete | 100% |
| Sprint 5: Planning & Contracts | ✅ Complete | 100% |
| Sprint 6: Task Management | ✅ Complete | 100% |
| Sprint 7: UML Class Diagrams | ✅ Complete | 100% |
| Sprint 8: UML Sequence, Activity & State | ✅ Complete | 100% |
| Sprint 9: UML Preview & Export | ✅ Complete | 100% |
| Overall | In Development | 75% (9/12 sprints) |

## Features

### Implemented ✅
- **Project Initialization**: Quick setup of SDD project structure
- **Service Architecture**: Dependency injection with lifecycle management
- **Command System**: Extensible command registry with error handling
- **Template Engine**: Specification, Plan, Task, and Checklist templates
- **Status Bar**: Project state indicator with agent and task display
- **Error Handling**: Comprehensive error codes and user-friendly messages
- **Git Integration**: Automatic repository init, branch creation, and commits
- **AI Agent Selection**: Choose from Claude, GPT-4, Copilot, Codeium
- **Progress Indicators**: Visual feedback during long operations
- **UI Utilities**: QuickPick and InputBox helpers with validators
- **Specification Management**: Create and manage technical specifications with Zod validation
- **Implementation Planning**: Generate implementation plans from specifications
- **Contract Generation**: OpenAPI, GraphQL, and gRPC contract generation
- **Document Analysis**: Cross-reference validation and statistics dashboard
- **Task Generation**: Automatically generate tasks from plans
- **Task Tree View**: Hierarchical task view with grouping by status/priority/type
- **AI Implementation**: Generate implementation prompts for AI agents
- **UML Class Diagrams**: Generate PlantUML class diagrams from TypeScript source
- **TypeScript Parsing**: Extract classes, interfaces, enums using ts-morph
- **Relationship Detection**: Automatic detection of inheritance, implementation, composition
- **Sequence Diagrams**: Generate sequence diagrams from specifications and user stories
- **Activity Diagrams**: Generate activity diagrams from plans with swimlanes
- **State Diagrams**: Generate state diagrams from TypeScript enums and classes
- **UML Preview**: WebView-based diagram preview with zoom/pan controls
- **Diagram Export**: Export diagrams to PNG, SVG, PDF formats
- **Auto-refresh**: Live preview updates on file save
- **Offline Rendering**: Local PlantUML JAR support

### Coming Soon 🚧
- **Comprehensive Testing**: E2E test suite and 80%+ coverage
- **Full Documentation**: User guide, API docs, tutorials
- **Marketplace Release**: v1.0.0 stable release

## Installation

### From Source (Development)

```bash
# Clone the repository
git clone https://github.com/specaiflow/specaiflow-vscode.git
cd specaiflow-vscode

# Install dependencies
npm install

# Build the extension
npm run build:dev

# Run tests
npm test
```

### From VSIX (When Released)

1. Download the latest `.vsix` file from releases
2. Open VS Code
3. Go to Extensions (Ctrl+Shift+X)
4. Click "..." menu → "Install from VSIX..."
5. Select the downloaded file

## Quick Start

1. Open a project folder in VS Code
2. Open Command Palette (Ctrl+Shift+P)
3. Run `SpecAiFlow: Initialize Project`
4. Enter your project name
5. Start creating specifications!

## Commands

| Command | Description | Status |
|---------|-------------|--------|
| `SpecAiFlow: Initialize Project` | Initialize SDD project structure | ✅ Available |
| `SpecAiFlow: Create Specification` | Create a new specification file | ✅ Available |
| `SpecAiFlow: Create Implementation Plan` | Generate plan from specification | ✅ Available |
| `SpecAiFlow: Analyze Documents` | Analyze specs/plans for inconsistencies | ✅ Available |
| `SpecAiFlow: Show Statistics` | Display project statistics dashboard | ✅ Available |
| `SpecAiFlow: Generate Tasks` | Generate tasks from plan | ✅ Available |
| `SpecAiFlow: Implement Task` | Generate AI implementation prompt | ✅ Available |
| `SpecAiFlow: Select AI Agent` | Choose AI agent for code generation | ✅ Available |
| `SpecAiFlow: Generate UML Diagram` | Generate UML diagrams from source | ✅ Available |
| `SpecAiFlow: Preview UML Diagram` | Preview PlantUML diagram in WebView | ✅ Available |
| `SpecAiFlow: Export UML Diagram` | Export diagram to PNG/SVG | ✅ Available |

## Configuration

Configure SpecAiFlow in VS Code settings:

```json
{
  "specaiflow.defaultAgent": "claude",
  "specaiflow.specsFolder": "specs",
  "specaiflow.diagramsFolder": "specs/diagrams",
  "specaiflow.autoValidate": true,
  "specaiflow.createGitBranch": true,
  "specaiflow.plantUmlServer": "https://www.plantuml.com/plantuml"
}
```

| Setting | Default | Description |
|---------|---------|-------------|
| `defaultAgent` | `"claude"` | Default AI agent (claude, gpt4, copilot, codeium, custom) |
| `specsFolder` | `"specs"` | Folder for specification files |
| `diagramsFolder` | `"specs/diagrams"` | Folder for UML diagrams |
| `autoValidate` | `true` | Auto-validate specs on save |
| `createGitBranch` | `true` | Create Git branch for new specs |
| `plantUmlServer` | PlantUML public server | Server for rendering diagrams |

## Project Structure

After initialization, your project will have:

```
project/
├── .specaiflow/
│   ├── config.json          # Project configuration
│   └── state.json           # Current state
├── specs/
│   ├── plans/               # Implementation plans
│   │   └── PLAN.template.md
│   ├── tasks/               # Generated tasks
│   │   └── TASKS.template.md
│   ├── checklists/          # Implementation checklists
│   │   └── CHECKLIST.template.md
│   ├── diagrams/            # UML diagrams (.puml)
│   ├── SPECIFICATION.template.md
│   └── {project}-SPEC.md    # Your project spec
└── ...
```

## Development

### Prerequisites

- Node.js 18.x or later
- VS Code 1.85.0 or later

### Project Structure

```
specaiflow/
├── src/
│   ├── commands/           # VS Code commands
│   │   ├── ICommand.ts
│   │   ├── CommandRegistry.ts
│   │   └── InitCommand.ts
│   ├── services/           # Core services
│   │   ├── IService.ts
│   │   ├── ServiceContainer.ts
│   │   ├── LoggingService.ts
│   │   ├── ConfigurationService.ts
│   │   ├── FileSystemService.ts
│   │   └── TemplateService.ts
│   ├── utils/              # Utilities
│   │   └── ErrorHandler.ts
│   └── extension.ts        # Entry point
├── test/
│   ├── mocks/              # VS Code API mocks
│   └── unit/               # Unit tests
├── specs/                  # Project specifications
│   ├── SPECIFICATION.md
│   ├── ROADMAP.md
│   └── diagrams/           # UML diagrams
└── dist/                   # Build output
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Production build |
| `npm run build:dev` | Development build with sourcemaps |
| `npm run watch` | Watch mode for development |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Fix ESLint issues |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run all tests |
| `npm run test:unit` | Run unit tests |
| `npm run test:coverage` | Run tests with coverage |
| `npm run package` | Create VSIX package |

### Debugging

1. Open the project in VS Code
2. Press F5 to launch Extension Development Host
3. Set breakpoints in source files
4. Test commands in the development host

### Test Results

```
414 passing tests:
├── ServiceContainer: 28 tests
├── ErrorHandler: 25 tests
├── AgentConfig: 18 tests
├── UIHelpers: 18 tests
├── Specification: 21 tests
├── SpecTreeProvider: 21 tests
├── Plan: 28 tests
├── PlanningService: 22 tests
├── AnalysisService: 18 tests
├── ContractService: 21 tests
├── Task: 21 tests
├── TaskService: 26 tests
├── TaskTreeProvider: 21 tests
├── UmlDiagram: 48 tests
├── TypeScriptParser: 17 tests
├── SequenceDiagramGenerator: 12 tests
├── ActivityDiagramGenerator: 12 tests
├── StateDiagramGenerator: 15 tests
├── UmlPreviewProvider: 34 tests
├── GitService: 5 tests
├── CommandRegistry: 3 tests
└── LoggingService: 3 tests
```

## Architecture

SpecAiFlow follows a modular architecture:

```
┌─────────────────────────────────────────────────────────┐
│                    VS Code Extension                     │
├─────────────────────────────────────────────────────────┤
│  Commands          │  Providers        │  Generators    │
│  ├── InitCommand   │  ├── StatusBar    │  ├── Class     │
│  ├── SelectAgent   │  ├── TreeView     │  ├── Sequence  │
│  └── (CreateSpec)  │  └── Webview      │  └── Activity  │
├─────────────────────────────────────────────────────────┤
│                    Service Container                     │
│  ├── ConfigurationService    ├── GitService             │
│  ├── FileSystemService       ├── ProgressService        │
│  ├── LoggingService          └── StatusBarController    │
│  └── TemplateService                                    │
├─────────────────────────────────────────────────────────┤
│                    Models & Utilities                    │
│  ├── AgentConfig (agent definitions & capabilities)     │
│  ├── ErrorHandler (error codes, Result type)            │
│  └── UIHelpers (QuickPick, InputBox, validators)        │
└─────────────────────────────────────────────────────────┘
```

## Roadmap

See [specs/ROADMAP.md](specs/ROADMAP.md) for the full development roadmap.

### Upcoming Milestones

| Version | Target | Features |
|---------|--------|----------|
| v0.1.0 | Sprint 3 | Git integration, Status bar, AI agent selection |
| v0.3.0 | Sprint 6 | Full specification workflow |
| v0.5.0 | Sprint 9 | UML diagram generation |
| v1.0.0 | Sprint 12 | Production release |

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Acknowledgments

- [PlantUML](https://plantuml.com/) for diagram rendering
- [ts-morph](https://ts-morph.com/) for TypeScript AST analysis
- VS Code Extension API documentation

---

**Current Version:** 0.5.0-beta | **Last Updated:** 2025-12-17 | **Sprints Completed:** 9/12
