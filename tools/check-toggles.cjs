/* check-toggles.cjs — fails when a control exists and does nothing.
   Usage: node tools/check-toggles.cjs [base-url]      (default: local static build)
   Exits 0 when every toggle changes something, 1 otherwise, naming the control it
   clicked and the subtree that did not change. */
const puppeteer=require(process.env.PUPPETEER_PATH||'puppeteer-core');
const BASE=process.argv[2]||'http://127.0.0.1:8899/de/';
const PAGES=(process.env.CHECK_PAGES||'#/lesson/a1-m01-l1,#/write,#/cards').split(',');
const SEL='[data-toggle-ar],[data-toggle]';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',
    args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--mute-audio']});
  const p=await b.newPage(); await p.setViewport({width:1440,height:900});
  const fails=[]; let checked=0;
  for(const route of PAGES){
    await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:45000}); await sleep(1200);
    const n=await p.evaluate(s=>document.querySelectorAll(s).length,SEL);
    for(let i=0;i<n;i++){
      const info=await p.evaluate((s,i)=>{
        const c=document.querySelectorAll(s)[i];
        if(!c||!c.offsetParent)return null;
        const box=c.closest('.dline')||c.closest('[data-ar-block]')||c.closest('section')||document.body;
        if(!box.id&&!box.className)box.id='__checkbox_'+i;
        return {label:(c.innerText||c.getAttribute('aria-label')||c.className||'unnamed').trim().slice(0,40),
          box:box.id?'#'+box.id:(box.className?'.'+String(box.className).trim().split(/\s+/)[0]:box.tagName),
          before:box.innerText.length+':'+box.className,
          html:box.innerHTML.length};
      },SEL,i);
      if(!info)continue; checked++;
      await p.evaluate((s,i)=>document.querySelectorAll(s)[i].click(),SEL,i);
      await sleep(280);
      const after=await p.evaluate((s,i)=>{
        const c=document.querySelectorAll(s)[i];
        const box=c.closest('.dline')||c.closest('[data-ar-block]')||c.closest('section')||document.body;
        return box.innerText.length+':'+box.className;
      },SEL,i);
      if(after===info.before){
        fails.push(`${route} — control «${info.label}» did nothing: clicked it and the subtree ${info.box} did not change (innerText length and class list identical before and after).`);
      }
    }
  }
  await b.close();
  console.log(`checked ${checked} toggle(s) on ${PAGES.length} page(s)`);
  if(fails.length){console.error('\nFAIL — controls that exist and do nothing:');fails.forEach(f=>console.error('  '+f));process.exit(1);}
  console.log('PASS — every toggle changed something.');
})().catch(e=>{console.error('check-toggles crashed:',e.message);process.exit(2)});
