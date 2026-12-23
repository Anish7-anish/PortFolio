/**
 * Small bridge between the canvas field and the React UI.
 *   query(ids)    UI -> field: pin these term ids as retrieved; null returns control to the pointer.
 *                 { soft: true } lets the pointer take over while it is on open background
 *   nearest(ids)  field -> UI: term ids currently nearest the pointer
 */
const listeners = { query: new Set(), nearest: new Set() };

const on = (type, fn) => {
  listeners[type].add(fn);
  return () => listeners[type].delete(fn);
};
const emit = (type, value, options) => listeners[type].forEach((fn) => fn(value, options));

export const setFieldQuery = (ids, options) => emit("query", ids && ids.length ? ids : null, options);
export const onFieldQuery = (fn) => on("query", fn);
export const emitNearest = (ids) => emit("nearest", ids);
export const onNearest = (fn) => on("nearest", fn);
