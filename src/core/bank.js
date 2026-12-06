// Validación y utilidades del banco de preguntas (sin DOM).

export const MAX_OPTIONS = 6;
export const SAFE_ID = /^[\w.-]+$/;

/**
 * Valida y normaliza un banco importado. Lanza un Error con un mensaje para el usuario si no es válido.
 * Rellena los campos opcionales (ids, unit, category, explanation, reference).
 */
export function validateBank(bank) {
  if (!Array.isArray(bank) || bank.length === 0) throw new Error('El archivo debe contener una lista de asignaturas.');
  const ids = new Set();
  bank.forEach((s, si) => {
    if (!s || typeof s.name !== 'string' || !Array.isArray(s.questions) || s.questions.length === 0)
      throw new Error(`Asignatura ${si + 1}: necesita "name" y una lista "questions" no vacía.`);
    s.id = SAFE_ID.test(String(s.id || '')) ? String(s.id) : 'subj_' + (si + 1);
    s.questions.forEach((q, qi) => {
      const where = `${s.name}, pregunta ${qi + 1}`;
      if (!q || typeof q.stem !== 'string' || !q.stem.trim()) throw new Error(`${where}: falta el enunciado ("stem").`);
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > MAX_OPTIONS)
        throw new Error(`${where}: "options" debe tener entre 2 y ${MAX_OPTIONS} opciones.`);
      if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)
        throw new Error(`${where}: "correct" debe ser la posición (empezando en 0) de la opción correcta.`);
      q.id = q.id ? String(q.id) : `${s.id}_q${qi + 1}`;
      if (!SAFE_ID.test(q.id)) throw new Error(`${where}: el id solo puede tener letras, números, "_", "." o "-".`);
      if (ids.has(q.id)) throw new Error(`${where}: el id "${q.id}" está repetido.`);
      ids.add(q.id);
      q.unit = q.unit ? String(q.unit) : 'General';
      q.category = q.category ? String(q.category) : 'General';
      q.explanation = q.explanation || '';
      q.reference = q.reference || q.unit;
    });
  });
  return bank;
}

/** Unidades de una asignatura en orden natural ("Unidad 2" antes que "Unidad 10"). */
export function unitsOf(subj) {
  return [...new Set(subj.questions.map(q => q.unit))]
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
}

export function shortUnit(u) {
  return u.replace(/^Unidad\s*/i, 'U');
}
