import * as path from 'path';
import * as yaml from 'js-yaml';

import { IService } from './IService';
import { FileSystemService } from './FileSystemService';
import { LoggingService } from './LoggingService';
import { ConfigurationService } from './ConfigurationService';
import { ErrorCode, SpecAiFlowError } from '../utils/ErrorHandler';

/**
 * Supported contract formats.
 */
export type ContractFormat = 'openapi' | 'graphql' | 'grpc';

/**
 * Contract metadata.
 */
export interface IContractMetadata {
  id: string;
  title: string;
  version: string;
  format: ContractFormat;
  specificationId?: string;
  planId?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Contract file representation.
 */
export interface IContractFile {
  path: string;
  name: string;
  metadata: IContractMetadata;
}

/**
 * OpenAPI endpoint definition.
 */
export interface IEndpointDefinition {
  path: string;
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  operationId: string;
  summary: string;
  description?: string;
  tags?: string[];
  requestBody?: IRequestBody;
  responses: Record<string, IResponse>;
  parameters?: IParameter[];
}

/**
 * Request body definition.
 */
export interface IRequestBody {
  required: boolean;
  contentType: string;
  schema: ISchemaDefinition;
}

/**
 * Response definition.
 */
export interface IResponse {
  description: string;
  contentType?: string;
  schema?: ISchemaDefinition;
}

/**
 * Parameter definition.
 */
export interface IParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'cookie';
  required: boolean;
  description?: string;
  schema: ISchemaDefinition;
}

/**
 * Schema definition for data types.
 */
export interface ISchemaDefinition {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
  format?: string;
  items?: ISchemaDefinition;
  properties?: Record<string, ISchemaDefinition>;
  required?: string[];
  description?: string;
  enum?: string[];
  $ref?: string;
}

/**
 * Options for creating a contract.
 */
export interface ICreateContractOptions {
  title: string;
  format: ContractFormat;
  specificationId?: string;
  planId?: string;
  version?: string;
  endpoints?: IEndpointDefinition[];
}

/**
 * Service for managing API contracts.
 */
export class ContractService implements IService {
  private contractsFolder: string = 'contracts';
  private cachedContracts: Map<string, IContractFile> = new Map();

  constructor(
    private readonly fileSystem: FileSystemService,
    private readonly config: ConfigurationService,
    private readonly logger: LoggingService
  ) {}

  /**
   * Initializes the service.
   */
  initialize(): void {
    // Contracts are stored in specs/contracts by default
    const specsFolder = this.config.get<string>('specsFolder') ?? 'specs';
    this.contractsFolder = path.join(specsFolder, 'contracts');
    this.logger.debug(`ContractService initialized with folder: ${this.contractsFolder}`);
  }

  /**
   * Gets the contracts folder path.
   */
  getContractsFolder(): string {
    return this.contractsFolder;
  }

  /**
   * Gets the full path to the contracts folder.
   */
  getContractsFolderPath(): string | undefined {
    return this.fileSystem.resolveWorkspacePath(this.contractsFolder);
  }

  /**
   * Creates a new contract.
   */
  async create(options: ICreateContractOptions): Promise<IContractFile> {
    const contractsPath = this.getContractsFolderPath();
    if (!contractsPath) {
      throw new SpecAiFlowError('No workspace open', ErrorCode.NoWorkspace);
    }

    // Ensure contracts folder exists
    await this.fileSystem.createDirectory(contractsPath);

    // Generate contract ID and filename
    const id = this.generateContractId(options.title);
    const extension = this.getExtensionForFormat(options.format);
    const fileName = `${id}${extension}`;
    const filePath = path.join(contractsPath, fileName);

    const now = new Date();
    const metadata: IContractMetadata = {
      id,
      title: options.title,
      version: options.version ?? '0.1.0',
      format: options.format,
      specificationId: options.specificationId,
      planId: options.planId,
      createdAt: now,
      updatedAt: now,
    };

    // Generate content based on format
    const content = this.generateContractContent(metadata, options.endpoints);

    // Save the contract
    await this.fileSystem.writeFile(filePath, content);

    const contractFile: IContractFile = {
      path: filePath,
      name: fileName,
      metadata,
    };

    this.cachedContracts.set(id, contractFile);
    this.logger.info(`Created contract: ${options.title}`);

    return contractFile;
  }

