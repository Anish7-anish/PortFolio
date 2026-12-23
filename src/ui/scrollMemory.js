/* Remembers how far each history entry was scrolled, so Back returns to the same place. */
const saved = new Map();
let pending = null;

if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

export const saveScroll = (key) => { saved.set(key, window.scrollY); };
export const queueRestore = (key) => { pending = saved.has(key) ? saved.get(key) : null; };
export const clearRestore = () => { pending = null; };

/** Returns the position waiting to be restored, once. */
export function takeRestore() {
  const y = pending;
  pending = null;
  return y;
}

/** Page position of an element, ignoring transforms that are still animating. */
export function restingTop(el) {
  let top = 0;
  for (let node = el; node; node = node.offsetParent) top += node.offsetTop;
  return top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
}
