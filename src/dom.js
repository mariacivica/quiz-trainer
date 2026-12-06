// Helpers to build the DOM safely: text is always inserted as a text node, never as HTML.

/**
 * Creates an element. String children are inserted as text (XSS-safe).
 * attrs: class, dataset, style, aria-* or any attribute; null/false values are skipped.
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

/** Replaces the content of an element with the given nodes. */
export function render(target, ...children) {
  const el = typeof target === 'string' ? document.getElementById(target) : target;
  el.replaceChildren(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

/** Creates an <svg> from trusted markup defined in the code itself (icons). */
export function trustedSvg(markup) {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup.trim();
  return tpl.content.firstElementChild;
}

export const $ = id => document.getElementById(id);

/** Marks a toggle button (chip, mode card) as selected or not, also for screen readers. */
export function setPressed(el, pressed) {
  el.classList.toggle('selected', pressed);
  el.setAttribute('aria-pressed', String(pressed));
}

/** Announces a message to screen readers (aria-live region). */
export function announce(message) {
  const live = document.getElementById('srLive');
  if (!live) return;
  live.textContent = '';
  // A short delay makes sure the message is announced even if the text repeats
  setTimeout(() => {
    live.textContent = message;
  }, 50);
}
