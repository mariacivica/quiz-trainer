import { describe, it, expect } from 'vitest';
import core from '../core.js';

const { validateBank, unitsOf, shortUnit } = core;

const question = (extra = {}) => ({ stem: '¿Pregunta?', options: ['a', 'b', 'c'], correct: 1, ...extra });
const bankWith = (...questions) => [{ name: 'Asignatura', questions }];

describe('validateBank', () => {
  it('acepta un banco mínimo y rellena los campos opcionales', () => {
    const [subj] = validateBank(bankWith(question()));
    expect(subj.id).toBe('subj_1');
    expect(subj.questions[0]).toMatchObject({ id: 'subj_1_q1', unit: 'General', category: 'General', explanation: '' });
  });

  it.each([
    ['no es una lista', {}, /lista de asignaturas/],
    ['lista vacía', [], /lista de asignaturas/],
    ['asignatura sin preguntas', [{ name: 'X', questions: [] }], /no vacía/],
    ['sin enunciado', bankWith(question({ stem: '  ' })), /enunciado/],
    ['una sola opción', bankWith(question({ options: ['a'], correct: 0 })), /entre 2 y 6/],
    ['siete opciones', bankWith(question({ options: ['1', '2', '3', '4', '5', '6', '7'] })), /entre 2 y 6/],
    ['correct fuera de rango', bankWith(question({ correct: 3 })), /"correct"/],
    ['correct no entero', bankWith(question({ correct: '1' })), /"correct"/],
    ['id con caracteres peligrosos', bankWith(question({ id: "x' onclick='alert(1)" })), /id solo puede/],
    ['ids repetidos', bankWith(question({ id: 'a' }), question({ id: 'a' })), /repetido/]
  ])('rechaza: %s', (_label, bank, message) => {
    expect(() => validateBank(bank)).toThrow(message);
  });

  it('indica la asignatura y el número de pregunta en el error', () => {
    expect(() => validateBank(bankWith(question(), question({ correct: 9 })))).toThrow('Asignatura, pregunta 2');
  });
});

describe('unitsOf', () => {
  it('devuelve las unidades sin repetir y en orden natural', () => {
    const subj = { questions: [{ unit: 'Unidad 10' }, { unit: 'Unidad 2' }, { unit: 'Unidad 2' }, { unit: 'Unidad 1' }] };
    expect(unitsOf(subj)).toEqual(['Unidad 1', 'Unidad 2', 'Unidad 10']);
  });

  it('abrevia "Unidad N" como "UN" y deja el resto igual', () => {
    expect(shortUnit('Unidad 3')).toBe('U3');
    expect(shortUnit('Tema 3')).toBe('Tema 3');
  });
});