  /**
   * Lists all contracts.
   */
  async listAll(): Promise<IContractFile[]> {
    const contractsPath = this.getContractsFolderPath();
    if (!contractsPath) {
      return [];
    }

    if (!(await this.fileSystem.exists(contractsPath))) {
      return [];
    }

    const files = await this.fileSystem.listAll(contractsPath);
    const contractFiles = files.filter(
      f => !f.isDirectory && this.isContractFile(f.name)
    );

    const contracts: IContractFile[] = [];

    for (const fileInfo of contractFiles) {
      try {
        const content = await this.fileSystem.readFile(fileInfo.path);
        const metadata = this.extractMetadata(content, fileInfo.name);

        if (metadata) {
          const contract: IContractFile = {
            path: fileInfo.path,
            name: fileInfo.name,
            metadata,
          };
          contracts.push(contract);
          this.cachedContracts.set(metadata.id, contract);
        }
      } catch (error) {
        this.logger.warn(`Failed to read contract file ${fileInfo.name}: ${String(error)}`);
      }
    }

    return contracts;
  }

  /**
   * Loads a contract by ID.
   */
  async load(contractId: string): Promise<string | undefined> {
    const cached = this.cachedContracts.get(contractId);
    if (cached) {
      return this.fileSystem.readFile(cached.path);
    }

    // Try to find the file
    const contracts = await this.listAll();
    const contract = contracts.find(c => c.metadata.id === contractId);

    if (!contract) {
      return undefined;
    }

    return this.fileSystem.readFile(contract.path);
  }

  /**
   * Lists contracts by specification ID.
   */
  async listBySpec(specificationId: string): Promise<IContractFile[]> {
    const all = await this.listAll();
    return all.filter(c => c.metadata.specificationId === specificationId);
  }

  /**
   * Lists contracts by plan ID.
   */
  async listByPlan(planId: string): Promise<IContractFile[]> {
    const all = await this.listAll();
    return all.filter(c => c.metadata.planId === planId);
  }

  /**
   * Deletes a contract.
   */
  async delete(contractId: string): Promise<boolean> {
    const cached = this.cachedContracts.get(contractId);
    if (!cached) {
      return false;
    }

    if (!(await this.fileSystem.exists(cached.path))) {
      return false;
    }

    await this.fileSystem.deleteFile(cached.path);
    this.cachedContracts.delete(contractId);

    this.logger.info(`Deleted contract: ${contractId}`);
    return true;
  }

  /**
   * Validates an OpenAPI contract.
   */
  async validateOpenAPI(contractId: string): Promise<string[]> {
    const content = await this.load(contractId);
    if (!content) {
      return ['Contract not found'];
    }

    const errors: string[] = [];

    try {
      const doc = yaml.load(content) as Record<string, unknown>;

      // Basic OpenAPI validation
      if (!doc['openapi']) {
        errors.push('Missing "openapi" version field');
      }

      if (!doc['info']) {
        errors.push('Missing "info" section');
      } else {
        const info = doc['info'] as Record<string, unknown>;
        if (!info['title']) {
          errors.push('Missing "info.title"');
        }
        if (!info['version']) {
          errors.push('Missing "info.version"');
        }
      }

      if (!doc['paths']) {
        errors.push('Missing "paths" section');
      }
    } catch (error) {
      errors.push(`Invalid YAML: ${String(error)}`);
    }

    return errors;
  }

  /**
   * Gets a cached contract.
   */
  getCached(contractId: string): IContractFile | undefined {
    return this.cachedContracts.get(contractId);
  }

  /**
   * Generates a contract ID.
   */
  private generateContractId(title: string): string {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .substring(0, 30);
    const timestamp = Date.now().toString(36);
    return `contract-${slug}-${timestamp}`;
  }

  /**
   * Gets the file extension for a contract format.
   */
  private getExtensionForFormat(format: ContractFormat): string {
    switch (format) {
      case 'openapi':
        return '.yaml';
      case 'graphql':
        return '.graphql';
      case 'grpc':
        return '.proto';
    }
  }

  /**
   * Checks if a filename is a contract file.
   */
  private isContractFile(filename: string): boolean {
    return (
      filename.endsWith('.yaml') ||
      filename.endsWith('.yml') ||
      filename.endsWith('.graphql') ||
      filename.endsWith('.proto')
    );
  }

