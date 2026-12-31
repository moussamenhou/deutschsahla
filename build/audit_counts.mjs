/* DeutschSahla — rendered audit of Arabic counts and bidi-unsafe numbers.

   Run against a served build:  node build/audit_counts.mjs [base-url]
   It opens every route in a real browser, reads the rendered text, and fails on:

     1. a count whose noun has the wrong form (1 / 2 / 3-10 / 11+),
     2. a doubled tanwin («اًاً»),
     3. a count noun with a pronoun suffix («ةها»، «ةه») — the suffix belongs to
        the noun, not to the counting form,
     5. the dual: a count of 2 before a noun in the nominative dual («2 تمرينان»).
        After a preposition the dual is genitive — «على 2 تمرينين». Render it with
        arNGen() from core.js, never arN().
     4. two digit groups separated by a plain space inside an RTL line. A space is
        a bidi boundary: «1 307» can render as «307 1». Use the dot. A letter
        before the group is fine (A1 243 is a level code and a count, not one
        number), so the lookbehind excludes word characters.

   Exit code 0 = clean, 1 = findings printed as JSON. */
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] || 'http://localhost:8128/almaniti/de/';
const ROUTES = ['#/','#/learn','#/learn/a1','#/lesson/a1-m13-l1','#/lesson/b1-m13-l2','#/me',
  '#/exam','#/exam/telc-a1','#/listen','#/read','#/write','#/study','#/cards','#/speak',
  '#/trainer','#/more','#/dict','#/work','#/work/ausbildung','#/work/wege','#/work/firmen',
  '#/work/leben','#/work/araa2','#/contact'];
const GUIDES = ['guides/sprachniveau-visum/','guides/telc-maroc/'];

const FEW = /^(كلمات|دروس|تمارين|أسئلة|جمل|دقائق|ساعات|نقاط|بطاقات|محاولات|نصوص|مهام|مفردات|وحدات|عناصر)$/;
const MANY = /^(كلمة|درس|تمرين|سؤال|جملة|دقيقة|ساعة|نقطة|بطاقة|محاولة|نص|مهمة|مفردة|وحدة|عنصر)$/;
/* Moroccan-Arabic markers: the site is written in Fusha, one register everywhere */
const DARIJA = ['ديال','باش','كاين','كاينة','كاينين','كيفاش','شنو','دابا','بزاف','ماشي','هادشي','هادو','خاصك','باغي','واخا','بلاصة','شحال','علاش','منين','حيت','تقلب'];

const problems = [];
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  const page = await b.newPage();
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  for (const w of [390,320]) {
    await page.setViewport({width:w,height:900,deviceScaleFactor:2,isMobile:true});
    for (const r of ROUTES.concat(GUIDES)) {
      const url = BASE + r;
      try {
        await page.goto(url,{waitUntil:'domcontentloaded'});
        await new Promise(x=>setTimeout(x,1400));
        const registerHere = true;
        const found = await page.evaluate((FEWs,MANYs,DARIJA,registerHere)=>{
          const FEW=new RegExp(FEWs), MANY=new RegExp(MANYs);
          const t=document.body.innerText;
          const out=[];
          for(const pat of [/اًاً/g,/ةها/g,/ةه\b/g,/(?<![\w.])\d{1,3} \d{3}(?![\d])/g,/(?<![\w.])[2٢]\s+[\u0600-\u06FF]{2,}ان(?![\u0600-\u06FF])/g]){
            let m; while((m=pat.exec(t))) out.push({kind:'pattern',hit:m[0],ctx:t.slice(Math.max(0,m.index-25),m.index+15).replace(/\s+/g,' ')});
          }
          for(const d of DARIJA){
            const re=new RegExp('(^|[^\\u0600-\\u06FF])'+d+'([^\\u0600-\\u06FF]|$)');
            if(re.test(t)) out.push({kind:'register',hit:d,ctx:''});
          }
          const re=/(\d+)\s*(كلمة|كلمات|درس|دروس|تمرين|تمارين|سؤال|أسئلة|جملة|جمل|دقيقة|دقائق|ساعة|ساعات|نقطة|نقاط|بطاقة|بطاقات|محاولة|محاولات|نص|نصوص|مهمة|مهام|مفردة|مفردات|وحدة|وحدات|عنصر|عناصر)\b/g;
          let m;
          while((m=re.exec(t))){
            const n=+m[1], wd=m[2];
            const ok=(n===1&&MANY.test(wd))||(n>=3&&n<=10&&FEW.test(wd))||(n>=11&&MANY.test(wd));
            /* n===2 has no many-form: the dual is «تمرينان»/«تمرينين», so any 2+many-form is a finding */
            if(!ok) out.push({kind:'form',hit:m[0],ctx:t.slice(Math.max(0,m.index-25),m.index+20).replace(/\s+/g,' ')});
          }
          return out;
        },FEW.source,MANY.source,DARIJA,registerHere);
        if(found.length) problems.push({width:w,route:r,found:found.slice(0,5)});
      } catch(e){ problems.push({width:w,route:r,error:e.message}); }
    }
  }
} finally { await b.close(); }
console.log(JSON.stringify(problems,null,1));
process.exit(problems.length?1:0);
