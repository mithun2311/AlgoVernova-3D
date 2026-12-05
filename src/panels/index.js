// Extra panels (call stack, matrix / DP table, ...) are plain files in this folder.
// Each file default-exports { id, title, match(step, algo), Component }.
// Later phases ADD files here; this file never changes.
const mods = import.meta.glob('./*.jsx', { eager: true });

export const panels = Object.keys(mods)
  .sort()
  .map((k) => mods[k].default)
  .filter(Boolean);
