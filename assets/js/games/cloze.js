/* DeutschSahla — game 8: finish the sentence (Lücken)
   Every item is a fill exercise the lessons already carry: a sentence with a gap and
   the hint that decides which form belongs there. The distractor is another form of
   another word from the same course, so only the hint can settle it — and when the
   answer is wrong the lesson's own explanation is what comes back. */
import {esc} from '../core.js';
import {shell} from '../ui.js';
import {gaps,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,mmss,byId} from './kit.js';

const ITEMS=6,LIMIT=15;

export default function clozeGame(){
  const g=byId('cloze');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const pool=await gaps();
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
          <div class="gx-bar-row"><span class="tiny">جملة <b class="num" data-n>1/${ITEMS}</b></span>
            <span class="tiny">صحيحة <span class="num" data-ok>0</span></span></div>
          <div id="q" class="gx-stage"></div>
          <p class="gx-hint">الجملة من الدروس، والكلمة اللي بين قوسين هي اللي كتحدد الجواب.</p>`;

        const qBox=stage.querySelector('#q');
        const nEl=stage.querySelector('[data-n]'),okEl=stage.querySelector('[data-ok]');

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          if(itemStop){itemStop();itemStop=null;}
          clearTimers();
          const seconds=(Date.now()-t0)/1000;
          const rec={score,right,total:ITEMS,seconds:Math.round(seconds),missed:missed.slice(0,ITEMS)};
          const {improved,xp}=recordRound('cloze',rec);
          stage.innerHTML=resultCard({id:'cloze',score,right,total:ITEMS,seconds,improved,xp,missed:rec.missed,
            note:right>=5?'الصيغة كتجيلك وحدها. هادي هي اللي كتحتاج فالامتحان.':(right>=3?'جيد. شوف الفعل: شكون الفاعل، وعلى أي ضمير كيرجع.':'خود وقتك مع الفعل: الفاعل هو اللي كيحدد الصيغة.')});
        };

        /* two wrong answers that are real words of this course, and never a word
           that already sits in the sentence */
        const decoysFor=(item)=>{
          const out=[],seen=new Set([item.a.toLowerCase()]);
          const inSentence=new Set(item.q.toLowerCase().replace(/[.,!?;:„“"'()]/g,'').split(/\s+/));
          /* a noun is capitalised and a preposition is not: a distractor that does
             not share the answer's capital letter gives the item away */
          const cap=ch=>ch===ch.toUpperCase()&&ch!==ch.toLowerCase();
          const same=shuffle(pool).filter(o=>o.a!==item.a&&cap(o.a[0])===cap(item.a[0]));
          const rest=shuffle(pool).filter(o=>o.a!==item.a&&cap(o.a[0])!==cap(item.a[0]));
          for(const other of [...same,...rest]){
            const k=other.a.toLowerCase();
            if(seen.has(k)||inSentence.has(k))continue;
            if(Math.abs(other.a.length-item.a.length)>4)continue;
            seen.add(k);out.push(other.a);
            if(out.length>=2)break;
          }
          return out;
        };

        const ask=()=>{
          const item=round[idx];
          if(!item){finish();return;}
          const hint=(item.q.match(/\(([^)]+)\)/)||[])[1]||'';
          const sentence=item.q.replace(/\s*\([^)]+\)\s*$/,'').trim();
          const segs=sentence.split('___');
          const options=shuffle([item.a,...decoysFor(item)]);
          let settled=false,leftSec=LIMIT;

          qBox.innerHTML=`
            <div class="gx-q">
              <div class="q-num">جملة ${idx+1} من ${ITEMS}${item.title?' · '+esc(item.title):''}</div>
              <div class="gx-cloze" dir="ltr">${segs.map((t,i)=>
                (i?`<span class="gx-blank">…</span>`:'')+`<span class="de" lang="${latLang()}">${esc(t)}</span>`).join('')}</div>
              ${hint?`<div class="gx-hint-chip"><span>${/[\u0600-\u06FF]/.test(hint)?'المعنى':'المطلوب'}</span><b dir="auto">${esc(hint)}</b></div>`:''}
              <div class="gx-opts" data-opts>${options.map(o=>
                `<button class="gx-opt" data-v="${esc(o)}"><span class="de" lang="${latLang()}">${esc(o)}</span></button>`).join('')}</div>
              <div data-fb></div>
            </div>`;

          const optsBox=qBox.querySelector('[data-opts]');
          const fb=qBox.querySelector('[data-fb]');
          nEl.textContent=`${idx+1}/${ITEMS}`;
          setClock(stage,mmss(LIMIT));setBar(stage,1);

          const settle=(ok,timedOut)=>{
            if(settled)return;settled=true;
            if(itemStop){itemStop();itemStop=null;}
            clearTimers();
            optsBox.querySelectorAll('.gx-opt').forEach(b=>{
              b.disabled=true;
              if(b.dataset.v===item.a)b.classList.add('right');
            });
            if(ok){
              const bonus=Math.round(Math.max(0,leftSec)/LIMIT*50);
              score+=100+bonus;right++;setScore(stage,score);okEl.textContent=right;
            }else{
              missed.push({de:sentence.replace('___',item.a),ar:item.why||'الصحيح: '+item.a,
                note:[timedOut?'سالا الوقت':'',item.title].filter(Boolean).join(' · ')});
              if(item.why)fb.innerHTML=`<div class="gx-wrong"><span class="de" lang="${latLang()}">${esc(item.a)}</span><span>${esc(item.why)}</span></div>`;
              else fb.innerHTML=`<div class="gx-wrong"><span>الصحيح: <b class="de" lang="${latLang()}">${esc(item.a)}</b></span></div>`;
            }
            later(()=>{idx++;ask();},ok?650:1600);
          };

          optsBox.addEventListener('click',e=>{
            const b=e.target.closest('.gx-opt');
            if(!b||settled)return;
            const ok=b.dataset.v===item.a;
            if(!ok)b.classList.add('wrong');
            settle(ok,false);
          });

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
