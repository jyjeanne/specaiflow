import * as path from 'path';

import { IService } from './IService';
import { FileSystemService } from './FileSystemService';
import { ConfigurationService } from './ConfigurationService';
import { LoggingService } from './LoggingService';

/**
 * Template types available in SpecAiFlow.
 */
export type TemplateType =
  | 'specification'
  | 'plan'
  | 'task'
  | 'checklist'
  | 'config'
  | 'datamodel'
  | 'contract';

/**
 * Template content definition.
 */
export interface ITemplate {
  name: string;
  type: TemplateType;
  filename: string;
  content: string;
}

/**
 * Project structure definition.
 */
export interface IProjectStructure {
  folders: string[];
  files: Array<{ path: string; content: string }>;
}

/**
 * Service for managing templates and project structure generation.
 */
export class TemplateService implements IService {
  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Gets the default project structure for a new SpecAiFlow project.
   */
  getDefaultProjectStructure(_workspaceRoot: string): IProjectStructure {
    const specsFolder = this.config.get<string>('specsFolder');
    const diagramsFolder = this.config.get<string>('diagramsFolder');

    return {
      folders: [
        '.specaiflow',
        specsFolder,
        diagramsFolder,
        path.join(specsFolder, 'plans'),
        path.join(specsFolder, 'tasks'),
        path.join(specsFolder, 'checklists'),
      ],
      files: [
        {
          path: path.join('.specaiflow', 'config.json'),
          content: this.getConfigTemplate(),
        },
        {
          path: path.join('.specaiflow', 'state.json'),
          content: this.getStateTemplate(),
        },
        {
          path: path.join(specsFolder, 'SPECIFICATION.template.md'),
          content: this.getSpecificationTemplate(),
        },
        {
          path: path.join(specsFolder, 'plans', 'PLAN.template.md'),
          content: this.getPlanTemplate(),
        },
        {
          path: path.join(specsFolder, 'tasks', 'TASKS.template.md'),
          content: this.getTasksTemplate(),
        },
        {
          path: path.join(specsFolder, 'checklists', 'CHECKLIST.template.md'),
          content: this.getChecklistTemplate(),
        },
      ],
    };
  }

  /**
   * Creates the project structure in the specified workspace.
   */
  async createProjectStructure(
    workspaceRoot: string,
    onProgress?: (message: string, increment: number) => void
  ): Promise<void> {
    const structure = this.getDefaultProjectStructure(workspaceRoot);
    const totalSteps = structure.folders.length + structure.files.length;
    let currentStep = 0;

    // Create folders
    for (const folder of structure.folders) {
      const folderPath = path.join(workspaceRoot, folder);
      await this.fileSystem.createDirectory(folderPath);
      this.logger.debug(`Created folder: ${folder}`);
      currentStep++;
      onProgress?.(`Creating ${folder}...`, (currentStep / totalSteps) * 100);
    }

    // Create files
    for (const file of structure.files) {
      const filePath = path.join(workspaceRoot, file.path);
      await this.fileSystem.writeFile(filePath, file.content);
      this.logger.debug(`Created file: ${file.path}`);
      currentStep++;
      onProgress?.(`Creating ${file.path}...`, (currentStep / totalSteps) * 100);
    }
  }

  /**
   * Gets a template by type.
   */
  getTemplate(type: TemplateType): ITemplate {
    switch (type) {
      case 'specification':
        return {
          name: 'Specification',
          type: 'specification',
          filename: 'SPECIFICATION.md',
          content: this.getSpecificationTemplate(),
        };
      case 'plan':
        return {
          name: 'Implementation Plan',
          type: 'plan',
          filename: 'PLAN.md',
          content: this.getPlanTemplate(),
        };
      case 'task':
        return {
          name: 'Tasks',
          type: 'task',
          filename: 'TASKS.md',
          content: this.getTasksTemplate(),
        };
      case 'checklist':
        return {
          name: 'Checklist',
          type: 'checklist',
          filename: 'CHECKLIST.md',
          content: this.getChecklistTemplate(),
        };
      case 'config':
        return {
          name: 'Configuration',
          type: 'config',
          filename: 'config.json',
          content: this.getConfigTemplate(),
        };
      case 'datamodel':
        return {
          name: 'Data Model',
          type: 'datamodel',
          filename: 'data-model.md',
          content: this.getDataModelTemplate(),
        };
      case 'contract':
        return {
          name: 'API Contract',
          type: 'contract',
          filename: 'contract.yaml',
          content: this.getContractTemplate(),
        };
    }
  }

