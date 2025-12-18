import { expect } from 'chai';
import {
  createQuickPickItems,
  createQuickPickItemsFromRecord,
  InputValidators,
} from '../../../src/utils/UIHelpers';

describe('UIHelpers', () => {
  describe('createQuickPickItems', () => {
    it('should create items from array with label function', () => {
      const items = ['apple', 'banana', 'cherry'];
      const result = createQuickPickItems(items, item => item.toUpperCase());

      expect(result).to.have.length(3);
      expect(result[0].label).to.equal('APPLE');
      expect(result[0].data).to.equal('apple');
      expect(result[1].label).to.equal('BANANA');
      expect(result[2].label).to.equal('CHERRY');
    });

    it('should create items with description function', () => {
      const items = [
        { name: 'Apple', color: 'red' },
        { name: 'Banana', color: 'yellow' },
      ];
      const result = createQuickPickItems(
        items,
        item => item.name,
        item => item.color
      );

      expect(result[0].label).to.equal('Apple');
      expect(result[0].description).to.equal('red');
      expect(result[1].label).to.equal('Banana');
      expect(result[1].description).to.equal('yellow');
    });

    it('should create items with detail function', () => {
      const items = [{ name: 'Test', info: 'Some detail info' }];
      const result = createQuickPickItems(
        items,
        item => item.name,
        undefined,
        item => item.info
      );

      expect(result[0].label).to.equal('Test');
      expect(result[0].description).to.be.undefined;
      expect(result[0].detail).to.equal('Some detail info');
    });
  });

  describe('createQuickPickItemsFromRecord', () => {
    it('should create items from record', () => {
      const record = {
        option1: { value: 1 },
        option2: { value: 2 },
      };
      const result = createQuickPickItemsFromRecord(
        record,
        (key, _value) => key,
        (_key, value) => `Value: ${value.value}`
      );

      expect(result).to.have.length(2);
      expect(result.some(item => item.label === 'option1')).to.be.true;
      expect(result.some(item => item.label === 'option2')).to.be.true;
    });
  });

  describe('InputValidators', () => {
    describe('required', () => {
      it('should return error for empty string', () => {
        const validator = InputValidators.required();
        expect(validator('')).to.equal('This field is required');
        expect(validator('   ')).to.equal('This field is required');
      });

      it('should return undefined for non-empty string', () => {
        const validator = InputValidators.required();
        expect(validator('value')).to.be.undefined;
        expect(validator('  value  ')).to.be.undefined;
      });

      it('should use custom message', () => {
        const validator = InputValidators.required('Custom error');
        expect(validator('')).to.equal('Custom error');
      });
    });

    describe('minLength', () => {
      it('should return error for short strings', () => {
        const validator = InputValidators.minLength(5);
        expect(validator('ab')).to.equal('Must be at least 5 characters');
        expect(validator('')).to.equal('Must be at least 5 characters');
      });

      it('should return undefined for valid length', () => {
        const validator = InputValidators.minLength(5);
        expect(validator('abcde')).to.be.undefined;
        expect(validator('longer')).to.be.undefined;
      });

      it('should use custom message', () => {
        const validator = InputValidators.minLength(3, 'Too short');
        expect(validator('ab')).to.equal('Too short');
      });
    });

    describe('maxLength', () => {
      it('should return error for long strings', () => {
        const validator = InputValidators.maxLength(5);
        expect(validator('abcdef')).to.equal('Must be at most 5 characters');
      });

      it('should return undefined for valid length', () => {
        const validator = InputValidators.maxLength(5);
        expect(validator('abcde')).to.be.undefined;
        expect(validator('abc')).to.be.undefined;
      });
    });

    describe('pattern', () => {
      it('should return error for non-matching pattern', () => {
        const validator = InputValidators.pattern(/^\d+$/, 'Must be numeric');
        expect(validator('abc')).to.equal('Must be numeric');
        expect(validator('12a')).to.equal('Must be numeric');
      });

      it('should return undefined for matching pattern', () => {
        const validator = InputValidators.pattern(/^\d+$/, 'Must be numeric');
        expect(validator('123')).to.be.undefined;
      });
    });

    describe('identifier', () => {
      it('should accept valid identifiers', () => {
        const validator = InputValidators.identifier();
        expect(validator('my-project')).to.be.undefined;
        expect(validator('my_project')).to.be.undefined;
        expect(validator('MyProject123')).to.be.undefined;
      });

      it('should reject invalid identifiers', () => {
        const validator = InputValidators.identifier();
        expect(validator('my project')).to.not.be.undefined;
        expect(validator('my.project')).to.not.be.undefined;
        expect(validator('my@project')).to.not.be.undefined;
      });
    });

    describe('fileName', () => {
      it('should accept valid file names', () => {
        const validator = InputValidators.fileName();
        expect(validator('file.txt')).to.be.undefined;
        expect(validator('my-file_v2.md')).to.be.undefined;
      });

      it('should reject invalid file names', () => {
        const validator = InputValidators.fileName();
        expect(validator('file<name')).to.not.be.undefined;
        expect(validator('file:name')).to.not.be.undefined;
        expect(validator('file?name')).to.not.be.undefined;
        expect(validator('file*name')).to.not.be.undefined;
      });
    });

    describe('combine', () => {
      it('should run all validators and return first error', () => {
        const validator = InputValidators.combine(
          InputValidators.required(),
          InputValidators.minLength(3),
          InputValidators.identifier()
        );

        expect(validator('')).to.equal('This field is required');
        expect(validator('ab')).to.equal('Must be at least 3 characters');
        expect(validator('my project')).to.include('Only letters');
      });

      it('should return undefined if all validators pass', () => {
        const validator = InputValidators.combine(
          InputValidators.required(),
          InputValidators.minLength(3),
          InputValidators.identifier()
        );

        expect(validator('my-project')).to.be.undefined;
      });
    });
  });
});
