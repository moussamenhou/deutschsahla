/* Almaniti — games index (#/play) and the four round routes */
import {ICON,esc} from '../core.js';
import {shell} from '../ui.js';
import {games,bestOf,lastOf,playsOf,fmt} from '../games/kit.js';
import * as D from '../data.js';
import pairsGame from '../games/pairs.js';
import listenGame from '../games/listen.js';
import buildGame from '../games/build.js';
import blitzGame from '../games/blitz.js';

const FACTORY={pairs:pairsGame,listen:listenGame,build:buildGame,blitz:blitzGame};

export function playPage(id){
  const make=FACTORY[id];
  if(!make)return gamesIndex();
  return make();
}

function card(g){
  const best=bestOf(g.id),plays=playsOf(g.id),last=lastOf(g.id);
  return `<a class="gx-card" href="${g.href}">
    <div class="gx-card-top">
      <span class="gx-ic">${ICON[g.icon]||ICON.target}</span>
      <span class="gx-dur">${esc(g.dur)}</span>
    </div>
    <b class="gx-card-title">${esc(g.title)}</b>
    <p class="gx-card-line">${esc(g.line)}</p>
    <div class="gx-card-foot">
      <span class="tiny">${plays?`${plays} ${plays===1?'جولة':'جولات'}${last&&last.score===best?'':' · آخر نقطة '+fmt(last?last.score:0)}`:'مازال ما لعبتيهاش'}</span>
      <span class="gx-card-go">${plays?`أفضل <b class="num">${fmt(best)}</b>`:'اللعب'} ${ICON.arrow}</span>
    </div>
  </a>`;
}

export async function gamesIndex(){
  const totalWords=(await D.dict()).length;
  const list=games();
  const plays=list.reduce((n,g)=>n+playsOf(g.id),0);
  const bestTotal=list.reduce((n,g)=>n+bestOf(g.id),0);
  return shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">تدريب</div>
      <h1 class="h2">أربع ألعاب، كل واحدة فدقيقة</h1>
      <p class="lead" style="margin:0">نفس الكلمات ونفس الجمل اللي فالدروس والقاموس، ولكن بشكل لعبة قصيرة. كل جولة بين 60 و90 ثانية، والنقطة كتبقى محفوظة فهاد الجهاز.</p>
      ${plays?`<div class="row" style="gap:.4rem;flex-wrap:wrap;margin-top:.2rem">
        <span class="chip">${plays} جولة</span>
        <span class="chip chip-gold">مجموع أحسن النقط <b class="num">${fmt(bestTotal)}</b></span>
      </div>`:''}
    </div>
    <div class="gx-grid">${list.map(card).join('')}</div>
    <div class="gx-note-card">
      <div class="h4">كيفاش كتخدم</div>
      <ul class="list-plain" style="margin-top:.5rem">
        <li><span class="ic">·</span><span>الكلمات من القاموس (${totalWords} كلمة) والجمل من الدروس. ما كاين حتى محتوى مصنوع للعبة بوحدها.</span></li>
        <li><span class="ic">·</span><span>كل جولة كتسالا بنتيجة قصيرة وليستة باللي فاتك، باش تعرف على شنو ترجع.</span></li>
        <li><span class="ic">·</span><span>النقط وXP كيتزادو فحسابك بحال أي تدريب آخر فالموقع.</span></li>
      </ul>
    </div>
  </div>`,{active:'play'});
}
