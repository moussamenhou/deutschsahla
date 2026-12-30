import {ICON,esc,store,toast,norm} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {addCard,hasCard,removeCard,keyOf,dueCards,review,cardStats,allCards} from '../srs.js';

const THEMES=[['all','الكل'],['greet','تحيات'],['people','ناس'],['family','عائلة'],['time','وقت'],['food','ماكلة'],['shop','تسوق'],
 ['clothes','لبسة'],['home','سكن'],['work','خدمة'],['travel','سفر'],['health','صحة'],['body','الجسم'],['study','دراسة'],
 ['city','مدينة'],['weather','طقس'],['adj','صفات'],['verb','أفعال'],['q','سؤال'],['conn','ربط'],['prep','حروف'],['dir','اتجاه']];

export async function dictPage(){
  const d=await D.dict();
  const html=shell(`
  <div class="page">
    <div class="page-head">
      <div class="kicker">القاموس</div>
      <h1 class="h2">${d.length} كلمة، بالنطق الألماني</h1>
      <p class="lead" style="margin:0">كل كلمة معاها الجنس ديالها (der/die/das)، الجمع، والترجمة. اضغط 🔊 باش تسمع، و + باش تزيدها للبطاقات.</p>
    </div>
    <div class="searchbar">${ICON.search}<input id="q" placeholder="قلّب بالألمانية ولا بالعربية…" autocomplete="off"></div>
    <div class="filters" id="filters">${THEMES.map(([k,l],i)=>`<button class="${i===0?'on':''}" data-t="${k}">${l}</button>`).join('')}</div>
    <div class="row-between" style="margin-top:.6rem"><span class="tiny" id="count">${d.length} كلمة</span>
      <a class="btn btn-sm btn-ghost" href="#/cards">البطاقات ديالي (${cardStats().total})</a></div>
    <div class="dict-list" id="list"></div>
  </div>`,{active:'dict'});
  return {html,mount:(el)=>{
    const list=el.querySelector('#list'),q=el.querySelector('#q'),cnt=el.querySelector('#count');
    let theme='all';
    const draw=()=>{
      const term=norm(q.value);
      const items=d.filter(w=>(theme==='all'||w.theme===theme)&&(!term||norm(w.de).includes(term)||w.ar.includes(q.value.trim())));
      cnt.textContent=`${items.length} كلمة`;
      list.innerHTML=items.length?items.map(w=>{
        const art=/^(der|die|das)\s/.exec(w.de);
        return `<div class="dict-row">
          <div class="dw">
            <div class="w">${art?`<span class="art ${art[1]}">${art[1]}</span> `:''}${esc(w.de.replace(/^(der|die|das)\s/,''))}</div>
            <div class="ar">${esc(w.ar)}</div>
          </div>
          <span class="pl">${w.pl?esc(w.pl):''}</span>
          <button class="audio-btn" data-say="${esc(w.de)}" aria-label="اسمع">${ICON.speaker}</button>
          <button class="add-card ${hasCard(w.de)?'on':''}" data-card="${esc(w.de)}" data-ar="${esc(w.ar)}" data-pl="${esc(w.pl||'')}" aria-label="زيد">${hasCard(w.de)?'✓':'+'}</button>
        </div>`}).join(''):`<div class="dict-empty">ما لقيناش شي كلمة بهاد البحث. جرب كلمة أخرى.</div>`;
      list.querySelectorAll('[data-card]').forEach(b=>b.addEventListener('click',()=>{
        if(hasCard(b.dataset.card)){removeCard(keyOf(b.dataset.card));b.classList.remove('on');b.textContent='+';}
        else{addCard({de:b.dataset.card,ar:b.dataset.ar,pl:b.dataset.pl});b.classList.add('on');b.textContent='✓';toast('تزادت فالبطاقات');}
      }));
    };
    q.addEventListener('input',draw);
    el.querySelectorAll('#filters button').forEach(b=>b.addEventListener('click',()=>{
      el.querySelectorAll('#filters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');theme=b.dataset.t;draw();
    }));
    draw();
  }};
}

