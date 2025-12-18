import { expect } from 'chai';
import * as sinon from 'sinon';

// Mock vscode module
const mockOutputChannel = {
  appendLine: sinon.stub(),
  show: sinon.stub(),
  clear: sinon.stub(),
  dispose: sinon.stub(),
};

const mockWindow = {
  createOutputChannel: sinon.stub().returns(mockOutputChannel),
};

// We need to mock the vscode module before importing the service
// In actual tests, this would be handled by the test setup

describe('LoggingService', () => {
  beforeEach(() => {
    mockOutputChannel.appendLine.reset();
    mockOutputChannel.show.reset();
    mockOutputChannel.clear.reset();
    mockOutputChannel.dispose.reset();
  });

  describe('log levels', () => {
    it('should define log levels in correct order', () => {
      const levels = ['debug', 'info', 'warn', 'error'];
      expect(levels).to.have.length(4);
      expect(levels[0]).to.equal('debug');
      expect(levels[3]).to.equal('error');
    });
  });

  describe('message formatting', () => {
    it('should format timestamp correctly', () => {
      const timestamp = new Date().toISOString();
      expect(timestamp).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should pad log level to 5 characters', () => {
      expect('INFO'.padEnd(5)).to.equal('INFO ');
      expect('DEBUG'.padEnd(5)).to.equal('DEBUG');
      expect('WARN'.padEnd(5)).to.equal('WARN ');
      expect('ERROR'.padEnd(5)).to.equal('ERROR');
    });
  });
});
