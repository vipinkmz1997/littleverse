// Everything a family records stays on this device. localStorage when the browser allows it,
// memory otherwise (the app still works, it just forgets on reload).
const KEY = 'littleverse.v1';
let mem = null, persistent = true;

function blank() { return { v: 1, children: [], active: null, logs: [], marks: {}, books: [], notes: [] }; }

export function load() {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(KEY)) || blank(); }
  catch { mem = blank(); persistent = false; }
  for (const [k, v] of Object.entries(blank())) if (mem[k] == null) mem[k] = v;
  return mem;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); persistent = true; } catch { persistent = false; }
}
export const isPersistent = () => persistent;
export function replaceAll(obj) { mem = Object.assign(blank(), obj); save(); }
export const uid = () => Math.random().toString(36).slice(2, 10);
