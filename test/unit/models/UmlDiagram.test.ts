import { expect } from 'chai';
import {
  DiagramType,
  Visibility,
  RelationshipType,
  createUmlDiagram,
  createClassDefinition,
  createInterfaceDefinition,
  createClassProperty,
  createClassMethod,
  createRelationship,
  classToPlantUml,
  interfaceToPlantUml,
  enumToPlantUml,
  relationshipToPlantUml,
  classDiagramToPlantUml,
  getDiagramTypeIcon,
  getDiagramTypeName,
  UmlDiagramSchema,
  ClassDefinitionSchema,
  IClassDefinition,
  IInterfaceDefinition,
  IEnumDefinition,
} from '../../../src/models/UmlDiagram';

describe('UmlDiagram Model', () => {
  describe('Enums', () => {
    it('should define DiagramType values', () => {
      expect(DiagramType.Class).to.equal('class');
      expect(DiagramType.Component).to.equal('component');
      expect(DiagramType.Sequence).to.equal('sequence');
      expect(DiagramType.Activity).to.equal('activity');
      expect(DiagramType.State).to.equal('state');
      expect(DiagramType.UseCase).to.equal('use-case');
    });

    it('should define Visibility values', () => {
      expect(Visibility.Public).to.equal('+');
      expect(Visibility.Private).to.equal('-');
      expect(Visibility.Protected).to.equal('#');
      expect(Visibility.Package).to.equal('~');
    });

    it('should define RelationshipType values', () => {
      expect(RelationshipType.Association).to.equal('association');
      expect(RelationshipType.Aggregation).to.equal('aggregation');
      expect(RelationshipType.Composition).to.equal('composition');
      expect(RelationshipType.Inheritance).to.equal('inheritance');
      expect(RelationshipType.Implementation).to.equal('implementation');
      expect(RelationshipType.Dependency).to.equal('dependency');
      expect(RelationshipType.Usage).to.equal('usage');
    });
  });

  describe('createUmlDiagram', () => {
    it('should create a class diagram with default values', () => {
      const diagram = createUmlDiagram(DiagramType.Class, 'Test Diagram');

      expect(diagram.metadata.title).to.equal('Test Diagram');
      expect(diagram.metadata.type).to.equal(DiagramType.Class);
      expect(diagram.metadata.id).to.match(/^uml-class-test-diagram-/);
      expect(diagram.metadata.version).to.equal('0.1.0');
      expect(diagram.classes).to.deep.equal([]);
      expect(diagram.interfaces).to.deep.equal([]);
      expect(diagram.enums).to.deep.equal([]);
      expect(diagram.relationships).to.deep.equal([]);
    });

    it('should create a diagram with source files', () => {
      const diagram = createUmlDiagram(DiagramType.Class, 'Test', ['src/foo.ts', 'src/bar.ts']);

      expect(diagram.metadata.sourceFiles).to.deep.equal(['src/foo.ts', 'src/bar.ts']);
    });

    it('should create a diagram with author', () => {
      const diagram = createUmlDiagram(DiagramType.Class, 'Test', [], 'John Doe');

      expect(diagram.metadata.author).to.equal('John Doe');
    });

    it('should create sequence diagram with appropriate fields', () => {
      const diagram = createUmlDiagram(DiagramType.Sequence, 'Sequence Diagram');

      expect(diagram.metadata.type).to.equal(DiagramType.Sequence);
      expect(diagram.participants).to.deep.equal([]);
      expect(diagram.messages).to.deep.equal([]);
      expect(diagram.classes).to.be.undefined;
    });

    it('should have timestamps', () => {
      const before = new Date();
      const diagram = createUmlDiagram(DiagramType.Class, 'Test');
      const after = new Date();

      expect(diagram.metadata.createdAt.getTime()).to.be.at.least(before.getTime());
      expect(diagram.metadata.createdAt.getTime()).to.be.at.most(after.getTime());
    });
  });

  describe('createClassDefinition', () => {
    it('should create a class with name only', () => {
      const classDef = createClassDefinition('MyClass');

      expect(classDef.name).to.equal('MyClass');
      expect(classDef.properties).to.deep.equal([]);
      expect(classDef.methods).to.deep.equal([]);
      expect(classDef.isAbstract).to.be.false;
      expect(classDef.implements).to.deep.equal([]);
      expect(classDef.generics).to.deep.equal([]);
    });

    it('should create an abstract class', () => {
      const classDef = createClassDefinition('AbstractClass', { isAbstract: true });

      expect(classDef.isAbstract).to.be.true;
    });

    it('should create a class with extends', () => {
      const classDef = createClassDefinition('ChildClass', { extends: 'ParentClass' });

      expect(classDef.extends).to.equal('ParentClass');
    });

    it('should create a class with implements', () => {
      const classDef = createClassDefinition('MyClass', { implements: ['IService', 'IDisposable'] });

      expect(classDef.implements).to.deep.equal(['IService', 'IDisposable']);
    });

    it('should create a class with generics', () => {
      const classDef = createClassDefinition('Container', { generics: ['T', 'K'] });

      expect(classDef.generics).to.deep.equal(['T', 'K']);
    });
  });

  describe('createInterfaceDefinition', () => {
    it('should create an interface with name only', () => {
      const interfaceDef = createInterfaceDefinition('IMyInterface');

      expect(interfaceDef.name).to.equal('IMyInterface');
      expect(interfaceDef.properties).to.deep.equal([]);
      expect(interfaceDef.methods).to.deep.equal([]);
      expect(interfaceDef.extends).to.deep.equal([]);
    });

    it('should create an interface with extends', () => {
      const interfaceDef = createInterfaceDefinition('IChild', { extends: ['IParent1', 'IParent2'] });

      expect(interfaceDef.extends).to.deep.equal(['IParent1', 'IParent2']);
    });
  });

  describe('createClassProperty', () => {
    it('should create a public property by default', () => {
      const prop = createClassProperty('name', 'string');

      expect(prop.name).to.equal('name');
      expect(prop.type).to.equal('string');
      expect(prop.visibility).to.equal(Visibility.Public);
      expect(prop.isStatic).to.be.false;
      expect(prop.isReadonly).to.be.false;
    });

    it('should create a private property', () => {
      const prop = createClassProperty('_name', 'string', Visibility.Private);

      expect(prop.visibility).to.equal(Visibility.Private);
    });

    it('should create a static readonly property', () => {
      const prop = createClassProperty('CONSTANT', 'number', Visibility.Public, {
        isStatic: true,
        isReadonly: true,
        defaultValue: '42',
      });

      expect(prop.isStatic).to.be.true;
      expect(prop.isReadonly).to.be.true;
      expect(prop.defaultValue).to.equal('42');
    });
  });

  describe('createClassMethod', () => {
    it('should create a public method by default', () => {
      const method = createClassMethod('doSomething', 'void');

      expect(method.name).to.equal('doSomething');
      expect(method.returnType).to.equal('void');
      expect(method.parameters).to.deep.equal([]);
      expect(method.visibility).to.equal(Visibility.Public);
      expect(method.isStatic).to.be.false;
      expect(method.isAbstract).to.be.false;
      expect(method.isAsync).to.be.false;
    });

    it('should create a method with parameters', () => {
      const method = createClassMethod('calculate', 'number', [
        { name: 'a', type: 'number', isOptional: false },
        { name: 'b', type: 'number', isOptional: true, defaultValue: '0' },
      ]);

      expect(method.parameters).to.have.length(2);
      expect(method.parameters[0].name).to.equal('a');
      expect(method.parameters[1].isOptional).to.be.true;
    });

    it('should create an async static method', () => {
      const method = createClassMethod('fetchData', 'Promise<Data>', [], Visibility.Public, {
        isAsync: true,
        isStatic: true,
      });

      expect(method.isAsync).to.be.true;
      expect(method.isStatic).to.be.true;
    });
  });

  describe('createRelationship', () => {
    it('should create an inheritance relationship', () => {
      const rel = createRelationship('Child', 'Parent', RelationshipType.Inheritance);

      expect(rel.source).to.equal('Child');
      expect(rel.target).to.equal('Parent');
      expect(rel.type).to.equal(RelationshipType.Inheritance);
    });

    it('should create a relationship with cardinality', () => {
      const rel = createRelationship('Order', 'Product', RelationshipType.Aggregation, {
        label: 'contains',
        sourceCardinality: '1',
        targetCardinality: '*',
      });

      expect(rel.label).to.equal('contains');
      expect(rel.sourceCardinality).to.equal('1');
      expect(rel.targetCardinality).to.equal('*');
    });
  });

  describe('PlantUML Conversion', () => {
    describe('classToPlantUml', () => {
      it('should convert a simple class', () => {
        const classDef: IClassDefinition = {
          name: 'User',
          properties: [],
          methods: [],
          isAbstract: false,
          implements: [],
          generics: [],
        };

        const puml = classToPlantUml(classDef);
        expect(puml).to.include('class User');
        expect(puml).to.include('}');
      });

      it('should convert an abstract class', () => {
        const classDef: IClassDefinition = {
          name: 'AbstractUser',
          properties: [],
          methods: [],
          isAbstract: true,
          implements: [],
          generics: [],
        };

        const puml = classToPlantUml(classDef);
        expect(puml).to.include('abstract class AbstractUser');
      });

      it('should convert class with generics', () => {
        const classDef: IClassDefinition = {
          name: 'Container',
          properties: [],
          methods: [],
          isAbstract: false,
          implements: [],
          generics: ['T'],
        };

        const puml = classToPlantUml(classDef);
        expect(puml).to.include('class Container<T>');
      });

      it('should convert class with properties and methods', () => {
        const classDef: IClassDefinition = {
          name: 'User',
          properties: [
            { name: 'id', type: 'string', visibility: Visibility.Private, isStatic: false, isReadonly: true },
            { name: 'name', type: 'string', visibility: Visibility.Public, isStatic: false, isReadonly: false },
          ],
          methods: [
            { name: 'getName', returnType: 'string', parameters: [], visibility: Visibility.Public, isStatic: false, isAbstract: false, isAsync: false },
          ],
          isAbstract: false,
          implements: [],
          generics: [],
        };

        const puml = classToPlantUml(classDef);
        expect(puml).to.include('-{readonly} id: string');
        expect(puml).to.include('+name: string');
        expect(puml).to.include('+getName(): string');
      });
    });

    describe('interfaceToPlantUml', () => {
      it('should convert a simple interface', () => {
        const interfaceDef: IInterfaceDefinition = {
          name: 'IService',
          properties: [],
          methods: [],
          extends: [],
          generics: [],
        };

        const puml = interfaceToPlantUml(interfaceDef);
        expect(puml).to.include('interface IService');
      });

      it('should convert interface with generics', () => {
        const interfaceDef: IInterfaceDefinition = {
          name: 'IRepository',
          properties: [],
          methods: [],
          extends: [],
          generics: ['T'],
        };

        const puml = interfaceToPlantUml(interfaceDef);
        expect(puml).to.include('interface IRepository<T>');
      });
    });

    describe('enumToPlantUml', () => {
      it('should convert a simple enum', () => {
        const enumDef: IEnumDefinition = {
          name: 'Status',
          members: [
            { name: 'Active' },
            { name: 'Inactive' },
          ],
        };

        const puml = enumToPlantUml(enumDef);
        expect(puml).to.include('enum Status');
        expect(puml).to.include('Active');
        expect(puml).to.include('Inactive');
      });

      it('should convert enum with values', () => {
        const enumDef: IEnumDefinition = {
          name: 'Priority',
          members: [
            { name: 'Low', value: 1 },
            { name: 'High', value: 2 },
          ],
        };

        const puml = enumToPlantUml(enumDef);
        expect(puml).to.include('Low = 1');
        expect(puml).to.include('High = 2');
      });
    });

    describe('relationshipToPlantUml', () => {
      it('should convert inheritance relationship', () => {
        const rel = createRelationship('Child', 'Parent', RelationshipType.Inheritance);
        const puml = relationshipToPlantUml(rel);
        expect(puml).to.equal('Child --|> Parent');
      });

      it('should convert implementation relationship', () => {
        const rel = createRelationship('UserService', 'IService', RelationshipType.Implementation);
        const puml = relationshipToPlantUml(rel);
        expect(puml).to.equal('UserService ..|> IService');
      });

      it('should convert composition relationship', () => {
        const rel = createRelationship('Car', 'Engine', RelationshipType.Composition);
        const puml = relationshipToPlantUml(rel);
        expect(puml).to.equal('Car *-- Engine');
      });

      it('should convert aggregation relationship', () => {
        const rel = createRelationship('Department', 'Employee', RelationshipType.Aggregation);
        const puml = relationshipToPlantUml(rel);
        expect(puml).to.equal('Department o-- Employee');
      });

      it('should include cardinality and label', () => {
        const rel = createRelationship('Order', 'Product', RelationshipType.Association, {
          label: 'contains',
          sourceCardinality: '1',
          targetCardinality: '*',
        });
        const puml = relationshipToPlantUml(rel);
        expect(puml).to.include('"1"');
        expect(puml).to.include('"*"');
        expect(puml).to.include(': contains');
      });
    });

    describe('classDiagramToPlantUml', () => {
      it('should generate complete PlantUML diagram', () => {
        const diagram = createUmlDiagram(DiagramType.Class, 'Test Diagram');
        diagram.classes = [
          createClassDefinition('User', {
            properties: [createClassProperty('name', 'string')],
          }),
        ];
        diagram.interfaces = [createInterfaceDefinition('IService')];
        diagram.relationships = [
          createRelationship('User', 'IService', RelationshipType.Implementation),
        ];

        const puml = classDiagramToPlantUml(diagram);
        expect(puml).to.include('@startuml');
        expect(puml).to.include('title Test Diagram');
        expect(puml).to.include('class User');
        expect(puml).to.include('interface IService');
        expect(puml).to.include('User ..|> IService');
        expect(puml).to.include('@enduml');
      });
    });
  });

  describe('Icon Helpers', () => {
    describe('getDiagramTypeIcon', () => {
      it('should return correct icons for diagram types', () => {
        expect(getDiagramTypeIcon(DiagramType.Class)).to.equal('symbol-class');
        expect(getDiagramTypeIcon(DiagramType.Component)).to.equal('extensions');
        expect(getDiagramTypeIcon(DiagramType.Sequence)).to.equal('list-ordered');
        expect(getDiagramTypeIcon(DiagramType.Activity)).to.equal('git-merge');
        expect(getDiagramTypeIcon(DiagramType.State)).to.equal('circle-outline');
        expect(getDiagramTypeIcon(DiagramType.UseCase)).to.equal('person');
      });
    });

    describe('getDiagramTypeName', () => {
      it('should return correct names for diagram types', () => {
        expect(getDiagramTypeName(DiagramType.Class)).to.equal('Class Diagram');
        expect(getDiagramTypeName(DiagramType.Component)).to.equal('Component Diagram');
        expect(getDiagramTypeName(DiagramType.Sequence)).to.equal('Sequence Diagram');
        expect(getDiagramTypeName(DiagramType.Activity)).to.equal('Activity Diagram');
        expect(getDiagramTypeName(DiagramType.State)).to.equal('State Diagram');
        expect(getDiagramTypeName(DiagramType.UseCase)).to.equal('Use Case Diagram');
      });
    });
  });

  describe('Zod Schemas', () => {
    describe('ClassDefinitionSchema', () => {
      it('should validate a valid class definition', () => {
        const validClass = {
          name: 'MyClass',
          properties: [],
          methods: [],
          isAbstract: false,
          implements: [],
          generics: [],
        };

        const result = ClassDefinitionSchema.safeParse(validClass);
        expect(result.success).to.be.true;
      });

      it('should reject class with empty name', () => {
        const invalidClass = {
          name: '',
          properties: [],
          methods: [],
          isAbstract: false,
          implements: [],
          generics: [],
        };

        const result = ClassDefinitionSchema.safeParse(invalidClass);
        expect(result.success).to.be.false;
      });
    });

    describe('UmlDiagramSchema', () => {
      it('should validate a valid diagram', () => {
        const validDiagram = {
          metadata: {
            id: 'test-diagram',
            title: 'Test',
            type: DiagramType.Class,
            version: '0.1.0',
            createdAt: new Date(),
            updatedAt: new Date(),
            author: 'Test',
            sourceFiles: [],
          },
          classes: [],
          interfaces: [],
          enums: [],
          relationships: [],
        };

        const result = UmlDiagramSchema.safeParse(validDiagram);
        expect(result.success).to.be.true;
      });
    });
  });
});
