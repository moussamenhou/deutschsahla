import puppeteer from 'puppeteer-core';
const routes=['#/','#/learn','#/learn/a1','#/lesson/a1-m13-l1','#/lesson/b1-m13-l2','#/me','#/exam','#/exam/telc-a1','#/listen','#/read','#/write','#/study','#/cards','#/speak','#/trainer','#/more'];
const FEW=/^(كلمات|دروس|تمارين|أسئلة|جمل|دقائق|ساعات|نقاط|بطاقات|محاولات|نصوص|مهام|مفردات|وحدات|عناصر|نصوص)$/;
const MANY=/^(كلمة|درس|تمرين|سؤال|جملة|دقيقة|ساعة|نقطة|بطاقة|محاولة|نص|مهمة|مفردة|وحدة|عنصر)$/;
const problems=[];
for(const r of routes){
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const p=await b.newPage(); await p.setViewport({width:390,height:900,deviceScaleFactor:2,isMobile:true});
    const cdp=await p.createCDPSession(); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await p.goto('http://localhost:8128/almaniti/de/'+r,{waitUntil:'domcontentloaded'});
    await new Promise(x=>setTimeout(x,1500));
    const found=await p.evaluate((FEWs,MANYs)=>{
      const FEW=new RegExp(FEWs), MANY=new RegExp(MANYs);
      const t=document.body.innerText;
      const out=[];
      for(const pat of [/اًاً/g,/ةها/g,/ةه\b/g]){ let m; while((m=pat.exec(t))) out.push({kind:'pattern',hit:m[0],ctx:t.slice(Math.max(0,m.index-25),m.index+15).replace(/\s+/g,' ')}); }
      const re=/(\d+)\s*(كلمة|كلمات|درس|دروس|تمرين|تمارين|سؤال|أسئلة|جملة|جمل|دقيقة|دقائق|ساعة|ساعات|نقطة|نقاط|بطاقة|بطاقات|محاولة|محاولات|نص|نصوص|مهمة|مهام|مفردة|مفردات|وحدة|وحدات|عنصر|عناصر)\b/g;
      let m;
      while((m=re.exec(t))){
        const n=+m[1], w=m[2];
        const ok=(n===1&&MANY.test(w))||(n>=3&&n<=10&&FEW.test(w))||(n>=11&&MANY.test(w));
        if(!ok) out.push({kind:'form',hit:m[0],ctx:t.slice(Math.max(0,m.index-25),m.index+20).replace(/\s+/g,' ')});
      }
      return out;
    },FEW.source,MANY.source);
    if(found.length) problems.push({route:r,found:found.slice(0,5)});
  }catch(e){ problems.push({route:r,error:e.message}); }
  await b.close();
}
console.log(JSON.stringify(problems,null,1));
