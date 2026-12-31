/* DeutschSahla — game 3: word building (assemble the German sentence, with its grammar) */
import {esc, arN} from '../core.js';
import {shell} from '../ui.js';
import {sentences,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,mmss,byId} from './kit.js';

const ITEMS=5,LIMIT=18;

export default function buildGame(){
  const g=byId('build');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const pool=await sentences();
      let stop=null;

      const run=()=>{
        if(stop){stop();stop=null;}
        const round=shuffle(pool).slice(0,ITEMS);
        let idx=0,score=0,right=0,done=false,missed=[];
        const t0=Date.now();

        stage.innerHTML=`
          ${roundHead({label:g.title,clock:mmss(LIMIT),score:0})}
          ${timebar}
          <div class="gx-bar-row"><span class="tiny">جملة <b class="num" data-n>1/${ITEMS}</b></span>
            <span class="tiny">صحيحة <span class="num" data-ok>0</span></span></div>
          <div id="q" class="gx-stage"></div>`;

        const qBox=stage.querySelector('#q');
        const nEl=stage.querySelector('[data-n]'),okEl=stage.querySelector('[data-ok]');
        const elapsed=()=>Math.round((Date.now()-t0)/1000);

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          const seconds=elapsed();
          const rec={score,right,total:ITEMS,seconds,missed:missed.slice(0,ITEMS)};
          const {improved,xp}=recordRound('build',rec);
          const fr=latLang()==='fr';
          const note=right>=5
            ? `الجملة ${({de:'الألمانية',en:'الإنجليزية',fr:'الفرنسية'})[latLang()]||'الألمانية'} تتكوّن عندك بلا تفكير.`
            : right>=3
              ? 'جيد. أعد وانظر أين يأتي الفعل.'
              : (fr?'رتّب على راحتك: الفاعل أولاً، ثم الفعل. والكلمات التي تنقلب (ne… pas) لها مكانها.'
                 : latLang()==='en'?'رتّب على راحتك: الفاعل أولاً، ثم الفعل، ثم بقية الجملة.'
                 : 'رتّب على راحتك: الفعل يأتي في الموضع الثاني.');
          stage.innerHTML=resultCard({id:'build',score,right,total:ITEMS,seconds,improved,xp,missed:rec.missed,note});
        };

        /* one live sentence at a time; the click handler below reads from S */
        let S=null;

        const sync=()=>{
          const {tokens,chips,slot,settled}=S;
          S.slotEl.classList.toggle('empty',!slot.length);
          S.slotEl.innerHTML=slot.length
            ? slot.map(c=>`<button class="gx-chip in" lang="${latLang()}" data-out="${c.id}">${esc(c.text)}</button>`).join('')
            : `<span class="gx-slot-hint" dir="rtl">رتّب الكلمات هنا</span>`;
          S.chipsEl.innerHTML=chips.map(c=>
            `<button class="gx-chip" lang="${latLang()}" data-in="${c.id}" ${slot.some(x=>x.id===c.id)?'disabled':''}>${esc(c.text)}</button>`).join('');
          S.checkBtn.disabled=settled||slot.length!==tokens.length;
          S.triesEl.textContent=settled?'':(S.tries?`محاولة ${Math.min(S.tries+1,3)} من 3`:'');
        };

        const reveal=(ok)=>{
          const {s,tokens}=S;
          S.fb.innerHTML=`
            <div class="gx-gram ${ok?'ok':'no'}">
              <div class="gx-gram-h"><span class="ar-kicker">${ok?'صحيحة':'الجملة الصحيحة'}</span>
                <b class="de" lang="${latLang()}">${esc(s.de)}</b><span class="gx-gram-ar">${esc(s.ar)}</span></div>
              ${s.grammarTitle?`<div class="gx-gram-t"><span class="tiny">القاعدة${s.lessonTitle?' · '+esc(s.lessonTitle):''}</span><b dir="auto">${esc(s.grammarTitle)}</b></div>`:''}
              ${s.grammarTip?`<p class="gx-gram-p">${esc(s.grammarTip)}</p>`:''}
              ${s.why?`<p class="gx-gram-p">${esc(s.why)}</p>`:''}
              <button class="btn btn-sm btn-primary" data-next>${idx+1>=ITEMS?'النتيجة':'الجملة التالية'}</button>
            </div>`;
          S.checkBtn.disabled=true;S.triesEl.textContent='';
          S.chipsEl.querySelectorAll('.gx-chip').forEach(b=>b.disabled=true);
        };

        const settle=(ok,why)=>{
          if(S.settled)return;S.settled=true;
          if(stop){stop();stop=null;}
          if(ok){
            const bonus=S.tries===0?Math.round(Math.max(0,S.leftSec)/LIMIT*50):0;
            score+=S.tries===0?150+bonus:75;
            right++;setScore(stage,score);okEl.textContent=right;
          }else{
            missed.push({de:S.s.de,ar:S.s.ar,note:why||''});
          }
          reveal(ok);
        };

        const ask=()=>{
          const s=round[idx];
          if(!s){finish();return;}
          const tokens=s.de.split(/\s+/);
          S={s,tokens,chips:shuffle(tokens.map((t,i)=>({id:'c'+i,text:t}))),slot:[],tries:0,leftSec:LIMIT,settled:false};
          qBox.innerHTML=`
            <div class="gx-q">
              <div class="q-num">جملة ${idx+1} · ${tokens.length} ${arN(tokens.length,'word')}</div>
              <p class="gx-prompt">${esc(s.ar)}</p>
              <div class="gx-slot empty" dir="ltr" data-slot></div>
              <div class="gx-chips" dir="ltr"></div>
              <div class="gx-row">
                <button class="btn btn-sm btn-navy" data-check disabled>تحقق</button>
                <button class="btn btn-sm btn-ghost" data-clear>إعادة</button>
                <span class="tiny" data-tries></span>
              </div>
              <div data-feedback></div>
            </div>`;
          S.slotEl=qBox.querySelector('[data-slot]');
          S.chipsEl=qBox.querySelector('.gx-chips');
          S.checkBtn=qBox.querySelector('[data-check]');
          S.triesEl=qBox.querySelector('[data-tries]');
          S.fb=qBox.querySelector('[data-feedback]');
          nEl.textContent=`${idx+1}/${ITEMS}`;
          sync();

          setClock(stage,mmss(LIMIT));setBar(stage,1);
          if(stop)stop();
          stop=countdown({seconds:LIMIT,onTick:(l,f)=>{
            S.leftSec=l;setClock(stage,mmss(l));setBar(stage,f);
          },onEnd:()=>{
            if(!S||S.settled)return;
            setClock(stage,'0:00');
            settle(false,'سالا الوقت');
          }});
        };

        qBox.addEventListener('click',e=>{
          if(!S)return;
          const inn=e.target.closest('[data-in]');
          if(inn&&!S.settled){
            const c=S.chips.find(x=>x.id===inn.dataset.in);
            if(c&&!S.slot.some(x=>x.id===c.id)){S.slot.push(c);sync();}
            return;
          }
          const out=e.target.closest('[data-out]');
          if(out&&!S.settled){S.slot=S.slot.filter(x=>x.id!==out.dataset.out);sync();return;}
          if(e.target.closest('[data-clear]')&&!S.settled){S.slot=[];sync();return;}
          if(e.target.closest('[data-next]')){idx++;ask();return;}
          if(e.target.closest('[data-check]')){
            if(S.settled)return;
            const guess=S.slot.map(x=>x.text).join(' ');
            if(guess===S.s.de){settle(true);return;}
            S.tries++;
            const got=S.slot.map(x=>x.text);
            S.fb.innerHTML=`<div class="gx-wrong">
              <span>${latLang()==='fr'?'ليست هي بعد. انظر أين الفاعل والفعل.':'ليست هي بعد. انظر أين الفعل.'}</span>
              <span class="gx-diff" dir="ltr">${S.tokens.map((t,i)=>{
                const g=got[i]||'';
                return `<span class="${g===t?'y':'n'}">${esc(t)}</span>`;
              }).join(' ')}</span>
              <span class="tiny">الكلمات التي تحتها خط ليست في مكانها.</span>
            </div>`;
            if(S.tries>=3){settle(false,'3 محاولات');return;}
            sync();
          }
        });

        setScore(stage,0);
        ask();
      };

      stage.addEventListener('click',e=>{if(e.target.closest('[data-replay]'))run();});
      run();
      return ()=>{if(stop)stop();};
    }
  };
}
