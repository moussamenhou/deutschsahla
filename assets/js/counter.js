/* A quiet visitor count. Three rules decide everything here:

   1. No cookie and no consent banner: the "already counted" flag lives in
      sessionStorage, which the browser clears when the tab closes. One count per
      session, so a refresh or a scroll back does not inflate it.
   2. It never blocks or breaks the page. The number is fetched after the page has
      painted, and if the service is down, slow or returns something unexpected, the
      element stays hidden and the visitor sees nothing at all.
   3. Nothing is shown that was not just received from the service. No cached number,
      no "—", no placeholder: an empty footer is honest, a stale count is not.

   Service: abacus.jasoncameron.dev, free, no account, no key, returns {"value":n}.
   /hit increments once per call, /get only reads. */
const FLAG = 'almaniti.counted';
const BASE = 'https://abacus.jasoncameron.dev';
const NS = 'almaniti';
const KEY = 'visits';

export async function visitCount(){
  let counted = false;
  try { counted = sessionStorage.getItem(FLAG) === '1'; } catch (e) { /* private mode */ }
  const url = `${BASE}/${counted ? 'get' : 'hit'}/${NS}/${KEY}`;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctl.signal, credentials: 'omit' });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || typeof j.value !== 'number' || !isFinite(j.value)) return null;
    try { sessionStorage.setItem(FLAG, '1'); } catch (e) {}
    return j.value;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/* fills every [data-visits] element on the page; does nothing when there is no number */
export function paintVisits(root = document){
  const nodes = root.querySelectorAll('[data-visits]');
  if (!nodes.length) return;
  const run = () => visitCount().then(n => {
    if (n === null) return;
    const txt = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    nodes.forEach(el => { el.textContent = 'زيارات: ' + txt; el.hidden = false; });
  });
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1200);
}
