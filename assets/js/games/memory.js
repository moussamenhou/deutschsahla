/* DeutschSahla — game 7: the word that went missing (Satzgedächtnis)
   A sentence is shown for a moment, then its words leave one by one, and one gap
   stays behind. Nothing else on the site asks the learner to hold a whole German
   sentence in the head — which is what listening to a native speaker needs. */
import {esc,arN} from '../core.js';
import {shell} from '../ui.js';
import {sentences,tokens,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,mmss,byId} from './kit.js';

const ITEMS=5,LIMIT=13,READ_MS=2400,STEP_MS=190;

export default function memoryGame(){
  const g=byId('memory');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const all=(await sentences()).filter(s=>tokens(s.de).length>=4&&tokens(s.de).length<=8);
      const pool=all.length>=ITEMS?all:[];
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
          <p class="gx-hint">اقرا الجملة بسرعة. الكلمات كتغبر وحدة بوحدة، وكتختار الكلمة اللي غبرت.</p>`;

        const qBox=stage.querySelector('#q');
        const nEl=stage.querySelector('[data-n]'),okEl=stage.querySelector('[data-ok]');

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          if(itemStop){itemStop();itemStop=null;}
          clearTimers();
          const seconds=(Date.now()-t0)/1000;
          const rec={score,right,total:ITEMS,seconds:Math.round(seconds),missed:missed.slice(0,ITEMS)};
          const {improved,xp}=recordRound('memory',rec);
          stage.innerHTML=resultCard({id:'memory',score,right,total:ITEMS,seconds,improved,xp,missed:rec.missed,
            note:right>=4?'ذاكرة الجملة عندك حاضرة. هادي هي اللي كتخليك تفهم بلا ما تعاود.':(right>=2?'مزيان. جرّب تقرا الجملة بصوت منخفض فبالك.':'الجملة كتحتاج تتقرا كوحدة، ماشي كلمة كلمة.')});
        };

        /* two other words that are not in this sentence: they can never be right */
        const decoysFor=(sentence,word)=>{
          const inSentence=new Set(tokens(sentence).map(t=>t.toLowerCase()));
          const out=[],seen=new Set([word.toLowerCase()]);
          /* a decoy that is capitalised where the answer is not gives itself away,
             and one that arrives with its full stop looks like a mistake */
          const cap=ch=>ch===ch.toUpperCase()&&ch!==ch.toLowerCase();
          const clean=t=>t.replace(/[.,!?;:„“"…]+$/,'');
          const bag=[];
          for(const s of shuffle(pool.filter(x=>x.de!==sentence)))
            for(const t of tokens(s.de))bag.push(clean(t));
          const same=bag.filter(t=>cap(t[0])===cap(word[0]));
          for(const t of [...same,...bag]){
            const k=t.toLowerCase();
            if(!t||seen.has(k)||inSentence.has(k))continue;
            if(word.length>=4&&t.length<4)continue;
            if(Math.abs(t.length-word.length)>3)continue;
            seen.add(k);out.push(t);
            if(out.length>=2)return out;
          }
          return out;
        };

        const ask=()=>{
          const s=round[idx];
          if(!s){finish();return;}
          const toks=tokens(s.de);
          /* the gap is a word that carries meaning, and never the opening word: the
             first token frames the sentence, and a two-letter one is a coin toss */
          const solid=toks.map((t,i)=>({t,i})).filter(x=>x.i>0&&x.t.replace(/[^\p{L}]/gu,'').length>=4);
          const pickFrom=solid.length?solid:toks.map((t,i)=>({t,i})).filter(x=>x.i>0);
          const target=pickFrom[Math.floor(Math.random()*pickFrom.length)].i;
          const options=shuffle([toks[target],...decoysFor(s.de,toks[target])]);
          let settled=false,leftSec=LIMIT,answered=false;

          qBox.innerHTML=`
            <div class="gx-q">
              <div class="q-num">جملة ${idx+1} من ${ITEMS} · ${arN(toks.length,'word')}</div>
              <div class="gx-flash" dir="ltr" data-flash>
                ${toks.map((t,i)=>`<span class="gx-w${i===target?' target':''}" data-w="${i}">${esc(t)}</span>`).join(' ')}
              </div>
              <p class="gx-flash-ar">${esc(s.ar)}</p>
              <div class="gx-opts" data-opts></div>
            </div>`;

          const flash=qBox.querySelector('[data-flash]');
          const words=[...flash.querySelectorAll('.gx-w')];
          const optsBox=qBox.querySelector('[data-opts]');
          nEl.textContent=`${idx+1}/${ITEMS}`;
          setClock(stage,mmss(LIMIT));setBar(stage,1);

          /* the sentence is readable for a moment, then its words leave in a random
             order until only the gap is left */
          later(()=>{
            const others=shuffle(words.filter((w,i)=>i!==target));
            others.forEach((w,n)=>later(()=>{
              w.classList.add('gone');
              if(n===others.length-1){
                const gap=words[target];
                gap.classList.remove('target');
                gap.classList.add('gap');
                gap.textContent='____';
                optsBox.innerHTML=options.map(o=>
                  `<button class="gx-opt" data-v="${esc(o)}"><span class="de" lang="${latLang()}">${esc(o)}</span></button>`).join('');
              }
            },n*STEP_MS));
          },READ_MS);

          const settle=(ok)=>{
            if(settled)return;settled=true;
            if(itemStop){itemStop();itemStop=null;}
            clearTimers();
            /* put the sentence back the way it was written */
            flash.innerHTML=toks.map((t,i)=>
              `<span class="gx-w${i===target?(ok?' hit':' miss'):''}">${esc(t)}</span>`).join(' ');
            optsBox.querySelectorAll('.gx-opt').forEach(b=>{
              b.disabled=true;
              if(b.dataset.v===toks[target])b.classList.add('right');
            });
            if(ok){
              const bonus=Math.round(Math.max(0,leftSec)/LIMIT*40);
              score+=120+bonus;right++;setScore(stage,score);okEl.textContent=right;
            }else{
              missed.push({de:s.de,ar:s.ar,note:'الكلمة اللي غبرت: '+toks[target]});
            }
            later(()=>{idx++;ask();},ok?1100:1700);
          };

          optsBox.addEventListener('click',e=>{
            const b=e.target.closest('.gx-opt');
            if(!b||answered)return;
            answered=true;
            const ok=b.dataset.v===toks[target];
            if(!ok)b.classList.add('wrong');
            settle(ok);
          });

          if(itemStop)itemStop();
          itemStop=countdown({seconds:LIMIT,onTick:(l,f)=>{
            leftSec=l;setClock(stage,mmss(l));setBar(stage,f);
          },onEnd:()=>{
            if(settled)return;
            answered=true;
            if(!optsBox.querySelector('.gx-opt')){
              optsBox.innerHTML=options.map(o=>
                `<button class="gx-opt" data-v="${esc(o)}" disabled><span class="de" lang="${latLang()}">${esc(o)}</span></button>`).join('');
            }
            settle(false);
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
