import * as vscode from 'vscode';

/**
 * Extended QuickPick item with generic data.
 */
export interface IQuickPickItemWithData<T> extends vscode.QuickPickItem {
  data: T;
}

/**
 * Options for creating a QuickPick.
 */
export interface IQuickPickOptions<T> {
  items: IQuickPickItemWithData<T>[];
  placeholder?: string;
  title?: string;
  canSelectMany?: boolean;
  matchOnDescription?: boolean;
  matchOnDetail?: boolean;
  ignoreFocusOut?: boolean;
}

/**
 * Options for creating an InputBox.
 */
export interface IInputBoxOptions {
  prompt?: string;
  placeholder?: string;
  title?: string;
  value?: string;
  valueSelection?: [number, number];
  password?: boolean;
  ignoreFocusOut?: boolean;
  validateInput?: (value: string) => string | undefined | Promise<string | undefined>;
}

/**
 * Options for creating a confirmation dialog.
 */
export interface IConfirmOptions {
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  modal?: boolean;
}

/**
 * Creates a QuickPick with typed data.
 * Supports both single options object or (items, options) arguments.
 */
export async function showQuickPick<T>(
  itemsOrOptions: IQuickPickItemWithData<T>[] | IQuickPickOptions<T>,
  options?: Omit<IQuickPickOptions<T>, 'items'>
): Promise<IQuickPickItemWithData<T> | undefined> {
  // Handle overloaded signatures
  let items: IQuickPickItemWithData<T>[];
  let opts: Omit<IQuickPickOptions<T>, 'items'>;

  if (Array.isArray(itemsOrOptions)) {
    items = itemsOrOptions;
    opts = options ?? {};
  } else {
    items = itemsOrOptions.items;
    opts = itemsOrOptions;
  }

  const result = await vscode.window.showQuickPick(items, {
    placeHolder: opts.placeholder,
    title: opts.title,
    canPickMany: false,
    matchOnDescription: opts.matchOnDescription ?? true,
    matchOnDetail: opts.matchOnDetail ?? true,
    ignoreFocusOut: opts.ignoreFocusOut ?? false,
  });

  return result as IQuickPickItemWithData<T> | undefined;
}

/**
 * Creates a multi-select QuickPick with typed data.
 * Supports both single options object or (items, options) arguments.
 */
export async function showMultiQuickPick<T>(
  itemsOrOptions: IQuickPickItemWithData<T>[] | IQuickPickOptions<T>,
  options?: Omit<IQuickPickOptions<T>, 'items'>
): Promise<IQuickPickItemWithData<T>[] | undefined> {
  // Handle overloaded signatures
  let items: IQuickPickItemWithData<T>[];
  let opts: Omit<IQuickPickOptions<T>, 'items'>;

  if (Array.isArray(itemsOrOptions)) {
    items = itemsOrOptions;
    opts = options ?? {};
  } else {
    items = itemsOrOptions.items;
    opts = itemsOrOptions;
  }

  const result = await vscode.window.showQuickPick(items, {
    placeHolder: opts.placeholder,
    title: opts.title,
    canPickMany: true,
    matchOnDescription: opts.matchOnDescription ?? true,
    matchOnDetail: opts.matchOnDetail ?? true,
    ignoreFocusOut: opts.ignoreFocusOut ?? false,
  });

  if (!result) {
    return undefined;
  }
  return result as IQuickPickItemWithData<T>[];
}

/**
 * Creates an InputBox with validation.
 */
export async function showInputBox(options: IInputBoxOptions): Promise<string | undefined> {
  return vscode.window.showInputBox({
    prompt: options.prompt,
    placeHolder: options.placeholder,
    title: options.title,
    value: options.value,
    valueSelection: options.valueSelection,
    password: options.password ?? false,
    ignoreFocusOut: options.ignoreFocusOut ?? false,
    validateInput: options.validateInput,
  });
}

/**
 * Shows a confirmation dialog.
 */
