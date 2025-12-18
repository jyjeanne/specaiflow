/**
 * Base interface for all services in the SpecAiFlow extension.
 * Services should implement this interface to ensure proper lifecycle management.
 */
export interface IService {
  /**
   * Optional disposal method for cleanup.
   * Called when the service is unregistered or the extension is deactivated.
   */
  dispose?(): void;
}

/**
 * Interface for services that require synchronous initialization.
 */
export interface IInitializableService extends IService {
  /**
   * Initializes the service.
   * Called after all services are registered but before they are used.
   */
  initialize(): void;
}

/**
 * Interface for services that require asynchronous initialization.
 */
export interface IAsyncInitializableService extends IService {
  /**
   * Asynchronously initializes the service.
   * Called after all services are registered but before they are used.
   */
  initializeAsync(): Promise<void>;
}

/**
 * Type guard to check if a service implements IInitializableService.
 */
export function isInitializable(service: IService): service is IInitializableService {
  return 'initialize' in service && typeof (service as IInitializableService).initialize === 'function';
}

/**
 * Type guard to check if a service implements IAsyncInitializableService.
 */
export function isAsyncInitializable(service: IService): service is IAsyncInitializableService {
  return 'initializeAsync' in service && typeof (service as IAsyncInitializableService).initializeAsync === 'function';
}
