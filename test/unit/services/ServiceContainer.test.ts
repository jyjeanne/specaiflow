import { expect } from 'chai';
import { ServiceContainer } from '../../../src/services/ServiceContainer';
import { IService, IInitializableService, IAsyncInitializableService } from '../../../src/services/IService';

describe('ServiceContainer', () => {
  let container: ServiceContainer;

  beforeEach(() => {
    container = new ServiceContainer();
  });

  afterEach(() => {
    container.dispose();
  });

  describe('register', () => {
    it('should register a service', () => {
      const mockService: IService = {};
      container.register('test', mockService);
      expect(container.has('test')).to.be.true;
    });

    it('should register a service with options', () => {
      const mockService: IService = {};
      container.register('test', mockService, { singleton: true });
      expect(container.has('test')).to.be.true;
    });

    it('should throw when registering duplicate service', () => {
      const mockService: IService = {};
      container.register('test', mockService);
      expect(() => container.register('test', mockService)).to.throw(
        "Service 'test' is already registered"
      );
    });

    it('should track initialization order', () => {
      container.register('service1', {});
      container.register('service2', {});
      container.register('service3', {});

      const names = container.getServiceNames();
      expect(names).to.have.ordered.members(['service1', 'service2', 'service3']);
    });
  });

  describe('get', () => {
    it('should retrieve a registered service', () => {
      const mockService: IService = { dispose: () => {} };
      container.register('test', mockService);
      const retrieved = container.get<IService>('test');
      expect(retrieved).to.equal(mockService);
    });

    it('should throw when getting unregistered service', () => {
      expect(() => container.get('nonexistent')).to.throw(
        "Service 'nonexistent' is not registered"
      );
    });
  });

  describe('tryGet', () => {
    it('should return service if registered', () => {
      const mockService: IService = {};
      container.register('test', mockService);
      const retrieved = container.tryGet<IService>('test');
      expect(retrieved).to.equal(mockService);
    });

    it('should return undefined if not registered', () => {
      const retrieved = container.tryGet<IService>('nonexistent');
      expect(retrieved).to.be.undefined;
    });
  });

  describe('has', () => {
    it('should return true for registered service', () => {
      container.register('test', {});
      expect(container.has('test')).to.be.true;
    });

    it('should return false for unregistered service', () => {
      expect(container.has('nonexistent')).to.be.false;
    });
  });

  describe('isInitialized', () => {
    it('should return false before initialization', () => {
      container.register('test', {});
      expect(container.isInitialized('test')).to.be.false;
    });

    it('should return false for unregistered service', () => {
      expect(container.isInitialized('nonexistent')).to.be.false;
    });
  });

  describe('initializeAll', () => {
    it('should initialize synchronous services', async () => {
      let initialized = false;
      const mockService: IInitializableService = {
        initialize: () => {
          initialized = true;
        },
      };

      container.register('test', mockService);
      await container.initializeAll();

      expect(initialized).to.be.true;
      expect(container.isInitialized('test')).to.be.true;
    });

    it('should initialize asynchronous services', async () => {
      let initialized = false;
      const mockService: IAsyncInitializableService = {
        initializeAsync: async () => {
          await new Promise(resolve => setTimeout(resolve, 10));
          initialized = true;
        },
      };

      container.register('test', mockService);
      await container.initializeAll();

      expect(initialized).to.be.true;
      expect(container.isInitialized('test')).to.be.true;
    });

    it('should initialize services in registration order', async () => {
      const order: string[] = [];

      container.register('service1', {
        initialize: () => {
          order.push('service1');
        },
      } as IInitializableService);

      container.register('service2', {
        initialize: () => {
          order.push('service2');
        },
      } as IInitializableService);

      container.register('service3', {
        initialize: () => {
          order.push('service3');
        },
      } as IInitializableService);

      await container.initializeAll();

      expect(order).to.have.ordered.members(['service1', 'service2', 'service3']);
    });

    it('should not reinitialize already initialized services', async () => {
      let initCount = 0;
      const mockService: IInitializableService = {
        initialize: () => {
          initCount++;
        },
      };

      container.register('test', mockService);
      await container.initializeAll();
      await container.initializeAll();

      expect(initCount).to.equal(1);
    });
  });

  describe('unregister', () => {
    it('should unregister a service', () => {
      container.register('test', {});
      container.unregister('test');
      expect(container.has('test')).to.be.false;
    });

    it('should call dispose on service when unregistering', () => {
      let disposed = false;
      const mockService: IService = {
        dispose: () => {
          disposed = true;
        },
      };
      container.register('test', mockService);
      container.unregister('test');
      expect(disposed).to.be.true;
    });

    it('should handle unregistering non-existent service gracefully', () => {
      expect(() => container.unregister('nonexistent')).to.not.throw();
    });
  });

  describe('getServiceNames', () => {
    it('should return all registered service names', () => {
      container.register('service1', {});
      container.register('service2', {});

      const names = container.getServiceNames();
      expect(names).to.include('service1');
      expect(names).to.include('service2');
    });

    it('should return empty array when no services registered', () => {
      const names = container.getServiceNames();
      expect(names).to.be.an('array').that.is.empty;
    });
  });

  describe('dispose', () => {
    it('should dispose all services', () => {
      let disposed1 = false;
      let disposed2 = false;

      container.register('service1', {
        dispose: () => {
          disposed1 = true;
        },
      });
      container.register('service2', {
        dispose: () => {
          disposed2 = true;
        },
      });

      container.dispose();

      expect(disposed1).to.be.true;
      expect(disposed2).to.be.true;
    });

    it('should dispose services in reverse registration order', () => {
      const order: string[] = [];

      container.register('service1', {
        dispose: () => {
          order.push('service1');
        },
      });
      container.register('service2', {
        dispose: () => {
          order.push('service2');
        },
      });
      container.register('service3', {
        dispose: () => {
          order.push('service3');
        },
      });

      container.dispose();

      expect(order).to.have.ordered.members(['service3', 'service2', 'service1']);
    });

    it('should clear all services after disposal', () => {
      container.register('test', {});
      container.dispose();
      expect(container.has('test')).to.be.false;
    });

    it('should handle disposal errors gracefully', () => {
      container.register('errorService', {
        dispose: () => {
          throw new Error('Disposal error');
        },
      });
      container.register('normalService', {});

      expect(() => container.dispose()).to.not.throw();
    });
  });
});
