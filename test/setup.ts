/**
 * Test setup file for mocking VS Code module.
 */
import Module from 'module';
import * as vscode from './mocks/vscode';

// Store the original require function
const originalRequire = Module.prototype.require;

// Override require to intercept 'vscode' module requests
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(Module.prototype as any).require = function (id: string) {
  if (id === 'vscode') {
    return vscode;
  }
  return originalRequire.apply(this, [id]);
};

// Export for use in tests
export { vscode };
