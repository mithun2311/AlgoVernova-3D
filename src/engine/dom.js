// Scroll a container just enough to show `el`, without moving the whole page.
export function ensureVisible(container, el, topPad = 8) {
  if (!container || !el) return;
  const c = container.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  if (e.top < c.top + topPad) container.scrollTop -= c.top + topPad - e.top;
  else if (e.bottom > c.bottom - 8) container.scrollTop += e.bottom - (c.bottom - 8);
}
