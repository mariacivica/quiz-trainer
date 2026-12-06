// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { h, render } from '../src/dom.js';

describe('h()', () => {
  it('inserta el texto como texto, nunca como HTML', () => {
    const el = h('div', {}, '<img src=x onerror="alert(1)">');
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toBe('<img src=x onerror="alert(1)">');
  });

  it('aplica clase, dataset, atributos y omite valores vacíos', () => {
    const el = h(
      'button',
      { class: 'btn', dataset: { action: 'go-home' }, disabled: true, title: null, 'aria-label': 'Inicio' },
      'Ir'
    );
    expect(el.className).toBe('btn');
    expect(el.dataset.action).toBe('go-home');
    expect(el.hasAttribute('disabled')).toBe(true);
    expect(el.hasAttribute('title')).toBe(false);
    expect(el.getAttribute('aria-label')).toBe('Inicio');
  });

  it('acepta hijos anidados, arrays y descarta false/null', () => {
    const el = h('ul', {}, [h('li', {}, 'a'), false, null, h('li', {}, 2)]);
    expect([...el.children].map(li => li.textContent)).toEqual(['a', '2']);
  });
});

describe('render()', () => {
  it('sustituye el contenido anterior', () => {
    document.body.innerHTML = '<div id="box"><p>viejo</p></div>';
    render('box', h('span', {}, 'nuevo'));
    expect(document.getElementById('box').innerHTML).toBe('<span>nuevo</span>');
  });
});
