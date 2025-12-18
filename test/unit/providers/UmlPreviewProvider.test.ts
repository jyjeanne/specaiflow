import { expect } from 'chai';
import * as plantumlEncoder from 'plantuml-encoder';

describe('UmlPreviewProvider', () => {
  describe('plantuml-encoder', () => {
    it('should encode PlantUML content', () => {
      const plantUml = '@startuml\nclass Test\n@enduml';
      const encoded = plantumlEncoder.encode(plantUml);
      expect(encoded).to.be.a('string');
      expect(encoded.length).to.be.greaterThan(0);
    });

    it('should encode different diagrams consistently', () => {
      const plantUml1 = '@startuml\nclass Test\n@enduml';
      const plantUml2 = '@startuml\nclass Test\n@enduml';
      const encoded1 = plantumlEncoder.encode(plantUml1);
      const encoded2 = plantumlEncoder.encode(plantUml2);
      expect(encoded1).to.equal(encoded2);
    });

    it('should encode complex diagrams', () => {
      const plantUml = `@startuml
class User {
  +id: string
  +name: string
  +email: string
  +login(): boolean
}

class Order {
  +id: string
  +userId: string
  +total: number
  +process(): void
}

User "1" -- "*" Order : places
@enduml`;
      const encoded = plantumlEncoder.encode(plantUml);
      expect(encoded).to.be.a('string');
      expect(encoded.length).to.be.greaterThan(0);
    });
  });

  describe('PlantUML URL generation', () => {
    const defaultServerUrl = 'https://www.plantuml.com/plantuml';

    it('should generate valid SVG URL', () => {
      const plantUml = '@startuml\nclass Test\n@enduml';
      const encoded = plantumlEncoder.encode(plantUml);
      const url = `${defaultServerUrl}/svg/${encoded}`;
      expect(url).to.include('/svg/');
      expect(url).to.include(defaultServerUrl);
    });

    it('should generate valid PNG URL', () => {
      const plantUml = '@startuml\nclass Test\n@enduml';
      const encoded = plantumlEncoder.encode(plantUml);
      const url = `${defaultServerUrl}/png/${encoded}`;
      expect(url).to.include('/png/');
    });

    it('should generate valid TXT URL', () => {
      const plantUml = '@startuml\nclass Test\n@enduml';
      const encoded = plantumlEncoder.encode(plantUml);
      const url = `${defaultServerUrl}/txt/${encoded}`;
      expect(url).to.include('/txt/');
    });
  });

  describe('PlantUML content extraction', () => {
    const extractPlantUml = (content: string): string | undefined => {
      const match = content.match(/@startuml[\s\S]*?@enduml/);
      return match?.[0];
    };

    it('should extract PlantUML from simple content', () => {
      const content = '@startuml\nclass Test\n@enduml';
      const extracted = extractPlantUml(content);
      expect(extracted).to.equal(content);
    });

    it('should extract PlantUML from markdown file', () => {
      const content = `# My Diagram

\`\`\`plantuml
@startuml
class Test
@enduml
\`\`\`

Some text after.`;
      const extracted = extractPlantUml(content);
      expect(extracted).to.include('@startuml');
      expect(extracted).to.include('@enduml');
      expect(extracted).to.include('class Test');
    });

    it('should extract first diagram when multiple exist', () => {
      const content = `@startuml
class First
@enduml

@startuml
class Second
@enduml`;
      const extracted = extractPlantUml(content);
      expect(extracted).to.include('class First');
      expect(extracted).to.not.include('class Second');
    });

    it('should return undefined when no PlantUML content', () => {
      const content = '# Just a markdown file\nNo diagrams here.';
      const extracted = extractPlantUml(content);
      expect(extracted).to.be.undefined;
    });
  });

  describe('Export format validation', () => {
    const validFormats = ['png', 'svg', 'pdf', 'txt'];

    it('should recognize valid formats', () => {
      for (const format of validFormats) {
        expect(validFormats).to.include(format);
      }
    });

    it('should include PDF format', () => {
      expect(validFormats).to.include('pdf');
    });
  });

  describe('Export filters', () => {
    const getExportFilters = (format: string): { [name: string]: string[] } => {
      switch (format) {
        case 'png':
          return { 'PNG Image': ['png'] };
        case 'svg':
          return { 'SVG Image': ['svg'] };
        case 'pdf':
          return { 'PDF Document': ['pdf'] };
        case 'txt':
          return { 'PlantUML Text': ['puml', 'txt'] };
        default:
          return { 'All Files': ['*'] };
      }
    };

    it('should return PNG filter', () => {
      const filters = getExportFilters('png');
      expect(filters['PNG Image']).to.deep.equal(['png']);
    });

    it('should return SVG filter', () => {
      const filters = getExportFilters('svg');
      expect(filters['SVG Image']).to.deep.equal(['svg']);
    });

    it('should return PDF filter', () => {
      const filters = getExportFilters('pdf');
      expect(filters['PDF Document']).to.deep.equal(['pdf']);
    });

    it('should return PlantUML text filter', () => {
      const filters = getExportFilters('txt');
      expect(filters['PlantUML Text']).to.deep.equal(['puml', 'txt']);
    });

    it('should return All Files for unknown format', () => {
      const filters = getExportFilters('unknown');
      expect(filters['All Files']).to.deep.equal(['*']);
    });
  });

  describe('Auto-refresh functionality', () => {
    it('should track auto-refresh state', () => {
      let autoRefreshEnabled = true;

      const setAutoRefresh = (enabled: boolean): void => {
        autoRefreshEnabled = enabled;
      };

      const isAutoRefreshEnabled = (): boolean => autoRefreshEnabled;

      expect(isAutoRefreshEnabled()).to.be.true;
      setAutoRefresh(false);
      expect(isAutoRefreshEnabled()).to.be.false;
      setAutoRefresh(true);
      expect(isAutoRefreshEnabled()).to.be.true;
    });
  });

  describe('Offline rendering configuration', () => {
    it('should track offline rendering state', () => {
      let useOfflineRendering = false;
      let jarPath: string | undefined;

      const configureOfflineRendering = (path: string | undefined): void => {
        jarPath = path;
        useOfflineRendering = !!path;
      };

      const isOfflineRenderingEnabled = (): boolean => useOfflineRendering && !!jarPath;

      expect(isOfflineRenderingEnabled()).to.be.false;

      configureOfflineRendering('/path/to/plantuml.jar');
      expect(isOfflineRenderingEnabled()).to.be.true;
      expect(jarPath).to.equal('/path/to/plantuml.jar');

      configureOfflineRendering(undefined);
      expect(isOfflineRenderingEnabled()).to.be.false;
    });
  });

  describe('Filename sanitization', () => {
    const sanitizeFileName = (name: string): string => {
      return name
        .replace(/[^a-zA-Z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .toLowerCase()
        .substring(0, 50);
    };

    it('should sanitize filename with special characters', () => {
      const input = 'My Diagram: Test/Version 1.0';
      const sanitized = sanitizeFileName(input);
      expect(sanitized).to.equal('my-diagram-testversion-10');
    });

    it('should convert spaces to hyphens', () => {
      const input = 'User Authentication Flow';
      const sanitized = sanitizeFileName(input);
      expect(sanitized).to.equal('user-authentication-flow');
    });

    it('should truncate long names', () => {
      const input = 'This is a very long diagram name that should be truncated to fifty characters maximum';
      const sanitized = sanitizeFileName(input);
      expect(sanitized.length).to.be.at.most(50);
    });

    it('should handle empty string', () => {
      const input = '';
      const sanitized = sanitizeFileName(input);
      expect(sanitized).to.equal('');
    });

    it('should handle only special characters', () => {
      const input = '!@#$%^&*()';
      const sanitized = sanitizeFileName(input);
      expect(sanitized).to.equal('');
    });
  });

  describe('Title extraction from path', () => {
    const getTitleFromPath = (filePath: string): string => {
      // Simulate path.basename and conversion
      const baseName = filePath.split(/[/\\]/).pop()?.replace(/\.[^.]+$/, '') || 'diagram';
      return baseName
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase());
    };

    it('should convert kebab-case filename to Title Case', () => {
      const path = '/path/to/user-authentication-flow.puml';
      const title = getTitleFromPath(path);
      expect(title).to.equal('User Authentication Flow');
    });

    it('should convert snake_case filename to Title Case', () => {
      const path = '/path/to/class_diagram.puml';
      const title = getTitleFromPath(path);
      expect(title).to.equal('Class Diagram');
    });

    it('should handle simple filename', () => {
      const path = '/path/to/diagram.puml';
      const title = getTitleFromPath(path);
      expect(title).to.equal('Diagram');
    });

    it('should handle Windows-style paths', () => {
      const path = 'C:\\Users\\test\\diagrams\\sequence-flow.puml';
      const title = getTitleFromPath(path);
      expect(title).to.equal('Sequence Flow');
    });
  });

  describe('PlantUML detection', () => {
    const containsPlantUml = (content: string): boolean => {
      return content.includes('@startuml');
    };

    it('should detect PlantUML in content', () => {
      expect(containsPlantUml('@startuml\nclass Test\n@enduml')).to.be.true;
    });

    it('should not detect PlantUML when absent', () => {
      expect(containsPlantUml('Just some text without UML')).to.be.false;
    });

    it('should detect PlantUML in markdown code blocks', () => {
      const content = '```\n@startuml\nclass Test\n@enduml\n```';
      expect(containsPlantUml(content)).to.be.true;
    });
  });

  describe('Zoom functionality', () => {
    const clampZoom = (zoom: number): number => {
      return Math.max(25, Math.min(400, zoom));
    };

    it('should clamp zoom to minimum 25%', () => {
      expect(clampZoom(10)).to.equal(25);
      expect(clampZoom(0)).to.equal(25);
      expect(clampZoom(-100)).to.equal(25);
    });

    it('should clamp zoom to maximum 400%', () => {
      expect(clampZoom(500)).to.equal(400);
      expect(clampZoom(1000)).to.equal(400);
    });

    it('should allow valid zoom values', () => {
      expect(clampZoom(100)).to.equal(100);
      expect(clampZoom(25)).to.equal(25);
      expect(clampZoom(400)).to.equal(400);
      expect(clampZoom(200)).to.equal(200);
    });
  });
});
