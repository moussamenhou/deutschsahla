/* DeutschSahla — المطابقة: كلمة بلغة الموقع ومعناها العربي، من القاموس نفسه.
   لا شيء مُخترع هنا: الكلمات ومعانيها كما في القاموس، والزوج الصحيح يبقى ظاهراً. */
import {ICON,esc,store,toast,addXp, arN} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';
import {langAr} from '../data.js';

const shuffle=a=>a.slice().sort(()=>Math.random()-.5);
const N=6;

export default async function matchPage(){
  const all=await D.dict();
  const levels=['all',...[...new Set(all.map(w=>w.level).filter(Boolean))].sort()];
  const html=shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/dict">القاموس</a><span class="sep">/</span><span>المطابقة</span></div>
    <div class="page-head"><div class="kicker">تمرين</div>
      <h1 class="h2">طابق الكلمة بمعناها</h1>
      <p class="lead" style="margin:0">ست كلمات في كل دور، من القاموس. اضغط الكلمة ${langAr()} ثم معناها العربي. الزوج الصحيح يبقى مفتوحاً.</p>
      <div class="filters wrap" id="lv" style="margin-top:.6rem">
        ${levels.map((l,i)=>`<button class="${i===0?'on':''}" data-lv="${l}">${l==='all'?'كل المستويات':l}</button>`).join('')}
      </div>
    </div>
    <div id="board"></div>
  </div>`,{active:'dict'});
  return {html,mount:(el)=>{
    let lv='all',round=0,right=0;
    const board=el.querySelector('#board');
    el.querySelectorAll('#lv button').forEach(b=>b.addEventListener('click',()=>{
      el.querySelectorAll('#lv button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
      lv=b.dataset.lv;start();
    }));
    const pool=()=>{const p=all.filter(w=>w.de&&w.ar&&(lv==='all'||w.level===lv));return p.length>=N?p:all;};
    const start=()=>{
      const picks=shuffle(pool()).slice(0,N);
      const left=shuffle(picks),rightSide=shuffle(picks);
      let sel=null,matched=0,tries=0;
      board.innerHTML=`<div class="card card-pad">
        <div class="row-between"><span class="tiny">الدور ${round+1}</span><span class="tiny">صحيح: <b class="num" id="mt-right">0</b>/${N}</span></div>
        <div class="mt-grid" style="margin-top:.7rem">
          <div class="mt-col">${left.map((w,i)=>`<button class="mt-item" data-side="de" data-i="${i}" data-de="${esc(w.de)}">${esc(w.de.replace(/^(der|die|das)\s/,''))}</button>`).join('')}</div>
          <div class="mt-col">${rightSide.map((w,i)=>`<button class="mt-item" data-side="ar" data-i="${i}" data-de="${esc(w.de)}">${esc(w.ar)}</button>`).join('')}</div>
        </div>
        <p class="tiny" id="mt-fb" style="margin:.6rem 0 0"></p>
      </div>`;
      const fb=board.querySelector('#mt-fb'), counter=board.querySelector('#mt-right');
      board.querySelectorAll('.mt-item').forEach(btn=>btn.addEventListener('click',()=>{
        if(btn.classList.contains('done'))return;
        if(!sel){sel=btn;btn.classList.add('sel');return;}
        if(sel===btn){sel.classList.remove('sel');sel=null;return;}
        if(sel.dataset.side===btn.dataset.side){sel.classList.remove('sel');sel=btn;btn.classList.add('sel');return;}
        tries++;
        if(sel.dataset.de===btn.dataset.de){
          sel.classList.remove('sel');sel.classList.add('done');btn.classList.add('done');
          matched++;counter.textContent=matched;addXp(1);
          fb.textContent='';
          if(matched===N){
            round++;right+=matched===tries?1:0;
            board.insertAdjacentHTML('beforeend',`<div class="card card-pad" id="mt-sum" style="margin-top:.8rem;margin-bottom:6rem">
              <div class="h4">الدور كامل: ${matched} أزواج في ${tries} ${arN(tries,'attempt')}</div>
              <div class="row" style="gap:.4rem;margin-top:.6rem;flex-wrap:wrap">
                <button class="btn btn-primary btn-sm" id="mt-next">دور آخر</button>
                <a class="btn btn-ghost btn-sm" href="#/dict">إلى القاموس</a>
              </div></div>`);
            const sum=board.querySelector('#mt-sum');
            if(sum)sum.scrollIntoView({block:'center',behavior:'smooth'});
            board.querySelector('#mt-next').addEventListener('click',start);
            toast('أحسنت');
          }
        }else{
          btn.classList.add('bad');sel.classList.remove('sel');
          const wrong=sel;sel=null;
          setTimeout(()=>{btn.classList.remove('bad');wrong.classList.remove('bad');},450);
          fb.textContent='ليس هذا الزوج. جرّب مرة أخرى.';
        }
      }));
    };
    start();
  }};
}
