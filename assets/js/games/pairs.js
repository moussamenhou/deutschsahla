/* DeutschSahla — game 1: matching pairs (German word vs Arabic meaning, against the clock) */
import {esc, arN} from '../core.js';
import {shell} from '../ui.js';
import {words,pairPool,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,fmt,mmss,byId} from './kit.js';

const PAIRS=6,ROUND=75;

export default function pairsGame(){
  const g=byId('pairs');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const pool=pairPool(await words());
      let stop=null;

      const run=()=>{
        if(stop){stop();stop=null;}
        const chosen=shuffle(pool).slice(0,PAIRS);
        const pairs=chosen.map((w,i)=>({i,w,matched:false,errs:0}));
        const tiles=[];
        pairs.forEach(p=>{
          tiles.push({p:p.i,side:'de',text:p.w.de});
          tiles.push({p:p.i,side:'ar',text:p.w.ar});
        });
        const board=shuffle(tiles);
        let score=0,sel=[],matched=0,done=false,left=ROUND,locked=false;
        const t0=Date.now();

        stage.innerHTML=`
          ${roundHead({label:g.title,clock:'0:00',score:0})}
          ${timebar}
          <div class="gx-bar-row"><span class="tiny">أزواج <b class="num" data-pairs>0/${PAIRS}</b></span>
            <span class="tiny">صحيح <span class="num" data-ok>0</span> · خطأ <span class="num" data-bad>0</span></span></div>
          <div class="gx-board">${board.map((t,j)=>`
            <button class="gx-tile" data-j="${j}" data-p="${t.p}">
              ${t.side==='de'?`<span class="de" lang="${latLang()}">${esc(t.text)}</span>`:`<span class="gx-ar">${esc(t.text)}</span>`}
            </button>`).join('')}</div>
          <p class="gx-hint">اضغط على الكلمة ${({de:'الألمانية',en:'الإنجليزية',fr:'الفرنسية'})[latLang()]||'الألمانية'} ومعناها. الزوج الصحيح يبقى محلولاً.</p>`;

        const tilesEl=[...stage.querySelectorAll('.gx-tile')];
        const pairN=stage.querySelector('[data-pairs]');
        const okEl=stage.querySelector('[data-ok]'),badEl=stage.querySelector('[data-bad]');
        let ok=0,bad=0;

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          const cleared=matched===PAIRS;
          const bonus=cleared?Math.round(left*5):0;
          score+=bonus;
          const missed=pairs.filter(p=>!p.matched||p.errs>0)
            .map(p=>({de:p.w.de,ar:p.w.ar,note:p.matched?'تداركتها بعد':''}));
          const seconds=(Date.now()-t0)/1000;
          const rec={score,right:matched,total:PAIRS,seconds:Math.round(seconds),missed:missed.slice(0,PAIRS)};
          const {improved,xp}=recordRound('pairs',rec);
          stage.innerHTML=resultCard({
            id:'pairs',score,right:matched,total:PAIRS,seconds,improved,xp,missed:rec.missed,
            note:cleared?`كمّلت قبل الوقت، وبونوس ${fmt(bonus)} ${arN(fmt(bonus),'point')}.`:'سالا الوقت قبل ما تكمل كل الأزواج.'
          });
        };

        const onTick=(l,f)=>{
          left=l;setClock(stage,mmss(l));
          setBar(stage,f);
        };
        stop=countdown({seconds:ROUND,onTick,onEnd:finish});

        stage.querySelector('.gx-board').addEventListener('click',e=>{
          const btn=e.target.closest('.gx-tile');
          if(!btn||done||locked||btn.classList.contains('on'))return;
          const j=+btn.dataset.j,t=board[j];
          if(btn.classList.contains('sel')){
            btn.classList.remove('sel');
            sel=sel.filter(x=>x!==j);return;
          }
          btn.classList.add('sel');sel.push(j);
          if(sel.length<2)return;

          const [a,b]=sel.map(x=>board[x]);
          const ea=tilesEl[sel[0]],eb=tilesEl[sel[1]];
          sel=[];
          if(a.p===b.p&&a.side!==b.side){
            locked=true;
            ea.classList.remove('sel');eb.classList.remove('sel');
            ea.classList.add('on');eb.classList.add('on');
            const p=pairs[a.p];p.matched=true;matched++;
            score+=100;ok++;setScore(stage,score);
            pairN.textContent=`${matched}/${PAIRS}`;okEl.textContent=ok;
            locked=false;
            if(matched===PAIRS)finish();
          }else{
            locked=true;
            ea.classList.remove('sel');eb.classList.remove('sel');
            ea.classList.add('bad');eb.classList.add('bad');
            score=Math.max(0,score-15);bad++;
            pairs[a.p].errs++;pairs[b.p].errs++;
            setScore(stage,score);badEl.textContent=bad;
            setTimeout(()=>{ea.classList.remove('bad');eb.classList.remove('bad');locked=false;},420);
          }
        });

        setScore(stage,0);setClock(stage,mmss(ROUND));
      };
      /* replay from the result card starts a fresh round */
      stage.addEventListener('click',e=>{if(e.target.closest('[data-replay]'))run();});
      run();
      return ()=>{if(stop)stop();};
    }
  };
}
