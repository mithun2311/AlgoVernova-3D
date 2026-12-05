export function fmt(v) {
  if (v === undefined || v === null) return '-';
  if (Array.isArray(v)) return '[' + v.map(fmt).join(', ') + ']';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(v);
}

// "earlyExit" -> "Early exit"
export function humanize(name) {
  if (!name) return '';
  const s = String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