  /**
   * Creates a file from a template.
   */
  async createFromTemplate(
    type: TemplateType,
    targetPath: string,
    variables?: Record<string, string>
  ): Promise<string> {
    const template = this.getTemplate(type);
    let content = template.content;

    // Replace variables if provided
    if (variables) {
      for (const [key, value] of Object.entries(variables)) {
        content = content.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
      }
    }

    await this.fileSystem.writeFile(targetPath, content);
    this.logger.info(`Created ${type} from template: ${targetPath}`);

    return targetPath;
  }

  /**
   * Gets the project configuration template.
   */
  private getConfigTemplate(): string {
    const config = {
      version: '1.0.0',
      defaultAgent: this.config.get<string>('defaultAgent'),
      specsFolder: this.config.get<string>('specsFolder'),
      diagramsFolder: this.config.get<string>('diagramsFolder'),
      autoValidate: this.config.get<boolean>('autoValidate'),
      createGitBranch: this.config.get<boolean>('createGitBranch'),
      plantUmlServer: this.config.get<string>('plantUmlServer'),
      agents: {
        claude: { name: 'Claude', enabled: true, model: 'claude-3-opus' },
        gpt4: { name: 'GPT-4', enabled: true, model: 'gpt-4-turbo' },
        copilot: { name: 'GitHub Copilot', enabled: true },
        codeium: { name: 'Codeium', enabled: true },
      },
      templates: {
        specification: 'SPECIFICATION.template.md',
        plan: 'PLAN.template.md',
        tasks: 'TASKS.template.md',
        checklist: 'CHECKLIST.template.md',
      },
    };
    return JSON.stringify(config, null, 2);
  }

  /**
   * Gets the project state template.
   */
  private getStateTemplate(): string {
    const state = {
      initialized: true,
      currentSpec: null,
      currentPlan: null,
      currentAgent: null,
      tasks: [],
      recentFiles: [],
      lastUpdated: new Date().toISOString(),
    };
    return JSON.stringify(state, null, 2);
  }

  /**
   * Gets the specification template.
   */
  private getSpecificationTemplate(): string {
    return `# {{PROJECT_NAME}} - Specification

## Document Information

| Attribute | Value |
|-----------|-------|
| **Project** | {{PROJECT_NAME}} |
| **Version** | 0.1.0 |
| **Created** | {{DATE}} |
| **Author** | {{AUTHOR}} |

---

## 1. Overview

### 1.1 Purpose
[Describe the purpose and goals of the project]

### 1.2 Scope
[Define the scope and boundaries of the project]

### 1.3 Definitions
| Term | Definition |
|------|------------|
| | |

---

## 2. Requirements

### 2.1 Functional Requirements

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-001 | [Requirement description] | High | Pending |
| FR-002 | [Requirement description] | Medium | Pending |

### 2.2 Non-Functional Requirements

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| NFR-001 | [Requirement description] | High | Pending |
| NFR-002 | [Requirement description] | Medium | Pending |

---

## 3. Architecture

### 3.1 System Overview
[Describe the high-level system architecture]

### 3.2 Components
[List and describe the main components]

### 3.3 Data Flow
[Describe how data flows through the system]

---

## 4. Data Models

### 4.1 Entity Definitions
[Define the main data entities]

### 4.2 Relationships
[Describe relationships between entities]

---

## 5. API Contracts

### 5.1 Endpoints
[Define API endpoints if applicable]

### 5.2 Data Formats
[Define request/response formats]

---

## 6. UML Diagrams

See \`diagrams/\` folder for:
- Class diagrams
- Sequence diagrams
- Activity diagrams
- Component diagrams

---

## 7. Acceptance Criteria

[Define criteria for accepting the implementation]

---

## 8. Appendix

### 8.1 References
[List any references or related documents]

### 8.2 Revision History
| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 0.1.0 | {{DATE}} | {{AUTHOR}} | Initial draft |
`;
  }

