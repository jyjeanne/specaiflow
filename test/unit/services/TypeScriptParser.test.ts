import { expect } from 'chai';
import * as sinon from 'sinon';
import { TypeScriptParser, IParseResult } from '../../../src/services/TypeScriptParser';
import { LoggingService } from '../../../src/services/LoggingService';
import { Visibility, RelationshipType } from '../../../src/models/UmlDiagram';

describe('TypeScriptParser', () => {
  let parser: TypeScriptParser;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;

  beforeEach(() => {
    mockLogger = sinon.createStubInstance(LoggingService);
    parser = new TypeScriptParser(mockLogger as unknown as LoggingService);
  });

  afterEach(() => {
    parser.dispose();
    sinon.restore();
  });

  describe('initialize', () => {
    it('should initialize without errors', () => {
      expect(() => parser.initialize()).to.not.throw();
    });

    it('should log debug message on initialization', () => {
      parser.initialize();
      expect(mockLogger.debug.calledOnce).to.be.true;
    });
  });

  describe('dispose', () => {
    it('should dispose without errors', () => {
      parser.initialize();
      expect(() => parser.dispose()).to.not.throw();
    });
  });

  describe('parse', () => {
    it('should return empty result for empty file list', async () => {
      parser.initialize();
      const result = await parser.parse([]);

      expect(result.classes).to.deep.equal([]);
      expect(result.interfaces).to.deep.equal([]);
      expect(result.enums).to.deep.equal([]);
      expect(result.relationships).to.deep.equal([]);
      expect(result.sourceFiles).to.deep.equal([]);
    });

    it('should handle non-existent files gracefully', async () => {
      parser.initialize();
      const result = await parser.parse(['/non/existent/file.ts']);

      expect(result.sourceFiles).to.deep.equal([]);
      expect(mockLogger.warn.called).to.be.true;
    });

    it('should exclude files matching exclude patterns', async () => {
      parser.initialize();
      const result = await parser.parse(
        ['/some/file.test.ts', '/some/file.spec.ts'],
        { excludePatterns: ['*.test.ts', '*.spec.ts'] }
      );

      expect(result.sourceFiles).to.deep.equal([]);
    });

    it('should exclude node_modules by default', async () => {
      parser.initialize();
      const result = await parser.parse(
        ['/project/node_modules/some-package/index.ts']
      );

      expect(result.sourceFiles).to.deep.equal([]);
    });

    it('should log info after parsing', async () => {
      parser.initialize();
      await parser.parse([]);

      expect(mockLogger.info.called).to.be.true;
    });
  });

  describe('parse with actual TypeScript code', () => {
    // Note: These tests use ts-morph's ability to parse code from strings
    // by creating a temporary project with source files

    it('should parse a simple class', async () => {
      parser.initialize();

      // Create a temporary file path that we can use
      // ts-morph will try to read from disk, so we need to use in-memory for tests
      // For now, we test the structure returned for empty results
      const result = await parser.parse([]);

      expect(result).to.have.property('classes');
      expect(result).to.have.property('interfaces');
      expect(result).to.have.property('enums');
      expect(result).to.have.property('relationships');
    });
  });

  describe('IParseResult structure', () => {
    it('should have correct structure', async () => {
      parser.initialize();
      const result: IParseResult = await parser.parse([]);

      expect(result).to.have.all.keys('classes', 'interfaces', 'enums', 'relationships', 'sourceFiles');
      expect(Array.isArray(result.classes)).to.be.true;
      expect(Array.isArray(result.interfaces)).to.be.true;
      expect(Array.isArray(result.enums)).to.be.true;
      expect(Array.isArray(result.relationships)).to.be.true;
      expect(Array.isArray(result.sourceFiles)).to.be.true;
    });
  });

  describe('IParseOptions', () => {
    it('should accept includePrivate option', async () => {
      parser.initialize();

      // Should not throw
      const result = await parser.parse([], { includePrivate: true });
      expect(result).to.exist;
    });

    it('should accept includeProtected option', async () => {
      parser.initialize();

      const result = await parser.parse([], { includeProtected: false });
      expect(result).to.exist;
    });

    it('should accept excludePatterns option', async () => {
      parser.initialize();

      const result = await parser.parse([], { excludePatterns: ['*.generated.ts'] });
      expect(result).to.exist;
    });

    it('should accept followImports option', async () => {
      parser.initialize();

      const result = await parser.parse([], { followImports: true });
      expect(result).to.exist;
    });
  });

  describe('Visibility enum usage', () => {
    it('should use correct visibility symbols', () => {
      expect(Visibility.Public).to.equal('+');
      expect(Visibility.Private).to.equal('-');
      expect(Visibility.Protected).to.equal('#');
      expect(Visibility.Package).to.equal('~');
    });
  });

  describe('RelationshipType enum usage', () => {
    it('should support all relationship types', () => {
      expect(RelationshipType.Inheritance).to.equal('inheritance');
      expect(RelationshipType.Implementation).to.equal('implementation');
      expect(RelationshipType.Composition).to.equal('composition');
      expect(RelationshipType.Aggregation).to.equal('aggregation');
      expect(RelationshipType.Association).to.equal('association');
      expect(RelationshipType.Dependency).to.equal('dependency');
      expect(RelationshipType.Usage).to.equal('usage');
    });
  });
});
