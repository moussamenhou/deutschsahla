import {ICON,esc,store,toast,norm, arN, grp} from '../core.js';
import * as D from '../data.js';
import {langAr} from '../data.js';
import {shell} from '../ui.js';
import {addCard,hasCard,removeCard,keyOf,cardStats} from '../srs.js';

const THEMES=[['all','الكل'],['greet','تحيات'],['people','أشخاص'],['family','عائلة'],['time','وقت'],['food','طعام'],['shop','تسوق'],
 ['clothes','ملابس'],['home','سكن'],['work','عمل'],['travel','سفر'],['health','صحة'],['body','الجسم'],['study','دراسة'],
 ['city','مدينة'],['weather','طقس'],['adj','صفات'],['verb','أفعال'],['q','سؤال'],['conn','ربط'],['prep','حروف'],['dir','اتجاه']];

/* the word types the dictionary itself records (pos in dict.json) */
const POS=[['all','كل الأنواع'],['n','اسم'],['v','فعل'],['adj','صفة'],['adv','ظرف'],['pron','ضمير'],
 ['prep','حرف جر'],['conj','ربط'],['art','أداة'],['num','عدد'],['name','علم'],['form','تعبير']];
const LEVELS=['all','A1','A2','B1','B2','C1'];

export const isFav=de=>!!store.s.favs[de];
export function toggleFav(de){ if(store.s.favs[de])delete store.s.favs[de]; else store.s.favs[de]=1; store.save(); return isFav(de); }

/* rows per chunk: enough to fill a phone screen twice, few enough to build in a frame */
const CHUNK=80;
const MAX_ROWS=400;

/* a four-digit count gets dot groups: 1307 -> 1.307. A space between digit
   groups is a bidi trap in an RTL line, the dot has no direction. */