export async function showConfirmation(options: IConfirmOptions): Promise<boolean> {
  const confirmLabel = options.confirmLabel ?? 'Yes';
  const cancelLabel = options.cancelLabel ?? 'No';

  if (options.modal) {
    const result = await vscode.window.showWarningMessage(
      options.message,
      { modal: true, detail: options.detail },
      confirmLabel
    );
    return result === confirmLabel;
  }

  const result = await vscode.window.showWarningMessage(
    options.message,
    confirmLabel,
    cancelLabel
  );
  return result === confirmLabel;
}

/**
 * Shows an information message with options.
 */
export async function showInfo(
  message: string,
  ...options: string[]
): Promise<string | undefined> {
  return vscode.window.showInformationMessage(message, ...options);
}

/**
 * Shows a warning message with options.
 */
export async function showWarning(
  message: string,
  ...options: string[]
): Promise<string | undefined> {
  return vscode.window.showWarningMessage(message, ...options);
}

/**
 * Shows an error message with options.
 */
export async function showError(
  message: string,
  ...options: string[]
): Promise<string | undefined> {
  return vscode.window.showErrorMessage(message, ...options);
}

/**
 * Helper to create QuickPick items from an array.
 */
export function createQuickPickItems<T>(
  items: T[],
  labelFn: (item: T) => string,
  descriptionFn?: (item: T) => string,
  detailFn?: (item: T) => string
): IQuickPickItemWithData<T>[] {
  return items.map(item => ({
    label: labelFn(item),
    description: descriptionFn?.(item),
    detail: detailFn?.(item),
    data: item,
  }));
}

/**
 * Helper to create QuickPick items from a record.
 */
export function createQuickPickItemsFromRecord<T>(
  record: Record<string, T>,
  labelFn: (key: string, value: T) => string,
  descriptionFn?: (key: string, value: T) => string,
  detailFn?: (key: string, value: T) => string
): IQuickPickItemWithData<T>[] {
  return Object.entries(record).map(([key, value]) => ({
    label: labelFn(key, value),
    description: descriptionFn?.(key, value),
    detail: detailFn?.(key, value),
    data: value,
  }));
}

/**
 * Validators for common input patterns.
 */
export const InputValidators = {
  /**
   * Validates that input is not empty.
   */
  required: (message: string = 'This field is required') => {
    return (value: string): string | undefined => {
      return value.trim().length === 0 ? message : undefined;
    };
  },

  /**
   * Validates minimum length.
   */
  minLength: (min: number, message?: string) => {
    return (value: string): string | undefined => {
      return value.length < min
        ? message ?? `Must be at least ${min} characters`
        : undefined;
    };
  },

  /**
   * Validates maximum length.
   */
  maxLength: (max: number, message?: string) => {
    return (value: string): string | undefined => {
      return value.length > max
        ? message ?? `Must be at most ${max} characters`
        : undefined;
    };
  },

  /**
   * Validates against a regex pattern.
   */
  pattern: (regex: RegExp, message: string) => {
    return (value: string): string | undefined => {
      return regex.test(value) ? undefined : message;
    };
  },

  /**
   * Validates as a valid identifier (alphanumeric with underscores/hyphens).
   */
  identifier: (message: string = 'Only letters, numbers, hyphens, and underscores allowed') => {
    return InputValidators.pattern(/^[a-zA-Z0-9_-]+$/, message);
  },

  /**
   * Validates as a valid file name.
   */
  fileName: (message: string = 'Invalid file name') => {
    return InputValidators.pattern(/^[^<>:"/\\|?*]+$/, message);
  },

  /**
   * Combines multiple validators.
   */
  combine: (...validators: Array<(value: string) => string | undefined>) => {
    return (value: string): string | undefined => {
      for (const validator of validators) {
        const error = validator(value);
        if (error) {
          return error;
        }
      }
      return undefined;
    };
  },
};

/**
 * Shows a step-by-step wizard with multiple inputs.
 */
export async function showWizard<T extends Record<string, string>>(
  steps: Array<{
    key: keyof T;
    options: IInputBoxOptions;
  }>
): Promise<T | undefined> {
  const result: Partial<T> = {};

  for (const step of steps) {
    const value = await showInputBox(step.options);
    if (value === undefined) {
      return undefined; // User cancelled
    }
    result[step.key] = value as T[keyof T];
  }

  return result as T;
}
