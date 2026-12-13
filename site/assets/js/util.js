// Small DOM helpers shared by every view.

/**
 * h('a', {href: '#', class: 'x', onclick: fn, lang: 'sa'}, 'text', child)
 * Strings become text nodes (never HTML), so content can't inject markup.
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) append(el, child);
    else el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

let liveTimer;
/** Speak a short message through the polite live region. */
export function announce(message) {
  const live = document.getElementById('live');
  if (!live) return;
  live.textContent = '';
  clearTimeout(liveTimer);
  // A short delay makes screen readers notice a repeated message.
  liveTimer = setTimeout(() => { live.textContent = message; }, 60);
}

export function fmt(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}

export function samePath(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

export function startsWithPath(path, prefix) {
  return prefix.length <= path.length && prefix.every((x, i) => x === path[i]);
}
