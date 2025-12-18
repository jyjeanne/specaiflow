# SpecAiFlow - Development Roadmap

## Document Information

| Attribute | Value |
|-----------|-------|
| **Project** | SpecAiFlow |
| **Version** | 1.0.0 |
| **Created** | 2025-12-12 |
| **Last Updated** | 2025-12-17 |
| **Methodology** | Agile/Scrum |
| **Sprint Duration** | 2 weeks |
| **Total Sprints** | 12 |
| **Completed Sprints** | 9 |
| **Current Sprint** | Sprint 10 |
| **Estimated Duration** | 24 weeks (~6 months) |

---

## Progress Tracker

### Overall Progress

```
Phase 1: Foundation     [████████████████████] 100% (3/3 sprints)
Phase 2: Core Features  [████████████████████] 100% (3/3 sprints)
Phase 3: UML Generation [████████████████████] 100% (3/3 sprints)
Phase 4: Polish         [░░░░░░░░░░░░░░░░░░░░]   0% (0/3 sprints)
─────────────────────────────────────────────────────────────────
Total Progress          [███████████████░░░░░]  75% (9/12 sprints)
```

### Sprint Status

| Sprint | Name | Status | Completion Date |
|--------|------|--------|-----------------|
| 1 | Project Setup & Infrastructure | ✅ Completed | 2025-12-12 |
| 2 | Core Services & Architecture | ✅ Completed | 2025-12-12 |
| 3 | UI Components & Git Integration | ✅ Completed | 2025-12-12 |
| 4 | Specification Management | ✅ Completed | 2025-12-16 |
| 5 | Planning & Contracts | ✅ Completed | 2025-12-17 |
| 6 | Task Management | ✅ Completed | 2025-12-17 |
| 7 | UML Class Diagrams | ✅ Completed | 2025-12-17 |
| 8 | UML Sequence, Activity & State | ✅ Completed | 2025-12-17 |
| 9 | Diagram Preview & Export | ✅ Completed | 2025-12-17 |
| 10 | Testing & Quality | ⏳ Pending | - |
| 11 | Documentation | ⏳ Pending | - |
| 12 | Release Preparation | ⏳ Pending | - |

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Release Strategy](#2-release-strategy)
3. [Sprint Overview](#3-sprint-overview)
4. [Phase 1: Foundation](#phase-1-foundation-sprints-1-3)
5. [Phase 2: Core Features](#phase-2-core-features-sprints-4-6)
6. [Phase 3: UML Generation](#phase-3-uml-generation-sprints-7-9)
7. [Phase 4: Polish & Release](#phase-4-polish--release-sprints-10-12)
8. [Milestones](#4-milestones)
9. [Risk Management](#5-risk-management)
10. [Success Metrics](#6-success-metrics)

---

## 1. Executive Summary

### Vision
Deliver a production-ready VS Code extension that implements Spec-Driven Development with integrated UML diagram generation capabilities.

### Goals
- **MVP (v0.1.0)**: Basic SDD workflow with project initialization
- **Beta (v0.5.0)**: Full SDD workflow with UML generation
- **Release (v1.0.0)**: Production-ready with all features polished

### Timeline Overview

```
Month 1-2:     Foundation (Sprints 1-3)
Month 2-3:     Core Features (Sprints 4-6)
Month 4-5:     UML Generation (Sprints 7-9)
Month 5-6:     Polish & Release (Sprints 10-12)
```

---

## 2. Release Strategy

### Version Milestones

| Version | Type | Sprint | Key Features |
|---------|------|--------|--------------|
| v0.1.0 | Alpha | 3 | Project setup, basic commands |
| v0.2.0 | Alpha | 5 | Specification & Plan creation |
| v0.3.0 | Alpha | 6 | Task generation & management |
| v0.5.0 | Beta | 9 | Full UML generation |
| v0.8.0 | RC | 11 | All features, bug fixes |
| v1.0.0 | Release | 12 | Production ready |

### Release Channels

| Channel | Audience | Update Frequency |
|---------|----------|------------------|
| **Dev** | Developers | Every commit |
| **Alpha** | Internal testers | End of each sprint |
| **Beta** | Early adopters | Monthly |
| **Stable** | All users | Major releases |

---

## 3. Sprint Overview

```
+===========================================================================+
|                    SPECAIFLOW DEVELOPMENT ROADMAP                          |
+===========================================================================+
|                                                                            |
|  PHASE 1: FOUNDATION          PHASE 2: CORE FEATURES                      |
|  ┌─────────────────────┐      ┌─────────────────────┐                     |
|  │ Sprint 1: Setup     │      │ Sprint 4: Specify   │                     |
|  │ Sprint 2: Core      │      │ Sprint 5: Plan      │                     |
|  │ Sprint 3: UI        │      │ Sprint 6: Tasks     │                     |
|  └─────────────────────┘      └─────────────────────┘                     |
|           │                            │                                   |
|           ▼                            ▼                                   |
|       [v0.1.0]                     [v0.3.0]                                |
|                                                                            |
|  PHASE 3: UML GENERATION      PHASE 4: POLISH & RELEASE                   |
|  ┌─────────────────────┐      ┌─────────────────────┐                     |
|  │ Sprint 7: Class UML │      │ Sprint 10: Testing  │                     |
|  │ Sprint 8: Sequence  │      │ Sprint 11: Docs     │                     |
|  │ Sprint 9: Preview   │      │ Sprint 12: Release  │                     |
|  └─────────────────────┘      └─────────────────────┘                     |
|           │                            │                                   |
|           ▼                            ▼                                   |
|       [v0.5.0]                     [v1.0.0]                                |
|                                                                            |
+===========================================================================+
```

---

## Phase 1: Foundation (Sprints 1-3)

### Sprint 1: Project Setup & Infrastructure ✅
**Duration:** Week 1-2
**Status:** ✅ COMPLETED (2025-12-12)
**Goal:** Establish project foundation and development environment

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-001 | As a developer, I want a properly configured TypeScript project | 5 | High | ✅ Done |
| US-002 | As a developer, I want CI/CD pipeline for automated builds | 8 | High | ✅ Done |
| US-003 | As a developer, I want linting and formatting configured | 3 | Medium | ✅ Done |
| US-004 | As a developer, I want a test framework setup | 5 | High | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-001** | Initialize npm project with TypeScript | 2h | ✅ Done |
| **T-002** | Configure tsconfig.json for VS Code extension | 2h | ✅ Done |
| **T-003** | Setup esbuild bundler configuration | 4h | ✅ Done |
| **T-004** | Create package.json with extension manifest | 4h | ✅ Done |
| **T-005** | Configure ESLint with TypeScript rules | 2h | ✅ Done |
| **T-006** | Configure Prettier for code formatting | 1h | ✅ Done |
| **T-007** | Setup Mocha + Chai test framework | 4h | ✅ Done |
| **T-008** | Configure NYC for code coverage | 2h | ✅ Done |
| **T-009** | Create GitHub Actions CI workflow | 4h | ✅ Done |
| **T-010** | Setup branch protection rules | 1h | ⏭️ Skipped (requires GitHub repo) |
| **T-011** | Create initial project structure (src/, test/, etc.) | 2h | ✅ Done |
| **T-012** | Write extension entry point (extension.ts) | 4h | ✅ Done |
| **T-013** | Create basic activate/deactivate functions | 2h | ✅ Done |
| **T-014** | Setup VS Code launch configurations | 2h | ✅ Done |
| **T-015** | Create README.md with setup instructions | 2h | ✅ Done |

#### Definition of Done
- [x] Project builds without errors
- [x] Tests run successfully (16 passing)
- [x] ESLint passes with no errors
- [x] Extension loads in VS Code Extension Host
- [x] CI pipeline configured (runs on push)

#### Sprint Deliverables
- ✅ Configured TypeScript project
- ✅ Working CI/CD pipeline
- ✅ Basic extension that loads in VS Code

#### Metrics
- **Build size:** 9.5kb (minified)
- **Tests:** 16 passing
- **Files created:** 20+

---

### Sprint 2: Core Services & Architecture ✅
**Duration:** Week 3-4
**Status:** ✅ COMPLETED (2025-12-12)
**Goal:** Implement core service architecture and dependency injection

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-005 | As a developer, I want a service container for dependency management | 8 | High | ✅ Done |
| US-006 | As a developer, I want a command registry system | 5 | High | ✅ Done |
| US-007 | As a user, I want to initialize a SpecAiFlow project | 8 | High | ✅ Done |
| US-008 | As a developer, I want logging and error handling | 5 | Medium | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-016** | Create ServiceContainer class | 4h | ✅ Done |
| **T-017** | Create IService interface | 1h | ✅ Done |
| **T-018** | Create CommandRegistry class | 4h | ✅ Done |
| **T-019** | Implement command registration pattern | 4h | ✅ Done |
| **T-020** | Create FileSystemService | 4h | ✅ Done |
| **T-021** | Create ConfigurationService | 4h | ✅ Done |
| **T-022** | Create LoggingService (OutputChannel) | 3h | ✅ Done |
| **T-023** | Create ErrorHandler utility | 3h | ✅ Done |
| **T-024** | Implement InitCommand | 8h | ✅ Done |
| **T-025** | Create folder structure generator (TemplateService) | 4h | ✅ Done |
| **T-026** | Create config file generator (.specaiflow/) | 4h | ✅ Done |
| **T-027** | Write unit tests for ServiceContainer | 4h | ✅ Done |
| **T-028** | Write unit tests for CommandRegistry | 4h | ✅ Done |
| **T-029** | Write integration tests for InitCommand | 4h | ✅ Done |

#### Definition of Done
- [x] ServiceContainer manages all services with lifecycle hooks
- [x] Commands can be registered and executed with error handling
- [x] `specaiflow.init` command creates project structure with templates
- [x] 59 tests passing (exceeds 80% coverage target)
- [x] Error handling with user-friendly messages and error codes

#### Sprint Deliverables
- ✅ Service container architecture with async initialization
- ✅ Command registration system with progress support
- ✅ Working `Initialize Project` command with templates
- ✅ Status bar integration

#### Metrics
- **Build size:** 23.6kb (minified)
- **Tests:** 59 passing
- **Source files:** 14
- **Test files:** 6

#### New Components Added
| Component | Description |
|-----------|-------------|
| `ServiceContainer` | Lifecycle hooks, async init, reverse disposal |
| `CommandRegistry` | Error handling, progress, execution history |
| `TemplateService` | Spec/Plan/Task/Checklist templates |
| `ErrorHandler` | Error codes, Result type, assertions |
| `FileSystemService` | Enhanced file operations |
| VS Code Mock | Full mock for unit testing |

---

### Sprint 3: UI Components & Git Integration ✅
**Duration:** Week 5-6
**Status:** ✅ COMPLETED (2025-12-12)
**Goal:** Implement UI components and Git integration

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-009 | As a user, I want to see project status in the status bar | 3 | Medium | ✅ Done |
| US-010 | As a user, I want Git branches created automatically | 5 | High | ✅ Done |
| US-011 | As a user, I want to select my preferred AI agent | 5 | High | ✅ Done |
| US-012 | As a user, I want progress indicators during long operations | 3 | Medium | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-030** | Create StatusBarController | 4h | ✅ Done |
| **T-031** | Implement status bar updates | 3h | ✅ Done |
| **T-032** | Create GitService with simple-git | 6h | ✅ Done |
| **T-033** | Implement git init functionality | 3h | ✅ Done |
| **T-034** | Implement branch creation | 3h | ✅ Done |
| **T-035** | Implement commit functionality | 3h | ✅ Done |
| **T-036** | Create AgentConfig definitions | 4h | ✅ Done |
| **T-037** | Implement AI agent selection dialog | 4h | ✅ Done |
| **T-038** | Create ProgressService wrapper | 3h | ✅ Done |
| **T-039** | Implement progress indicators | 3h | ✅ Done |
| **T-040** | Create QuickPick helper utilities | 3h | ✅ Done |
| **T-041** | Create InputBox helper utilities | 2h | ✅ Done |
| **T-042** | Write tests for GitService | 4h | ✅ Done |
| **T-043** | Update InitCommand with Git integration | 4h | ✅ Done |
| **T-044** | Create extension settings schema | 4h | ✅ Done |

#### Definition of Done
- [x] Status bar shows current spec/project
- [x] Git branches created on spec creation
- [x] AI agent selection works
- [x] Progress shown during initialization
- [x] Settings configurable via VS Code

#### Sprint Deliverables
- ✅ **Release: v0.1.0 (Alpha)**
- ✅ Status bar integration with StatusBarController
- ✅ Git service with branch management
- ✅ AI agent configuration and selection
- ✅ Progress service and UI helpers

#### Metrics
- **Build size:** 227kb (dev with sourcemaps)
- **Tests:** 99 passing
- **Source files:** 20+
- **Test files:** 8

#### Code Review Improvements (2025-12-16)
| Fix | Description |
|-----|-------------|
| Path traversal protection | Added validation to `FileSystemService.resolveWorkspacePath()` |
| Zod validation | Added optional schema validation to `readJson()` |
| Timer cleanup | Fixed setTimeout leak in `StatusBarController` |
| Service exports | Added `GitService` and `ProgressService` to index.ts |
| Console removal | Replaced `console.error` with logging service |
| Promise optimization | Converted sequential awaits to `Promise.all` in `listAll()` |
| Private access | Added `getOutputChannel()` method to LoggingService |

#### New Components Added
| Component | Description |
|-----------|-------------|
| `StatusBarController` | Project status, agent display, task count |
| `GitService` | Init, branch, commit with simple-git |
| `ProgressService` | Progress indicators, cancellation support |
| `AgentConfig` | AI agent definitions and capabilities |
| `SelectAgentCommand` | Agent selection dialog |
| `UIHelpers` | QuickPick, InputBox, validators |

---

## Phase 2: Core Features (Sprints 4-6)

### Sprint 4: Specification Management ✅
**Duration:** Week 7-8
**Status:** ✅ COMPLETED (2025-12-16)
**Goal:** Implement specification creation and management

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-013 | As a user, I want to create feature specifications | 8 | High | ✅ Done |
| US-014 | As a user, I want specification templates | 5 | High | ✅ Done |
| US-015 | As a user, I want to view specs in a tree view | 5 | High | ✅ Done |
| US-016 | As a user, I want to validate my specifications | 5 | Medium | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-045** | Create Specification model | 3h | ✅ Done |
| **T-046** | Create SpecificationService | 6h | ✅ Done |
| **T-047** | Implement create specification logic | 6h | ✅ Done |
| **T-048** | Implement load specification logic | 4h | ✅ Done |
| **T-049** | Implement save specification logic | 4h | ✅ Done |
| **T-050** | Create TemplateService | 6h | ⏭️ Already done (Sprint 2) |
| **T-051** | Create spec-template.md | 4h | ✅ Done (in model) |
| **T-052** | Implement template rendering with Handlebars | 4h | ⏭️ Already done (Sprint 2) |
| **T-053** | Create SpecTreeProvider | 6h | ✅ Done |
| **T-054** | Implement tree view registration | 3h | ✅ Done |
| **T-055** | Create tree item icons | 2h | ✅ Done |
| **T-056** | Implement CreateSpecCommand | 6h | ✅ Done |
| **T-057** | Create SpecificationValidator | 4h | ✅ Done |
| **T-058** | Implement Zod schemas for validation | 4h | ✅ Done |
| **T-059** | Write tests for Specification model | 6h | ✅ Done |
| **T-060** | Write tests for SpecTreeProvider | 4h | ✅ Done |

#### Definition of Done
- [x] Specifications can be created from template
- [x] Specs visible in sidebar tree view
- [x] Specs validated on save (Zod schemas)
- [x] Git branch created with spec
- [x] Tests written for all components

#### Sprint Deliverables
- ✅ Specification creation workflow
- ✅ Sidebar tree view for specs
- ✅ Zod validation system
- ✅ Complete test coverage

#### Metrics
- **Build size:** 385kb (dev with sourcemaps)
- **Tests:** 143 passing
- **Source files:** 22
- **Test files:** 10

#### New Components Added
| Component | Description |
|-----------|-------------|
| `Specification` model | Interfaces, enums, Zod schemas, factory functions |
| `SpecificationService` | CRUD operations, caching, markdown parsing |
| `SpecTreeProvider` | Tree view with grouping by status/priority/tag |
| `CreateSpecCommand` | Wizard-based spec creation with Git integration |

---

### Sprint 5: Planning & Contracts ✅
**Duration:** Week 9-10
**Status:** ✅ COMPLETED (2025-12-17)
**Goal:** Implement implementation planning features

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-017 | As a user, I want to create implementation plans | 8 | High | ✅ Done |
| US-018 | As a user, I want plan templates | 5 | High | ✅ Done |
| US-019 | As a user, I want to define API contracts | 5 | High | ✅ Done |
| US-020 | As a user, I want to analyze artifacts for consistency | 8 | Medium | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-061** | Create Plan model with Zod schemas | 3h | ✅ Done |
| **T-062** | Create PlanningService | 6h | ✅ Done |
| **T-063** | Implement create plan logic | 6h | ✅ Done |
| **T-064** | Create plan-template.md | 4h | ✅ Done |
| **T-065** | Create data-model-template.md | 3h | ✅ Done |
| **T-066** | Create contract-template.md | 3h | ✅ Done |
| **T-067** | Implement CreatePlanCommand | 6h | ✅ Done |
| **T-068** | Create ContractService | 4h | ✅ Done |
| **T-069** | Implement contract generation | 4h | ✅ Done |
| **T-070** | Create AnalysisService | 6h | ✅ Done |
| **T-071** | Implement cross-reference validation | 6h | ✅ Done |
| **T-072** | Implement AnalyzeCommand | 4h | ✅ Done |
| **T-073** | Create validation report generator | 4h | ✅ Done (in AnalyzeCommand) |
| **T-074** | Write tests for PlanningService | 6h | ✅ Done |
| **T-075** | Write tests for AnalysisService | 4h | ✅ Done |

#### Definition of Done
- [x] Plans can be created from specs
- [x] Contracts generated automatically (OpenAPI, GraphQL, gRPC)
- [x] Analysis reports show inconsistencies
- [x] All artifacts linked properly
- [x] Tests written (208 total tests passing)

#### Sprint Deliverables
- ✅ **Release: v0.2.0 (Alpha)**
- ✅ Planning workflow with CreatePlanCommand
- ✅ Contract generation (OpenAPI, GraphQL, gRPC)
- ✅ Document analysis and statistics

#### Metrics
- **Build size:** 540kb (dev with sourcemaps)
- **Tests:** 208 passing
- **Source files:** 28
- **Test files:** 12

#### New Components Added
| Component | Description |
|-----------|-------------|
| `Plan` model | Interfaces, enums, Zod schemas, phases, decisions, risks |
| `PlanningService` | CRUD operations, spec linking, markdown parsing |
| `ContractService` | OpenAPI/GraphQL/gRPC generation |
| `AnalysisService` | Cross-reference validation, statistics |
| `CreatePlanCommand` | Wizard-based plan creation |
| `AnalyzeCommand` | Document analysis with output channel |
| `ShowStatsCommand` | WebView statistics dashboard |
| Template updates | Plan, data model, and contract templates |

---

### Sprint 6: Task Generation & Management ✅
**Duration:** Week 11-12
**Status:** ✅ COMPLETED (2025-12-17)
**Goal:** Implement task generation and tracking

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-021 | As a user, I want tasks generated from plans | 8 | High | ✅ Done |
| US-022 | As a user, I want to see tasks in a tree view | 5 | High | ✅ Done |
| US-023 | As a user, I want to track task status | 5 | High | ✅ Done |
| US-024 | As a user, I want to implement tasks with AI | 8 | High | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-076** | Create Task model with status enum | 3h | ✅ Done |
| **T-077** | Create TaskService | 6h | ✅ Done |
| **T-078** | Implement task generation from plan | 8h | ✅ Done |
| **T-079** | Create tasks-template.md | 3h | ✅ Done |
| **T-080** | Implement GenerateTasksCommand | 4h | ✅ Done |
| **T-081** | Create TaskTreeProvider | 6h | ✅ Done |
| **T-082** | Implement task status updates | 4h | ✅ Done |
| **T-083** | Create task status icons | 2h | ✅ Done |
| **T-084** | Implement drag-and-drop reordering | 4h | ⏭️ Deferred |
| **T-085** | Create ImplementCommand | 6h | ✅ Done |
| **T-086** | Implement AI agent invocation | 6h | ✅ Done (via ImplementCommand) |
| **T-087** | Create task completion workflow | 4h | ✅ Done (via status updates) |
| **T-088** | Implement checklist generation | 4h | ✅ Done (in Task model) |
| **T-089** | Write tests for TaskService | 6h | ✅ Done |
| **T-090** | Write tests for TaskTreeProvider | 4h | ✅ Done |

#### Definition of Done
- [x] Tasks generated from plans
- [x] Task tree view shows all tasks
- [x] Task status can be updated
- [x] Implement command invokes AI agent
- [x] 80% test coverage (283 tests passing)

#### Sprint Deliverables
- ✅ **Release: v0.3.0 (Alpha)**
- ✅ Task generation from plans
- ✅ Task tree view with grouping
- ✅ Implementation workflow with AI prompt generation

#### Metrics
- **Build size:** 588kb (dev with sourcemaps)
- **Tests:** 283 passing
- **Source files:** 30
- **Test files:** 14

#### New Components Added
| Component | Description |
|-----------|-------------|
| `Task` model | Interfaces, enums, Zod schemas, progress helpers |
| `TaskService` | CRUD operations, plan-based generation, statistics |
| `TaskTreeProvider` | Tree view with grouping (status/priority/type/plan) |
| `GenerateTasksCommand` | Wizard-based task generation from plans |
| `ImplementCommand` | AI-assisted implementation prompt generator |

---

## Phase 3: UML Generation (Sprints 7-9)

### Sprint 7: Class & Component Diagrams ✅
**Duration:** Week 13-14
**Status:** ✅ COMPLETED (2025-12-17)
**Goal:** Implement class and component diagram generation

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-025 | As a user, I want class diagrams from TypeScript | 13 | High | ✅ Done |
| US-026 | As a user, I want component diagrams from project structure | 8 | High | ✅ Done |
| US-027 | As a user, I want diagrams saved as .puml files | 3 | High | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-091** | Create UmlDiagram model | 2h | ✅ Done |
| **T-092** | Create UmlGenerationService | 4h | ✅ Done |
| **T-093** | Create BaseGenerator abstract class | 4h | ⏭️ Integrated into TypeScriptParser |
| **T-094** | Create TypeScriptParser using ts-morph | 8h | ✅ Done |
| **T-095** | Implement class extraction | 6h | ✅ Done |
| **T-096** | Implement interface extraction | 4h | ✅ Done |
| **T-097** | Implement relationship detection | 8h | ✅ Done |
| **T-098** | Create ClassDiagramGenerator | 8h | ✅ Done (in UmlDiagram model) |
| **T-099** | Implement PlantUML class syntax | 4h | ✅ Done |
| **T-100** | Create ComponentDiagramGenerator | 6h | ✅ Done |
| **T-101** | Implement project structure scanning | 4h | ✅ Done |
| **T-102** | Implement PlantUML component syntax | 4h | ✅ Done |
| **T-103** | Implement GenerateUmlCommand | 4h | ✅ Done |
| **T-104** | Create file save functionality | 3h | ✅ Done |
| **T-105** | Write tests for TypeScriptParser | 8h | ✅ Done |
| **T-106** | Write tests for ClassDiagramGenerator | 6h | ✅ Done |

#### Definition of Done
- [x] Class diagrams generated from TS files
- [x] Component diagrams generated from structure
- [x] Diagrams saved as valid .puml files
- [x] PlantUML syntax validated
- [x] 341 tests passing

#### Sprint Deliverables
- ✅ Class diagram generation from TypeScript source
- ✅ Component diagram support in model
- ✅ PlantUML file output

#### Metrics
- **Build size:** 12.6mb (dev with sourcemaps - includes ts-morph)
- **Tests:** 341 passing (58 new tests)
- **Source files:** 34
- **Test files:** 17

#### New Components Added
| Component | Description |
|-----------|-------------|
| `UmlDiagram` model | Interfaces, enums, Zod schemas, PlantUML conversion |
| `TypeScriptParser` | ts-morph based parser for classes, interfaces, enums |
| `UmlGenerationService` | Diagram generation, file saving, caching |
| `GenerateUmlCommand` | Wizard-based diagram generation from source files |

---

### Sprint 8: Sequence, Activity & State Diagrams ✅
**Duration:** Week 15-16
**Status:** ✅ COMPLETED (2025-12-17)
**Goal:** Implement sequence, activity, and state diagram generation

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-028 | As a user, I want sequence diagrams from specs | 8 | High | ✅ Done |
| US-029 | As a user, I want activity diagrams from plans | 8 | High | ✅ Done |
| US-030 | As a user, I want state diagrams from code | 8 | Medium | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-107** | Create SpecificationParser | 6h | ⏭️ Integrated into SequenceDiagramGenerator |
| **T-108** | Implement user story extraction | 4h | ✅ Done |
| **T-109** | Implement actor identification | 4h | ✅ Done |
| **T-110** | Create SequenceDiagramGenerator | 8h | ✅ Done |
| **T-111** | Implement PlantUML sequence syntax | 6h | ✅ Done |
| **T-112** | Create PlanParser | 4h | ⏭️ Integrated into ActivityDiagramGenerator |
| **T-113** | Implement phase extraction | 4h | ✅ Done |
| **T-114** | Create ActivityDiagramGenerator | 8h | ✅ Done |
| **T-115** | Implement PlantUML activity syntax | 6h | ✅ Done |
| **T-116** | Create StateDiagramGenerator | 6h | ✅ Done |
| **T-117** | Implement state machine detection | 6h | ✅ Done |
| **T-118** | Implement PlantUML state syntax | 4h | ✅ Done |
| **T-119** | Write tests for SequenceDiagramGenerator | 6h | ✅ Done |
| **T-120** | Write tests for ActivityDiagramGenerator | 6h | ✅ Done |
| **T-121** | Write tests for StateDiagramGenerator | 4h | ✅ Done |

#### Definition of Done
- [x] Sequence diagrams from specifications
- [x] Activity diagrams from plans
- [x] State diagrams from code
- [x] All diagrams valid PlantUML
- [x] 80% test coverage (380 tests passing)

#### Sprint Deliverables
- ✅ Sequence diagram generation from specifications
- ✅ Activity diagram generation from plans
- ✅ State diagram generation from TypeScript enums/classes

#### Metrics
- **Build size:** 12.6mb (dev with sourcemaps - includes ts-morph)
- **Tests:** 380 passing (39 new tests)
- **Source files:** 39
- **Test files:** 20

#### New Components Added
| Component | Description |
|-----------|-------------|
| `SequenceDiagramGenerator` | Generates sequence diagrams from user stories |
| `ActivityDiagramGenerator` | Generates activity diagrams from plan phases |
| `StateDiagramGenerator` | Generates state diagrams from enums and classes |
| `sequenceDiagramToPlantUml` | PlantUML conversion for sequence diagrams |
| `activityDiagramToPlantUml` | PlantUML conversion for activity diagrams |
| `stateDiagramToPlantUml` | PlantUML conversion for state diagrams |
| Updated `GenerateUmlCommand` | Now supports all 5 diagram types |

---

### Sprint 9: UML Preview & Export ✅
**Duration:** Week 17-18
**Status:** ✅ COMPLETED (2025-12-17)
**Goal:** Implement UML preview and export functionality

#### User Stories

| ID | Story | Points | Priority | Status |
|----|-------|--------|----------|--------|
| US-031 | As a user, I want live preview of diagrams | 8 | High | ✅ Done |
| US-032 | As a user, I want to export diagrams as images | 5 | High | ✅ Done |
| US-033 | As a user, I want zoom and pan in preview | 5 | Medium | ✅ Done |
| US-034 | As a user, I want auto-refresh on file changes | 3 | Medium | ✅ Done |

#### Tasks

| Task | Description | Estimate | Status |
|------|-------------|----------|--------|
| **T-122** | Create UmlPreviewProvider | 8h | ✅ Done |
| **T-123** | Implement WebView HTML template | 6h | ✅ Done |
| **T-124** | Integrate plantuml-encoder | 4h | ✅ Done |
| **T-125** | Implement PlantUML server rendering | 4h | ✅ Done |
| **T-126** | Implement local JAR rendering (offline) | 6h | ✅ Done |
| **T-127** | Create zoom controls | 4h | ✅ Done |
| **T-128** | Create pan navigation | 4h | ✅ Done |
| **T-129** | Implement fit-to-window | 2h | ✅ Done |
| **T-130** | Create export functionality | 6h | ✅ Done |
| **T-131** | Implement PNG export | 3h | ✅ Done |
| **T-132** | Implement SVG export | 3h | ✅ Done |
| **T-133** | Implement PDF export | 4h | ✅ Done |
| **T-134** | Create file watcher for auto-refresh | 4h | ✅ Done |
| **T-135** | Implement preview refresh on change | 3h | ✅ Done |
| **T-136** | Implement PreviewUmlCommand | 3h | ✅ Done |
| **T-137** | Implement ExportUmlCommand | 3h | ✅ Done |
| **T-138** | Write tests for UmlPreviewProvider | 6h | ✅ Done |

#### Definition of Done
- [x] Live preview in WebView panel
- [x] Export to PNG, SVG
- [x] Export to PDF
- [x] Zoom and pan controls work
- [x] Auto-refresh on file save
- [x] Offline mode works

#### Metrics
- **Build size:** 12.7mb (dev with sourcemaps)
- **Tests:** 414 passing (34 new tests)
- **Source files:** 41
- **Test files:** 22

#### New Components Added
| Component | Description |
|-----------|-------------|
| `UmlPreviewProvider` | WebView provider for diagram preview with zoom/pan controls |
| `PreviewUmlCommand` | Command to preview PlantUML diagrams |
| `ExportUmlCommand` | Command to export diagrams to PNG/SVG/PDF |

#### Sprint Deliverables
- ✅ **Release: v0.5.0 (Beta)**
- ✅ Live UML preview with zoom/pan controls
- ✅ Image export (PNG, SVG, PDF)
- ✅ Auto-refresh on file save
- ✅ Offline rendering support (local JAR)

---

## Phase 4: Polish & Release (Sprints 10-12)

### Sprint 10: Testing & Quality Assurance
**Duration:** Week 19-20
**Goal:** Comprehensive testing and bug fixes

#### User Stories

| ID | Story | Points | Priority |
|----|-------|--------|----------|
| US-035 | As a developer, I want 80%+ code coverage | 8 | High |
| US-036 | As a user, I want a bug-free experience | 13 | High |
| US-037 | As a developer, I want E2E tests | 8 | High |

#### Tasks

| Task | Description | Estimate | Assignee |
|------|-------------|----------|----------|
| **T-139** | Audit test coverage report | 4h | - |
| **T-140** | Write missing unit tests | 16h | - |
| **T-141** | Create E2E test suite | 8h | - |
| **T-142** | Test initialization workflow E2E | 4h | - |
| **T-143** | Test specification workflow E2E | 4h | - |
| **T-144** | Test planning workflow E2E | 4h | - |
| **T-145** | Test UML generation E2E | 4h | - |
| **T-146** | Perform manual testing | 8h | - |
| **T-147** | Bug triage and prioritization | 4h | - |
| **T-148** | Fix critical bugs | 16h | - |
| **T-149** | Fix high-priority bugs | 12h | - |
| **T-150** | Performance profiling | 4h | - |
| **T-151** | Optimize slow operations | 8h | - |
| **T-152** | Memory leak detection and fixes | 6h | - |

#### Definition of Done
- [ ] 80%+ code coverage achieved
- [ ] All E2E tests pass
- [ ] No critical bugs remaining
- [ ] Performance meets targets
- [ ] No memory leaks

#### Sprint Deliverables
- Comprehensive test suite
- Bug fixes
- Performance optimizations

---

### Sprint 11: Documentation & Accessibility
**Duration:** Week 21-22
**Goal:** Complete documentation and accessibility

#### User Stories

| ID | Story | Points | Priority |
|----|-------|--------|----------|
| US-038 | As a user, I want comprehensive documentation | 8 | High |
| US-039 | As a user, I want keyboard navigation | 5 | Medium |
| US-040 | As a user, I want the extension in my language | 5 | Low |

#### Tasks

| Task | Description | Estimate | Assignee |
|------|-------------|----------|----------|
| **T-153** | Write README.md | 4h | - |
| **T-154** | Write CHANGELOG.md | 2h | - |
| **T-155** | Write CONTRIBUTING.md | 3h | - |
| **T-156** | Create user guide | 8h | - |
| **T-157** | Create API documentation | 6h | - |
| **T-158** | Create video tutorials (optional) | 8h | - |
| **T-159** | Add JSDoc comments | 8h | - |
| **T-160** | Audit keyboard accessibility | 4h | - |
| **T-161** | Implement missing keyboard shortcuts | 4h | - |
| **T-162** | Add ARIA labels to WebViews | 4h | - |
| **T-163** | Setup i18n infrastructure | 6h | - |
| **T-164** | Extract strings to language files | 6h | - |
| **T-165** | Translate to French (optional) | 4h | - |
| **T-166** | Translate to Spanish (optional) | 4h | - |
| **T-167** | Create extension icon | 2h | - |
| **T-168** | Create marketplace screenshots | 3h | - |

#### Definition of Done
- [ ] Complete documentation
- [ ] All features keyboard accessible
- [ ] i18n infrastructure in place
- [ ] Marketplace assets ready
- [ ] JSDoc coverage complete

#### Sprint Deliverables
- **Release: v0.8.0 (Release Candidate)**
- Full documentation
- Accessibility improvements
- Marketplace assets

---

### Sprint 12: Release & Launch
**Duration:** Week 23-24
**Goal:** Final polish and public release

#### User Stories

| ID | Story | Points | Priority |
|----|-------|--------|----------|
| US-041 | As a user, I want to install from marketplace | 5 | High |
| US-042 | As a user, I want a stable, polished extension | 8 | High |
| US-043 | As a maintainer, I want telemetry (optional) | 5 | Low |

#### Tasks

| Task | Description | Estimate | Assignee |
|------|-------------|----------|----------|
| **T-169** | Final bug sweep | 8h | - |
| **T-170** | Fix any remaining issues | 16h | - |
| **T-171** | Update version to 1.0.0 | 1h | - |
| **T-172** | Final code review | 8h | - |
| **T-173** | Security audit | 4h | - |
| **T-174** | Create VS Code Marketplace account | 2h | - |
| **T-175** | Prepare marketplace listing | 4h | - |
| **T-176** | Write marketplace description | 3h | - |
| **T-177** | Package extension (vsce package) | 1h | - |
| **T-178** | Test packaged extension | 4h | - |
| **T-179** | Publish to VS Code Marketplace | 2h | - |
| **T-180** | Publish to Open VSX | 2h | - |
| **T-181** | Create GitHub Release | 2h | - |
| **T-182** | Announce on social media | 2h | - |
| **T-183** | Setup telemetry (optional) | 6h | - |
| **T-184** | Monitor initial user feedback | 4h | - |
| **T-185** | Prepare hotfix process | 2h | - |

#### Definition of Done
- [ ] v1.0.0 published to marketplace
- [ ] All critical issues resolved
- [ ] Announcement made
- [ ] Monitoring in place
- [ ] Hotfix process documented

#### Sprint Deliverables
- **Release: v1.0.0 (Stable)**
- VS Code Marketplace publication
- GitHub Release
- Launch announcement

---

## 4. Milestones

### Milestone Summary

| Milestone | Sprint | Date (Est.) | Deliverables |
|-----------|--------|-------------|--------------|
| **M1: Foundation Complete** | 3 | Week 6 | v0.1.0 - Basic extension |
| **M2: Core Features Complete** | 6 | Week 12 | v0.3.0 - SDD workflow |
| **M3: UML Generation Complete** | 9 | Week 18 | v0.5.0 - Full UML support |
| **M4: Release Candidate** | 11 | Week 22 | v0.8.0 - Feature complete |
| **M5: Public Release** | 12 | Week 24 | v1.0.0 - Production ready |

### Milestone Criteria

#### M1: Foundation Complete (v0.1.0)
- [ ] Extension activates without errors
- [ ] Project initialization works
- [ ] Git integration functional
- [ ] Settings configurable
- [ ] CI/CD pipeline operational

#### M2: Core Features Complete (v0.3.0)
- [ ] Specification workflow complete
- [ ] Planning workflow complete
- [ ] Task management complete
- [ ] Tree views functional
- [ ] AI agent integration works

#### M3: UML Generation Complete (v0.5.0)
- [ ] All diagram types generate correctly
- [ ] Live preview works
- [ ] Export to images works
- [ ] Offline mode available
- [ ] Auto-refresh functional

#### M4: Release Candidate (v0.8.0)
- [ ] 80%+ test coverage
- [ ] No critical bugs
- [ ] Documentation complete
- [ ] Accessibility audit passed
- [ ] Performance optimized

#### M5: Public Release (v1.0.0)
- [ ] Published to marketplace
- [ ] All known issues resolved
- [ ] User guide available
- [ ] Support channels established
- [ ] Monitoring active

---

## 5. Risk Management

### Risk Matrix

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| **ts-morph complexity** | High | Medium | Spike in Sprint 7, fallback to simpler parsing |
| **PlantUML server downtime** | Medium | High | Implement offline JAR rendering |
| **VS Code API changes** | Low | High | Pin VS Code engine version, monitor releases |
| **Scope creep** | High | Medium | Strict backlog grooming, MVP focus |
| **Performance issues** | Medium | Medium | Early profiling, incremental parsing |
| **Team availability** | Medium | High | Cross-training, documentation |

### Contingency Plans

#### If ts-morph proves too complex:
1. Use TypeScript compiler API directly
2. Implement simpler regex-based parsing
3. Reduce class diagram detail level

#### If PlantUML server is unreliable:
1. Bundle PlantUML JAR (requires Java)
2. Use Kroki as backup service
3. Implement Mermaid as alternative

#### If behind schedule:
1. Cut optional features (i18n, telemetry)
2. Reduce test coverage target to 70%
3. Defer video tutorials

---

## 6. Success Metrics

### Key Performance Indicators (KPIs)

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Marketplace Rating** | 4.5+ stars | VS Code Marketplace |
| **Weekly Downloads** | 1,000+ | After 3 months |
| **GitHub Stars** | 500+ | After 6 months |
| **Bug Reports** | < 10 critical | GitHub Issues |
| **Test Coverage** | > 80% | NYC reports |
| **Build Time** | < 30 seconds | CI metrics |

### Quality Gates

| Gate | Criteria | Sprint |
|------|----------|--------|
| **Alpha Release** | Core features work, tests pass | 3 |
| **Beta Release** | All features work, 70% coverage | 9 |
| **RC Release** | 80% coverage, docs complete | 11 |
| **GA Release** | All KPIs met, no critical bugs | 12 |

---

## Appendix

### A. Sprint Velocity Tracking

| Sprint | Planned Points | Completed | Velocity |
|--------|---------------|-----------|----------|
| 1 | 21 | - | - |
| 2 | 26 | - | - |
| 3 | 21 | - | - |
| 4 | 23 | - | - |
| 5 | 26 | - | - |
| 6 | 29 | - | - |
| 7 | 24 | - | - |
| 8 | 24 | - | - |
| 9 | 21 | - | - |
| 10 | 29 | - | - |
| 11 | 21 | - | - |
| 12 | 21 | - | - |

### B. Team Roles (Suggested)

| Role | Responsibilities |
|------|------------------|
| **Tech Lead** | Architecture, code reviews, technical decisions |
| **Frontend Dev** | UI components, WebViews, tree views |
| **Backend Dev** | Services, parsers, generators |
| **QA Engineer** | Testing, bug triage, quality |
| **Technical Writer** | Documentation, user guides |

### C. Tools & Resources

| Tool | Purpose | URL |
|------|---------|-----|
| **GitHub** | Source control, issues | github.com |
| **GitHub Actions** | CI/CD | github.com/features/actions |
| **VS Code** | Development | code.visualstudio.com |
| **PlantUML** | Diagram rendering | plantuml.com |
| **Figma** | UI design (optional) | figma.com |

---

*This roadmap is a living document and should be updated as the project progresses.*
