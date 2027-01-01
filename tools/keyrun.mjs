/* keyrun.mjs — the key-driven pass: answer a paper from its own key and report the score.

   Usage: node tools/keyrun.mjs <paperId> [base-url] [width] [out.png]
          base-url defaults to the local static build, like check-toggles.cjs

   The key is read out of <base>data/exams.json in the page, not from a list kept beside
   this file, so an option index that drifts or a key that no longer matches the rendered
   options fails the pass instead of passing it. The browser launches with CHROME_ARGS,
   which carries --enable-automation: without it the pass counts itself in the site's own
   visit numbers. */
import {spawn} from 'node:child_process';
import {writeFileSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {CHROME_ARGS} = require('./chrome-args.cjs');

const argv = process.argv.slice(2);
const modeArg = argv.find(a=>a.startsWith('--mode='));
const MODE = modeArg ? modeArg.split('=')[1] : 'canonical';   // canonical | variant | nearmiss
const [paper, base='http://127.0.0.1:8899/de/', w='390', out=''] = argv.filter(a=>!a.startsWith('--'));
if(!paper){ console.error('usage: keyrun.mjs <paperId> [base-url] [width] [out.png]'); process.exit(2); }
const port = 9300 + Math.floor(Math.random()*300);
const dir = '/tmp/chr-kr-'+port;
const chrome = spawn('/usr/bin/google-chrome', [...CHROME_ARGS,
  '--headless=new','--disable-gpu','--user-data-dir='+dir,'--remote-debugging-port='+port,
  '--window-size='+w+','+w,'about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function list(){ for(let i=0;i<50;i++){ try{ const r=await fetch(`http://127.0.0.1:${port}/json/list`); const j=await r.json(); const p=j.find(t=>t.type==='page'); if(p) return p; }catch(e){} await sleep(200);} throw new Error('no chrome'); }
const page = await list();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id=0; const waiters=new Map(); const problems=[];
ws.onmessage = e=>{ const m=JSON.parse(e.data);
  if(m.method==='Runtime.exceptionThrown') problems.push('EXC '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') problems.push('ERR '+m.params.args.map(a=>a.value||a.description||'').join(' '));
  if(m.method==='Log.entryAdded'&&m.params.entry.level==='error') problems.push('LOG '+m.params.entry.text);
  if(m.id&&waiters.has(m.id)){ waiters.get(m.id)(m); waiters.delete(m.id);} };
await new Promise(r=>ws.onopen=r);
const send=(method,params={})=>new Promise(res=>{ const i=++id; waiters.set(i,res); ws.send(JSON.stringify({id:i,method,params})); });
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride',{width:+w,height:900,deviceScaleFactor:2,mobile:true});
await send('Page.navigate',{url:base+'#/exam/'+paper});
await sleep(2600);
const script = `(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const waitFor=async(sel,ms=9000)=>{for(let i=0;i<ms/150;i++){const e=document.querySelector(sel);if(e)return e;await sleep(150);}return null;};
  window.confirm=()=>true;
  const id=${JSON.stringify(paper)};
  const data=await (await fetch('data/exams.json')).json();
  const ex=data.exams.find(e=>e.id===id);
  if(!ex) return JSON.stringify({error:'paper not in data'});
  const MODE=${JSON.stringify(MODE)};
  /* a typed answer is not an index. canonical types the key's own answer, variant types an
     accepted form that is not the canonical one, nearmiss types something close that must be
     marked wrong. A free-text type that has only ever been tried with its own answer proves
     nothing. */
  const gapValue=q=>{
    const g=q.gap||{};
    const acc=(g.accept||[]).filter(x=>String(x)!==String(g.answer));
    if(MODE==='variant')return acc.length?String(acc[0]):String(g.answer);
    if(MODE==='nearmiss')return String(g.answer)+'x';
    return String(g.answer);
  };
  const keys=ex.parts.map(p=>(p.questions||[]).map(q=>q.gap?gapValue(q):q.a));
  /* what each keyed answer should READ as on the page. A letter answer is only right if
     the board the learner is looking at carries that letter with the intended text: a
     swapped board keeps the index and changes the meaning, and an index check cannot see
     it. This is the assertion that catches that. */
  const exp=ex.parts.map(p=>{
    const by=p.offersByTeil||{};
    return (p.questions||[]).map(q=>{
      if(q.gap)return null;
      const o=q.opts&&q.opts[q.a]; if(o==null)return null;
      const t=String(o).trim(); if(t.length>3)return null;
      const board=by[String(q.teil)]||by[q.teil]||p.offers||[];
      const hit=board.find(x=>String(x.k).toLowerCase()===t.toLowerCase());
      return hit?String(hit.de):null;
    });
  });
  const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
  const st=await waitFor('#startExam'); if(!st) return JSON.stringify({error:'no start button'});
  st.click(); await sleep(1400);
  const nav=[...document.querySelectorAll('#pnav button')];
  const out={paper:id, mode:MODE, driven:!!navigator.webdriver, parts:keys.length, clicked:0, missing:[], board:0, boardErrors:[]};
  const used=new Set();
  for(let i=0;i<nav.length;i++){
    nav[i].click(); await sleep(320);
    const blocks=[...document.querySelectorAll('#stage .q-block')];
    let pi=-1;
    for(let j=0;j<keys.length;j++){ if(!used.has(j)&&keys[j].length===blocks.length&&blocks.length>0){pi=j;break;} }
    if(pi<0){ out.missing.push('part '+i+' with '+blocks.length+' blocks has no key list'); continue; }
    used.add(pi);
    for(let qi=0;qi<blocks.length;qi++){
      const qq=ex.parts[pi].questions[qi];
      if(qq.gap){
        const inp=blocks[qi].querySelector('[data-gap]');
        if(!inp){ out.missing.push('item '+(qi+1)+' of part '+i+' has no input'); continue; }
        inp.value=keys[pi][qi];
        inp.dispatchEvent(new Event('input',{bubbles:true}));
        out.clicked++; await sleep(20);
        continue;
      }
      const b=blocks[qi].querySelector('.opt[data-v="'+keys[pi][qi]+'"]');
      if(!b){ out.missing.push('item '+(qi+1)+' of part '+i+' has no option '+keys[pi][qi]); continue; }
      const want=exp[pi][qi];
      if(want){
        /* the board in force for an item is the last one drawn above it: a board is
           drawn once where its Teil starts, so items 2..n of a Teil sit under the same
           board as item 1 */
        let src=null;
        for(let e2=blocks[qi].previousElementSibling;e2;e2=e2.previousElementSibling){
          if(e2.classList&&e2.classList.contains('ex-offers')){src=e2;break;}
        }
        const got=norm(src&&src.textContent);
        if(!got.includes(norm(want))){
          out.boardErrors.push('item '+(qi+1)+' of part '+i+': key '+String(ex.parts[pi].questions[qi].opts[ex.parts[pi].questions[qi].a])+' should read «'+want+'» but the board above it '+(src?'does not carry it':'is missing'));
        } else out.board++;
      }
      b.click(); out.clicked++;
    }
    await sleep(200);
  }
  const sub=await waitFor('#submit'); if(!sub) return JSON.stringify({error:'no submit'});
  sub.click(); await sleep(1800);
  const rec=JSON.parse(localStorage.getItem('almaniti.v1')).exams[id];
  out.pct=rec.pct; out.right=rec.right; out.max=rec.max; out.review=rec.review.length;
  out.unanswered=keys.reduce((s,k)=>s+k.length,0)-out.clicked;
  return JSON.stringify(out);
})()`;
const r=await send('Runtime.evaluate',{expression:script,awaitPromise:true,returnByValue:true});
if(r.result?.result?.value!==undefined) console.log(r.result.result.value);
if(r.result?.exceptionDetails) console.error('JS error', JSON.stringify(r.result.exceptionDetails).slice(0,400));
if(out){ const shot=await send('Page.captureScreenshot',{format:'png'}); writeFileSync(out, Buffer.from(shot.result.data,'base64')); console.log('shot', out); }
if(problems.length) console.log(problems.slice(0,6).join('\n')); else console.log('no console errors');
ws.close(); chrome.kill(); try{rmSync(dir,{recursive:true,force:true});}catch(e){}
process.exit(0);
