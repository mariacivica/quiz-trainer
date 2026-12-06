// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { h, render } from '../src/dom.js';

describe('h()', () => {
  it('inserts text as text, never as HTML', () => {
    const el = h('div', {}, '<img src=x onerror="alert(1)">');
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toBe('<img src=x onerror="alert(1)">');
  });

  it('applies class, dataset and attributes, skipping empty values', () => {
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

  it('accepts nested children and arrays and drops false/null', () => {
    const el = h('ul', {}, [h('li', {}, 'a'), false, null, h('li', {}, 2)]);
    expect([...el.children].map(li => li.textContent)).toEqual(['a', '2']);
  });
});

describe('render()', () => {
  it('replaces the previous content', () => {
    document.body.innerHTML = '<div id="box"><p>viejo</p></div>';
    render('box', h('span', {}, 'nuevo'));
    expect(document.getElementById('box').innerHTML).toBe('<span>nuevo</span>');
  });
});