export async function dictPage(){
  const d=await D.dict();
  const lvCount=l=>d.filter(w=>w.level===l).length;
  const html=shell(`
  <div class="page">
    <div class="page-band page-band--dict"><div class="band-art" aria-hidden="true"></div>
    <div class="page-head">
      <div class="kicker">القاموس</div>
      <h1 class="h2">${grp(d.length)} ${arN(d.length,'word')}${D.getLang()==='en'?' بالإنجليزية':D.getLang()==='fr'?'، بالنطق الفرنسي':'، بالنطق الألماني'}</h1>
      <p class="lead" style="margin:0">${D.getLang()==='en'?'كل كلمة معها الترجمة والجمع، والنطق بالإنجليزية. اضغط 🔊 لتسمع.':D.getLang()==='fr'?'كل كلمة معها جنسها (le / la)، والجمع، والترجمة. اضغط 🔊 لتسمع، و + لتضيفها إلى البطاقات.':'كل كلمة معها جنسها (der/die/das)، والجمع، والترجمة. اضغط 🔊 لتسمع، و + لتضيفها إلى البطاقات.'}</p>
      <div class="row" style="gap:.4rem;flex-wrap:wrap;margin-top:.6rem">
        <a class="btn btn-sm btn-ghost" href="#/match">${ICON.cards||ICON.target||''} مطابقة الكلمات</a>
        <a class="btn btn-sm btn-ghost" href="#/dict/quiz">${ICON.target||''} اختبار من العربية إلى ${langAr()}</a>
        <a class="btn btn-sm btn-ghost" href="#/cards">بطاقاتي (${cardStats().total})</a>
        <a class="btn btn-sm btn-ghost" href="#/cards/progress">إحصاء المفردات</a>
      </div>
    </div>
    </div>
    <div class="searchbar">${ICON.search}<input id="q" placeholder="${D.getLang()==='en'?'قلّب بالإنجليزية ولا بالعربية…':D.getLang()==='fr'?'قلّب بالفرنسية ولا بالعربية…':'قلّب بالألمانية ولا بالعربية…'}" autocomplete="off"></div>
    <div class="filters wrap" id="flv">${LEVELS.map((l,i)=>{
        const n=l==='all'?d.length:lvCount(l);
        return `<button class="${i===0?'on':''}" data-lv="${l}" ${l!=='all'&&!n?'disabled style="opacity:.4"':''}>${l==='all'?'كل المستويات':l}${l!=='all'&&n?` <span class="tiny">${n}</span>`:''}</button>`}).join('')}
      <button data-lv="none">بلا مستوى <span class="tiny">${grp(d.filter(w=>!w.level).length)}</span></button></div>
    <p class="tiny" style="margin:.35rem 0 0">${grp(d.filter(w=>w.level).length)} ${arN(d.filter(w=>w.level).length,'word')} مرتبطة بالمستوى الذي تُدرَّس فيه، و${grp(d.filter(w=>!w.level).length)} ${arN(d.filter(w=>!w.level).length,'word')} تحمل وسم «لا يدرّسها درس»: موجودة في القاموس ولم تُدرَّس في أي درس بعد، وهي خارج كل عدد للدروس. ومعها تُكمل العدد ${grp(d.length)}.</p>
    <div class="filters wrap" id="fpos">${POS.map(([k,l],i)=>`<button class="${i===0?'on':''}" data-pos="${k}">${l}</button>`).join('')}</div>
    <details class="theme-fold"><summary>حسب الموضوع <span class="tiny">(اختياري)</span></summary>
      <div class="filters wrap" id="fth">${THEMES.map(([k,l],i)=>`<button class="${i===0?'on':''}" data-t="${k}">${l}</button>`).join('')}</div>
    </details>
    <div class="row-between" style="margin-top:.6rem;gap:.5rem;flex-wrap:wrap">
      <span class="tiny" id="count">${grp(d.length)} ${arN(d.length,'word')}</span>
      <button class="chip" id="favOnly" style="cursor:pointer">${ICON.star||''} المفضلة فقط (${Object.keys(store.s.favs).length})</button>
    </div>
    <div class="row" style="gap:.35rem;flex-wrap:wrap;margin-top:.5rem" id="lists">
      <button class="chip chip-gold" data-list="">كل الكلمات</button>
      ${Object.keys(store.s.lists).map(n=>`<button class="chip" data-list="${esc(n)}">${esc(n)} <span class="tiny">${Object.keys(store.s.lists[n].words||{}).length}</span></button>`).join('')}
      <button class="chip" id="newList">+ قائمة جديدة</button>
    </div>
    <div class="row" style="gap:.4rem;flex-wrap:wrap;margin-top:.5rem;display:none" id="listBar">
      <button class="btn btn-sm btn-primary" id="addTo">أضف الكلمات الظاهرة إلى هذه القائمة</button>
      <button class="chip" id="onlyList" style="cursor:pointer">القائمة فقط</button>
      <span class="tiny" id="listNote"></span>
    </div>
    <div class="dict-list" id="list"></div>
    <p class="tiny" style="margin-top:var(--sp-5)">المستوى المذكور بجانب كل كلمة هو المستوى الذي تُدرَّس فيه فعلاً. ${grp(d.filter(w=>!w.level).length)} ${arN(d.filter(w=>!w.level).length,'word')} من القاموس لا تظهر في دروس المستويات بعد، وتظهر هنا في «كل المستويات» فقط.</p>
  </div>`,{active:'dict'});
  return {html,mount:(el)=>{
    const list=el.querySelector('#list'),q=el.querySelector('#q'),cnt=el.querySelector('#count');
    let lv='all',pos='all',theme='all',favOnly=false,openList='',onlyList=false;
    const listBar=el.querySelector('#listBar'),listNote=el.querySelector('#listNote');
    const chipRow=(id,attr)=>el.querySelectorAll(`#${id} button`).forEach(b=>b.addEventListener('click',()=>{
      if(b.disabled)return;
      el.querySelectorAll(`#${id} button`).forEach(x=>x.classList.remove('on'));b.classList.add('on');
      const v=b.dataset[attr]; if(attr==='lv')lv=v; else if(attr==='pos')pos=v; else theme=v; draw();
    }));
    chipRow('flv','lv');chipRow('fpos','pos');chipRow('fth','t');
    let shown=0;
    const draw=(upto)=>{
      const term=norm(q.value);
      const inList=w=>openList?!!((store.s.lists[openList]||{}).words||{})[w.de]:true;
      const listFilter=w=>!openList||!onlyList||inList(w);
      const items=d.filter(w=>(lv==='all'||(lv==='none'?!w.level:w.level===lv))&&(pos==='all'||w.pos===pos)&&(theme==='all'||w.theme===theme)
        &&(!favOnly||isFav(w.de))&&listFilter(w)&&(!term||norm(w.de).includes(term)||String(w.ar).includes(q.value.trim())));
      cnt.textContent=`${grp(items.length)} ${arN(items.length,'word')}`;
      /* rows are built in chunks and their buttons are handled by one delegated
         listener: 400 rows with three listeners each was the slowest thing on the
         site (over 12s to the first row on a throttled phone) */
      const want=Number(upto);
      shown=Math.max(Number.isFinite(want)&&want>0?want:0,Math.min(CHUNK,items.length));
      const rows=items.slice(0,Math.min(shown,MAX_ROWS)).map(w=>{
        const art=/^(der|die|das)\s/.exec(w.de);
        return `<div class="dict-row">
          <button class="fav-btn ${isFav(w.de)?'on':''}" data-fav="${esc(w.de)}" aria-label="المفضلة">${isFav(w.de)?'★':'☆'}</button>
          <div class="dw">
            <div class="w">${w.level?`<span class="chip chip-tiny">${w.level}</span>`:`<span class="chip chip-tiny chip-quiet" title="كلمة في القاموس لا يدرّسها أي درس بعد">لا يدرّسها درس</span>`}${art?`<span class="art ${art[1]}">${art[1]}</span> `:''}${esc(w.de.replace(/^(der|die|das)\s/,''))}</div>
            <div class="sub"><span class="ar">${esc(w.ar)}</span></div>
            ${w.pl?`<div class="pl"><span class="pl-k">الجمع</span><bdi dir="ltr">${esc(w.pl)}</bdi></div>`:''}
          </div>
          <div class="acts">
            ${openList&&inList(w)?`<button class="chip" data-unlist="${esc(w.de)}" title="أزل من القائمة">−</button>`:''}
            <button class="audio-btn" data-say="${esc(w.de)}" aria-label="اسمع">${ICON.speaker}</button>
            <button class="add-card ${hasCard(w.de)?'on':''}" data-card="${esc(w.de)}" data-ar="${esc(w.ar)}" data-pl="${esc(w.pl||'')}" aria-label="أضف إلى البطاقات">${hasCard(w.de)?ICON.check:ICON.plus}</button>
          </div>
        </div>`}).join('');
      const more=items.length>shown?`<button class="btn btn-ghost btn-block" id="moreRows" style="margin-top:.7rem">اعرض ${Math.min(CHUNK,Math.min(items.length,MAX_ROWS)-shown)} ${arN(Math.min(CHUNK,Math.min(items.length,MAX_ROWS)-shown),'word')} أخرى (${Math.min(shown,MAX_ROWS)}/${Math.min(items.length,MAX_ROWS)})</button>`:'';
      const cap=items.length>MAX_ROWS?`<div class="tiny" style="padding:.7rem 0">تظهر أول ${grp(MAX_ROWS)} ${arN(MAX_ROWS,'word')} من ${grp(items.length)}. ضيّق البحث بالمستوى أو النوع.</div>`:'';
      list.innerHTML=items.length?(rows+more+cap):`<div class="dict-empty">${onlyList&&openList?'لا شيء في هذه القائمة بعد. أطفئ «القائمة فقط»، ثم اختر مستوى أو ابحث، ثم اضغط «أضف الكلمات الظاهرة».':'لم نجد أي كلمة في هذا البحث. جرّب كلمة أخرى.'}</div>`;
      const mb=list.querySelector('#moreRows');
      if(mb)mb.addEventListener('click',()=>draw(shown+CHUNK));
    };

    /* one delegated listener for every row button */
    list.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.dataset.card!==undefined){
        if(hasCard(b.dataset.card)){removeCard(keyOf(b.dataset.card));b.classList.remove('on');b.innerHTML=ICON.plus;}
        else{addCard({de:b.dataset.card,ar:b.dataset.ar,pl:b.dataset.pl});b.classList.add('on');b.innerHTML=ICON.check;toast('أُضيفت إلى البطاقات');}
        return;
      }
      if(b.dataset.unlist!==undefined){
        const L=store.s.lists[openList];if(!L)return;
        delete L.words[b.dataset.unlist];store.save();toast('أُزيلت من القائمة');draw();refreshListChips();
        return;
      }
      if(b.dataset.fav!==undefined){
        const on=toggleFav(b.dataset.fav);b.classList.toggle('on',on);b.textContent=on?'★':'☆';
        el.querySelector('#favOnly').innerHTML=`${ICON.star||''} المفضلة فقط (${Object.keys(store.s.favs).length})`;
        if(favOnly)draw();
      }
    });
    const refreshListChips=()=>{
      el.querySelectorAll('#lists [data-list]').forEach(b=>{
        b.classList.toggle('chip-gold',(b.dataset.list||'')===openList);
        if(b.dataset.list) b.innerHTML=`${esc(b.dataset.list)} <span class="tiny">${Object.keys((store.s.lists[b.dataset.list]||{}).words||{}).length}</span>`;
      });
      listBar.style.display=openList?'flex':'none';
      if(openList)listNote.textContent=`«${openList}»: أضف ما تراه الآن، أو اضغط − على كلمة لإزالتها.`;
    };
    el.querySelectorAll('#lists [data-list]').forEach(b=>b.addEventListener('click',()=>{openList=b.dataset.list||'';onlyList=false;const t=el.querySelector('#onlyList');if(t)t.classList.remove('chip-gold');refreshListChips();draw();}));
    el.querySelector('#newList').addEventListener('click',()=>{
      const name=(prompt('اسم القائمة:')||'').trim();
      if(!name)return;
      if(store.s.lists[name]){toast('هذه القائمة موجودة');return;}
      store.s.lists[name]={created:new Date().toLocaleDateString('sv-SE'),words:{}};store.save();
      el.querySelector('#lists').insertAdjacentHTML('beforeend',`<button class="chip" data-list="${esc(name)}">${esc(name)} <span class="tiny">0</span></button>`);
      el.querySelectorAll('#lists [data-list]').forEach(bb=>{if(bb.dataset.list===name)bb.addEventListener('click',()=>{openList=name;refreshListChips();draw();});});
      openList=name;refreshListChips();draw();
    });
    el.querySelector('#onlyList').addEventListener('click',e=>{
      onlyList=!onlyList;e.currentTarget.classList.toggle('chip-gold',onlyList);draw();
    });
    el.querySelector('#addTo').addEventListener('click',()=>{
      if(!openList)return;
      const L=store.s.lists[openList]||(store.s.lists[openList]={created:new Date().toLocaleDateString('sv-SE'),words:{}});
      const shown=[...list.querySelectorAll('[data-card]')].map(b=>b.dataset.card);
      let n=0;shown.forEach(de=>{if(!L.words[de]){L.words[de]=1;n++;}});
      store.save();toast(n?`أُضيفت ${n} ${arN(n,'word')} إلى «${openList}»`:'لا كلمات جديدة');
      refreshListChips();draw();
    });
    /* the listener must not hand the InputEvent to draw(): draw now takes a row
       ceiling, and an event there became NaN and rendered nothing */
    q.addEventListener('input',()=>draw());
    el.querySelector('#favOnly').addEventListener('click',e=>{
      favOnly=!favOnly;e.currentTarget.classList.toggle('chip-gold',favOnly);draw();
    });
    refreshListChips();
    draw();
  }};
}