  /**
   * Extracts metadata from contract content.
   */
  private extractMetadata(content: string, filename: string): IContractMetadata | undefined {
    const id = filename.replace(/\.(yaml|yml|graphql|proto)$/, '');

    // Determine format from extension
    let format: ContractFormat = 'openapi';
    if (filename.endsWith('.graphql')) {
      format = 'graphql';
    } else if (filename.endsWith('.proto')) {
      format = 'grpc';
    }

    try {
      if (format === 'openapi') {
        const doc = yaml.load(content) as Record<string, unknown>;
        const info = doc['info'] as Record<string, unknown> | undefined;

        return {
          id,
          title: (info?.['title'] as string) ?? filename,
          version: (info?.['version'] as string) ?? '0.1.0',
          format,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }

      // For GraphQL and gRPC, use filename-based metadata
      return {
        id,
        title: id,
        version: '0.1.0',
        format,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      this.logger.debug(`Failed to extract metadata from ${filename}: ${String(error)}`);
      return undefined;
    }
  }

  /**
   * Generates contract content based on format.
   */
  private generateContractContent(
    metadata: IContractMetadata,
    endpoints?: IEndpointDefinition[]
  ): string {
    switch (metadata.format) {
      case 'openapi':
        return this.generateOpenAPIContent(metadata, endpoints);
      case 'graphql':
        return this.generateGraphQLContent(metadata);
      case 'grpc':
        return this.generateGrpcContent(metadata);
    }
  }

  /**
   * Generates OpenAPI contract content.
   */
  private generateOpenAPIContent(
    metadata: IContractMetadata,
    endpoints?: IEndpointDefinition[]
  ): string {
    const doc: Record<string, unknown> = {
      openapi: '3.0.3',
      info: {
        title: metadata.title,
        description: `API contract for ${metadata.title}`,
        version: metadata.version,
      },
      servers: [
        {
          url: 'http://localhost:3000/api/v1',
          description: 'Development server',
        },
      ],
      paths: {},
      components: {
        schemas: {},
        responses: {
          BadRequest: {
            description: 'Bad request',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          NotFound: {
            description: 'Resource not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          InternalError: {
            description: 'Internal server error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
        },
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      security: [{ bearerAuth: [] }],
    };

    // Add Error schema
    (doc['components'] as Record<string, unknown>)['schemas'] = {
      Error: {
        type: 'object',
        required: ['code', 'message'],
        properties: {
          code: { type: 'string' },
          message: { type: 'string' },
          details: { type: 'object' },
        },
      },
    };

    // Add endpoints if provided
    if (endpoints && endpoints.length > 0) {
      const paths = doc['paths'] as Record<string, unknown>;
      for (const endpoint of endpoints) {
        if (!paths[endpoint.path]) {
          paths[endpoint.path] = {};
        }
        (paths[endpoint.path] as Record<string, unknown>)[endpoint.method] = {
          summary: endpoint.summary,
          description: endpoint.description,
          operationId: endpoint.operationId,
          tags: endpoint.tags ?? [],
          responses: endpoint.responses,
        };
      }
    }

    return yaml.dump(doc, { lineWidth: 100, noRefs: true });
  }

  /**
   * Generates GraphQL schema content.
   */
  private generateGraphQLContent(metadata: IContractMetadata): string {
    return `# ${metadata.title}
# Version: ${metadata.version}

type Query {
  # Add your queries here
  hello: String!
}

type Mutation {
  # Add your mutations here
  _placeholder: Boolean
}

# Add your custom types below
`;
  }

  /**
   * Generates gRPC proto content.
   */
  private generateGrpcContent(metadata: IContractMetadata): string {
    const packageName = metadata.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/(^_|_$)/g, '');

    return `syntax = "proto3";

package ${packageName};

option go_package = "./${packageName}";

// ${metadata.title}
// Version: ${metadata.version}

service ${this.toPascalCase(metadata.title)}Service {
  // Add your RPC methods here
  rpc Health(HealthRequest) returns (HealthResponse);
}

message HealthRequest {}

message HealthResponse {
  bool healthy = 1;
  string message = 2;
}
`;
  }

  /**
   * Converts a string to PascalCase.
   */
  private toPascalCase(str: string): string {
    return str
      .split(/[^a-zA-Z0-9]+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('');
  }

  dispose(): void {
    this.cachedContracts.clear();
  }
}
