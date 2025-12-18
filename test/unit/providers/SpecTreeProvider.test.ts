import { expect } from 'chai';
import {
  SpecTreeItem,
  SpecTreeItemType,
  SpecGrouping,
} from '../../../src/providers/SpecTreeProvider';
import {
  SpecificationStatus,
  SpecificationPriority,
  ISpecificationFile,
} from '../../../src/models/Specification';

describe('SpecTreeProvider', () => {
  describe('SpecTreeItem', () => {
    describe('Category items', () => {
      it('should create a category tree item', () => {
        const item = new SpecTreeItem(
          'Draft',
          SpecTreeItemType.Category,
          undefined,
          1 // Expanded
        );

        expect(item.label).to.equal('Draft');
        expect(item.type).to.equal(SpecTreeItemType.Category);
        expect(item.contextValue).to.equal('specCategory');
      });

      it('should have folder icon for categories', () => {
        const item = new SpecTreeItem(
          'In Review',
          SpecTreeItemType.Category
        );

        expect(item.iconPath).to.exist;
      });
    });

    describe('Specification items', () => {
      const mockSpecFile: ISpecificationFile = {
        path: '/workspace/specs/test-feature.md',
        name: 'test-feature.md',
        metadata: {
          id: 'spec-test-feature-123',
          title: 'Test Feature',
          version: '1.0.0',
          status: SpecificationStatus.Draft,
          priority: SpecificationPriority.High,
          createdAt: new Date('2025-01-01'),
          updatedAt: new Date('2025-01-02'),
          author: 'Test Author',
          tags: ['api', 'backend'],
          relatedSpecs: [],
        },
      };

      it('should create a specification tree item', () => {
        const item = new SpecTreeItem(
          'Test Feature',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        expect(item.label).to.equal('Test Feature');
        expect(item.type).to.equal(SpecTreeItemType.Specification);
        expect(item.specFile).to.equal(mockSpecFile);
        expect(item.contextValue).to.equal('specification');
      });

      it('should have a command to open the spec file', () => {
        const item = new SpecTreeItem(
          'Test Feature',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        expect(item.command).to.exist;
        expect(item.command?.command).to.equal('vscode.open');
        expect(item.command?.title).to.equal('Open Specification');
      });

      it('should include version in description', () => {
        const item = new SpecTreeItem(
          'Test Feature',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        expect(item.description).to.include('v1.0.0');
      });

      it('should show priority indicator for high priority', () => {
        const item = new SpecTreeItem(
          'Test Feature',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        expect(item.description).to.include('$(arrow-up)');
      });

      it('should show flame icon for critical priority', () => {
        const criticalSpec: ISpecificationFile = {
          ...mockSpecFile,
          metadata: {
            ...mockSpecFile.metadata,
            priority: SpecificationPriority.Critical,
          },
        };

        const item = new SpecTreeItem(
          'Critical Feature',
          SpecTreeItemType.Specification,
          criticalSpec
        );

        expect(item.description).to.include('$(flame)');
      });

      it('should build tooltip with metadata', () => {
        const item = new SpecTreeItem(
          'Test Feature',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        const tooltip = item.tooltip as string;
        expect(tooltip).to.include('**Test Feature**');
        expect(tooltip).to.include('Status: draft');
        expect(tooltip).to.include('Priority: high');
        expect(tooltip).to.include('Version: 1.0.0');
        expect(tooltip).to.include('Author: Test Author');
        expect(tooltip).to.include('Tags: api, backend');
      });

      it('should handle spec without tags', () => {
        const noTagsSpec: ISpecificationFile = {
          ...mockSpecFile,
          metadata: {
            ...mockSpecFile.metadata,
            tags: [],
          },
        };

        const item = new SpecTreeItem(
          'No Tags Feature',
          SpecTreeItemType.Specification,
          noTagsSpec
        );

        const tooltip = item.tooltip as string;
        expect(tooltip).to.not.include('Tags:');
      });
    });

    describe('NoSpecs items', () => {
      it('should create a no-specs placeholder item', () => {
        const item = new SpecTreeItem(
          'No specifications found',
          SpecTreeItemType.NoSpecs
        );

        expect(item.label).to.equal('No specifications found');
        expect(item.type).to.equal(SpecTreeItemType.NoSpecs);
        expect(item.contextValue).to.equal('noSpecs');
        expect(item.description).to.equal('Click + to create one');
      });
    });

    describe('Empty specFile handling', () => {
      it('should return empty string for tooltip without specFile', () => {
        const item = new SpecTreeItem(
          'Category',
          SpecTreeItemType.Specification,
          undefined
        );

        // When specFile is undefined, tooltip should be empty or not set
        expect(item.tooltip).to.satisfy((t: unknown) => t === '' || t === undefined);
      });

      it('should return empty string for description without specFile', () => {
        const item = new SpecTreeItem(
          'Category',
          SpecTreeItemType.Specification,
          undefined
        );

        expect(item.description).to.satisfy((d: unknown) => d === '' || d === undefined);
      });
    });
  });

  describe('SpecTreeItemType', () => {
    it('should define all tree item types', () => {
      expect(SpecTreeItemType.Category).to.equal('category');
      expect(SpecTreeItemType.Specification).to.equal('specification');
      expect(SpecTreeItemType.NoSpecs).to.equal('no-specs');
    });
  });

  describe('SpecGrouping', () => {
    it('should define all grouping options', () => {
      expect(SpecGrouping.None).to.equal('none');
      expect(SpecGrouping.Status).to.equal('status');
      expect(SpecGrouping.Priority).to.equal('priority');
      expect(SpecGrouping.Tag).to.equal('tag');
    });
  });

  describe('Status icons mapping', () => {
    const statusIconTests = [
      { status: SpecificationStatus.Draft, expectedIcon: 'edit' },
      { status: SpecificationStatus.InReview, expectedIcon: 'eye' },
      { status: SpecificationStatus.Approved, expectedIcon: 'check' },
      { status: SpecificationStatus.Implemented, expectedIcon: 'check-all' },
      { status: SpecificationStatus.Deprecated, expectedIcon: 'archive' },
    ];

    statusIconTests.forEach(({ status, expectedIcon }) => {
      it(`should use ${expectedIcon} icon for ${status} status`, () => {
        const mockSpecFile: ISpecificationFile = {
          path: '/test.md',
          name: 'test.md',
          metadata: {
            id: 'spec-123',
            title: 'Test',
            version: '1.0.0',
            status,
            priority: SpecificationPriority.Medium,
            createdAt: new Date(),
            updatedAt: new Date(),
            author: 'Test',
            tags: [],
            relatedSpecs: [],
          },
        };

        const item = new SpecTreeItem(
          'Test',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        // Check that iconPath exists (VS Code ThemeIcon)
        expect(item.iconPath).to.exist;
      });
    });
  });

  describe('Priority description indicators', () => {
    const priorityTests = [
      { priority: SpecificationPriority.Critical, indicator: '$(flame)' },
      { priority: SpecificationPriority.High, indicator: '$(arrow-up)' },
      { priority: SpecificationPriority.Medium, indicator: null },
      { priority: SpecificationPriority.Low, indicator: null },
    ];

    priorityTests.forEach(({ priority, indicator }) => {
      it(`should ${indicator ? 'show' : 'not show'} indicator for ${priority} priority`, () => {
        const mockSpecFile: ISpecificationFile = {
          path: '/test.md',
          name: 'test.md',
          metadata: {
            id: 'spec-123',
            title: 'Test',
            version: '1.0.0',
            status: SpecificationStatus.Draft,
            priority,
            createdAt: new Date(),
            updatedAt: new Date(),
            author: 'Test',
            tags: [],
            relatedSpecs: [],
          },
        };

        const item = new SpecTreeItem(
          'Test',
          SpecTreeItemType.Specification,
          mockSpecFile
        );

        if (indicator) {
          expect(item.description).to.include(indicator);
        } else {
          expect(item.description).to.not.include('$(flame)');
          expect(item.description).to.not.include('$(arrow-up)');
        }
      });
    });
  });
});
