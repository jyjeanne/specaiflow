/**
 * Mock implementation of VS Code API for unit testing.
 */

export const window = {
  showInformationMessage: async (_message: string, ..._items: string[]): Promise<string | undefined> => undefined,
  showWarningMessage: async (_message: string, ..._items: string[]): Promise<string | undefined> => undefined,
  showErrorMessage: async (_message: string, ..._items: string[]): Promise<string | undefined> => undefined,
  showInputBox: async (_options?: unknown): Promise<string | undefined> => undefined,
  showQuickPick: async (_items: unknown[], _options?: unknown): Promise<unknown | undefined> => undefined,
  createOutputChannel: (_name: string) => ({
    appendLine: (_value: string) => {},
    append: (_value: string) => {},
    clear: () => {},
    show: () => {},
    hide: () => {},
    dispose: () => {},
  }),
  createStatusBarItem: (_alignment?: number, _priority?: number) => ({
    text: '',
    tooltip: '',
    command: undefined as string | undefined,
    backgroundColor: undefined,
    show: () => {},
    hide: () => {},
    dispose: () => {},
  }),
  withProgress: async <T>(
    _options: unknown,
    task: (progress: unknown, token: unknown) => Promise<T>
  ): Promise<T> => {
    const progress = {
      report: (_value: { message?: string; increment?: number }) => {},
    };
    const token = {
      isCancellationRequested: false,
      onCancellationRequested: () => ({ dispose: () => {} }),
    };
    return task(progress, token);
  },
};

export const workspace = {
  workspaceFolders: undefined as { uri: { fsPath: string } }[] | undefined,
  getConfiguration: (_section?: string) => ({
    get: <T>(_key: string, defaultValue?: T): T | undefined => defaultValue,
    has: (_key: string): boolean => false,
    update: async (_key: string, _value: unknown, _target?: unknown): Promise<void> => {},
  }),
  onDidChangeWorkspaceFolders: (_listener: () => void) => ({ dispose: () => {} }),
  createFileSystemWatcher: (_pattern: string) => ({
    onDidCreate: (_listener: () => void) => ({ dispose: () => {} }),
    onDidChange: (_listener: () => void) => ({ dispose: () => {} }),
    onDidDelete: (_listener: () => void) => ({ dispose: () => {} }),
    dispose: () => {},
  }),
  openTextDocument: async (_uri: unknown) => ({
    getText: () => '',
    uri: { fsPath: '' },
  }),
  fs: {
    readFile: async (_uri: unknown) => new Uint8Array(),
    writeFile: async (_uri: unknown, _content: Uint8Array) => {},
    delete: async (_uri: unknown) => {},
    createDirectory: async (_uri: unknown) => {},
    stat: async (_uri: unknown) => ({ type: 1, ctime: 0, mtime: 0, size: 0 }),
  },
};

export const commands = {
  registerCommand: (_command: string, _callback: (...args: unknown[]) => unknown) => ({
    dispose: () => {},
  }),
  executeCommand: async <T>(_command: string, ..._args: unknown[]): Promise<T | undefined> => undefined,
};

export const Uri = {
  file: (path: string) => ({ fsPath: path, scheme: 'file', path }),
  parse: (value: string) => ({ fsPath: value, scheme: 'file', path: value }),
  joinPath: (base: { fsPath: string }, ...pathSegments: string[]) => ({
    fsPath: [base.fsPath, ...pathSegments].join('/'),
  }),
};

export enum StatusBarAlignment {
  Left = 1,
  Right = 2,
}

export enum ConfigurationTarget {
  Global = 1,
  Workspace = 2,
  WorkspaceFolder = 3,
}

export enum ProgressLocation {
  SourceControl = 1,
  Window = 10,
  Notification = 15,
}

export class ThemeColor {
  constructor(public readonly id: string) {}
}

export class ThemeIcon {
  static readonly File = new ThemeIcon('file');
  static readonly Folder = new ThemeIcon('folder');

  constructor(
    public readonly id: string,
    public readonly color?: ThemeColor
  ) {}
}

export class MarkdownString {
  value: string;
  isTrusted?: boolean;
  supportThemeIcons?: boolean;

  constructor(value?: string, supportThemeIcons?: boolean) {
    this.value = value ?? '';
    this.supportThemeIcons = supportThemeIcons;
  }

  appendText(value: string): MarkdownString {
    this.value += value;
    return this;
  }

  appendMarkdown(value: string): MarkdownString {
    this.value += value;
    return this;
  }

  appendCodeblock(value: string, language?: string): MarkdownString {
    this.value += `\n\`\`\`${language ?? ''}\n${value}\n\`\`\`\n`;
    return this;
  }
}

export enum TreeItemCollapsibleState {
  None = 0,
  Collapsed = 1,
  Expanded = 2,
}

export class TreeItem {
  label?: string | { label: string; highlights?: [number, number][] };
  id?: string;
  iconPath?: string | ThemeIcon | { light: string; dark: string };
  description?: string | boolean;
  tooltip?: string;
  command?: { command: string; title: string; arguments?: unknown[] };
  contextValue?: string;
  resourceUri?: { fsPath: string; scheme: string; path: string };
  collapsibleState?: TreeItemCollapsibleState;

  constructor(
    label: string | { label: string },
    collapsibleState?: TreeItemCollapsibleState
  ) {
    this.label = typeof label === 'string' ? label : label.label;
    this.collapsibleState = collapsibleState ?? TreeItemCollapsibleState.None;
  }
}

export class EventEmitter<T> {
  private listeners: ((e: T) => void)[] = [];

  event = (listener: (e: T) => void) => {
    this.listeners.push(listener);
    return { dispose: () => this.listeners = this.listeners.filter(l => l !== listener) };
  };

  fire(data: T): void {
    this.listeners.forEach(l => l(data));
  }

  dispose(): void {
    this.listeners = [];
  }
}

export class Disposable {
  static from(...disposables: { dispose: () => unknown }[]): Disposable {
    return new Disposable(() => {
      disposables.forEach(d => d.dispose());
    });
  }

  constructor(private callOnDispose: () => void) {}

  dispose(): void {
    this.callOnDispose();
  }
}

export type ExtensionContext = {
  subscriptions: { dispose: () => void }[];
  extensionPath: string;
  globalState: {
    get: <T>(key: string) => T | undefined;
    update: (key: string, value: unknown) => Promise<void>;
  };
  workspaceState: {
    get: <T>(key: string) => T | undefined;
    update: (key: string, value: unknown) => Promise<void>;
  };
};
