/* DeutschSahla — game 2: listening quiz (a clip plays, pick the word or the meaning) */
import {ICON,esc} from '../core.js';
import {shell} from '../ui.js';
import {audioPool,near,uniqueBy,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,mmss,playClip,byId} from './kit.js';

const ITEMS=8,PER_ITEM=11;

export default function listenGame(){
  const g=byId('listen');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const pool=await audioPool();
      let stop=null,itemStop=null;

      const run=()=>{
        if(stop){stop();stop=null;}
        if(itemStop){itemStop();itemStop=null;}
        const round=shuffle(pool).slice(0,ITEMS).map((w,i)=>({w,mode:i%2?'meaning':'word'}));
        let idx=0,score=0,right=0,answered=false,missed=[],done=false,leftSec=PER_ITEM;
        const t0=Date.now();

        stage.innerHTML=`
          ${roundHead({label:g.title,clock:mmss(PER_ITEM),score:0})}
          ${timebar}
          <div class="gx-bar-row"><span class="tiny">سؤال <b class="num" data-n>1/${ITEMS}</b></span>
            <span class="tiny">صحيح <span class="num" data-ok>0</span></span></div>
          <div id="q" class="gx-stage"></div>
          <p class="gx-hint">كل سؤال له ${PER_ITEM} ثانية. ويمكنك إعادة الاستماع بلا حدود.</p>`;

        const qBox=stage.querySelector('#q');
        const nEl=stage.querySelector('[data-n]'),okEl=stage.querySelector('[data-ok]');

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          if(itemStop){itemStop();itemStop=null;}
          const seconds=(Date.now()-t0)/1000;
          const rec={score,right,total:ITEMS,seconds:Math.round(seconds),missed:missed.slice(0,ITEMS)};
          const {improved,xp}=recordRound('listen',rec);
          stage.innerHTML=resultCard({id:'listen',score,right,total:ITEMS,seconds,improved,xp,missed:rec.missed,
            note:right>=8?'أذنك صارت تسمع الفرق بين الكلمات.':(right>=5?'جيد، لكن بعض الحروف ما زالت تختلط عليك.':'أعد الجولة، واستمع إلى الكلمة مرتين قبل أن تختار.')});
        };

        const ask=()=>{
          const item=round[idx];
          if(!item){finish();return;}
          answered=false;
          const w=item.w;
          const askWord=item.mode==='word';
          const key=askWord?'de':'ar';
          let opts=uniqueBy(near(pool,w,12),key)
            .filter(o=>askWord?o.de!==w.de:o.ar!==w.ar)
            .slice(0,3);
          opts.push(w);
          opts=shuffle(opts);

          qBox.innerHTML=`
            <div class="gx-q">
              <div class="q-num">كلمة ${idx+1} من ${ITEMS}</div>
              <div class="gx-listen">
                <button class="gx-play" data-clip="${esc(w.de)}" aria-label="اسمع الكلمة">${ICON.speaker}</button>
                <div class="gx-listen-txt"><b>${askWord?'ما الكلمة التي سمعت؟':'ما معناها؟'}</b><span class="tiny">اضغط لإعادة الاستماع</span></div>
              </div>
              <div class="gx-opts">${opts.map((o,j)=>`
                <button class="gx-opt" data-j="${j}" data-ok="${o.de===w.de?1:0}">
                  ${askWord?`<span class="de" lang="${latLang()}">${esc(o.de)}</span>`:`<span class="gx-opt-ar">${esc(o.ar)}</span>`}
                </button>`).join('')}</div>
            </div>`;
          nEl.textContent=`${idx+1}/${ITEMS}`;
          setClock(stage,mmss(PER_ITEM));
          setBar(stage,1);
          const playBtn=qBox.querySelector('.gx-play');
          playClip(w.de,playBtn).then(ok=>{if(!ok)playBtn.classList.add('tap');});
          playBtn.addEventListener('click',()=>{playBtn.classList.remove('tap');playClip(w.de,playBtn);});

          if(itemStop)itemStop();
          itemStop=countdown({seconds:PER_ITEM,onTick:(l,f)=>{
            leftSec=l;setClock(stage,mmss(l));setBar(stage,f);
          },onEnd:()=>{
            if(answered)return;
            answered=true;
            if(itemStop){itemStop();itemStop=null;}
            qBox.querySelectorAll('.gx-opt').forEach(b=>{
              b.disabled=true;
              if(b.dataset.ok==='1')b.classList.add('right');
            });
            missed.push({de:w.de,ar:w.ar,note:'سالا الوقت'});
            setTimeout(()=>{idx++;ask();},900);
          }});
        };

        qBox.addEventListener('click',e=>{
          const b=e.target.closest('.gx-opt');
          if(!b||answered)return;
          answered=true;
          if(itemStop){itemStop();itemStop=null;}
          const ok=b.dataset.ok==='1';
          const item=round[idx],w=item.w;
          qBox.querySelectorAll('.gx-opt').forEach(x=>{
            x.disabled=true;
            if(x.dataset.ok==='1')x.classList.add('right');
          });
          if(ok){
            const bonus=Math.round(Math.max(0,leftSec)/PER_ITEM*60);
            score+=100+bonus;right++;
            setScore(stage,score);okEl.textContent=right;
          }else{
            b.classList.add('wrong');
            missed.push({de:w.de,ar:w.ar,note:''});
          }
          setTimeout(()=>{idx++;ask();},ok?650:1100);
        });

        setScore(stage,0);
        ask();
      };

      stage.addEventListener('click',e=>{if(e.target.closest('[data-replay]'))run();});
      run();
      return ()=>{if(stop)stop();if(itemStop)itemStop();};
    }
  };
}
