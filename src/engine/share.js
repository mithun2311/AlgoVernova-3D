// Preset sharing: library state stays in the query string. Custom source and input
// live in the URL fragment so normal HTTP requests do not send them to the host.
// Older query-string custom links remain readable.
export function readShareParams(url = new URL(window.location.href)) {
  if (url.searchParams.get('mode') === 'custom' && url.hash.length > 1) {
    const params = new URLSearchParams(url.hash.slice(1));
    params.set('mode','custom');
    return params;
  }
  return url.searchParams;
}
export function readParams() {
  const p = readShareParams();
  return { algo:p.get('algo'), input:p.get('input'), skin:p.get('skin'), lang:p.get('lang'), speed:p.get('speed'), step:p.get('step') };
}
export function buildShareUrl(state) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  const params = new URLSearchParams();
  Object.entries(state).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!=='')params.set(k,String(v));});
  if(state.mode==='custom') {
    url.searchParams.set('mode','custom');
    params.delete('mode');
    url.hash=params.toString();
  } else url.search=params.toString();
  return url.toString();
}
export function syncUrl(state) {
  try { window.history.replaceState(null,'',buildShareUrl(state)); } catch { /* history unavailable */ }
}
