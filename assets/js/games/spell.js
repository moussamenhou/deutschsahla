/* DeutschSahla — game 5: spelling (hear the word, build it from letter tiles)
   The one skill the other rounds never ask for: writing the word, not just
   recognising it. ä ö ü ß are in the tray on purpose, and a wrong letter never
   costs the word outright — it costs the clean run. */
import {esc,ICON} from '../core.js';
import {shell} from '../ui.js';
import {spellPool,decoyLetters,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,mmss,playClip,byId} from './kit.js';

const ITEMS=5,LIMIT=22,DECOYS_N=3;

export default function spellGame(){
  const g=byId('spell');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const pool=await spellPool();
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
          <div class="gx-bar-row"><span class="tiny">كلمة <b class="num" data-n>1/${ITEMS}</b></span>
            <span class="tiny">صحيحة <span class="num" data-ok>0</span></span></div>
          <div id="q" class="gx-stage"></div>
          <p class="gx-hint">اسمع الكلمة، ثم اضغط حروفها بالترتيب. الحرف الغلط كيتمدّد، ما كيتحسبش.</p>`;

        const qBox=stage.querySelector('#q');
        const nEl=stage.querySelector('[data-n]'),okEl=stage.querySelector('[data-ok]');

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          if(itemStop){itemStop();itemStop=null;}
          clearTimers();
          const seconds=(Date.now()-t0)/1000;
          const rec={score,right,total:ITEMS,seconds:Math.round(seconds),missed:missed.slice(0,ITEMS)};
          const {improved,xp}=recordRound('spell',rec);
          stage.innerHTML=resultCard({id:'spell',score,right,total:ITEMS,seconds,improved,xp,missed:rec.missed,
            note:right>=5?'الإملاء عندك مضبوط، حتى مع ä ö ü ß.':(right>=3?'جيد. الحروف اللي فيها نقط (ä ö ü) هي اللي كتطيحك.':'راجع الإملاء: الحرف اللي كتسمعو ماشي هو اللي كتكتبو دائماً.')});
        };

        /* one word: the tray holds its letters plus three decoys */
        const ask=()=>{
          const item=round[idx];
          if(!item){finish();return;}
          const word=item.bare;
          const letters=[...word];
          const tray=shuffle([...letters,...Array.from({length:DECOYS_N},()=>
            decoyLetters()[Math.floor(Math.random()*decoyLetters().length)])].map((ch,i)=>({i,ch,used:false})));
          let pos=0,errors=0,settled=false,leftSec=LIMIT;

          qBox.innerHTML=`
            <div class="gx-q">
              <div class="q-num">كلمة ${idx+1} من ${ITEMS} · ${letters.length} حروف</div>
              <div class="gx-listen">
                <button class="gx-play" data-clip="${esc(item.de)}" aria-label="اسمع الكلمة">${ICON.speaker}</button>
                <div class="gx-listen-txt"><b>${esc(item.ar)}</b><span class="tiny">اسمع، وشوف المعنى، وركّب الكلمة</span></div>
              </div>
              <div class="gx-slots" dir="ltr" data-slots style="--n:${letters.length}">${letters.map((ch,i)=>
                `<span class="gx-slot-l" data-s="${i}"></span>`).join('')}</div>
              <div class="gx-tray" dir="ltr" data-tray>${tray.map(k=>
                `<button class="gx-key" data-k="${k.i}" lang="${latLang()}">${esc(k.ch)}</button>`).join('')}</div>
            </div>`;

          const slots=[...qBox.querySelectorAll('.gx-slot-l')];
          const keys=[...qBox.querySelectorAll('.gx-key')];
          nEl.textContent=`${idx+1}/${ITEMS}`;
          setClock(stage,mmss(LIMIT));setBar(stage,1);

          const playBtn=qBox.querySelector('.gx-play');
          playClip(item.de,playBtn).then(ok=>{if(!ok)playBtn.classList.add('tap');});
          playBtn.addEventListener('click',()=>{playBtn.classList.remove('tap');playClip(item.de,playBtn);});

          const settle=(clean,timeout)=>{
            if(settled)return;settled=true;
            if(itemStop){itemStop();itemStop=null;}
            clearTimers();
            if(clean){
              const bonus=Math.round(Math.max(0,leftSec)/LIMIT*40);
              score+=100+bonus;right++;setScore(stage,score);okEl.textContent=right;
            }else if(!timeout){
              score+=30;setScore(stage,score);
            }
            if(!clean)missed.push({de:item.de,ar:item.ar,
              note:(timeout?'سالا الوقت':'فيه حرف غلط')+' · الصحيح: '+word});
            /* show the word as it is written, letters that were missed in red */
            const got=slots.map(s=>s.textContent);
            qBox.querySelector('[data-slots]').innerHTML=[...word].map((ch,i)=>
              `<span class="gx-slot-l on ${got[i]===ch?'':'no'}">${esc(ch)}</span>`).join('');
            qBox.querySelector('[data-tray]').innerHTML='';
            later(()=>{idx++;ask();},clean?800:1400);
          };

          keys.forEach(btn=>btn.addEventListener('click',()=>{
            if(settled||btn.classList.contains('used'))return;
            const ch=btn.textContent;
            if(ch===word[pos]){
              btn.classList.add('used');btn.disabled=true;
              slots[pos].textContent=ch;slots[pos].classList.add('on');
              pos++;
              if(pos>=word.length)settle(errors===0,false);
            }else{
              errors++;
              btn.classList.add('bad');
              later(()=>btn.classList.remove('bad'),360);
            }
          }));

          if(itemStop)itemStop();
          itemStop=countdown({seconds:LIMIT,onTick:(l,f)=>{
            leftSec=l;setClock(stage,mmss(l));setBar(stage,f);
          },onEnd:()=>{if(!settled)settle(false,true);}});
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
