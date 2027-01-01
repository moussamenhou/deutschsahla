/* DeutschSahla — what use looks like, counted without a cookie, an account or a profile.

   Every number is one named counter on the same free service the visit counter already
   uses: a GET whose only content is the counter's own name. No cookie, no consent banner,
   no id, no IP kept by us, nothing that follows anyone to another site.

   The six things counted are the six a funder asks about:
     open          the site was opened
     lesson        a lesson was opened
     lesson_done   a lesson was finished
     exam          a mock exam was opened and started
     exam_done     a mock exam was submitted
     back7         this open came from a phone that opened the site within the last 7 days

   back7 is the only one that needs a memory, so it is the smallest memory that works:
   one date in localStorage ("2026-12-31"), overwritten on every open, no id, no history,
   no name, nothing that says who. Delete the lastOpen block and the site stores nothing
   at all on the device; back7 then simply stops counting, and every other number is
   unaffected.

   Nothing here blocks the page: a count is fired when the browser is idle, and any
   failure is swallowed. */
const BASE = 'https://abacus.jasoncameron.dev';
const NS = 'deutschsahla';
const LAST = 'ds.open';
const sent = new Set();

function hit(key){
  try{
    fetch(`${BASE}/hit/${NS}/${key}`, {credentials:'omit', cache:'no-store', keepalive:true}).catch(()=>{});
  }catch(e){}
}

/* our own checks open the site in a driven browser; a real visitor does not. The browser
   says which it is, so a verification pass never lands in a number a person is shown. */
function driven(){
  try{ return navigator.webdriver === true; }catch(e){ return false; }
}

/* one count per event per page life: a re-render or a scroll never counts twice */
export function count(key){
  if(driven())return;
  if(sent.has(key))return;
  sent.add(key);
  if('requestIdleCallback' in window)requestIdleCallback(()=>hit(key), {timeout:2500});
  else setTimeout(()=>hit(key), 700);
}

/* called once per page load, from the router.
   'open' is counted once per tab session, the way the visit counter already counts: a
   refresh is not a new visit, and a number a refresh inflates is worse than no number.
   The flag is its own key so the two counters cannot swallow each other. */
const OPEN_FLAG = 'ds.open.counted';
export function opened(){
  let counted = false;
  try{ counted = sessionStorage.getItem(OPEN_FLAG) === '1'; }catch(e){}
  if(!counted){
    count('open');
    try{ sessionStorage.setItem(OPEN_FLAG,'1'); }catch(e){}
  }
  let prev = '';
  try{ prev = localStorage.getItem(LAST) || ''; }catch(e){}
  const today = new Date().toISOString().slice(0,10);
  if(prev && prev !== today){
    const days = Math.round((Date.parse(today) - Date.parse(prev)) / 864e5);
    if(days >= 1 && days <= 7) count('back7');
  }
  try{ localStorage.setItem(LAST, today); }catch(e){}
}

/* read every counter at once, for a dashboard when one is asked for: a missing key is 0,
   not an error. Nothing on the site calls this today: the numbers stay internal. */
export async function readAll(keys){
  const out = {};
  await Promise.all(keys.map(async k=>{
    try{
      const r = await fetch(`${BASE}/get/${NS}/${k}`, {credentials:'omit', cache:'no-store'});
      const j = await r.json();
      out[k] = (j && typeof j.value === 'number') ? j.value : 0;
    }catch(e){ out[k] = null; }
  }));
  return out;
}
