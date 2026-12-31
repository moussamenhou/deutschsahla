/* DeutschSahla — game content, derived from the repo's own data
   dict.json (817 words, every one has audio) and the lesson files
   (order exercises, grammar examples). Nothing is authored here. */
import * as D from '../data.js';
import {audioUrl,loadAudioManifest,norm} from '../core.js';

/* German der/die/das, French un/une/le/la/des and the elided l' (l'école) */
const DE_ART=/^(der|die|das)\s+/i;
const FR_ART=/^(l'|le |la |les |un |une |des )/i;
const artRe=()=>D.getLang()==='fr'?FR_ART:DE_ART;
export const articleOf=w=>{const m=artRe().exec(String(w&&w.de||''));return m?m[1].trim().toLowerCase():''};
export const bareOf=w=>String(w&&w.de||'').replace(artRe(),'');
export const wc=s=>String(s||'').trim().split(/\s+/).filter(Boolean).length;
/* the language code for lang="" on the word elements, so a screen reader and
   the hyphenation rules get French words as French */
/* the Latin language this site teaches: en used to fall through to 'de' here, which put
   German wording and a lang="de" attribute on the English site's games */
export const latLang=()=>{const l=D.getLang();return l==='fr'?'fr':(l==='en'?'en':'de');};

/* caches are per language: switching DE → FR in the running app must not hand
   the games the deck it loaded a moment ago */
let dictP=null,dictLang=null;
export async function words(){
  const l=D.getLang();
  if(!dictP||dictLang!==l){
    dictLang=l;
    dictP=D.dict().then(d=>d.filter(w=>w&&w.de&&w.ar));
  }
  return dictP;
}

/* ---------- pools ---------- */
/* dictionary words that can be played by ear */
let audioPoolP=null,audioPoolLang=null;
export async function audioPool(){
  if(audioPoolP&&audioPoolLang===D.getLang())return audioPoolP;
  audioPoolLang=D.getLang();
  const [d]=await Promise.all([words(),loadAudioManifest()]);
  audioPoolP=d.filter(w=>audioUrl(w.de));
  return audioPoolP;
}

/* words that read well as a pair tile: short on both sides, distinct meaning */
export function pairPool(d){
  const seenDe=new Set(),seenAr=new Set(),out=[];
  for(const w of d){
    const de=w.de.trim(),ar=(w.ar||'').trim();
    if(!de||!ar)continue;
    if(de.length>16||ar.length>26)continue;
    if(seenDe.has(norm(de))||seenAr.has(norm(ar)))continue;
    seenDe.add(norm(de));seenAr.add(norm(ar));out.push(w);
  }
  return out;
}

/* sentences to rebuild: curated "order" exercises first, then grammar examples */
const orderPrompt=q=>String(q||'').replace(/^\s*رتّب\s*[::]\s*/,'').trim();
function tidy(de){
  let s=String(de||'').replace(/\s+/g,' ').trim();
  if(!s)return '';
  if(!/[.!?…]$/.test(s))s+='.';
  return s;
}
let sentP=null,sentLang=null;
export async function sentences(){
  if(sentP&&sentLang===D.getLang())return sentP;
  sentLang=D.getLang();
  const c=await D.course();
  const mods=c.modules.filter(m=>m.status==='ready');
  const files=await Promise.all(mods.map(m=>D.lessons(m.id).catch(()=>null)));
  const out=[],seen=new Set();
  for(const f of files){
    if(!f)continue;
    for(const l of f.lessons||[]){
      const g=l.grammar||{};
      const push=(de,ar,why,kind)=>{
        const d=tidy(de),a=String(ar||'').trim();
        if(!d||!a)return;
        const n=wc(d);
        if(n<3||n>9)return;
        const k=norm(d);
        if(seen.has(k))return;
        seen.add(k);
        out.push({de:d,ar:a,kind,lesson:l.id,lessonTitle:l.title||'',
          grammarTitle:g.title||'',grammarTip:g.tip||'',why:why||''});
      };
      for(const e of l.exercises||[]){
        if(e.type==='order'&&e.a)push(e.a,orderPrompt(e.q),e.why,'order');
      }
      for(const e of (g.examples||[]))push(e.de,e.ar,'','example');
    }
  }
  /* curated sentences first, so a round leans on them */
  out.sort((a,b)=>(a.kind==='order'?0:1)-(b.kind==='order'?0:1));
  sentP=out;
  return out;
}

/* ---------- option building ---------- */
function distinct(list,key){
  const seen=new Set(),out=[];
  for(const w of list){const k=norm(w[key]);if(!k||seen.has(k))continue;seen.add(k);out.push(w);}
  return out;
}
/* distractors that look like the answer: same part of speech or theme first */
export function near(pool,word,n){
  const same=pool.filter(w=>w.de!==word.de&&(w.pos===word.pos||w.theme===word.theme));
  const rest=pool.filter(w=>w.de!==word.de&&!same.includes(w));
  const a=distinct(same,'de'),b=distinct(rest,'de');
  const out=[];
  for(const w of a){if(out.length>=n)break;out.push(w);}
  for(const w of b){if(out.length>=n)break;if(!out.includes(w))out.push(w);}
  return out;
}
/* keep options unique on the side that is shown */
export function uniqueBy(list,key){
  const seen=new Set(),out=[];
  for(const w of list){const k=norm(w[key]);if(seen.has(k))continue;seen.add(k);out.push(w);}
  return out;
}
