// Question bank validation and helpers (no DOM).

export const MAX_OPTIONS = 6;
export const SAFE_ID = /^[\w.-]+$/;

/**
 * Error thrown when an imported bank is not valid. `code` identifies the problem and `params`
 * holds the details, so the UI can show the message in the user's language.
 */
export class BankValidationError extends Error {
  constructor(code, params = {}) {
    super(`${code} ${JSON.stringify(params)}`);
    this.name = 'BankValidationError';
    this.code = code;
    this.params = params;
  }
}

/**
 * Validates and normalises an imported bank. Throws a BankValidationError if it is not valid.
 * Fills in the optional fields (ids, unit, category, explanation, reference).
 */
export function validateBank(bank) {
  if (!Array.isArray(bank) || bank.length === 0) throw new BankValidationError('notAList');
  const ids = new Set();
  bank.forEach((s, si) => {
    if (!s || typeof s.name !== 'string' || !Array.isArray(s.questions) || s.questions.length === 0)
      throw new BankValidationError('badSubject', { subject: si + 1 });
    s.id = SAFE_ID.test(String(s.id || '')) ? String(s.id) : 'subj_' + (si + 1);
    s.questions.forEach((q, qi) => {
      const where = { subject: s.name, question: qi + 1 };
      if (!q || typeof q.stem !== 'string' || !q.stem.trim()) throw new BankValidationError('missingStem', where);
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > MAX_OPTIONS)
        throw new BankValidationError('badOptions', { ...where, max: MAX_OPTIONS });
      if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)
        throw new BankValidationError('badCorrect', where);
      q.id = q.id ? String(q.id) : `${s.id}_q${qi + 1}`;
      if (!SAFE_ID.test(q.id)) throw new BankValidationError('badId', where);
      if (ids.has(q.id)) throw new BankValidationError('duplicateId', { ...where, id: q.id });
      ids.add(q.id);
      q.unit = q.unit ? String(q.unit) : 'General';
      q.category = q.category ? String(q.category) : 'General';
      q.explanation = q.explanation || '';
      q.reference = q.reference || q.unit;
    });
  });
  return bank;
}

/** Units of a subject in natural order ("Unit 2" before "Unit 10"). */
export function unitsOf(subj) {
  return [...new Set(subj.questions.map(q => q.unit))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/** Short label for a unit: "Unidad 3" / "Unit 3" → "U3"; anything else is left as is. */
export function shortUnit(u) {
  return u.replace(/^(Unidad|Unit)\s*/i, 'U');
}