export async function cardsPage(){
  const due=dueCards();
  const st=cardStats();
  if(!st.total){
    return shell(`<div class="page page-narrow">
      <div class="page-head"><div class="kicker">البطاقات</div><h1 class="h2">ما عندكش بطاقات دابا</h1>
      <p class="lead" style="margin:0">منين كتلقى كلمة جديدة فالدرس ولا فالقاموس، اضغط على + وكتتزاد هنا. المراجعة كتجي حسب الجدول: الكلمة الصعيبة كترجع بكري.</p></div>
      <div class="quick" style="grid-template-columns:1fr 1fr">
        <a href="#/learn"><span>${ICON.book}</span><b>دخل للدروس</b><span>كل درس فيه 8 كلمات</span></a>
        <a href="#/dict"><span>${ICON.dict}</span><b>افتح القاموس</b><span>${(await D.dict()).length} كلمة</span></a>
      </div></div>`,{active:'cards'});
  }
  const queue=due.length?due:allCards().slice(0,20);
  const html=shell(`<div class="page page-narrow">
    <div class="page-head">
      <div class="kicker">البطاقات</div>
      <h1 class="h2">${due.length?`${due.length} كلمة للمراجعة`:'كلشي مراجع'}</h1>
      <div class="row" style="gap:.4rem;flex-wrap:wrap"><span class="chip">${st.total} بطاقة</span><span class="chip chip-ok">${st.known} متمكنة</span>${due.length?`<span class="chip chip-gold">${due.length} مستحقة</span>`:''}</div>
    </div>
    <div class="fc-bar" id="bar">${queue.slice(0,24).map(()=>'<i></i>').join('')}</div>
    <div class="fc-stage"><div class="fc" id="fc">
      <div class="fc-face" id="front"></div>
      <div class="fc-face fc-back" id="back"></div>
    </div></div>
    <div class="fc-rate">
      <button class="again" data-g="0">صعيبة</button>
      <button class="good" data-g="1">مزيانة</button>
      <button class="easy" data-g="2">سهلة</button>
    </div>
    <p class="tiny center" style="margin-top:.8rem">اضغط على البطاقة باش تقلبها. التقييم كيحدد إيمتى ترجع ليك.</p>
  </div>`,{active:'cards'});
  return {html,mount:(el)=>{
    let i=0;const fc=el.querySelector('#fc'),front=el.querySelector('#front'),back=el.querySelector('#back');
    const bars=el.querySelectorAll('#bar i');
    const draw=()=>{
      const c=queue[i];
      if(!c){
        front.innerHTML=`<div class="h3">سالات الجلسة ✓</div><div class="hint">${queue.length} بطاقة. عاود من بعد، ولا زيد كلمات جدد.</div>`;
        back.innerHTML='';return;
      }
      fc.classList.remove('flip');
      const art=/^(der|die|das)\s/.exec(c.de);
      front.innerHTML=`<div class="word">${art?`<span class="art ${art[1]}">${art[1]}</span> `:''}${esc(c.de.replace(/^(der|die|das)\s/,''))}</div>
        <div class="hint">${c.pl?esc(c.pl):''}</div>
        <button class="audio-btn" data-say="${esc(c.de)}" aria-label="اسمع">${ICON.speaker}</button>`;
      back.innerHTML=`<div class="ar">${esc(c.ar)}</div><div class="ex">${esc(c.de)}</div>`;
      bars.forEach((b,j)=>b.classList.toggle('done',j<i));
    };
    fc.addEventListener('click',e=>{if(e.target.closest('[data-say]'))return;fc.classList.toggle('flip');});
    el.querySelectorAll('[data-g]').forEach(b=>b.addEventListener('click',()=>{
      const c=queue[i];if(!c)return;
      review(c.k,+b.dataset.g);i++;draw();
    }));
    draw();
  }};
}
