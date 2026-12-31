/* DeutschSahla — game 4: rapid fire (true or false over vocabulary, articles and plurals) */
import {esc} from '../core.js';
import {shell} from '../ui.js';
import {words,articleOf,bareOf,latLang} from './bank.js';
import {roundHead,timebar,countdown,setScore,setClock,setBar,resultCard,recordRound,shuffle,byId} from './kit.js';

const ROUND=60;
/* German asks der/die/das; French has two genders, so it asks un / une. Only
   entries that carry one of those articles join the gender round. */
const arts=()=>latLang()==='fr'?['un','une']:['der','die','das'];
const artCls=a=>a==='un'?'der':a==='une'?'die':a;

export default function blitzGame(){
  const g=byId('blitz');
  return {
    html:shell(`<div class="page page-narrow"><div id="gx"></div></div>`,{active:'play'}),
    async mount(el){
      const stage=el.querySelector('#gx');
      const ARTS=arts();
      const all=await words();
      const nouns=all.filter(w=>ARTS.includes(articleOf(w)));
      const plurable=nouns.filter(w=>w.pl);
      let stop=null,keyHandler=null;

      const run=()=>{
        if(stop){stop();stop=null;}
        if(keyHandler){document.removeEventListener('keydown',keyHandler);keyHandler=null;}
        let queue=shuffle(all),nq=shuffle(nouns),pq=shuffle(plurable);
        const next=()=>{if(!queue.length)queue=shuffle(all);return queue.pop();};
        const nextNoun=()=>{if(!nq.length)nq=shuffle(nouns);return nq.pop();};
        const nextPl=()=>{if(!pq.length)pq=shuffle(plurable);return pq.pop();};
        let score=0,right=0,total=0,streak=0,bestStreak=0,missed=[],done=false,current=null,locked=false;

        stage.innerHTML=`
          ${roundHead({label:g.title,clock:'1:00',score:0})}
          ${timebar}
          <div class="gx-bar-row"><span class="tiny">صحيح <span class="num" data-ok>0</span> · خطأ <span class="num" data-bad>0</span></span>
            <span class="tiny" data-streak></span></div>
          <div id="q"></div>
          <p class="gx-hint">جواب بالكيبورد: <b class="num">1</b> صحيح · <b class="num">2</b> خطأ.</p>`;

        const qBox=stage.querySelector('#q');
        const okEl=stage.querySelector('[data-ok]'),badEl=stage.querySelector('[data-bad]'),stEl=stage.querySelector('[data-streak]');

        const finish=()=>{
          if(done)return;done=true;
          if(stop){stop();stop=null;}
          if(keyHandler){document.removeEventListener('keydown',keyHandler);keyHandler=null;}
          const rec={score,right,total,seconds:ROUND,missed:missed.slice(0,12)};
          const {improved,xp}=recordRound('blitz',rec);
          stage.innerHTML=resultCard({id:'blitz',score,right,total,seconds:ROUND,improved,xp,missed:rec.missed,
            extra:bestStreak>=3?`<div class="gx-strip">أطول سلسلة: <b class="num">${bestStreak}</b> صحيح متتابع</div>`:'',
            note:right>=20?'سرعة ودقة. هذا المستوى يظهر في المحادثة.':(right>=12?'جيد. الأدوات هي التي تحتاج قليلاً من التركيز.':(latLang()==='fr'?'على راحتك قليلاً، واجعل un/une هو الأول.':latLang()==='en'?'على راحتك قليلاً. اقرأ الكلمة كاملة قبل الحكم.':'على راحتك قليلاً، واجعل der/die/das هو الأول.'))});
        };

        const makeItem=()=>{
          const r=Math.random();
          /* an English deck carries no gender and no plural column, so those two
             rounds are skipped there instead of drawing an empty word */
          if(r<0.46&&nouns.length){
            const w=nextNoun();
            const good=articleOf(w);
            const others=ARTS.filter(a=>a!==good);
            const shown=Math.random()<0.5||!others.length?good:others[Math.floor(Math.random()*others.length)];
            return {kind:'article',w,shown,truth:shown===good,
              fix:`${good} ${bareOf(w)}`};
          }
          if(r<0.78||!plurable.length){
            const w=next();
            let other=next();
            if(other.de===w.de||other.ar===w.ar)other=next();
            const truth=Math.random()<0.5;
            return {kind:'meaning',w,shownAr:truth?w.ar:other.ar,truth,
              fix:`${w.de} = ${w.ar}`};
          }
          const w=nextPl();
          const other=nextPl();
          const truth=Math.random()<0.55;
          return {kind:'plural',w,shown:truth?w.pl:other.pl,truth,
            fix:`${w.pl}`};
        };

        const draw=()=>{
          current=makeItem();locked=false;
          const it=current;
          const art=it.kind==='article'
            ? `<div class="gx-card-q"><span class="art ${artCls(it.shown)}">${it.shown}</span> <span class="de gx-word" lang="${latLang()}">${esc(bareOf(it.w))}</span></div>
               <div class="gx-card-ask">هل الجنس صحيح؟</div>`
            : it.kind==='plural'
            ? `<div class="gx-card-q"><span class="de gx-word" lang="${latLang()}">${esc(it.w.de)}</span></div>
               <div class="gx-card-ask">الجمع: <span class="de gx-pl" lang="${latLang()}">${esc(it.shown)}</span> — صحيح؟</div>`
            : `<div class="gx-card-q"><span class="de gx-word" lang="${latLang()}">${esc(it.w.de)}</span></div>
               <div class="gx-card-ask">المعنى: <span class="gx-mean">${esc(it.shownAr)}</span> — صحيح؟</div>`;
          qBox.innerHTML=`
            <div class="gx-tf" data-kind="${it.kind}">
              ${art}
              <div class="gx-tf-btns">
                <button class="gx-tf-btn yes" data-v="1"><span class="k">1</span>صحيح</button>
                <button class="gx-tf-btn no" data-v="0"><span class="k">2</span>خطأ</button>
              </div>
            </div>`;
        };

        const answer=(said)=>{
          if(locked||done||!current)return;
          locked=true;
          const it=current;total++;
          const ok=(said===it.truth);
          const card=qBox.querySelector('.gx-tf');
          const btns=qBox.querySelectorAll('.gx-tf-btn');
          btns.forEach(b=>b.disabled=true);
          const picked=qBox.querySelector(`[data-v="${said?1:0}"]`);
          if(ok){
            streak++;bestStreak=Math.max(bestStreak,streak);
            score+=50+Math.min(streak-1,5)*10;right++;
            picked.classList.add('right');
            setScore(stage,score);okEl.textContent=right;
          }else{
            streak=0;
            score=Math.max(0,score-20);
            picked.classList.add('wrong');
            btns.forEach(b=>{if(b!==picked)b.classList.add('right');});
            badEl.textContent=(+badEl.textContent)+1;
            missed.push({de:it.w.de,ar:it.w.ar,
              note:it.kind==='article'?`الجنس الصحيح: ${it.fix}`:(it.kind==='plural'?`الجمع الصحيح: ${it.fix}`:'المعنى ليس ذلك')});
            setScore(stage,score);
          }
          stEl.innerHTML=streak>=2?`سلسلة <b class="num">${streak}</b>`:'';
          card.classList.add(ok?'ok':'no');
          setTimeout(()=>{if(!done)draw();},ok?180:450);
        };

        qBox.addEventListener('click',e=>{
          const b=e.target.closest('.gx-tf-btn');
          if(b)answer(b.dataset.v==='1');
        });
        keyHandler=e=>{
          if(e.key==='1'){answer(true);}
          else if(e.key==='2'){answer(false);}
        };
        document.addEventListener('keydown',keyHandler);

        stop=countdown({seconds:ROUND,onTick:(l,f)=>{
          setClock(stage,mmssClock(l));setBar(stage,f);
        },onEnd:finish});

        setScore(stage,0);
        draw();
      };

      stage.addEventListener('click',e=>{if(e.target.closest('[data-replay]'))run();});
      run();
      return ()=>{if(stop)stop();if(keyHandler)document.removeEventListener('keydown',keyHandler);};
    }
  };
}

function mmssClock(s){
  const t=Math.max(0,Math.ceil(s));
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
}
