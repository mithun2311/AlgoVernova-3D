// Share Lab Preset: the whole lab state lives in URL query params.
// algo, input, skin, lang, speed, step
export function readParams() {
  const p = new URLSearchParams(window.location.search);
  return {
    algo: p.get('algo'),
    input: p.get('input'),
    skin: p.get('skin'),
    lang: p.get('lang'),
    speed: p.get('speed'),
    step: p.get('step'),
  };
}

export function buildShareUrl(state) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  Object.entries(state).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  return url.toString();
}

export function syncUrl(state) {
  try {
    window.history.replaceState(null, '', buildShareUrl(state));
  } catch (e) {
    /* some sandboxes block history changes; sharing still works */
  }
}
