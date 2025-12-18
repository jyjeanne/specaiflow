import { IService, IInitializableService, IAsyncInitializableService } from './IService';

/**
 * Service registration options.
 */
export interface IServiceRegistration<T extends IService = IService> {
  instance: T;
  singleton: boolean;
  initialized: boolean;
}

/**
 * Service container for dependency injection.
 * Manages the lifecycle and retrieval of services throughout the extension.
 * Supports synchronous and asynchronous service initialization.
 */
export class ServiceContainer {
  private services: Map<string, IServiceRegistration> = new Map();
  private initializationOrder: string[] = [];

  /**
   * Registers a service with the container.
   * @param name - Unique identifier for the service
   * @param service - Service instance to register
   * @param options - Registration options
   */
  register<T extends IService>(
    name: string,
    service: T,
    options: { singleton?: boolean } = {}
  ): void {
    if (this.services.has(name)) {
      throw new Error(`Service '${name}' is already registered`);
    }

    this.services.set(name, {
      instance: service,
      singleton: options.singleton ?? true,
      initialized: false,
    });

    this.initializationOrder.push(name);
  }

  /**
   * Initializes all registered services that implement IInitializableService.
   * Services are initialized in registration order.
   */
  async initializeAll(): Promise<void> {
    for (const name of this.initializationOrder) {
      await this.initializeService(name);
    }
  }

  /**
   * Initializes a specific service.
   */
  private async initializeService(name: string): Promise<void> {
    const registration = this.services.get(name);
    if (!registration || registration.initialized) {
      return;
    }

    const service = registration.instance;

    // Check for async initialization
    if (this.isAsyncInitializable(service)) {
      await service.initializeAsync();
    }
    // Check for sync initialization
    else if (this.isInitializable(service)) {
      service.initialize();
    }

    registration.initialized = true;
  }

  /**
   * Retrieves a service from the container.
   * @param name - Name of the service to retrieve
   * @returns The requested service instance
   * @throws Error if service is not registered
   */
  get<T extends IService>(name: string): T {
    const registration = this.services.get(name);
    if (!registration) {
      throw new Error(`Service '${name}' is not registered`);
    }
    return registration.instance as T;
  }

  /**
   * Tries to retrieve a service, returns undefined if not found.
   */
  tryGet<T extends IService>(name: string): T | undefined {
    const registration = this.services.get(name);
    return registration?.instance as T | undefined;
  }

  /**
   * Checks if a service is registered.
   * @param name - Name of the service to check
   */
  has(name: string): boolean {
    return this.services.has(name);
  }

  /**
   * Checks if a service is initialized.
   */
  isInitialized(name: string): boolean {
    return this.services.get(name)?.initialized ?? false;
  }

  /**
   * Unregisters a service from the container.
   * @param name - Name of the service to unregister
   */
  unregister(name: string): void {
    const registration = this.services.get(name);
    if (registration) {
      registration.instance.dispose?.();
      this.services.delete(name);
      this.initializationOrder = this.initializationOrder.filter(n => n !== name);
    }
  }

  /**
   * Gets all registered service names.
   */
  getServiceNames(): string[] {
    return Array.from(this.services.keys());
  }

  /**
   * Disposes all services and clears the container.
   * Services are disposed in reverse registration order.
   */
  dispose(): void {
    // Dispose in reverse order
    const reverseOrder = [...this.initializationOrder].reverse();

    // Try to get logging service for error reporting (it's disposed last)
    const loggingRegistration = this.services.get('logging');
    const loggingService = loggingRegistration?.instance as
      | (IService & { error?: (msg: string) => void })
      | undefined;

    for (const name of reverseOrder) {
      const registration = this.services.get(name);
      if (registration) {
        try {
          registration.instance.dispose?.();
        } catch (error) {
          const errorMsg = `Error disposing service '${name}': ${String(error)}`;
          if (loggingService?.error && name !== 'logging') {
            loggingService.error(errorMsg);
          }
        }
      }
    }

    this.services.clear();
    this.initializationOrder = [];
  }

  /**
   * Type guard for IInitializableService.
   */
  private isInitializable(service: IService): service is IInitializableService {
    return 'initialize' in service && typeof (service as IInitializableService).initialize === 'function';
  }

  /**
   * Type guard for IAsyncInitializableService.
   */
  private isAsyncInitializable(service: IService): service is IAsyncInitializableService {
    return 'initializeAsync' in service && typeof (service as IAsyncInitializableService).initializeAsync === 'function';
  }
}
