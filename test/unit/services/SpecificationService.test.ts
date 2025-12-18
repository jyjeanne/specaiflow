import { expect } from 'chai';
import * as sinon from 'sinon';
import { SpecificationService } from '../../../src/services/SpecificationService';
import { FileSystemService } from '../../../src/services/FileSystemService';
import { ConfigurationService } from '../../../src/services/ConfigurationService';
import { LoggingService } from '../../../src/services/LoggingService';
import {
  SpecificationStatus,
  SpecificationPriority,
  createSpecification,
} from '../../../src/models/Specification';

describe('SpecificationService', () => {
  let specService: SpecificationService;
  let mockFileSystem: sinon.SinonStubbedInstance<FileSystemService>;
  let mockConfig: sinon.SinonStubbedInstance<ConfigurationService>;
  let mockLogger: sinon.SinonStubbedInstance<LoggingService>;

  beforeEach(() => {
    mockFileSystem = sinon.createStubInstance(FileSystemService);
    mockConfig = sinon.createStubInstance(ConfigurationService);
    mockLogger = sinon.createStubInstance(LoggingService);

    // Default config values
    mockConfig.get.withArgs('specsFolder').returns('specs');

    specService = new SpecificationService(
      mockFileSystem as unknown as FileSystemService,
      mockConfig as unknown as ConfigurationService,
      mockLogger as unknown as LoggingService
    );
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('initialize', () => {
    it('should set specsFolder from configuration', () => {
      mockConfig.get.withArgs('specsFolder').returns('custom-specs');

      specService.initialize();

      expect(specService.getSpecsFolder()).to.equal('custom-specs');
    });

    it('should use default folder when config is not set', () => {
      mockConfig.get.withArgs('specsFolder').returns(undefined);

      specService.initialize();

      expect(specService.getSpecsFolder()).to.equal('specs');
    });
  });

  describe('getSpecsFolder', () => {
    it('should return the specs folder name', () => {
      specService.initialize();

      expect(specService.getSpecsFolder()).to.equal('specs');
    });
  });

  describe('getSpecsFolderPath', () => {
    it('should return full path when workspace is available', () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');

      const result = specService.getSpecsFolderPath();

      expect(result).to.equal('/workspace/specs');
    });

    it('should return undefined when no workspace is open', () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const result = specService.getSpecsFolderPath();

      expect(result).to.be.undefined;
    });
  });

  describe('create', () => {
    it('should create a new specification', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const options = {
        title: 'Test Feature',
        author: 'Test Author',
        priority: SpecificationPriority.High,
        tags: ['api', 'backend'],
      };

      const spec = await specService.create(options);

      expect(spec.metadata.title).to.equal('Test Feature');
      expect(spec.metadata.author).to.equal('Test Author');
      expect(spec.metadata.priority).to.equal(SpecificationPriority.High);
      expect(spec.metadata.tags).to.deep.equal(['api', 'backend']);
      expect(spec.metadata.status).to.equal(SpecificationStatus.Draft);
    });

    it('should save the specification to disk', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      await specService.create({ title: 'Test Feature' });

      expect(mockFileSystem.writeFile.called).to.be.true;
      const [filePath] = mockFileSystem.writeFile.firstCall.args;
      expect(filePath).to.include('test-feature');
      expect(filePath).to.include('.md');
    });
  });

  describe('save', () => {
    it('should throw when no workspace is open', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const spec = createSpecification({ title: 'Test' });

      try {
        await specService.save(spec);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).to.include('No workspace');
      }
    });

    it('should create specs directory if it does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const spec = createSpecification({ title: 'Test' });
      await specService.save(spec);

      expect(mockFileSystem.createDirectory.calledWith('/workspace/specs')).to.be.true;
    });

    it('should write spec file with markdown content', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const spec = createSpecification({ title: 'Test Feature' });
      await specService.save(spec);

      const [, content] = mockFileSystem.writeFile.firstCall.args;
      expect(content).to.include('---'); // Frontmatter
      expect(content).to.include('title: "Test Feature"');
      expect(content).to.include('## Overview');
    });

    it('should update cache after saving', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const spec = createSpecification({ title: 'Cached Spec' });
      await specService.save(spec);

      const cached = specService.getCached(spec.metadata.id);
      expect(cached).to.exist;
      expect(cached?.metadata.title).to.equal('Cached Spec');
    });
  });

  describe('getCached', () => {
    it('should return cached spec by ID', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.createDirectory.resolves();
      mockFileSystem.writeFile.resolves();

      const spec = createSpecification({ title: 'Cached Test' });
      await specService.save(spec);

      const cached = specService.getCached(spec.metadata.id);

      expect(cached).to.exist;
      expect(cached?.metadata.id).to.equal(spec.metadata.id);
    });

    it('should return undefined for unknown ID', () => {
      const result = specService.getCached('unknown-id');

      expect(result).to.be.undefined;
    });
  });

  describe('getAllTags', () => {
    it('should return empty array when no cached specs', async () => {
      // getAllTags relies on listAll which reads from disk
      // Without proper file mocking, it returns empty
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.exists.resolves(false);

      const tags = await specService.getAllTags();

      expect(tags).to.be.an('array').that.is.empty;
    });
  });

  describe('listAll', () => {
    it('should return empty array when no workspace', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      const result = await specService.listAll();

      expect(result).to.be.an('array').that.is.empty;
    });

    it('should return empty array when specs folder does not exist', async () => {
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.exists.resolves(false);

      const result = await specService.listAll();

      expect(result).to.be.an('array').that.is.empty;
    });
  });

  describe('updateStatus', () => {
    it('should return false for unknown spec ID', async () => {
      // updateStatus returns false when spec is not found
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.exists.resolves(false);

      const result = await specService.updateStatus('unknown-id', SpecificationStatus.Approved);

      expect(result).to.be.false;
    });
  });

  describe('delete', () => {
    it('should throw when no workspace is open', async () => {
      mockFileSystem.resolveWorkspacePath.returns(undefined);

      try {
        await specService.delete('some-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).to.be.instanceOf(Error);
      }
    });
  });

  describe('search', () => {
    it('should return empty array when no specs exist', async () => {
      // search relies on listAll which reads from disk
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.exists.resolves(false);

      const results = await specService.search('anything');

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('listByStatus', () => {
    it('should return empty array when no specs exist', async () => {
      // listByStatus relies on listAll which reads from disk
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.exists.resolves(false);

      const results = await specService.listByStatus(SpecificationStatus.Draft);

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('listByPriority', () => {
    it('should return empty array when no specs exist', async () => {
      // listByPriority relies on listAll which reads from disk
      mockFileSystem.resolveWorkspacePath.returns('/workspace/specs');
      mockFileSystem.exists.resolves(false);

      const results = await specService.listByPriority(SpecificationPriority.High);

      expect(results).to.be.an('array').that.is.empty;
    });
  });

  describe('dispose', () => {
    it('should clear cached specs', () => {
      specService.dispose();

      // After dispose, cache should be empty
      expect(specService.getCached('any-id')).to.be.undefined;
    });
  });
});
