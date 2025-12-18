import { expect } from 'chai';
import {
  ErrorHandler,
  ErrorCode,
  SpecAiFlowError,
  ok,
  err,
} from '../../../src/utils/ErrorHandler';

describe('ErrorHandler', () => {
  describe('SpecAiFlowError', () => {
    it('should create error with message and code', () => {
      const error = new SpecAiFlowError('Test error', ErrorCode.InvalidArgument);

      expect(error.message).to.equal('Test error');
      expect(error.code).to.equal(ErrorCode.InvalidArgument);
      expect(error.name).to.equal('SpecAiFlowError');
    });

    it('should create error with details', () => {
      const details = { key: 'value' };
      const error = new SpecAiFlowError('Test error', ErrorCode.Unknown, details);

      expect(error.details).to.deep.equal(details);
    });

    it('should have a timestamp', () => {
      const before = new Date();
      const error = new SpecAiFlowError('Test error');
      const after = new Date();

      expect(error.timestamp.getTime()).to.be.at.least(before.getTime());
      expect(error.timestamp.getTime()).to.be.at.most(after.getTime());
    });

    it('should generate user-friendly message', () => {
      const error = new SpecAiFlowError('Test error', ErrorCode.FileNotFound);

      const userMessage = error.toUserMessage();
      expect(userMessage).to.include('Test error');
      expect(userMessage).to.include(String(ErrorCode.FileNotFound));
    });

    it('should generate loggable format', () => {
      const error = new SpecAiFlowError('Test error', ErrorCode.Unknown, { key: 'value' });

      const logFormat = error.toLogFormat();
      const parsed = JSON.parse(logFormat);

      expect(parsed.name).to.equal('SpecAiFlowError');
      expect(parsed.message).to.equal('Test error');
      expect(parsed.code).to.equal(ErrorCode.Unknown);
      expect(parsed.details).to.deep.equal({ key: 'value' });
      expect(parsed.timestamp).to.be.a('string');
    });
  });

  describe('ErrorCode', () => {
    it('should have general error codes in 1xxx range', () => {
      expect(ErrorCode.Unknown).to.be.within(1000, 1999);
      expect(ErrorCode.InvalidArgument).to.be.within(1000, 1999);
    });

    it('should have workspace error codes in 2xxx range', () => {
      expect(ErrorCode.NoWorkspace).to.be.within(2000, 2999);
      expect(ErrorCode.WorkspaceNotInitialized).to.be.within(2000, 2999);
    });

    it('should have file system error codes in 3xxx range', () => {
      expect(ErrorCode.FileNotFound).to.be.within(3000, 3999);
      expect(ErrorCode.FileAlreadyExists).to.be.within(3000, 3999);
    });

    it('should have configuration error codes in 4xxx range', () => {
      expect(ErrorCode.ConfigNotFound).to.be.within(4000, 4999);
      expect(ErrorCode.InvalidConfig).to.be.within(4000, 4999);
    });

    it('should have git error codes in 5xxx range', () => {
      expect(ErrorCode.GitNotInstalled).to.be.within(5000, 5999);
      expect(ErrorCode.GitBranchExists).to.be.within(5000, 5999);
    });
  });

  describe('Result type', () => {
    describe('ok', () => {
      it('should create successful result', () => {
        const result = ok('value');

        expect(result.success).to.be.true;
        if (result.success) {
          expect(result.value).to.equal('value');
        }
      });

      it('should work with different types', () => {
        const stringResult = ok('string');
        const numberResult = ok(42);
        const objectResult = ok({ key: 'value' });

        expect(stringResult.success).to.be.true;
        expect(numberResult.success).to.be.true;
        expect(objectResult.success).to.be.true;
      });
    });

    describe('err', () => {
      it('should create failed result', () => {
        const error = new SpecAiFlowError('Test error');
        const result = err(error);

        expect(result.success).to.be.false;
        if (!result.success) {
          expect(result.error).to.equal(error);
        }
      });
    });
  });

  describe('ErrorHandler.normalize', () => {
    it('should return SpecAiFlowError as-is', () => {
      const original = new SpecAiFlowError('Test error', ErrorCode.InvalidArgument);
      const normalized = ErrorHandler.normalize(original);

      expect(normalized).to.equal(original);
    });

    it('should convert Error to SpecAiFlowError', () => {
      const original = new Error('Standard error');
      const normalized = ErrorHandler.normalize(original);

      expect(normalized).to.be.instanceOf(SpecAiFlowError);
      expect(normalized.message).to.equal('Standard error');
      expect(normalized.code).to.equal(ErrorCode.Unknown);
    });

    it('should convert string to SpecAiFlowError', () => {
      const normalized = ErrorHandler.normalize('String error');

      expect(normalized).to.be.instanceOf(SpecAiFlowError);
      expect(normalized.message).to.equal('String error');
    });

    it('should convert unknown types to SpecAiFlowError', () => {
      const normalized = ErrorHandler.normalize(42);

      expect(normalized).to.be.instanceOf(SpecAiFlowError);
      expect(normalized.message).to.equal('An unknown error occurred');
    });
  });

  describe('ErrorHandler.create', () => {
    it('should create SpecAiFlowError with parameters', () => {
      const error = ErrorHandler.create(
        'Created error',
        ErrorCode.FileNotFound,
        { path: '/test' }
      );

      expect(error).to.be.instanceOf(SpecAiFlowError);
      expect(error.message).to.equal('Created error');
      expect(error.code).to.equal(ErrorCode.FileNotFound);
      expect(error.details).to.deep.equal({ path: '/test' });
    });
  });

  describe('ErrorHandler.wrap', () => {
    it('should return ok result on success', () => {
      const result = ErrorHandler.wrap(() => 'value');

      expect(result.success).to.be.true;
      if (result.success) {
        expect(result.value).to.equal('value');
      }
    });

    it('should return err result on failure', () => {
      const result = ErrorHandler.wrap(() => {
        throw new Error('Test error');
      });

      expect(result.success).to.be.false;
      if (!result.success) {
        expect(result.error.message).to.equal('Test error');
      }
    });
  });

  describe('ErrorHandler.wrapAsync', () => {
    it('should return ok result on async success', async () => {
      const result = await ErrorHandler.wrapAsync(async () => 'async value');

      expect(result.success).to.be.true;
      if (result.success) {
        expect(result.value).to.equal('async value');
      }
    });

    it('should return err result on async failure', async () => {
      const result = await ErrorHandler.wrapAsync(async () => {
        throw new Error('Async error');
      });

      expect(result.success).to.be.false;
      if (!result.success) {
        expect(result.error.message).to.equal('Async error');
      }
    });
  });

  describe('ErrorHandler.assert', () => {
    it('should not throw when condition is true', () => {
      expect(() => ErrorHandler.assert(true, 'Should not throw')).to.not.throw();
    });

    it('should throw SpecAiFlowError when condition is false', () => {
      expect(() => ErrorHandler.assert(false, 'Condition failed')).to.throw(
        SpecAiFlowError,
        'Condition failed'
      );
    });

    it('should use provided error code', () => {
      try {
        ErrorHandler.assert(false, 'Test', ErrorCode.FileNotFound);
      } catch (error) {
        expect((error as SpecAiFlowError).code).to.equal(ErrorCode.FileNotFound);
      }
    });
  });

  describe('ErrorHandler.assertDefined', () => {
    it('should not throw for defined values', () => {
      expect(() => ErrorHandler.assertDefined('value', 'Error')).to.not.throw();
      expect(() => ErrorHandler.assertDefined(0, 'Error')).to.not.throw();
      expect(() => ErrorHandler.assertDefined(false, 'Error')).to.not.throw();
      expect(() => ErrorHandler.assertDefined('', 'Error')).to.not.throw();
    });

    it('should throw for null', () => {
      expect(() => ErrorHandler.assertDefined(null, 'Value is null')).to.throw(
        SpecAiFlowError,
        'Value is null'
      );
    });

    it('should throw for undefined', () => {
      expect(() => ErrorHandler.assertDefined(undefined, 'Value is undefined')).to.throw(
        SpecAiFlowError,
        'Value is undefined'
      );
    });
  });
});