  /**
   * Gets the implementation plan template.
   * Matches the IPlan model structure with YAML frontmatter.
   */
  private getPlanTemplate(): string {
    return `---
id: "{{PLAN_ID}}"
title: "{{PROJECT_NAME}} - Implementation Plan"
specificationId: "{{SPEC_ID}}"
version: "0.1.0"
status: "draft"
author: "{{AUTHOR}}"
created: "{{DATE}}"
updated: "{{DATE}}"
tags: []
---

# {{PROJECT_NAME}} - Implementation Plan

## Overview

_Add implementation overview here..._

## Objectives

- _Define implementation objectives..._

## Scope

### Included

- _Define what is included in this plan..._

### Excluded

- _Define what is explicitly excluded..._

## Implementation Phases

### Phase 1: Setup

**Status:** not-started

_Add phase description..._

**Deliverables:**
- Project scaffolding complete
- Development environment configured

### Phase 2: Core Implementation

**Status:** not-started

_Add phase description..._

**Deliverables:**
- Core functionality implemented
- Unit tests written

### Phase 3: Integration & Testing

**Status:** not-started

_Add phase description..._

**Deliverables:**
- Integration tests passing
- Documentation complete

## Technical Decisions

_Document technical decisions here..._

## Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| _Identify risks..._ | low | low | _Mitigation strategy..._ |

## Dependencies

- _List external dependencies..._

## Assumptions

- _Document assumptions..._

## Constraints

- _Document constraints..._
`;
  }

  /**
   * Gets the tasks template.
   */
  private getTasksTemplate(): string {
    return `# {{PROJECT_NAME}} - Tasks

## Task List

### Pending

- [ ] **T-001**: [Task description]
  - Priority: High
  - Estimate: 2h
  - Dependencies: None

- [ ] **T-002**: [Task description]
  - Priority: Medium
  - Estimate: 4h
  - Dependencies: T-001

### In Progress

### Completed

### Blocked

---

## Notes

[Add any relevant notes here]
`;
  }

  /**
   * Gets the checklist template.
   */
  private getChecklistTemplate(): string {
    return `# {{PROJECT_NAME}} - Implementation Checklist

## Pre-Implementation

- [ ] Requirements reviewed
- [ ] Architecture approved
- [ ] Dependencies identified
- [ ] Environment setup complete

## Implementation

- [ ] Core functionality implemented
- [ ] Error handling added
- [ ] Logging implemented
- [ ] Unit tests written
- [ ] Integration tests written

## Post-Implementation

- [ ] Code review completed
- [ ] Documentation updated
- [ ] Performance tested
- [ ] Security reviewed
- [ ] Deployed to staging
- [ ] User acceptance testing
- [ ] Deployed to production

## Sign-off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Developer | | | |
| Reviewer | | | |
| Product Owner | | | |
`;
  }

  /**
   * Gets the data model template.
   */
  private getDataModelTemplate(): string {
    return `---
id: "{{MODEL_ID}}"
title: "{{PROJECT_NAME}} - Data Model"
specificationId: "{{SPEC_ID}}"
planId: "{{PLAN_ID}}"
version: "0.1.0"
created: "{{DATE}}"
updated: "{{DATE}}"
---

# {{PROJECT_NAME}} - Data Model

## Overview

_Brief description of the data model and its purpose._

## Entities

### Entity: {{ENTITY_NAME}}

**Description:** _What this entity represents_

#### Fields

| Field | Type | Required | Description | Constraints |
|-------|------|----------|-------------|-------------|
| id | string | Yes | Unique identifier | UUID format |
| createdAt | datetime | Yes | Creation timestamp | ISO 8601 |
| updatedAt | datetime | Yes | Last update timestamp | ISO 8601 |
| _field_ | _type_ | _yes/no_ | _description_ | _constraints_ |

#### Relationships

| Related Entity | Relationship | Description |
|----------------|--------------|-------------|
| _EntityName_ | one-to-many | _Description of relationship_ |

#### Validation Rules

- _Rule 1: Field validation description_
- _Rule 2: Business logic validation_

#### State Transitions

\`\`\`
[Initial] --> [Active] --> [Completed]
                |
                v
           [Cancelled]
\`\`\`

| From State | To State | Trigger | Conditions |
|------------|----------|---------|------------|
| Initial | Active | activate() | All required fields set |
| Active | Completed | complete() | All tasks done |
| Active | Cancelled | cancel() | User initiated |

## Indexes

| Entity | Index Name | Fields | Type | Purpose |
|--------|------------|--------|------|---------|
| _Entity_ | _idx_name_ | _field1, field2_ | _btree/hash_ | _Query optimization_ |

## Data Integrity

### Constraints

- _Unique constraints_
- _Foreign key relationships_
- _Check constraints_

### Cascading Rules

| Parent Entity | Child Entity | On Delete | On Update |
|---------------|--------------|-----------|-----------|
| _Parent_ | _Child_ | CASCADE | CASCADE |

## Notes

_Additional notes about the data model, migration considerations, etc._
`;
  }

