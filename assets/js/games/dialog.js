/* DeutschSahla — game 6: put the conversation back in order (Dialog ordnen)
   The only round that works above the sentence: four lines of a real lesson dialog
   arrive shuffled, and the learner rebuilds who answers what. The speaker is hidden
   in the pile on purpose — once a line lands, the bubble shows who said it. */
import {esc,ICON} from '../core.js';
import {shell} from '../ui.js';
import {dialogs,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,mmss,byId} from './kit.js';

const ITEMS=3,LIMIT=35,LINES=4;

export default function dialogGame(){
  const g=byId('dialog');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const pool=(await dialogs()).filter(d=>d.lines.length>=LINES);
      let stop=null,itemStop=null,timers=[];

      const clearTimers=()=>{timers.forEach(t=>clearTimeout(t));timers=[];};
      const later=(fn,ms)=>{const t=setTimeout(fn,ms);timers.push(t);return t;};

      const run=()=>{
        if(stop){stop();stop=null;}
        if(itemStop){itemStop();itemStop=null;}
        clearTimers();
        const round=shuffle(pool).slice(0,ITEMS);
        let idx=0,score=0,right=0,done=false,missed=[];
        const t0=Date.now();

        stage.innerHTML=`
          ${roundHead({label:g.title,clock:mmss(LIMIT),score:0})}
          ${timebar}
          <div class="gx-bar-row"><span class="tiny">حوار <b class="num" data-n>1/${ITEMS}</b></span>
            <span class="tiny">صحيح <span class="num" data-ok>0</span></span></div>
          <div id="q" class="gx-stage"></div>
          <p class="gx-hint">الجمل مخلوطة. اضغطها بالترتيب اللي تقال بيه الحوار.</p>`;

        const qBox=stage.querySelector('#q');
        const nEl=stage.querySelector('[data-n]'),okEl=stage.querySelector('[data-ok]');

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          if(itemStop){itemStop();itemStop=null;}
          clearTimers();
          const seconds=(Date.now()-t0)/1000;
          const rec={score,right,total:ITEMS,seconds:Math.round(seconds),missed:missed.slice(0,ITEMS)};
          const {improved,xp}=recordRound('dialog',rec);
          stage.innerHTML=resultCard({id:'dialog',score,right,total:ITEMS,seconds,improved,xp,missed:rec.missed,
            note:right>=3?'كتتبع الحوار من أول جملة. هادي هي مهارة المحادثة.':(right>=2?'جيد. غالباً كتضيع فالجملة اللي كتردّ.':'راجع الحوار: أول جملة كتحدد واش اللي جاي سؤال ولا جواب.')});
        };

        const ask=()=>{
          const d=round[idx];
          if(!d){finish();return;}
          /* a window of four consecutive lines: the start or the end of the dialog,
             so the piece reads as a whole exchange and not as a fragment */
          const maxStart=d.lines.length-LINES;
          const start=Math.random()<0.6?0:Math.floor(Math.random()*(maxStart+1));
          const lines=d.lines.slice(start,start+LINES);
          const order=shuffle(lines.map((l,i)=>({...l,i})));
          /* two speakers, two sides: the first voice that appears takes the right */
          const sides=new Map();
          lines.forEach(l=>{if(!sides.has(l.who))sides.set(l.who,sides.size%2===0?'a':'b');});
          let next=0,errors=0,settled=false,leftSec=LIMIT;

          qBox.innerHTML=`
            <div class="gx-q">
              <div class="q-num">حوار ${idx+1} من ${ITEMS} · ${esc(d.title)}</div>
              <div class="gx-dlg-empty" data-empty>هنا كيتجمّع الحوار بالترتيب</div>
              <div class="gx-dlg" data-talk></div>
              <div class="gx-pool" data-pool>${order.map(l=>
                `<button class="gx-line" data-i="${l.i}">
                  <span class="de" lang="${latLang()}">${esc(l.de)}</span>
                  <span class="gx-line-ar">${esc(l.ar)}</span>
                </button>`).join('')}</div>
            </div>`;

          const talk=qBox.querySelector('[data-talk]');
          nEl.textContent=`${idx+1}/${ITEMS}`;
          setClock(stage,mmss(LIMIT));setBar(stage,1);

          const settle=()=>{
            if(settled)return;settled=true;
            if(itemStop){itemStop();itemStop=null;}
            clearTimers();
            if(errors===0){
              const bonus=Math.round(Math.max(0,leftSec)/LIMIT*50);
              score+=150+bonus;right++;setScore(stage,score);okEl.textContent=right;
            }else{
              score+=60;setScore(stage,score);
              missed.push({de:lines[0].de,ar:lines[0].ar,note:'الحوار: '+d.title});
            }
            qBox.querySelectorAll('.gx-line').forEach(b=>{b.disabled=true;b.classList.add('fade')});
            later(()=>{idx++;ask();},errors===0?900:1600);
          };

          qBox.querySelector('[data-pool]').addEventListener('click',e=>{
            const b=e.target.closest('.gx-line');
            if(!b||settled||b.classList.contains('taken'))return;
            if(+b.dataset.i===next){
              const l=lines[next];
              b.classList.add('taken');
              const empty=qBox.querySelector('[data-empty]');
              if(empty)empty.remove();
              talk.insertAdjacentHTML('beforeend',`<div class="gx-bub ${sides.get(l.who)}">
                <span class="gx-who">${esc(l.who)}</span>
                <span class="de" lang="${latLang()}">${esc(l.de)}</span>
                <span class="gx-bub-ar">${esc(l.ar)}</span>
              </div>`);
              next++;
              if(next>=lines.length)settle();
            }else{
              errors++;
              b.classList.add('bad');
              later(()=>b.classList.remove('bad'),380);
            }
          });

          if(itemStop)itemStop();
          itemStop=countdown({seconds:LIMIT,onTick:(l,f)=>{
            leftSec=l;setClock(stage,mmss(l));setBar(stage,f);
          },onEnd:()=>{
            if(settled)return;
            /* time out: the rest of the dialog is shown in its order, then we move on */
            errors++;
            const empty=qBox.querySelector('[data-empty]');
            if(empty)empty.remove();
            lines.slice(next).forEach(l=>{
              talk.insertAdjacentHTML('beforeend',`<div class="gx-bub ${sides.get(l.who)} late">
                <span class="gx-who">${esc(l.who)}</span>
                <span class="de" lang="${latLang()}">${esc(l.de)}</span>
                <span class="gx-bub-ar">${esc(l.ar)}</span>
              </div>`);
            });
            settle();
          }});
        };

        setScore(stage,0);
        ask();
      };

      stage.addEventListener('click',e=>{if(e.target.closest('[data-replay]'))run();});
      run();
      return ()=>{if(stop)stop();if(itemStop)itemStop();clearTimers();};
    }
  };
}
