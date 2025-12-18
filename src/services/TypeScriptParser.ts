import {
  Project,
  ClassDeclaration,
  InterfaceDeclaration,
  EnumDeclaration,
  MethodDeclaration,
  PropertyDeclaration,
  PropertySignature,
  MethodSignature,
  ParameterDeclaration,
  SyntaxKind,
  Node,
  TypeNode,
} from 'ts-morph';

import { IService } from './IService';
import { LoggingService } from './LoggingService';
import {
  IClassDefinition,
  IInterfaceDefinition,
  IEnumDefinition,
  IClassProperty,
  IClassMethod,
  IMethodParameter,
  IEnumMember,
  IRelationship,
  Visibility,
  RelationshipType,
} from '../models/UmlDiagram';

/**
 * Result of parsing TypeScript files.
 */
export interface IParseResult {
  classes: IClassDefinition[];
  interfaces: IInterfaceDefinition[];
  enums: IEnumDefinition[];
  relationships: IRelationship[];
  sourceFiles: string[];
}

/**
 * Options for parsing TypeScript files.
 */
export interface IParseOptions {
  includePrivate?: boolean;
  includeProtected?: boolean;
  excludePatterns?: string[];
  followImports?: boolean;
}

/**
 * Service for parsing TypeScript files using ts-morph.
 */
export class TypeScriptParser implements IService {
  private project: Project | undefined;

  constructor(private readonly logger: LoggingService) {}

  /**
   * Initializes the parser.
   */
  initialize(): void {
    this.logger.debug('TypeScriptParser initialized');
  }

  /**
   * Disposes the parser resources.
   */
  dispose(): void {
    this.project = undefined;
  }

  /**
   * Parses TypeScript files and extracts class/interface/enum definitions.
   */
  async parse(filePaths: string[], options: IParseOptions = {}): Promise<IParseResult> {
    const {
      includePrivate = false,
      includeProtected = true,
      excludePatterns = ['node_modules', '*.test.ts', '*.spec.ts'],
    } = options;

    // Clean up previous project to prevent memory leak
    if (this.project) {
      this.project = undefined;
    }

    // Create a new project for parsing
    this.project = new Project({
      skipAddingFilesFromTsConfig: true,
      compilerOptions: {
        allowJs: true,
        declaration: true,
      },
    });

    // Add source files
    const sourceFiles: string[] = [];
    for (const filePath of filePaths) {
      try {
        // Check if path should be excluded
        if (this.shouldExclude(filePath, excludePatterns)) {
          continue;
        }

        this.project.addSourceFileAtPath(filePath);
        sourceFiles.push(filePath);
      } catch (error) {
        this.logger.warn(`Failed to add source file: ${filePath}`);
      }
    }

    const result: IParseResult = {
      classes: [],
      interfaces: [],
      enums: [],
      relationships: [],
      sourceFiles,
    };

    // Parse each source file
    for (const sourceFile of this.project.getSourceFiles()) {
      const filePath = sourceFile.getFilePath();

      // Extract classes
      for (const classDecl of sourceFile.getClasses()) {
        const classDef = this.parseClass(classDecl, filePath, includePrivate, includeProtected);
        if (classDef) {
          result.classes.push(classDef);
        }
      }

      // Extract interfaces
      for (const interfaceDecl of sourceFile.getInterfaces()) {
        const interfaceDef = this.parseInterface(interfaceDecl, filePath, includePrivate, includeProtected);
        if (interfaceDef) {
          result.interfaces.push(interfaceDef);
        }
      }

      // Extract enums
      for (const enumDecl of sourceFile.getEnums()) {
        const enumDef = this.parseEnum(enumDecl, filePath);
        if (enumDef) {
          result.enums.push(enumDef);
        }
      }
    }

    // Extract relationships
    result.relationships = this.extractRelationships(result.classes, result.interfaces);

    this.logger.info(
      `Parsed ${sourceFiles.length} files: ${result.classes.length} classes, ${result.interfaces.length} interfaces, ${result.enums.length} enums`
    );

    return result;
  }

