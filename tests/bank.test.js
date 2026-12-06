import { describe, it, expect } from 'vitest';
import { BankValidationError, validateBank, unitsOf, shortUnit } from '../src/core/bank.js';

const question = (extra = {}) => ({ stem: 'Question?', options: ['a', 'b', 'c'], correct: 1, ...extra });
const bankWith = (...questions) => [{ name: 'Subject', questions }];

/** Runs validateBank and returns the BankValidationError it throws. */
function validationError(bank) {
  try {
    validateBank(bank);
  } catch (error) {
    expect(error).toBeInstanceOf(BankValidationError);
    return error;
  }
  throw new Error('validateBank did not throw');
}

describe('validateBank', () => {
  it('accepts a minimal bank and fills in the optional fields', () => {
    const [subj] = validateBank(bankWith(question()));
    expect(subj.id).toBe('subj_1');
    expect(subj.questions[0]).toMatchObject({ id: 'subj_1_q1', unit: 'General', category: 'General', explanation: '' });
  });

  it.each([
    ['not a list', {}, 'notAList'],
    ['empty list', [], 'notAList'],
    ['subject without questions', [{ name: 'X', questions: [] }], 'badSubject'],
    ['missing question text', bankWith(question({ stem: '  ' })), 'missingStem'],
    ['a single option', bankWith(question({ options: ['a'], correct: 0 })), 'badOptions'],
    ['seven options', bankWith(question({ options: ['1', '2', '3', '4', '5', '6', '7'] })), 'badOptions'],
    ['correct out of range', bankWith(question({ correct: 3 })), 'badCorrect'],
    ['correct is not an integer', bankWith(question({ correct: '1' })), 'badCorrect'],
    ['id with dangerous characters', bankWith(question({ id: "x' onclick='alert(1)" })), 'badId'],
    ['duplicated ids', bankWith(question({ id: 'a' }), question({ id: 'a' })), 'duplicateId']
  ])('rejects: %s', (_label, bank, code) => {
    expect(validationError(bank).code).toBe(code);
  });

  it('reports the subject and question number in the error', () => {
    const error = validationError(bankWith(question(), question({ correct: 9 })));
    expect(error.params).toMatchObject({ subject: 'Subject', question: 2 });
  });
});

describe('unitsOf', () => {
  it('returns unique units in natural order', () => {
    const subj = { questions: [{ unit: 'Unit 10' }, { unit: 'Unit 2' }, { unit: 'Unit 2' }, { unit: 'Unit 1' }] };
    expect(unitsOf(subj)).toEqual(['Unit 1', 'Unit 2', 'Unit 10']);
  });

  it('shortens "Unidad N"/"Unit N" to "UN" and leaves anything else as is', () => {
    expect(shortUnit('Unidad 3')).toBe('U3');
    expect(shortUnit('Unit 3')).toBe('U3');
    expect(shortUnit('Topic 3')).toBe('Topic 3');
  });
});
