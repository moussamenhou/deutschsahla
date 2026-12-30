import {ICON,esc,store,toast,norm} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {addCard,hasCard,removeCard,keyOf,cardStats} from '../srs.js';

const THEMES=[['all','الكل'],['greet','تحيات'],['people','ناس'],['family','عائلة'],['time','وقت'],['food','ماكلة'],['shop','تسوق'],
 ['clothes','لبسة'],['home','سكن'],['work','خدمة'],['travel','سفر'],['health','صحة'],['body','الجسم'],['study','دراسة'],
 ['city','مدينة'],['weather','طقس'],['adj','صفات'],['verb','أفعال'],['q','سؤال'],['conn','ربط'],['prep','حروف'],['dir','اتجاه']];

export async function dictPage(){
  const d=await D.dict();
  const html=shell(`
  <div class="page">
    <div class="page-head">
      <div class="kicker">القاموس</div>
      <h1 class="h2">${d.length} كلمة${D.getLang()==='en'?' بالإنجليزية':D.getLang()==='fr'?'، بالنطق الفرنسي':'، بالنطق الألماني'}</h1>
      <p class="lead" style="margin:0">${D.getLang()==='en'?'كل كلمة معاها الترجمة والجمع، والنطق بالإنجليزية. اضغط 🔊 باش تسمع.':D.getLang()==='fr'?'كل كلمة معاها الجنس ديالها (le / la)، الجمع، والترجمة. اضغط 🔊 باش تسمع، و + باش تزيدها للبطاقات.':'كل كلمة معاها الجنس ديالها (der/die/das)، الجمع، والترجمة. اضغط 🔊 باش تسمع، و + باش تزيدها للبطاقات.'}</p>
    </div>
    <div class="searchbar">${ICON.search}<input id="q" placeholder="${D.getLang()==='en'?'قلّب بالإنجليزية ولا بالعربية…':D.getLang()==='fr'?'قلّب بالفرنسية ولا بالعربية…':'قلّب بالألمانية ولا بالعربية…'}" autocomplete="off"></div>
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
          ${D.getLang()==='en'?'':`<button class="add-card ${hasCard(w.de)?'on':''}" data-card="${esc(w.de)}" data-ar="${esc(w.ar)}" data-pl="${esc(w.pl||'')}" aria-label="زيد">${hasCard(w.de)?ICON.check:ICON.plus}</button>`}
        </div>`}).join(''):`<div class="dict-empty">ما لقيناش شي كلمة بهاد البحث. جرب كلمة أخرى.</div>`;
      list.querySelectorAll('[data-card]').forEach(b=>b.addEventListener('click',()=>{
        if(hasCard(b.dataset.card)){removeCard(keyOf(b.dataset.card));b.classList.remove('on');b.innerHTML=ICON.plus;}
        else{addCard({de:b.dataset.card,ar:b.dataset.ar,pl:b.dataset.pl});b.classList.add('on');b.innerHTML=ICON.check;toast('تزادت فالبطاقات');}
      }));
    };
    q.addEventListener('input',draw);
    el.querySelectorAll('#filters button').forEach(b=>b.addEventListener('click',()=>{
      el.querySelectorAll('#filters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');theme=b.dataset.t;draw();
    }));
    draw();
  }};
}
