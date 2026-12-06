// Utilidades para crear DOM de forma segura: el texto siempre entra como nodo de texto, nunca como HTML.

/**
 * Crea un elemento. Los hijos de tipo string se insertan como texto (a prueba de XSS).
 * attrs: class, dataset, style, aria-*, cualquier atributo; los valores null/false se omiten.
 *
 *   h('button', { class: 'btn', dataset: { action: 'go-home' } }, 'Inicio')
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'style') el.style.cssText = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(
    ...children
      .flat()
      .filter(c => c !== null && c !== undefined && c !== false)
      .map(c => (c instanceof Node ? c : String(c)))
  );
  return el;
}

/** Sustituye el contenido de un elemento por los nodos indicados. */
export function render(target, ...children) {
  const el = typeof target === 'string' ? document.getElementById(target) : target;
  el.replaceChildren(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

/** Crea un <svg> a partir de marcado de confianza definido en el propio código (iconos). */
export function trustedSvg(markup) {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup.trim();
  return tpl.content.firstElementChild;
}

export const $ = id => document.getElementById(id);

/** Marca un botón de selección (chip, tarjeta de modo) como activo o no, también para lectores de pantalla. */
export function setPressed(el, pressed) {
  el.classList.toggle('selected', pressed);
  el.setAttribute('aria-pressed', String(pressed));
}

/** Anuncia un mensaje a los lectores de pantalla (región aria-live). */
export function announce(message) {
  const live = document.getElementById('srLive');
  if (!live) return;
  live.textContent = '';
  // Un pequeño retardo garantiza que se anuncie aunque el texto se repita
  setTimeout(() => {
    live.textContent = message;
  }, 50);
}