  /**
   * Checks if a file path should be excluded.
   */
  private shouldExclude(filePath: string, patterns: string[]): boolean {
    const normalizedPath = filePath.replace(/\\/g, '/');
    return patterns.some(pattern => {
      if (pattern.includes('*')) {
        // Escape regex special characters except *, then convert * to .*
        const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped.replace(/\*/g, '.*'));
        return regex.test(normalizedPath);
      }
      return normalizedPath.includes(pattern);
    });
  }

  /**
   * Parses a class declaration.
   */
  private parseClass(
    classDecl: ClassDeclaration,
    filePath: string,
    includePrivate: boolean,
    includeProtected: boolean
  ): IClassDefinition | null {
    const name = classDecl.getName();
    if (!name) {
      return null;
    }

    const properties: IClassProperty[] = [];
    const methods: IClassMethod[] = [];

    // Parse properties
    for (const prop of classDecl.getProperties()) {
      const propDef = this.parseProperty(prop, includePrivate, includeProtected);
      if (propDef) {
        properties.push(propDef);
      }
    }

    // Parse constructor parameters as properties (for parameter properties)
    const constructor = classDecl.getConstructors()[0];
    if (constructor) {
      for (const param of constructor.getParameters()) {
        if (param.hasModifier(SyntaxKind.PublicKeyword) ||
            param.hasModifier(SyntaxKind.PrivateKeyword) ||
            param.hasModifier(SyntaxKind.ProtectedKeyword) ||
            param.hasModifier(SyntaxKind.ReadonlyKeyword)) {
          const propDef = this.parseConstructorParameter(param, includePrivate, includeProtected);
          if (propDef) {
            properties.push(propDef);
          }
        }
      }
    }

    // Parse methods
    for (const method of classDecl.getMethods()) {
      const methodDef = this.parseMethod(method, includePrivate, includeProtected);
      if (methodDef) {
        methods.push(methodDef);
      }
    }

    // Get extends clause
    const extendsClause = classDecl.getExtends();
    const extendsName = extendsClause?.getText();

    // Get implements clause
    const implementsNames = classDecl.getImplements().map(i => this.getTypeNameFromNode(i));

    // Get generics
    const generics = classDecl.getTypeParameters().map(tp => tp.getName());

    // Get documentation
    const docs = classDecl.getJsDocs();
    const documentation = docs.length > 0 ? docs[0].getDescription() : undefined;

    return {
      name,
      properties,
      methods,
      isAbstract: classDecl.isAbstract(),
      extends: extendsName,
      implements: implementsNames,
      generics,
      filePath: this.normalizePath(filePath),
      documentation: documentation?.trim(),
    };
  }

  /**
   * Parses an interface declaration.
   */
  private parseInterface(
    interfaceDecl: InterfaceDeclaration,
    filePath: string,
    _includePrivate: boolean,
    _includeProtected: boolean
  ): IInterfaceDefinition | null {
    const name = interfaceDecl.getName();
    if (!name) {
      return null;
    }

    const properties: IClassProperty[] = [];
    const methods: IClassMethod[] = [];

    // Parse properties
    for (const prop of interfaceDecl.getProperties()) {
      const propDef = this.parsePropertySignature(prop);
      if (propDef) {
        properties.push(propDef);
      }
    }

    // Parse methods
    for (const method of interfaceDecl.getMethods()) {
      const methodDef = this.parseMethodSignature(method);
      if (methodDef) {
        methods.push(methodDef);
      }
    }

    // Get extends clause
    const extendsNames = interfaceDecl.getExtends().map(e => this.getTypeNameFromNode(e));

    // Get generics
    const generics = interfaceDecl.getTypeParameters().map(tp => tp.getName());

    // Get documentation
    const docs = interfaceDecl.getJsDocs();
    const documentation = docs.length > 0 ? docs[0].getDescription() : undefined;

    return {
      name,
      properties,
      methods,
      extends: extendsNames,
      generics,
      filePath: this.normalizePath(filePath),
      documentation: documentation?.trim(),
    };
  }

  /**
   * Parses an enum declaration.
   */
  private parseEnum(enumDecl: EnumDeclaration, filePath: string): IEnumDefinition | null {
    const name = enumDecl.getName();
    if (!name) {
      return null;
    }

    const members: IEnumMember[] = [];

    for (const member of enumDecl.getMembers()) {
      const memberName = member.getName();
      const value = member.getValue();

      members.push({
        name: memberName,
        value,
      });
    }

    // Get documentation
    const docs = enumDecl.getJsDocs();
    const documentation = docs.length > 0 ? docs[0].getDescription() : undefined;

    return {
      name,
      members,
      filePath: this.normalizePath(filePath),
      documentation: documentation?.trim(),
    };
  }

  /**
   * Parses a class property.
   */
  private parseProperty(
    prop: PropertyDeclaration,
    includePrivate: boolean,
    includeProtected: boolean
  ): IClassProperty | null {
    const visibility = this.getVisibility(prop);

    if (visibility === Visibility.Private && !includePrivate) {
      return null;
    }
    if (visibility === Visibility.Protected && !includeProtected) {
      return null;
    }

    const name = prop.getName();
    const type = this.getTypeText(prop.getTypeNode()) || prop.getType().getText() || 'unknown';

    return {
      name,
      type: this.simplifyType(type),
      visibility,
      isStatic: prop.isStatic(),
      isReadonly: prop.isReadonly(),
      defaultValue: prop.getInitializer()?.getText(),
    };
  }

  /**
   * Parses a constructor parameter as a property.
   */
  private parseConstructorParameter(
    param: ParameterDeclaration,
    includePrivate: boolean,
    includeProtected: boolean
  ): IClassProperty | null {
    const visibility = this.getParameterVisibility(param);

    if (visibility === Visibility.Private && !includePrivate) {
      return null;
    }
    if (visibility === Visibility.Protected && !includeProtected) {
      return null;
    }

    const name = param.getName();
    const type = this.getTypeText(param.getTypeNode()) || param.getType().getText() || 'unknown';

    return {
      name,
      type: this.simplifyType(type),
      visibility,
      isStatic: false,
      isReadonly: param.isReadonly(),
      defaultValue: param.getInitializer()?.getText(),
    };
  }

  /**
   * Parses an interface property signature.
   */
  private parsePropertySignature(prop: PropertySignature): IClassProperty {
    const name = prop.getName();
    const type = this.getTypeText(prop.getTypeNode()) || prop.getType().getText() || 'unknown';

    return {
      name,
      type: this.simplifyType(type),
      visibility: Visibility.Public,
      isStatic: false,
      isReadonly: prop.isReadonly(),
    };
  }

  /**
   * Parses a class method.
   */
  private parseMethod(
    method: MethodDeclaration,
    includePrivate: boolean,
    includeProtected: boolean
  ): IClassMethod | null {
    const visibility = this.getVisibility(method);

    if (visibility === Visibility.Private && !includePrivate) {
      return null;
    }
    if (visibility === Visibility.Protected && !includeProtected) {
      return null;
    }

    const name = method.getName();
    const returnType = this.getTypeText(method.getReturnTypeNode()) || method.getReturnType().getText() || 'void';
    const parameters = method.getParameters().map(p => this.parseParameter(p));

    return {
      name,
      returnType: this.simplifyType(returnType),
      parameters,
      visibility,
      isStatic: method.isStatic(),
      isAbstract: method.isAbstract(),
      isAsync: method.isAsync(),
    };
  }

  /**
   * Parses an interface method signature.
   */
  private parseMethodSignature(method: MethodSignature): IClassMethod {
    const name = method.getName();
    const returnType = this.getTypeText(method.getReturnTypeNode()) || method.getReturnType().getText() || 'void';
    const parameters = method.getParameters().map(p => this.parseParameter(p));

    return {
      name,
      returnType: this.simplifyType(returnType),
      parameters,
      visibility: Visibility.Public,
      isStatic: false,
      isAbstract: false,
      isAsync: false,
    };
  }

  /**
   * Parses a method parameter.
   */
  private parseParameter(param: ParameterDeclaration): IMethodParameter {
    const name = param.getName();
    const type = this.getTypeText(param.getTypeNode()) || param.getType().getText() || 'unknown';

    return {
      name,
      type: this.simplifyType(type),
      isOptional: param.isOptional(),
      defaultValue: param.getInitializer()?.getText(),
    };
  }

  /**
   * Gets the visibility of a node.
   */
  private getVisibility(node: PropertyDeclaration | MethodDeclaration): Visibility {
    if (node.hasModifier(SyntaxKind.PrivateKeyword)) {
      return Visibility.Private;
    }
    if (node.hasModifier(SyntaxKind.ProtectedKeyword)) {
      return Visibility.Protected;
    }
    return Visibility.Public;
  }

  /**
   * Gets the visibility of a constructor parameter.
   */
  private getParameterVisibility(param: ParameterDeclaration): Visibility {
    if (param.hasModifier(SyntaxKind.PrivateKeyword)) {
      return Visibility.Private;
    }
    if (param.hasModifier(SyntaxKind.ProtectedKeyword)) {
      return Visibility.Protected;
    }
    return Visibility.Public;
  }

  /**
   * Gets the type text from a type node.
   */
  private getTypeText(typeNode: TypeNode | undefined): string | undefined {
    if (!typeNode) {
      return undefined;
    }
    return typeNode.getText();
  }

  /**
   * Gets the type name from a node (for extends/implements).
   */
  private getTypeNameFromNode(node: Node): string {
    const text = node.getText();
    // Remove generic parameters for relationship tracking
    const angleBracketIndex = text.indexOf('<');
    if (angleBracketIndex > 0) {
      return text.substring(0, angleBracketIndex);
    }
    return text;
  }

  /**
   * Simplifies complex type strings.
   */
  private simplifyType(type: string): string {
    // Remove import() statements
    let simplified = type.replace(/import\([^)]+\)\./g, '');

    // Shorten long types
    if (simplified.length > 50) {
      simplified = simplified.substring(0, 47) + '...';
    }

    return simplified;
  }

  /**
   * Normalizes file path for display.
   */
  private normalizePath(filePath: string): string {
    return filePath.replace(/\\/g, '/');
  }

  /**
   * Extracts relationships between classes and interfaces.
   */
  private extractRelationships(
    classes: IClassDefinition[],
    interfaces: IInterfaceDefinition[]
  ): IRelationship[] {
    const relationships: IRelationship[] = [];
    const allNames = new Set([
      ...classes.map(c => c.name),
      ...interfaces.map(i => i.name),
    ]);

    // Class inheritance and implementation
    for (const classDef of classes) {
      // Inheritance
      if (classDef.extends && allNames.has(classDef.extends)) {
        relationships.push({
          source: classDef.name,
          target: classDef.extends,
          type: RelationshipType.Inheritance,
        });
      }

      // Implementation
      for (const impl of classDef.implements) {
        if (allNames.has(impl)) {
          relationships.push({
            source: classDef.name,
            target: impl,
            type: RelationshipType.Implementation,
          });
        }
      }

      // Composition/Aggregation from properties
      for (const prop of classDef.properties) {
        const referencedType = this.extractTypeReference(prop.type);
        if (referencedType && allNames.has(referencedType) && referencedType !== classDef.name) {
          const isArray = prop.type.includes('[]') || prop.type.includes('Array<');
          relationships.push({
            source: classDef.name,
            target: referencedType,
            type: isArray ? RelationshipType.Aggregation : RelationshipType.Association,
            label: prop.name,
            targetCardinality: isArray ? '*' : '1',
          });
        }
      }
    }

    // Interface inheritance
    for (const interfaceDef of interfaces) {
      for (const ext of interfaceDef.extends) {
        if (allNames.has(ext)) {
          relationships.push({
            source: interfaceDef.name,
            target: ext,
            type: RelationshipType.Inheritance,
          });
        }
      }
    }

    // Remove duplicate relationships
    return this.deduplicateRelationships(relationships);
  }

  /**
   * Extracts type reference from a type string.
   */
  private extractTypeReference(type: string): string | null {
    // Remove array notation
    let cleaned = type.replace(/\[\]/g, '').replace(/Array<([^>]+)>/g, '$1');

    // Remove Promise/Observable wrappers
    cleaned = cleaned.replace(/Promise<([^>]+)>/g, '$1');
    cleaned = cleaned.replace(/Observable<([^>]+)>/g, '$1');

    // Remove union types (take first)
    if (cleaned.includes('|')) {
      cleaned = cleaned.split('|')[0].trim();
    }

    // Remove generic parameters
    const angleBracketIndex = cleaned.indexOf('<');
    if (angleBracketIndex > 0) {
      cleaned = cleaned.substring(0, angleBracketIndex);
    }

    // Check if it's a custom type (starts with uppercase)
    if (/^[A-Z]/.test(cleaned)) {
      return cleaned.trim();
    }

    return null;
  }

  /**
   * Removes duplicate relationships.
   */
  private deduplicateRelationships(relationships: IRelationship[]): IRelationship[] {
    const seen = new Set<string>();
    const unique: IRelationship[] = [];

    for (const rel of relationships) {
      const key = `${rel.source}-${rel.target}-${rel.type}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(rel);
      }
    }

    return unique;
  }
}
