# SpecAiFlow - Technical Specification

## Document Information

| Attribute | Value |
|-----------|-------|
| **Project Name** | SpecAiFlow |
| **Type** | Visual Studio Code Extension |
| **Version** | 1.0.0 |
| **License** | MIT |
| **Language** | TypeScript |
| **Analysis Date** | 2025-12-12 |
| **Based On** | GitHub Spec Kit (spec-kit) |

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Technical Stack](#2-technical-stack)
   - [2.1 Stack Overview Diagram](#21-stack-overview-diagram)
   - [2.2 Runtime Environment](#22-runtime-environment)
   - [2.3 Core Language & Framework](#23-core-language--framework)
   - [2.4 Libraries by Category](#24-libraries-by-category)
   - [2.5 Build System](#25-build-system)
   - [2.6 VS Code Extension APIs](#26-vs-code-extension-apis)
   - [2.7 External Services](#27-external-services)
   - [2.8 Development Tools](#28-development-tools)
   - [2.9 Technology Mapping (Python → TypeScript)](#29-technology-mapping-python--typescript)
   - [2.10 Dependency Graph](#210-dependency-graph)
3. [System Architecture](#3-system-architecture)
4. [Main Features](#4-main-features)
5. [UML Diagram Generation](#5-uml-diagram-generation)
6. [UML Diagrams](#6-uml-diagrams)
7. [Data Flow](#7-data-flow)
8. [Security Considerations](#8-security-considerations)
9. [Error Handling](#9-error-handling)
10. [Configuration](#10-configuration)
11. [Testing Strategy](#11-testing-strategy)
12. [Deployment & Distribution](#12-deployment--distribution)
13. [Appendix](#13-appendix)

---

## 1. Executive Summary

**SpecAiFlow** is a Visual Studio Code extension implementing **Spec-Driven Development (SDD)** - a methodology where specifications become the primary artifact that drives code generation. It is the TypeScript equivalent of GitHub's Spec Kit, designed as a native VS Code extension with enhanced features including automatic UML diagram generation.

### Purpose

Transform the traditional SDLC by inverting the power structure: specifications don't serve code—code serves specifications. The specification becomes the source of truth, and code becomes its expression.

### Key Differentiators from Spec Kit

| Feature | Spec Kit (Python CLI) | SpecAiFlow (VS Code Extension) |
|---------|----------------------|-------------------------------|
| **Platform** | Command Line Interface | VS Code Extension |
| **Language** | Python 3.11+ | TypeScript 5.x |
| **UI** | Terminal (Rich) | VS Code Native UI |
| **UML Generation** | Not included | Built-in PlantUML generation |
| **Integration** | External AI agents | Embedded in IDE |
| **Installation** | pip/uvx | VS Code Marketplace |

---

## 2. Technical Stack

### 2.1 Stack Overview Diagram

```
+===========================================================================+
|                      SPECAIFLOW - TECHNOLOGY STACK                         |
+===========================================================================+
|                                                                            |
|  +---------------------------+  +---------------------------+              |
|  |     PRESENTATION LAYER    |  |      DISTRIBUTION         |              |
|  +---------------------------+  +---------------------------+              |
|  | VS Code API  | Extension UI|  | VS Code    | Marketplace  |              |
|  | WebView      | Custom Views|  | VSIX       | Package      |              |
|  | TreeView     | Sidebar     |  | GitHub     | Releases     |              |
|  | QuickPick    | Commands    |  +---------------------------+              |
|  +---------------------------+                                             |
|                                                                            |
|  +---------------------------+  +---------------------------+              |
|  |     APPLICATION LAYER     |  |      NETWORKING           |              |
|  +---------------------------+  +---------------------------+              |
|  | TypeScript   | Core Logic |  | Axios      | HTTP Client  |              |
|  | Node.js      | Runtime    |  | node:https | TLS/SSL      |              |
|  | fs/promises  | File I/O   |  | Octokit    | GitHub API   |              |
|  | path         | Path Utils |  +---------------------------+              |
|  +---------------------------+                                             |
|                                 +---------------------------+              |
|  +---------------------------+  |      BUILD SYSTEM         |              |
|  |     UML GENERATION        |  +---------------------------+              |
|  +---------------------------+  | esbuild    | Bundler      |              |
|  | PlantUML    | Diagrams    |  | TypeScript | Compiler     |              |
|  | ts-morph    | AST Parser  |  | vsce       | Packaging    |              |
|  | Mermaid     | Alt Format  |  | npm/pnpm   | Dependencies |              |
|  +---------------------------+  +---------------------------+              |
|                                                                            |
|  +---------------------------+  +---------------------------+              |
|  |     VERSION CONTROL       |  |    EXTERNAL SERVICES      |              |
|  +---------------------------+  +---------------------------+              |
|  | Git         | Repository  |  | GitHub API | REST/GraphQL |              |
|  | simple-git  | Git Wrapper |  | VS Code    | Settings Sync|              |
|  +---------------------------+  +---------------------------+              |
|                                                                            |
+===========================================================================+
```

### 2.2 Runtime Environment

#### System Requirements

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| **VS Code** | 1.85.0 | Latest |
| **Node.js** | 18.x | 20.x LTS |
| **Memory** | 512 MB | 1 GB |
| **Disk Space** | 100 MB | 200 MB |
| **Network** | Required | Required |

#### Supported Operating Systems

| OS | Version | Status |
|----|---------|--------|
| **Windows** | 10/11 | Fully Supported |
| **macOS** | 10.15+ (Catalina) | Fully Supported |
| **Linux** | Any modern distro | Fully Supported |

#### Node.js Version Compatibility

| Node.js Version | Status | Notes |
|-----------------|--------|-------|
| 16.x | Not Supported | EOL |
| 18.x | Minimum Required | LTS |
| 20.x | Recommended | Current LTS |
| 22.x | Supported | Latest |

#### VS Code Engine Compatibility

| VS Code Version | Status |
|-----------------|--------|
| < 1.85.0 | Not Supported |
| 1.85.0+ | Supported |
| Insiders | Supported |

### 2.3 Core Language & Framework

#### TypeScript Configuration

| Aspect | Value | Description |
|--------|-------|-------------|
| **Language** | TypeScript 5.3+ | Strict typed superset of JavaScript |
| **Target** | ES2022 | Modern JavaScript features |
| **Module System** | CommonJS | Node.js compatibility for VS Code |
| **Strict Mode** | Enabled | Full type safety |

#### TypeScript Features Used

| Feature | Usage | Example |
|---------|-------|---------|
| **Generics** | Service container, collections | `ServiceContainer.get<T>()` |
| **Decorators** | Command registration (future) | `@Command('specaiflow.init')` |
| **Async/Await** | All I/O operations | `async generateUml()` |
| **Union Types** | Configuration options | `'png' \| 'svg' \| 'puml'` |
| **Type Guards** | Runtime type checking | `isSpecification(obj)` |
| **Mapped Types** | Configuration typing | `Partial<Config>` |
| **Template Literals** | PlantUML generation | `` `@startuml ${name}` `` |
| **Optional Chaining** | Safe property access | `config?.uml?.theme` |
| **Nullish Coalescing** | Default values | `timeout ?? 5000` |

#### Framework: VS Code Extension API

| Component | API | Purpose |
|-----------|-----|---------|
| **Extension Host** | `vscode.ExtensionContext` | Extension lifecycle |
| **Commands** | `vscode.commands` | User actions |
| **UI** | `vscode.window` | Dialogs, notifications, webviews |
| **Files** | `vscode.workspace` | File system operations |
| **Trees** | `vscode.TreeDataProvider` | Sidebar views |
| **Webviews** | `vscode.WebviewPanel` | Custom HTML panels |
| **Language** | `vscode.languages` | Code intelligence |
| **Debug** | `vscode.debug` | Debugging support |

### 2.4 Libraries by Category

#### 2.4.1 HTTP & API Libraries

| Library | Version | Purpose | npm Weekly Downloads |
|---------|---------|---------|---------------------|
| **axios** | ^1.6.x | HTTP client with interceptors | 45M+ |
| **@octokit/rest** | ^20.x | GitHub REST API client | 2M+ |
| **@octokit/graphql** | ^7.x | GitHub GraphQL API (optional) | 1M+ |

```typescript
// Example: axios usage
import axios from 'axios';

const client = axios.create({
  baseURL: 'https://api.github.com',
  timeout: 10000,
  headers: { 'Accept': 'application/vnd.github.v3+json' }
});
```

```typescript
// Example: octokit usage
import { Octokit } from '@octokit/rest';

const octokit = new Octokit({ auth: token });
const { data } = await octokit.repos.getLatestRelease({
  owner: 'specaiflow',
  repo: 'templates'
});
```

#### 2.4.2 Code Analysis & AST Libraries

| Library | Version | Purpose | Key Features |
|---------|---------|---------|--------------|
| **ts-morph** | ^21.x | TypeScript AST manipulation | Full TS compiler API wrapper |
| **typescript** | ^5.3.x | TypeScript compiler | Type checking, transpilation |

```typescript
// Example: ts-morph usage for class extraction
import { Project, ClassDeclaration } from 'ts-morph';

const project = new Project();
project.addSourceFilesAtPaths('src/**/*.ts');

const classes = project.getSourceFiles()
  .flatMap(sf => sf.getClasses())
  .map(cls => ({
    name: cls.getName(),
    properties: cls.getProperties().map(p => ({
      name: p.getName(),
      type: p.getType().getText(),
      visibility: p.getScope()
    })),
    methods: cls.getMethods().map(m => ({
      name: m.getName(),
      returnType: m.getReturnType().getText(),
      parameters: m.getParameters().map(p => p.getName())
    }))
  }));
```

#### 2.4.3 UML & Diagram Libraries

| Library | Version | Purpose | Output Format |
|---------|---------|---------|---------------|
| **plantuml-encoder** | ^1.4.x | Encode PlantUML to URL | Encoded string |
| **node-plantuml** | ^0.9.x | Local PlantUML rendering | PNG, SVG |
| **@mermaid-js/mermaid-cli** | ^10.x | Mermaid diagram CLI | PNG, SVG, PDF |

```typescript
// Example: plantuml-encoder usage
import plantumlEncoder from 'plantuml-encoder';

const uml = `
@startuml
class User {
  +id: string
  +name: string
  +getFullName(): string
}
@enduml
`;

const encoded = plantumlEncoder.encode(uml);
const url = `http://www.plantuml.com/plantuml/svg/${encoded}`;
```

#### 2.4.4 Git Operations Libraries

| Library | Version | Purpose | Key Features |
|---------|---------|---------|--------------|
| **simple-git** | ^3.x | Git CLI wrapper | Promise-based, TypeScript |
| **isomorphic-git** | ^1.x | Pure JS Git (optional) | Browser compatible |

```typescript
// Example: simple-git usage
import simpleGit, { SimpleGit } from 'simple-git';

const git: SimpleGit = simpleGit(workspacePath);

await git.init();
await git.checkoutLocalBranch('spec/new-feature');
await git.add('.');
await git.commit('feat: add specification');
await git.push('origin', 'spec/new-feature', ['--set-upstream']);
```

#### 2.4.5 File & Configuration Libraries

| Library | Version | Purpose | Formats Supported |
|---------|---------|---------|-------------------|
| **yaml** | ^2.x | YAML parsing/serialization | YAML 1.1, 1.2 |
| **jsonc-parser** | ^3.x | JSON with comments | JSONC, JSON5 |
| **adm-zip** | ^0.5.x | ZIP archive handling | ZIP |
| **glob** | ^10.x | File pattern matching | Glob patterns |
| **chokidar** | ^3.x | File watching | All platforms |

```typescript
// Example: yaml usage
import { parse, stringify } from 'yaml';

interface SpecConfig {
  version: string;
  agent: string;
  folders: { specs: string; diagrams: string };
}

const config: SpecConfig = parse(await fs.readFile('.specaiflow/config.yml', 'utf8'));
await fs.writeFile('.specaiflow/config.yml', stringify(config));
```

```typescript
// Example: jsonc-parser usage (for VS Code settings)
import { parse, modify, applyEdits } from 'jsonc-parser';

const content = await fs.readFile('.vscode/settings.json', 'utf8');
const settings = parse(content);
const edits = modify(content, ['specaiflow.autoSave'], true, {});
const newContent = applyEdits(content, edits);
```

#### 2.4.6 Template & Text Processing Libraries

| Library | Version | Purpose | Key Features |
|---------|---------|---------|--------------|
| **handlebars** | ^4.x | Template engine | Logic-less, partials |
| **markdown-it** | ^14.x | Markdown parsing | Plugins, extensible |
| **highlight.js** | ^11.x | Syntax highlighting | 190+ languages |

```typescript
// Example: handlebars for spec templates
import Handlebars from 'handlebars';

const template = Handlebars.compile(`
# {{name}}

## User Stories
{{#each userStories}}
- As a {{this.actor}}, I want to {{this.action}} so that {{this.benefit}}
{{/each}}

## Acceptance Criteria
{{#each acceptanceCriteria}}
- [ ] {{this}}
{{/each}}
`);

const spec = template({
  name: 'User Authentication',
  userStories: [{ actor: 'user', action: 'login', benefit: 'access my account' }],
  acceptanceCriteria: ['User can login with email/password']
});
```

#### 2.4.7 Validation & Schema Libraries

| Library | Version | Purpose | Key Features |
|---------|---------|---------|--------------|
| **zod** | ^3.x | Schema validation | TypeScript-first |
| **ajv** | ^8.x | JSON Schema validation | Draft-07, formats |

```typescript
// Example: zod for specification validation
import { z } from 'zod';

const SpecificationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3).max(100),
  description: z.string(),
  userStories: z.array(z.object({
    actor: z.string(),
    action: z.string(),
    benefit: z.string()
  })),
  acceptanceCriteria: z.array(z.string()),
  createdAt: z.date(),
  updatedAt: z.date()
});

type Specification = z.infer<typeof SpecificationSchema>;

// Validation
const result = SpecificationSchema.safeParse(data);
if (!result.success) {
  console.error(result.error.issues);
}
```

#### 2.4.8 Utility Libraries

| Library | Version | Purpose | Key Features |
|---------|---------|---------|--------------|
| **lodash** | ^4.x | Utility functions | Deep clone, merge |
| **date-fns** | ^3.x | Date manipulation | Tree-shakeable |
| **uuid** | ^9.x | UUID generation | v4, v5 support |
| **nanoid** | ^5.x | ID generation | Smaller, faster |

```typescript
// Example: utility usage
import { v4 as uuidv4 } from 'uuid';
import { format, formatDistanceToNow } from 'date-fns';
import { merge, cloneDeep } from 'lodash';

const spec = {
  id: uuidv4(),
  createdAt: new Date(),
  displayDate: format(new Date(), 'yyyy-MM-dd HH:mm'),
  relativeTime: formatDistanceToNow(new Date(), { addSuffix: true })
};

const mergedConfig = merge(cloneDeep(defaultConfig), userConfig);
```

#### 2.4.9 Testing Libraries

| Library | Version | Purpose | Type |
|---------|---------|---------|------|
| **mocha** | ^10.x | Test framework | BDD/TDD |
| **chai** | ^4.x | Assertion library | BDD/TDD |
| **sinon** | ^17.x | Mocking/stubbing | Spies, stubs, mocks |
| **@vscode/test-electron** | ^2.x | VS Code extension testing | Integration |
| **nyc** | ^15.x | Code coverage | Istanbul |

```typescript
// Example: test structure
import { expect } from 'chai';
import * as sinon from 'sinon';
import { UmlGenerationService } from '../services/umlGenerationService';

describe('UmlGenerationService', () => {
  let service: UmlGenerationService;
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    service = new UmlGenerationService();
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('generateClassDiagram', () => {
    it('should generate PlantUML from TypeScript files', async () => {
      const result = await service.generateClassDiagram(['src/models/user.ts']);
      expect(result).to.include('@startuml');
      expect(result).to.include('class User');
      expect(result).to.include('@enduml');
    });
  });
});
```

#### 2.4.10 Complete Dependencies Summary

##### Production Dependencies (package.json)

```json
{
  "dependencies": {
    "axios": "^1.6.7",
    "@octokit/rest": "^20.0.2",
    "simple-git": "^3.22.0",
    "ts-morph": "^21.0.1",
    "plantuml-encoder": "^1.4.0",
    "yaml": "^2.3.4",
    "jsonc-parser": "^3.2.1",
    "adm-zip": "^0.5.10",
    "glob": "^10.3.10",
    "handlebars": "^4.7.8",
    "zod": "^3.22.4",
    "uuid": "^9.0.1",
    "date-fns": "^3.3.1",
    "lodash": "^4.17.21"
  }
}
```

##### Development Dependencies (package.json)

```json
{
  "devDependencies": {
    "typescript": "^5.3.3",
    "@types/node": "^20.11.16",
    "@types/vscode": "^1.85.0",
    "@types/lodash": "^4.14.202",
    "@types/uuid": "^9.0.8",
    "esbuild": "^0.20.0",
    "@vscode/vsce": "^2.23.0",
    "@vscode/test-electron": "^2.3.9",
    "mocha": "^10.3.0",
    "chai": "^4.4.1",
    "@types/chai": "^4.3.11",
    "sinon": "^17.0.1",
    "@types/sinon": "^17.0.3",
    "nyc": "^15.1.0",
    "eslint": "^8.56.0",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "@typescript-eslint/parser": "^6.21.0",
    "prettier": "^3.2.5"
  }
}
```

##### Dependency Statistics

| Category | Count | Total Size (approx.) |
|----------|-------|---------------------|
| Production | 14 | ~15 MB |
| Development | 17 | ~80 MB |
| Peer Dependencies | 2 | (vscode, node) |
| **Total** | **33** | **~95 MB** |

### 2.5 Build System & Toolchain

#### Build Pipeline

```
+-----------------------------------------------------------------------+
|                    SPECAIFLOW BUILD PIPELINE                           |
+-----------------------------------------------------------------------+
|                                                                        |
|  [Source]     [Compile]      [Bundle]      [Package]     [Publish]    |
|                                                                        |
|  src/*.ts  --> TypeScript --> esbuild --> vsce      --> Marketplace   |
|               tsc check      bundle       package        publish       |
|                                                                        |
|  Lint: ESLint + Prettier                                              |
|  Test: Mocha + NYC (coverage)                                         |
|                                                                        |
+-----------------------------------------------------------------------+
```

#### Build Configuration

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Bundler** | esbuild | Fast bundling (~10x faster than webpack) |
| **Compiler** | TypeScript 5.3+ | Type checking and transpilation |
| **Package Manager** | npm / pnpm | Dependency management |
| **Extension Packager** | @vscode/vsce | VSIX creation |
| **Output Format** | .vsix | VS Code extension package |

#### package.json Structure

```json
{
  "name": "specaiflow",
  "displayName": "SpecAiFlow",
  "description": "Spec-Driven Development toolkit with UML generation",
  "version": "1.0.0",
  "publisher": "specaiflow",
  "engines": {
    "vscode": "^1.85.0"
  },
  "categories": [
    "Other",
    "Visualization",
    "Snippets"
  ],
  "activationEvents": [
    "onStartupFinished",
    "workspaceContains:.specaiflow"
  ],
  "main": "./dist/extension.js",
  "contributes": {
    "commands": [],
    "views": {},
    "configuration": {},
    "menus": {}
  },
  "scripts": {
    "vscode:prepublish": "npm run build",
    "build": "esbuild ./src/extension.ts --bundle --outfile=dist/extension.js --external:vscode --format=cjs --platform=node",
    "watch": "npm run build -- --watch",
    "test": "vscode-test",
    "package": "vsce package",
    "publish": "vsce publish"
  }
}
```

#### tsconfig.json Structure

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}
```

### 2.6 VS Code Extension APIs

#### Core APIs Used

| API | Purpose |
|-----|---------|
| `vscode.commands` | Register and execute commands |
| `vscode.window` | UI interactions (messages, inputs, webviews) |
| `vscode.workspace` | Workspace and file operations |
| `vscode.TreeDataProvider` | Sidebar tree views |
| `vscode.WebviewPanel` | Custom webview panels |
| `vscode.FileSystemWatcher` | File change monitoring |
| `vscode.DiagnosticCollection` | Problem reporting |
| `vscode.StatusBarItem` | Status bar indicators |
| `vscode.OutputChannel` | Output panel logging |
| `vscode.ProgressLocation` | Progress indicators |

#### Extension Contributions

| Contribution | Type | Description |
|--------------|------|-------------|
| **Commands** | `contributes.commands` | 15+ SDD workflow commands |
| **Views** | `contributes.views` | Sidebar panels for specs/tasks |
| **Configuration** | `contributes.configuration` | Extension settings |
| **Menus** | `contributes.menus` | Context menu items |
| **Keybindings** | `contributes.keybindings` | Keyboard shortcuts |
| **Snippets** | `contributes.snippets` | Spec/Plan templates |
| **Languages** | `contributes.languages` | .specaiflow file support |

#### Command Palette Commands

| Command ID | Title | Description |
|------------|-------|-------------|
| `specaiflow.init` | Initialize Project | Setup SpecAiFlow in workspace |
| `specaiflow.specify` | Create Specification | Generate feature spec |
| `specaiflow.plan` | Create Plan | Generate implementation plan |
| `specaiflow.tasks` | Generate Tasks | Break plan into tasks |
| `specaiflow.implement` | Implement Feature | Execute implementation |
| `specaiflow.clarify` | Clarify Spec | Ask clarification questions |
| `specaiflow.analyze` | Analyze Artifacts | Cross-reference validation |
| `specaiflow.checklist` | Generate Checklist | Quality checklist |
| `specaiflow.constitution` | Setup Constitution | Project principles |
| `specaiflow.generateUml` | Generate UML | Create PlantUML diagrams |
| `specaiflow.previewUml` | Preview UML | Live diagram preview |
| `specaiflow.exportUml` | Export UML | Export to PNG/SVG |
| `specaiflow.analyzeCode` | Analyze Codebase | Generate UML from code |
| `specaiflow.selectAgent` | Select AI Agent | Choose AI assistant |
| `specaiflow.openSettings` | Open Settings | Extension configuration |

### 2.7 External Services

#### GitHub API Integration

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/repos/{owner}/{repo}/releases/latest` | GET | Fetch templates |
| `/repos/{owner}/{repo}/contents/{path}` | GET | Read repository files |
| `/user` | GET | Authenticate user |
| `/repos/{owner}/{repo}/issues` | POST | Create issues from tasks |

#### PlantUML Services

| Service | URL | Purpose |
|---------|-----|---------|
| **PlantUML Server** | plantuml.com/plantuml | Online rendering |
| **Local JAR** | (bundled) | Offline rendering |
| **Kroki** | kroki.io | Alternative renderer |

#### AI Agent Integration

| Agent | Integration Method |
|-------|-------------------|
| **GitHub Copilot** | VS Code API |
| **Claude** | Extension commands |
| **Cursor** | External IDE |
| **Other agents** | File-based commands |

### 2.8 Development Tools

#### Required Tools

| Tool | Version | Purpose |
|------|---------|---------|
| **Node.js** | 18+ | Runtime |
| **npm/pnpm** | Latest | Package management |
| **VS Code** | 1.85+ | Development IDE |
| **Git** | 2.0+ | Version control |

#### Recommended VS Code Extensions

| Extension | Purpose |
|-----------|---------|
| **ESLint** | Code linting |
| **Prettier** | Code formatting |
| **PlantUML** | Diagram preview |
| **TypeScript Importer** | Auto imports |
| **GitLens** | Git integration |

#### Quality Tools

| Tool | Configuration | Purpose |
|------|---------------|---------|
| **ESLint** | `.eslintrc.json` | TypeScript linting |
| **Prettier** | `.prettierrc` | Code formatting |
| **TypeScript** | `tsconfig.json` | Type checking |
| **Mocha** | `.mocharc.json` | Testing |

### 2.9 Technology Mapping (Python → TypeScript)

| Spec Kit (Python) | SpecAiFlow (TypeScript) | Purpose |
|-------------------|------------------------|---------|
| `typer` | `vscode.commands` | Command handling |
| `rich` | `vscode.window` + WebView | UI rendering |
| `httpx` | `axios` | HTTP client |
| `truststore` | `node:https` | SSL/TLS |
| `readchar` | `vscode.window.showQuickPick` | User input |
| `platformdirs` | `vscode.ExtensionContext` | Storage paths |
| `subprocess` | `child_process` | Process spawning |
| `zipfile` | `adm-zip` / `yauzl` | Archive handling |
| `pathlib` | `path` + `fs` | File operations |
| `json` | `jsonc-parser` | Config parsing |
| `hatchling` | `esbuild` + `vsce` | Building |
| CLI entry point | `activate()` function | Extension entry |
| `StepTracker` | `vscode.Progress` | Progress tracking |
| Terminal output | `OutputChannel` | Logging |

### 2.10 Dependency Graph

**File:** [`diagrams/dependency-graph.puml`](diagrams/dependency-graph.puml)

```
                      +------------------+
                      |    specaiflow    |
                      |   (extension)    |
                      +--------+---------+
                               |
        +----------+-----------+-----------+----------+
        |          |           |           |          |
        v          v           v           v          v
   +--------+ +--------+ +---------+ +--------+ +----------+
   |  axios | |octokit | |ts-morph | |simple- | |plantuml- |
   +----+---+ +----+---+ +----+----+ |  git   | | encoder  |
        |          |          |      +--------+ +----------+
        v          v          v
   +--------+ +--------+ +----------+
   |  http  | |  node  | |typescript|
   | client | | fetch  | |  compiler|
   +--------+ +--------+ +----------+

VS Code APIs (external):
  - vscode.commands
  - vscode.window
  - vscode.workspace
  - vscode.TreeDataProvider
  - vscode.WebviewPanel
```

#### Dependency Summary

| Category | Count | Examples |
|----------|-------|----------|
| Production deps | 8 | axios, octokit, ts-morph, simple-git |
| Development deps | 10 | typescript, esbuild, eslint, mocha |
| VS Code APIs | 10+ | commands, window, workspace, etc. |
| Node.js built-in | 8 | fs, path, https, child_process |

---

## 3. System Architecture

### 3.1 High-Level Architecture

```
+===========================================================================+
|                            SPECAIFLOW EXTENSION                            |
+===========================================================================+
|                                                                            |
|  +---------------------------+    +---------------------------+            |
|  |    VS Code Integration    |    |    Core Services          |            |
|  +---------------------------+    +---------------------------+            |
|  | Commands Handler         |    | Specification Service     |            |
|  | TreeView Provider        |    | Planning Service          |            |
|  | WebView Manager          |    | Task Service              |            |
|  | Status Bar Controller    |    | Implementation Service    |            |
|  | Configuration Manager    |    | UML Generation Service    |            |
|  +---------------------------+    +---------------------------+            |
|                |                              |                            |
|                v                              v                            |
|  +---------------------------+    +---------------------------+            |
|  |    UI Components          |    |    Infrastructure         |            |
|  +---------------------------+    +---------------------------+            |
|  | Spec Editor Panel        |    | GitHub Client             |            |
|  | UML Preview Panel        |    | Git Manager               |            |
|  | Task Tree View           |    | File System Service       |            |
|  | Progress Indicators      |    | Template Manager          |            |
|  | Input Dialogs            |    | AI Agent Connector        |            |
|  +---------------------------+    +---------------------------+            |
|                                                                            |
+===========================================================================+
|                           EXTERNAL SERVICES                                |
|  +---------------+  +---------------+  +---------------+                   |
|  | GitHub API    |  | PlantUML      |  | AI Agents     |                   |
|  | (Templates)   |  | (Rendering)   |  | (Generation)  |                   |
|  +---------------+  +---------------+  +---------------+                   |
+===========================================================================+
```

### 3.2 Component Architecture

```
+---------------------------------------------------------------------+
|                      SPECAIFLOW CORE                                 |
+---------------------------------------------------------------------+
|                                                                      |
|  +----------------+  +----------------+  +----------------+          |
|  |   Extension    |  |   Commands     |  |   Providers    |          |
|  |   Entry        |  |   Registry     |  |   Manager      |          |
|  +----------------+  +----------------+  +----------------+          |
|  | activate()     |  | registerAll()  |  | TreeView       |          |
|  | deactivate()   |  | executeCmd()   |  | WebView        |          |
|  | context        |  | disposables    |  | Completion     |          |
|  +----------------+  +----------------+  +----------------+          |
|                                                                      |
|  +----------------+  +----------------+  +----------------+          |
|  |   Services     |  |   Models       |  |   Utils        |          |
|  +----------------+  +----------------+  +----------------+          |
|  | SpecService    |  | Specification  |  | FileUtils      |          |
|  | PlanService    |  | Plan           |  | GitUtils       |          |
|  | TaskService    |  | Task           |  | UmlUtils       |          |
|  | UmlService     |  | UmlDiagram     |  | TemplateUtils  |          |
|  | GitHubService  |  | AgentConfig    |  | ValidationUtils|          |
|  +----------------+  +----------------+  +----------------+          |
|                                                                      |
+---------------------------------------------------------------------+
```

### 3.3 Directory Structure

```
specaiflow/
├── src/
│   ├── extension.ts              # Extension entry point
│   ├── commands/                 # Command handlers
│   │   ├── index.ts
│   │   ├── initCommand.ts
│   │   ├── specifyCommand.ts
│   │   ├── planCommand.ts
│   │   ├── tasksCommand.ts
│   │   ├── implementCommand.ts
│   │   ├── umlCommands.ts
│   │   └── settingsCommand.ts
│   ├── services/                 # Business logic
│   │   ├── specificationService.ts
│   │   ├── planningService.ts
│   │   ├── taskService.ts
│   │   ├── umlGenerationService.ts
│   │   ├── gitHubService.ts
│   │   ├── gitService.ts
│   │   └── templateService.ts
│   ├── providers/                # VS Code providers
│   │   ├── specTreeProvider.ts
│   │   ├── taskTreeProvider.ts
│   │   ├── umlPreviewProvider.ts
│   │   └── completionProvider.ts
│   ├── models/                   # Data models
│   │   ├── specification.ts
│   │   ├── plan.ts
│   │   ├── task.ts
│   │   ├── umlDiagram.ts
│   │   └── agentConfig.ts
│   ├── uml/                      # UML generation
│   │   ├── generators/
│   │   │   ├── classGenerator.ts
│   │   │   ├── sequenceGenerator.ts
│   │   │   ├── activityGenerator.ts
│   │   │   ├── componentGenerator.ts
│   │   │   └── stateGenerator.ts
│   │   ├── parsers/
│   │   │   ├── typescriptParser.ts
│   │   │   ├── specificationParser.ts
│   │   │   └── planParser.ts
│   │   └── renderer.ts
│   ├── utils/                    # Utility functions
│   │   ├── fileUtils.ts
│   │   ├── gitUtils.ts
│   │   ├── templateUtils.ts
│   │   └── validationUtils.ts
│   ├── config/                   # Configuration
│   │   ├── constants.ts
│   │   ├── agentConfigs.ts
│   │   └── defaultTemplates.ts
│   └── types/                    # Type definitions
│       ├── index.d.ts
│       └── vscode.d.ts
├── templates/                    # Project templates
│   ├── commands/
│   ├── spec-template.md
│   ├── plan-template.md
│   └── tasks-template.md
├── media/                        # Static assets
│   ├── icons/
│   └── webview/
├── test/                         # Test files
│   ├── suite/
│   └── fixtures/
├── .vscode/                      # VS Code settings
├── package.json
├── tsconfig.json
├── esbuild.config.js
└── README.md
```

---

## 4. Main Features

### 4.1 Core Features

| Feature | Description |
|---------|-------------|
| **Project Initialization** | Setup SpecAiFlow structure in any workspace |
| **Specification Creation** | Generate structured feature specifications |
| **Implementation Planning** | Create technical implementation plans |
| **Task Generation** | Break plans into actionable tasks |
| **Task Management** | Track and manage implementation tasks |
| **AI Agent Integration** | Connect with multiple AI assistants |
| **UML Diagram Generation** | Auto-generate PlantUML diagrams |
| **Live UML Preview** | Real-time diagram visualization |
| **Code Analysis** | Generate UML from existing codebase |
| **Template Management** | Customizable templates system |
| **Git Integration** | Automatic branching and commits |
| **Multi-Agent Support** | Works with 18+ AI coding assistants |

### 4.2 VS Code Integration Features

| Feature | Implementation |
|---------|----------------|
| **Command Palette** | 15+ commands for SDD workflow |
| **Sidebar Views** | Specs, Tasks, and UML tree views |
| **WebView Panels** | Rich editors and previews |
| **Status Bar** | Current spec/task indicator |
| **Context Menus** | Right-click actions on files |
| **Keyboard Shortcuts** | Quick access to common actions |
| **Settings** | Extensive configuration options |
| **Snippets** | Template code snippets |

### 4.3 SDD Workflow Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| `SpecAiFlow: Initialize` | `Ctrl+Shift+I` | Setup project |
| `SpecAiFlow: Create Spec` | `Ctrl+Shift+S` | New specification |
| `SpecAiFlow: Create Plan` | `Ctrl+Shift+P` | Implementation plan |
| `SpecAiFlow: Generate Tasks` | `Ctrl+Shift+T` | Task breakdown |
| `SpecAiFlow: Implement` | `Ctrl+Shift+M` | Execute tasks |
| `SpecAiFlow: Generate UML` | `Ctrl+Shift+U` | Create diagrams |
| `SpecAiFlow: Preview UML` | `Ctrl+Shift+V` | Live preview |

### 4.4 Supported AI Agents

| Agent | Folder | Integration Type |
|-------|--------|------------------|
| GitHub Copilot | `.github/` | Native VS Code |
| Claude Code | `.claude/` | Command files |
| Cursor | `.cursor/` | External IDE |
| Gemini CLI | `.gemini/` | Command files |
| Windsurf | `.windsurf/` | Command files |
| Qwen Code | `.qwen/` | Command files |
| opencode | `.opencode/` | Command files |
| Codex CLI | `.codex/` | Command files |
| Kilo Code | `.kilocode/` | Command files |
| Amazon Q | `.amazonq/` | Command files |

---

## 5. UML Diagram Generation

### 5.1 Supported Diagram Types

| Diagram Type | Source | Output |
|--------------|--------|--------|
| **Class Diagram** | TypeScript/JavaScript files | `.puml` |
| **Sequence Diagram** | Specification files | `.puml` |
| **Activity Diagram** | Plan/Task files | `.puml` |
| **Component Diagram** | Project structure | `.puml` |
| **State Diagram** | State machine code | `.puml` |
| **Use Case Diagram** | Specification files | `.puml` |
| **Entity Relationship** | Data models | `.puml` |

### 5.2 Generation Sources

| Source | Diagram Types Generated |
|--------|------------------------|
| **TypeScript Files** | Class, Component, State |
| **Specification Files** | Sequence, Use Case, Activity |
| **Plan Files** | Activity, Sequence |
| **Task Files** | Activity, State |
| **Package.json** | Component, Dependency |
| **Database Models** | ER Diagram |

### 5.3 UML Generation Service

```typescript
interface UmlGenerationService {
  // From source code
  generateClassDiagram(files: string[]): Promise<string>;
  generateComponentDiagram(rootPath: string): Promise<string>;
  generateStateDiagram(file: string): Promise<string>;

  // From specifications
  generateSequenceDiagram(spec: Specification): Promise<string>;
  generateActivityDiagram(plan: Plan): Promise<string>;
  generateUseCaseDiagram(spec: Specification): Promise<string>;

  // Utilities
  encodePlantUml(source: string): string;
  renderToImage(source: string, format: 'png' | 'svg'): Promise<Buffer>;
  validateSyntax(source: string): ValidationResult;
}
```

### 5.4 PlantUML Output Format

All generated diagrams follow PlantUML format with `.puml` extension:

```plantuml
@startuml ClassName
skinparam classAttributeIconSize 0
skinparam backgroundColor #FEFEFE

class ClassName {
  - privateField: Type
  + publicMethod(): ReturnType
}

@enduml
```

### 5.5 UML Preview Panel

| Feature | Description |
|---------|-------------|
| **Live Preview** | Real-time diagram rendering |
| **Zoom Controls** | Zoom in/out/fit |
| **Pan Navigation** | Drag to navigate |
| **Export Options** | PNG, SVG, PDF |
| **Theme Support** | Light/Dark modes |
| **Auto-refresh** | Update on file save |

---

## 6. UML Diagrams

All UML diagrams are in the `diagrams/` folder as `.puml` files.

### 6.1 Class Diagram

**File:** [`diagrams/class-diagram.puml`](diagrams/class-diagram.puml)

Shows the class structure including:
- `Extension` - Main entry point
- `CommandRegistry` - Command management
- `SpecificationService` - Spec handling
- `PlanningService` - Plan management
- `TaskService` - Task operations
- `UmlGenerationService` - Diagram generation
- `GitHubService` - API client
- Provider classes for VS Code integration

### 6.2 Sequence Diagram - Project Initialization

**File:** [`diagrams/sequence-init.puml`](diagrams/sequence-init.puml)

Flow of the initialization command:
1. User triggers command
2. Workspace validation
3. Configuration dialog
4. Template download
5. File structure creation
6. Git initialization
7. Success notification

### 6.3 Sequence Diagram - UML Generation

**File:** [`diagrams/sequence-uml-generation.puml`](diagrams/sequence-uml-generation.puml)

Flow of UML diagram generation:
1. User selects files/spec
2. AST parsing (ts-morph)
3. Diagram type selection
4. PlantUML generation
5. Preview rendering
6. File saving

### 6.4 Activity Diagram - SDD Workflow

**File:** [`diagrams/activity-sdd-workflow.puml`](diagrams/activity-sdd-workflow.puml)

Complete SDD workflow:
- Constitution setup
- Specification creation
- Optional clarification
- Planning
- Task generation
- Implementation
- UML generation at each phase

### 6.5 Component Diagram

**File:** [`diagrams/component-diagram.puml`](diagrams/component-diagram.puml)

System components:
- VS Code Extension Host
- Core Services Layer
- UI Components
- External Services
- File System

### 6.6 State Diagram - Task States

**File:** [`diagrams/state-task.puml`](diagrams/state-task.puml)

Task lifecycle:
- Pending → In Progress → Completed
- Error handling states
- Blocked state

---

## 7. Data Flow

### 7.1 SDD Workflow Data Flow

```
+-------------+     +-------------+     +-------------+     +-------------+
|   User      |---->| SpecAiFlow  |---->|   Feature   |---->|   Branch    |
|   Idea      |     |   Specify   |     |   Spec      |     |   Created   |
+-------------+     +-------------+     +------+------+     +-------------+
                                               |
                         +---------------------+
                         |
+-------------+     +----v--------+     +-------------+     +-------------+
|   Tasks     |<----|   Plan      |<----|   UML       |<----| Validation  |
|   List      |     |   Doc       |     |   Diagrams  |     |   Report    |
+------+------+     +-------------+     +-------------+     +-------------+
       |
       v
+-------------+     +-------------+     +-------------+
|   Working   |<----|   Implement |<----|   AI Agent  |
|   Code      |     |   Command   |     |   Response  |
+-------------+     +-------------+     +-------------+
```

### 7.2 UML Generation Data Flow

```
+-------------+     +-------------+     +-------------+     +-------------+
|  Source     |---->|  ts-morph   |---->|   AST       |---->|  Generator  |
|  Files      |     |   Parser    |     |   Tree      |     |   Engine    |
+-------------+     +-------------+     +-------------+     +------+------+
                                                                   |
                         +----------------------------------------+
                         |
+-------------+     +----v--------+     +-------------+     +-------------+
|   .puml     |<----|  PlantUML   |<----|  Renderer   |<----|  WebView    |
|   Files     |     |   Encoder   |     |   Service   |     |   Preview   |
+-------------+     +-------------+     +-------------+     +-------------+
```

---

## 8. Security Considerations

### 8.1 Authentication

| Method | Purpose | Storage |
|--------|---------|---------|
| **GitHub Token** | API access | VS Code SecretStorage |
| **AI API Keys** | Agent access | VS Code SecretStorage |
| **Extension Settings** | Configuration | VS Code Settings |

### 8.2 Data Protection

- All secrets stored in VS Code's encrypted SecretStorage
- No plaintext credentials in files
- Secure HTTPS for all API calls
- Local file operations only within workspace

### 8.3 Network Security

- TLS 1.2+ for all connections
- Certificate validation enabled
- Proxy support via VS Code settings
- Rate limit handling for APIs

---

## 9. Error Handling

### 9.1 Error Categories

| Category | Handling | User Feedback |
|----------|----------|---------------|
| **Network Errors** | Retry with backoff | Toast notification |
| **File System Errors** | Graceful fallback | Error dialog |
| **Parse Errors** | Partial results | Problem panel |
| **API Errors** | Rate limit handling | Status bar + toast |
| **Validation Errors** | Inline markers | Diagnostics |

### 9.2 Logging

| Level | Output | Purpose |
|-------|--------|---------|
| **Debug** | Output Channel | Development |
| **Info** | Output Channel | Operations |
| **Warning** | Output Channel + Toast | Issues |
| **Error** | Output Channel + Dialog | Failures |

---

## 10. Configuration

### 10.1 Extension Settings

```json
{
  "specaiflow.defaultAgent": "copilot",
  "specaiflow.autoGenerateUml": true,
  "specaiflow.umlOutputFormat": "puml",
  "specaiflow.umlTheme": "default",
  "specaiflow.gitAutoCommit": false,
  "specaiflow.gitBranchPrefix": "spec/",
  "specaiflow.templateSource": "github",
  "specaiflow.githubToken": "",
  "specaiflow.plantumlServer": "https://www.plantuml.com/plantuml",
  "specaiflow.offlineMode": false
}
```

### 10.2 Workspace Settings

```json
{
  "specaiflow.specsFolder": "./specs",
  "specaiflow.umlFolder": "./specs/diagrams",
  "specaiflow.constitutionPath": "./memory/constitution.md",
  "specaiflow.excludePatterns": ["node_modules", "dist"]
}
```

---

## 11. Testing Strategy

### 11.1 Test Categories

| Category | Framework | Coverage Target |
|----------|-----------|-----------------|
| **Unit Tests** | Mocha + Chai | 80% |
| **Integration Tests** | VS Code Test | 70% |
| **E2E Tests** | VS Code Test | Key flows |

### 11.2 Test Structure

```
test/
├── suite/
│   ├── extension.test.ts
│   ├── services/
│   │   ├── specService.test.ts
│   │   ├── planService.test.ts
│   │   ├── umlService.test.ts
│   │   └── gitHubService.test.ts
│   ├── commands/
│   │   └── commands.test.ts
│   └── uml/
│       ├── classGenerator.test.ts
│       └── sequenceGenerator.test.ts
└── fixtures/
    ├── sample-spec.md
    └── sample-code.ts
```

---

## 12. Deployment & Distribution

### 12.1 Distribution Channels

| Channel | URL | Method |
|---------|-----|--------|
| **VS Code Marketplace** | marketplace.visualstudio.com | Primary |
| **Open VSX** | open-vsx.org | Alternative |
| **GitHub Releases** | github.com | Manual install |

### 12.2 Release Process

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Run tests: `npm test`
4. Build: `npm run build`
5. Package: `vsce package`
6. Publish: `vsce publish`

### 12.3 CI/CD Pipeline

| Stage | Actions |
|-------|---------|
| **Build** | TypeScript compile, esbuild bundle |
| **Test** | Unit tests, integration tests |
| **Package** | Create .vsix |
| **Publish** | VS Code Marketplace, GitHub Release |

---

## 13. Appendix

### 13.1 Diagram Files

| File | Description |
|------|-------------|
| `diagrams/class-diagram.puml` | Class structure |
| `diagrams/sequence-init.puml` | Init command flow |
| `diagrams/sequence-uml-generation.puml` | UML generation flow |
| `diagrams/activity-sdd-workflow.puml` | SDD workflow |
| `diagrams/component-diagram.puml` | System components |
| `diagrams/state-task.puml` | Task state machine |
| `diagrams/dependency-graph.puml` | Package dependencies |

### 13.2 Glossary

| Term | Definition |
|------|------------|
| **SDD** | Spec-Driven Development |
| **PlantUML** | Text-based UML diagram tool |
| **VSIX** | VS Code extension package format |
| **AST** | Abstract Syntax Tree |
| **ts-morph** | TypeScript AST manipulation library |

### 13.3 References

- [VS Code Extension API](https://code.visualstudio.com/api)
- [PlantUML Documentation](https://plantuml.com/)
- [GitHub Spec Kit](https://github.com/github/spec-kit)
- [ts-morph Documentation](https://ts-morph.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

*This specification was created for the SpecAiFlow VS Code extension project.*