  /**
   * Gets the API contract template (OpenAPI format).
   */
  private getContractTemplate(): string {
    return `openapi: 3.0.3
info:
  title: {{PROJECT_NAME}} API
  description: API contract for {{PROJECT_NAME}}
  version: 0.1.0
  contact:
    name: {{AUTHOR}}

servers:
  - url: http://localhost:3000/api/v1
    description: Development server
  - url: https://api.example.com/v1
    description: Production server

paths:
  /{{RESOURCE}}:
    get:
      summary: List all {{RESOURCE}}
      operationId: list{{RESOURCE_PASCAL}}
      tags:
        - {{RESOURCE}}
      parameters:
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
            maximum: 100
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/{{RESOURCE_PASCAL}}'
                  total:
                    type: integer
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalError'

    post:
      summary: Create a new {{RESOURCE}}
      operationId: create{{RESOURCE_PASCAL}}
      tags:
        - {{RESOURCE}}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Create{{RESOURCE_PASCAL}}Request'
      responses:
        '201':
          description: Created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/{{RESOURCE_PASCAL}}'
        '400':
          $ref: '#/components/responses/BadRequest'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalError'

  /{{RESOURCE}}/{id}:
    get:
      summary: Get {{RESOURCE}} by ID
      operationId: get{{RESOURCE_PASCAL}}ById
      tags:
        - {{RESOURCE}}
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/{{RESOURCE_PASCAL}}'
        '404':
          $ref: '#/components/responses/NotFound'

    put:
      summary: Update {{RESOURCE}}
      operationId: update{{RESOURCE_PASCAL}}
      tags:
        - {{RESOURCE}}
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Update{{RESOURCE_PASCAL}}Request'
      responses:
        '200':
          description: Updated successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/{{RESOURCE_PASCAL}}'
        '404':
          $ref: '#/components/responses/NotFound'

    delete:
      summary: Delete {{RESOURCE}}
      operationId: delete{{RESOURCE_PASCAL}}
      tags:
        - {{RESOURCE}}
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '204':
          description: Deleted successfully
        '404':
          $ref: '#/components/responses/NotFound'

components:
  schemas:
    {{RESOURCE_PASCAL}}:
      type: object
      required:
        - id
        - createdAt
        - updatedAt
      properties:
        id:
          type: string
          format: uuid
          readOnly: true
        createdAt:
          type: string
          format: date-time
          readOnly: true
        updatedAt:
          type: string
          format: date-time
          readOnly: true
        # Add more fields here

    Create{{RESOURCE_PASCAL}}Request:
      type: object
      required: []
      properties:
        # Add required fields for creation

    Update{{RESOURCE_PASCAL}}Request:
      type: object
      properties:
        # Add updatable fields

    Error:
      type: object
      required:
        - code
        - message
      properties:
        code:
          type: string
        message:
          type: string
        details:
          type: object

  responses:
    BadRequest:
      description: Bad request
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

    Unauthorized:
      description: Unauthorized
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

    NotFound:
      description: Resource not found
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

    InternalError:
      description: Internal server error
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'

  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

security:
  - bearerAuth: []
`;
  }

  dispose(): void {
    // No cleanup needed
  }
}
