import { describe, it, expect } from 'vitest';
import core from '../core.js';

const { mergeProgress } = core;

describe('mergeProgress', () => {
  it('añade preguntas que solo están en el progreso importado', () => {
    const merged = mergeProgress({}, { q1: { ok: 1, err: 0, last: 'ok', ts: 10 } });
    expect(merged.q1).toMatchObject({ ok: 1, last: 'ok' });
  });

  it('conserva el máximo de aciertos y fallos de ambos lados', () => {
    const merged = mergeProgress(
      { q1: { ok: 5, err: 1, last: 'ok', ts: 100 } },
      { q1: { ok: 2, err: 3, last: 'err', ts: 50 } }
    );
    expect(merged.q1).toMatchObject({ ok: 5, err: 3 });
  });

  it('el último resultado y la racha vienen del registro más reciente', () => {
    const merged = mergeProgress(
      { q1: { ok: 1, err: 0, last: 'ok', streak: 1, ts: 100 } },
      { q1: { ok: 1, err: 1, last: 'err', streak: 0, ts: 200 } }
    );
    expect(merged.q1).toMatchObject({ last: 'err', streak: 0, ts: 200 });
  });

  it('mantiene marcadas y avisos aunque solo estén en un lado', () => {
    const merged = mergeProgress(
      { q1: { ok: 0, err: 0, last: null, flagged: true, ts: 1 } },
      { q1: { ok: 0, err: 0, last: null, flagged: false, reported: 'Errata', ts: 2 } }
    );
    expect(merged.q1).toMatchObject({ flagged: true, reported: 'Errata' });
  });

  it('ignora entradas no válidas y no modifica el progreso actual', () => {
    const current = { q1: { ok: 1, err: 0, last: 'ok', ts: 1 } };
    const merged = mergeProgress(current, { q2: null, q3: 'texto' });
    expect(Object.keys(merged)).toEqual(['q1']);
    expect(merged).not.toBe(current);
  });
});