/* عربي ← ألماني: الاختبار الذي يطلبه أكثر المتعلمين، من نفس القاموس */
export async function dictQuiz(){
  const d=(await D.dict()).filter(w=>w.ar&&w.de);
  const pool=Object.keys(store.s.favs).length?d.filter(w=>isFav(w.de)):d;
  const N=10;
  const pick=[];const src=pool.length>=8?pool:d;
  while(pick.length<N&&pick.length<src.length){
    const w=src[Math.floor(Math.random()*src.length)];
    if(!pick.includes(w))pick.push(w);
  }
  const qs=pick.map((w,i)=>{
    const dir=i%2===0?'ar2de':'de2ar';
    const others=src.filter(x=>x!==w).sort(()=>Math.random()-.5).slice(0,3);
    const opts=[w,...others].sort(()=>Math.random()-.5);
    return {w,dir,opts};
  });
  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/dict">القاموس</a><span class="sep">/</span><span>اختبار المفردات</span></div>
    <div class="page-head"><div class="kicker">اختبار</div>
      <h1 class="h2">${pool.length!==d.length?'من مفرداتك المفضلة':'من القاموس'}</h1>
      <p class="lead" style="margin:0">${qs.length} ${arN(qs.length,'question')}، نصفها من العربية إلى ${langAr()} ونصفها بالعكس. كل جواب يظهر صحيحاً أو خاطئاً فوراً.</p></div>
    <div id="qz"></div>
  </div>`,{active:'dict'});
  return {html,mount:(el)=>{
    let i=0,right=0;const wrong=[];
    const box=el.querySelector('#qz');
    const ask=()=>{
      if(i>=qs.length){
        box.innerHTML=`<div class="card card-pad"><div class="h3">${right} من ${qs.length}</div>
          <p class="small">${right===qs.length?'كلها صحيحة.':'الكلمات التي أخطأت فيها:'}</p>
          ${wrong.length?`<div class="row" style="gap:.3rem;flex-wrap:wrap">${wrong.map(w=>`<span class="chip de">${esc(w.de)}</span>`).join('')}</div>`:''}
          <div class="row" style="gap:.4rem;margin-top:.8rem;flex-wrap:wrap">
            <a class="btn btn-primary btn-sm" href="#/dict/quiz">أعد الاختبار</a>
            ${wrong.length?`<button class="btn btn-ghost btn-sm" id="addWrong">أضف الكلمات الخاطئة إلى البطاقات</button>`:''}
            <a class="btn btn-ghost btn-sm" href="#/dict">إلى القاموس</a>
          </div></div>`;
        const b=el.querySelector('#addWrong');
        if(b)b.addEventListener('click',()=>{wrong.forEach(w=>{if(!hasCard(w.de))addCard({de:w.de,ar:w.ar,pl:w.pl||''})});toast('أُضيفت إلى البطاقات');b.disabled=true;});
        return;
      }
      const q=qs[i];
      const prompt=q.dir==='ar2de'?q.w.ar:q.w.de.replace(/^(der|die|das)\s/,'');
      const hint=q.dir==='ar2de'?`اختر ${langAr()} الصحيحة`:'اختر المعنى العربي';
      box.innerHTML=`<div class="card card-pad">
        <div class="row-between"><span class="tiny num">${i+1} / ${qs.length}</span><span class="chip">${hint}</span></div>
        <div class="h3" style="margin:.5rem 0 .9rem" ${q.dir==='ar2de'?'':''}>${esc(prompt)}</div>
        <div class="row" style="gap:.4rem;flex-wrap:wrap;flex-direction:column">
          ${q.opts.map(o=>`<button class="btn btn-ghost" data-opt="${esc(o.de)}" style="justify-content:flex-start;text-align:start;width:100%">${q.dir==='ar2de'?esc(o.de):esc(o.ar)}</button>`).join('')}
        </div>
        <div id="fb" class="small" style="margin-top:.7rem"></div>
      </div>`;
      box.querySelectorAll('[data-opt]').forEach(btn=>btn.addEventListener('click',()=>{
        const ok=btn.dataset.opt===q.w.de;
        box.querySelectorAll('[data-opt]').forEach(x=>{x.disabled=true;
          if(x.dataset.opt===q.w.de)x.classList.add('chip-ok');
          else if(x===btn)x.classList.add('chip-err');});
        if(ok)right++; else wrong.push(q.w);
        box.querySelector('#fb').innerHTML=ok?'<b style="color:var(--ok,#2e7d32)">صحيح.</b>'
          :`<b>الصحيح: ${esc(q.w.de)}</b> — ${esc(q.w.ar)}${q.w.pl?` · الجمع ${esc(q.w.pl)}`:''}`;
        setTimeout(()=>{i++;ask()},ok?600:1300);
      }));
    };
    ask();
  }};
}
