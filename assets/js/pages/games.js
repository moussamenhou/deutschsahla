/* DeutschSahla — games index (#/play) and the round routes */
import {ICON,esc, arN, grp} from '../core.js';
import {shell} from '../ui.js';
import {games,bestOf,lastOf,playsOf,fmt,GICON} from '../games/kit.js';
import * as D from '../data.js';
import pairsGame from '../games/pairs.js';
import listenGame from '../games/listen.js';
import buildGame from '../games/build.js';
import blitzGame from '../games/blitz.js';
import spellGame from '../games/spell.js';
import clozeGame from '../games/cloze.js';
import memoryGame from '../games/memory.js';
import dialogGame from '../games/dialog.js';

const FACTORY={pairs:pairsGame,listen:listenGame,build:buildGame,blitz:blitzGame,
  spell:spellGame,cloze:clozeGame,memory:memoryGame,dialog:dialogGame};

export function playPage(id){
  const make=FACTORY[id];
  if(!make)return gamesIndex();
  return make();
}

function card(g){
  const best=bestOf(g.id),plays=playsOf(g.id),last=lastOf(g.id);
  return `<a class="gx-card" href="${g.href}">
    <div class="gx-card-top">
      <span class="gx-ic">${GICON[g.icon]||ICON[g.icon]||ICON.target}</span>
      <span class="gx-dur">${esc(g.dur)}</span>
    </div>
    <b class="gx-card-title">${esc(g.title)}</b>
    <p class="gx-card-line">${esc(g.line)}</p>
    <div class="gx-card-foot">
      <span class="tiny">${plays?`${plays} ${plays===1?'جولة':'جولات'}${last&&last.score===best?'':' · آخر نقطة '+fmt(last?last.score:0)}`:'لم تلعبها بعد'}</span>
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
      <h1 class="h2">ثماني ألعاب، كل واحدة حوالي دقيقة</h1>
      <p class="lead" style="margin:0">الكلمات نفسها والجمل نفسها والحوارات نفسها الموجودة في الدروس والقاموس، لكن في شكل لعبة قصيرة. كل جولة بين دقيقة ودقيقتين، والنقطة تبقى محفوظة في هذا الجهاز.</p>
      ${plays?`<div class="row" style="gap:.4rem;flex-wrap:wrap;margin-top:.2rem">
        <span class="chip">${plays} جولة</span>
        <span class="chip chip-gold">مجموع أفضل النقاط <b class="num">${fmt(bestTotal)}</b></span>
      </div>`:''}
    </div>
    <div class="gx-grid">${list.map(card).join('')}</div>
    <div class="gx-note-card">
      <div class="h4">كيف تعمل</div>
      <ul class="list-plain" style="margin-top:.5rem">
        <li><span class="ic">·</span><span>الكلمات من القاموس (${grp(totalWords)} ${arN(totalWords,'word')})، والجمل والتصريف والحوارات من الدروس. ولا يوجد أي محتوى مصنوع للعبة وحدها.</span></li>
        <li><span class="ic">·</span><span>كل جولة تنتهي بنتيجة قصيرة ولائحة بما فاتك، لتعرف إلى ماذا تعود.</span></li>
        <li><span class="ic">·</span><span>النقاط وXP تُضاف إلى حسابك مثل أي تدريب آخر في الموقع.</span></li>
      </ul>
    </div>
  </div>`,{active:'play'});
}
