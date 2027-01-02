/* DeutschSahla — تدريب على الأجزاء: جزء واحد، تدريب قصير، وتصحيح فوري
   البنية بنية telc، والأسئلة كلها من عندنا. */
import {ICON,esc,mix,store,toast,addXp,checkBadges,playText, arN, arNP, grp} from '../core.js';
import * as D from '../data.js';
import {shell} from '../ui.js';

const LEVEL_AR = {a1: 'A1', a2: 'A2', b1: 'B1', b2: 'B2'};
const PART_AR = {hoeren: 'السمع', lesen: 'القراءة', sprachbausteine: 'القواعد والمفردات',
  schreiben: 'الكتابة', sprechen: 'المحادثة'};
const TYPE_AR = {mcq: 'سؤال', listen: 'سؤال', write: 'مهمة', speak: 'مهمة'};
const RUN_KEY = 'almaniti.trainer.run';

/* ---------------- history (localStorage, survives reload) ---------------- */
function hist() {
  const s = store.s;
  if (!s.trainer || typeof s.trainer !== 'object') s.trainer = {runs: [], byPart: {}, size: {}};
  const h = s.trainer;
  if (!Array.isArray(h.runs)) h.runs = [];
  if (!h.byPart || typeof h.byPart !== 'object') h.byPart = {};
  if (!h.size || typeof h.size !== 'object') h.size = {};
  return h;
}
const pk = (lv, pt) => lv + ':' + pt;
const partStat = (lv, pt) => hist().byPart[pk(lv, pt)] || null;
const lastRun = (lv, pt) => hist().runs.find(r => r.level === lv && r.part === pt) || null;
const findPart = (data, lv, pt) => (data.levels[lv] ? data.levels[lv].parts.find(p => p.id === pt) : null) || null;
const poolOf = p => p.items || p.tasks || [];

function allScores(data) {
  const out = [];
  for (const [lv, L] of Object.entries(data.levels)) {
    for (const p of L.parts) {
      const st = partStat(lv, p.id);
      if (st) out.push({level: lv, part: p.id, name: p.name, nameAr: p.nameAr, pct: st.last, best: st.best, runs: st.runs});
    }
  }
  return out;
}

/* ---------------- run state (sessionStorage, resumes after reload) ---------------- */
const loadState = () => { try { return JSON.parse(sessionStorage.getItem(RUN_KEY) || 'null'); } catch (e) { return null; } };
const saveState = v => { try { sessionStorage.setItem(RUN_KEY, JSON.stringify(v)); } catch (e) {} };
const clearState = () => { try { sessionStorage.removeItem(RUN_KEY); } catch (e) {} };

function shuffle(a) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
function defaultSize(part) { return part.type === 'write' ? 2 : part.type === 'speak' ? 3 : 8; }
function runSizes(data, part) {
  const s = data.runSizes || {};
  return (s[part.type] || [5, 8, 10]).filter(n => n <= poolOf(part).length);
}
function newRun(data, lv, pt, size) {
  const part = findPart(data, lv, pt);
  const pool = poolOf(part);
  const ids = shuffle(pool.map(x => x.id)).slice(0, Math.min(size || defaultSize(part), pool.length));
  return {level: lv, part: pt, type: part.type, ids, i: 0, answers: {}, self: {}, startedAt: Date.now(), itemStart: Date.now(), shown: {}, over: {}};
}

/* ---------------- labels & bits ---------------- */
const cleanQ = q => String(q || '')
  .replace(/^Teil\s*\d+\s*[·—–-]\s*/, '')
  .replace(/^(Globalverstehen|Detailverstehen|Selektives Verstehen|Grammatik|Lexik)\s*[·—–-]\s*/, '')
  .trim();
const dirOf = t => /[\u0600-\u06FF]/.test(String(t || '')) ? 'rtl' : 'ltr';
const cleanTeil = t => String(t || '').replace(/^Teil\s*\d+\s*[·—–-]\s*/, '').trim();
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;
const paceLabel = (part) => {
  const sec = part.paceSec || 90;
  if (sec >= 120) return `${Math.round(sec / 60)} دقايق للمهمة`;
  return `${sec} ثانية للسؤال`;
};
const examPaceLine = (part) => {
  const m = part.examMinutes;
  if (!m) return '';
  return `في الامتحان: ${arNP(m,'minute')} لـ ${part.nameAr}`;
};
const scoreChip = (st) => {
  if (!st) return '<span class="chip chip-soon">مازال</span>';
  const cls = st.last >= 75 ? 'chip-ok' : '';
  return `<span class="chip ${cls}">آخر نتيجة ${Math.round(st.last)}%</span>`;
};

/* ---------------- speech: exam audio, else the browser's German voice ---------------- */
function playItem(it, btn) {
  if (it.hasAudio) { playText(it.say, btn); return; }
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { toast('الصوت غير متوفر في هذا المتصفح.'); return; }
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(it.say);
    u.lang = 'de-DE'; u.rate = 0.94;
    const v = (synth.getVoices() || []).find(x => /^de/i.test(x.lang));
    if (v) u.voice = v;
    u.onstart = () => btn.classList.add('playing');
    u.onend = () => btn.classList.remove('playing');
    u.onerror = () => btn.classList.remove('playing');
    synth.speak(u);
  } catch (e) { toast('الصوت غير متوفر في هذه البيئة.'); }
}

/* =========================================================
   1) index — by level
   ========================================================= */
export async function trainerIndex() {
  const data = await D.trainer();
  const h = hist();
  const runs = h.runs;
  const scores = allScores(data).sort((a, b) => a.pct - b.pct);
  const weakest = scores.slice(0, 3);
  const last = runs[0] || null;
  const done = runs.length;
  const avg = scores.length ? Math.round(scores.reduce((n, s) => n + s.pct, 0) / scores.length) : null;

  return shell(`<div class="page">
    <div class="page-head">
      <div class="kicker">تدريب على الأجزاء</div>
      <h1 class="h2">جزء واحد في كل مرة، بوقت الامتحان</h1>
      <p class="lead" style="margin:0">اختر المستوى، ثم الجزء. كل تدريب من 5 إلى 10 أسئلة، بتصحيح فوري مع سبب الجواب بالعربية، والإيقاع قريب من الامتحان الحقيقي. بلا نجاح وبلا رسوب: الوقت يمضي، والتدريب يكتمل.</p>
    </div>

    <div class="hero-app">
      <div class="row-between" style="flex-wrap:wrap;gap:.6rem">
        <div style="min-width:0">
          <div class="ar-kicker" style="color:rgba(245,241,230,.55)">${last ? 'أكمل من حيث توقفت' : 'ابدأ أول تدريب'}</div>
          <div class="h3" style="color:#F7F4EC;margin-top:.2rem">${last ? `${LEVEL_AR[last.level]} · ${PART_AR[last.part] || last.part}` : 'تدريبات قصيرة على كل جزء'}</div>
        </div>
        <a class="btn btn-primary" href="${last ? `#/trainer/${last.level}/${last.part}` : '#/trainer/a1'}">${last ? 'تدريب جديد' : 'اختر المستوى'} ${ICON.arrow}</a>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b>${done}</b><span>تدريب مكتمل</span></div>
        <div class="hero-stat"><b>${avg === null ? '—' : avg + '%'}</b><span>المعدل في الأجزاء</span></div>
        <div class="hero-stat"><b>${scores.length}</b><span>جزء تدربتي فيه</span></div>
        <div class="hero-stat"><b>${store.s.streak.count}</b><span>أيام متتالية</span></div>
      </div>
    </div>

    ${weakest.length ? `<div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between"><div class="h4">${scores.length >= 3 ? 'أضعف أجزائك الآن' : 'آخر نتائجك'}</div><a class="tiny" href="#/me" style="color:var(--gold);font-weight:700">تقدمي</a></div>
      <div class="skill-list" style="margin-top:.6rem">
        ${weakest.map(w => `<a class="skill tr-weak" href="#/trainer/${w.level}/${w.part}">
          <span>${LEVEL_AR[w.level]} · ${w.nameAr}</span>
          <div class="bar"><i style="width:${Math.round(w.pct)}%;background:${w.pct < 50 ? 'var(--err)' : w.pct < 75 ? 'var(--gold)' : 'var(--ok)'}"></i></div>
          <span class="v num">${Math.round(w.pct)}%</span></a>`).join('')}
      </div>
      <p class="tiny" style="margin:.6rem 0 0">${scores.length >= 3 ? 'الترتيب على آخر نتيجة في كل جزء. اضغط على واحد وابدأ تدريباً.' : 'أنجز تدريبات على 3 أجزاء أو أكثر، ثم تُظهر لك هذه المساحة أضعفها بالترتيب.'}</p>
    </div>` : `<div class="soon-box" style="margin-top:var(--sp-5)"><h3>${ICON.target} لم تُنجز أي تدريب بعد</h3><p>أنجز أول تدريب على جزء واحد، ثم تمتلئ هذه المساحة بالنتائج وبالأجزاء التي تحتاج تدريباً.</p></div>`}

    <div class="level-ladder" style="margin-top:var(--sp-6)">
      ${Object.entries(data.levels).map(([lid, L]) => {
        const parts = L.parts;
        const st = parts.map(p => partStat(lid, p.id)).filter(Boolean);
        const best = st.length ? Math.max(...st.map(x => x.best)) : null;
        const weak = parts.map(p => ({p, s: partStat(lid, p.id)})).filter(x => x.s).sort((a, b) => a.s.last - b.s.last)[0];
        return `<a class="level-card ready" href="#/trainer/${lid}" style="display:flex">
          <div class="row-between"><div class="lvl">${LEVEL_AR[lid]}<em>${esc(L.name)}</em></div>
            ${best !== null ? `<span class="tag num">${Math.round(best)}%</span>` : `<span class="chip chip-gold">جديد</span>`}</div>
          <div class="exam-meta">
            ${parts.map(p => `<span class="chip">${p.nameAr}${p.extra ? ' + مهمة' : ''}</span>`).join('')}
          </div>
          <div class="lc-foot">
            <span class="tiny">${(()=>{const n=parts.reduce((a,p)=>a+poolOf(p).length,0);const exN=parts.filter(p=>p.extra).length;return grp(n)+' '+arN(n,'question')+(exN?' و'+arN(exN,'task'):'');})()}</span>
            <span class="btn btn-sm btn-ghost">${weak ? `أضعف: ${weak.p.nameAr}` : 'شاهد الأجزاء'}</span>
          </div>
        </a>`;
      }).join('')}
    </div>

    <p class="tiny" style="margin-top:var(--sp-5)">${esc(data.notice)}</p>
  </div>`, {active: 'exam'});
}

/* =========================================================
   2) level — parts
   ========================================================= */
export async function trainerLevel(lid) {
  const data = await D.trainer();
  const L = data.levels[lid];
  if (!L) return shell(`<div class="page"><h1 class="h2">لم نجد هذا المستوى</h1><a class="btn btn-navy" href="#/trainer">ارجع</a></div>`, {active: 'exam'});
  const rows = L.parts.map(p => ({p, st: partStat(lid, p.id)}));
  const weak = rows.filter(r => r.st).sort((a, b) => a.st.last - b.st.last)[0];

  return shell(`<div class="page">
    <div class="crumb"><a href="#/trainer">التدريب</a><span class="sep">/</span><span>${LEVEL_AR[lid]}</span></div>
    <div class="page-head">
      <div class="kicker">${LEVEL_AR[lid]} · ${esc(L.name)}</div>
      <h1 class="h2">اختر الجزء الذي تريد التدريب عليه</h1>
      <div class="row" style="gap:.4rem;flex-wrap:wrap">
        ${L.written ? `<span class="chip">كتابي ${arNP(L.written,'minute')}</span>` : ''}
        ${L.oral ? `<span class="chip">شفوي ${arNP(L.oral,'minute')}</span>` : ''}
        ${L.total ? `<span class="chip chip-gold">${L.total} ${arN(L.total,'point')} · النجاح ${L.pass}</span>` : ''}
        <a class="chip" href="#/exam/${L.examId}">النموذج الكامل</a>
      </div>
    </div>

    <div class="tr-parts">
      ${rows.map(({p, st}) => `<div class="tr-part ${weak && weak.p.id === p.id ? 'is-weak' : ''}">
        <div class="row-between" style="align-items:flex-start">
          <div style="min-width:0">
            <div class="h4">${esc(p.nameAr)} <span class="de-inline tiny" style="color:var(--muted-2);font-weight:600">${esc(p.nameDe || p.name)}</span></div>
            <p class="small" style="margin:.25rem 0 0">${esc(p.intro)}</p>
          </div>
          ${p.extra ? '<span class="chip chip-soon">إضافي</span>' : scoreChip(st)}
        </div>
        <div class="exam-meta" style="margin-top:.5rem">
          <span class="chip">${poolOf(p).length} ${p.type === 'write' || p.type === 'speak' ? 'مهمة' : 'سؤال'} في البنك</span>
          <span class="chip">${paceLabel(p)}</span>
          ${p.examItems ? `<span class="chip">في الامتحان ${p.examItems} ${arN(p.examItems,'question')}</span>` : ''}
          ${st ? `<span class="chip">${st.runs} تدريب</span><span class="chip">أفضل ${Math.round(st.best)}%</span>` : ''}
        </div>
        ${p.extra ? '<p class="tiny" style="margin:.45rem 0 0">A1 و A2 ليس فيهما Sprachbausteine في بنية telc الرسمية. وهذه التمارين إضافة لتقوية القواعد، وليست جزءاً من الامتحان.</p>' : ''}
        <div class="row" style="gap:.5rem;margin-top:.6rem;justify-content:flex-start;flex-wrap:wrap">
          <a class="btn btn-sm btn-primary" href="#/trainer/${lid}/${p.id}">${st ? 'تدريب جديد' : 'ابدأ'} ${ICON.arrow}</a>
          ${st ? `<a class="btn btn-sm btn-ghost" href="#/trainer/${lid}/${p.id}/result">آخر نتيجة</a>` : ''}
        </div>
      </div>`).join('')}
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">كيف يعمل التدريب</div>
      <ul class="list-plain" style="margin-top:.5rem">
        <li><span class="ic">1</span><span>كل تدريب من 5 إلى 10 أسئلة (أو 1 إلى 3 مهام في الكتابة والمحادثة)، مختارة عشوائياً من البنك.</span></li>
        <li><span class="ic">2</span><span>كل سؤال له مؤقت بإيقاع الامتحان. وحين ينتهي الوقت لا يتوقف التدريب: يُسجَّل فقط أن الوقت قد فات.</span></li>
        <li><span class="ic">3</span><span>حين تجيب، يظهر لك الجواب الصحيح وسببه، بالعربية، فديك اللحظة.</span></li>
        <li><span class="ic">4</span><span>في النهاية: درجة الجزء، وما فاتك، وأي جزء يحتاج منك تدريباً.</span></li>
      </ul>
    </div>
  </div>`, {active: 'exam'});
}

/* =========================================================
   3) run — one part, item by item
   ========================================================= */
export async function trainerRun(lid, pt) {
  const data = await D.trainer();
  const part = findPart(data, lid, pt);
  if (!part) return shell(`<div class="page"><h1 class="h2">لم نجد هذا الجزء</h1><a class="btn btn-navy" href="#/trainer">ارجع</a></div>`, {active: 'exam'});
  const L = data.levels[lid];
  const saved = loadState();
  const resume = saved && saved.level === lid && saved.part === pt && saved.ids && saved.i < saved.ids.length;
  const st = resume ? saved : null;
  const sizes = runSizes(data, part);
  const lastSt = partStat(lid, pt);

  const html = shell(`<div class="page page-narrow tr-page">
    <div class="row-between" style="gap:.5rem">
      <div class="crumb"><a href="#/trainer">التدريب</a><span class="sep">/</span><a href="#/trainer/${lid}">${LEVEL_AR[lid]}</a><span class="sep">/</span><span>${esc(part.nameAr)}</span></div>
      <button class="chip tr-restart" id="tr-restart" ${resume ? '' : 'hidden'}>ابدا من جديد</button>
    </div>
    <div class="tr-run-head"><div class="wrap">
      <div style="flex:1;min-width:0">
        <div class="tiny tr-head-lbl" id="tr-lbl">${esc(part.nameAr)} · ${esc(part.nameDe || part.name)}</div>
        <div class="tr-pace"><i id="tr-pacebar" style="width:100%"></i></div>
      </div>
      <div class="timer" id="tr-timer">--:--</div>
    </div></div>
    <h1 class="tr-sr">${esc(part.nameAr)} · ${LEVEL_AR[lid]}</h1>
    <div id="stage"></div>
  </div>`, {active: 'exam'});

  return {html, mount: (el) => mountRun(el, {data, lid, part, L, sizes, resume: st, lastSt})};
}

function mountRun(el, ctx) {
  const {data, lid, part, sizes, lastSt} = ctx;
  const stage = el.querySelector('#stage');
  const lbl = el.querySelector('#tr-lbl');
  const pacebar = el.querySelector('#tr-pacebar');
  const timer = el.querySelector('#tr-timer');
  const pool = poolOf(part);
  const byId = id => pool.find(x => x.id === id);
  let state = ctx.resume || null;
  let tick = null;
  if (state) state.ids = state.ids.filter(id => byId(id));

  /* ---- start card ---- */
  const startCard = () => {
    if (tick) { clearInterval(tick); tick = null; }
    const chosen = hist().size[part.type] || defaultSize(part);
    stage.innerHTML = `<div class="card card-pad tr-start">
      <div class="row-between" style="flex-wrap:wrap;gap:.4rem">
        <div class="h3">${esc(part.nameAr)}</div>
        ${part.extra ? '<span class="chip chip-soon">تدريب إضافي</span>' : `<span class="chip chip-gold">${paceLabel(part)}</span>`}
      </div>
      <p class="small" style="margin:.4rem 0 .2rem">${esc(part.intro)}</p>
      <div class="exam-meta" style="margin-top:.4rem">
        <span class="chip">${pool.length} ${part.type === 'write' || part.type === 'speak' ? 'مهمة' : 'سؤال'} في البنك</span>
        ${examPaceLine(part) ? `<span class="chip">${esc(examPaceLine(part))}</span>` : ''}
        ${lastSt ? `<span class="chip">آخر نتيجة ${Math.round(lastSt.last)}%</span>` : ''}
      </div>
      <hr class="divider">
      <div class="h4">كم من ${part.type === 'write' || part.type === 'speak' ? 'مهمة' : 'سؤال'} في هذا التدريب؟</div>
      <div class="row" style="gap:.4rem;margin-top:.5rem;flex-wrap:wrap">
        ${sizes.map(n => `<button class="btn btn-sm ${n === chosen ? 'btn-navy' : 'btn-ghost'}" data-size="${n}">${n}</button>`).join('')}
      </div>
      <p class="tiny" style="margin-top:.6rem">الوقت يمضي بإيقاع الامتحان (${paceLabel(part)}). وحين ينتهي لا يتوقف التدريب: أكمل عادياً ويُسجَّل أن الوقت قد فات.</p>
      <div class="row" style="gap:.5rem;margin-top:.8rem">
        <button class="btn btn-primary" id="tr-go">ابدأ التدريب ${ICON.arrow}</button>
        <a class="btn btn-ghost" href="#/trainer/${lid}">ارجع للأجزاء</a>
      </div>
    </div>`;
    stage.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
      hist().size[part.type] = +b.dataset.size; store.save();
      stage.querySelectorAll('[data-size]').forEach(x => { x.classList.toggle('btn-navy', x === b); x.classList.toggle('btn-ghost', x !== b); });
    }));
    stage.querySelector('#tr-go').addEventListener('click', () => {
      const n = hist().size[part.type] || defaultSize(part);
      state = newRun(data, lid, part.id, n);
      saveState(state);
      const r = el.querySelector('#tr-restart'); if (r) r.hidden = false;
      draw();
    });
    timer.textContent = mmss(part.paceSec || 90);
    pacebar.style.width = '100%';
    pacebar.classList.remove('over');
  };

  /* ---- item drawing ---- */
  const draw = () => {
    if (tick) { clearInterval(tick); tick = null; }
    const id = state.ids[state.i];
    const it = byId(id);
    const answered = state.answers[id] !== undefined;
    const shown = !!state.shown[id];
    const n = state.ids.length;
    lbl.textContent = `${part.nameAr} · ${TYPE_AR[part.type] === 'مهمة' ? 'مهمة' : 'سؤال'} ${state.i + 1}/${n}`;
    if (!state.itemStart) state.itemStart = Date.now();

    if (part.type === 'write' || part.type === 'speak') stage.innerHTML = taskHTML(it, n, answered, shown);
    else stage.innerHTML = itemHTML(it, n, answered, shown);

    /* pace clock */
    const pace = part.paceSec || 90;
    const tickFn = () => {
      if (!state) { clearInterval(tick); return; }
      const left = pace - Math.round((Date.now() - state.itemStart) / 1000);
      timer.textContent = mmss(Math.max(0, left));
      pacebar.style.width = Math.max(0, Math.min(100, left / pace * 100)) + '%';
      if (left <= 0) {
        pacebar.classList.add('over');
        timer.classList.add('low');
        if (!state.over[id]) {
          state.over[id] = true; saveState(state);
          const hint = stage.querySelector('#tr-over');
          if (hint) hint.hidden = false;
        }
      }
    };
    tickFn();
    tick = setInterval(tickFn, 500);

    /* interactions */
    if (part.type === 'write' || part.type === 'speak') {
      const ta = stage.querySelector('[data-write]');
      if (ta) {
        ta.addEventListener('input', () => {
          state.answers[id] = ta.value; saveState(state);
          const wc = stage.querySelector('#tr-wc');
          if (wc) wc.textContent = String(ta.value.trim().split(/\s+/).filter(Boolean).length);
          const sc = stage.querySelector('#tr-sc');
          if (sc) sc.textContent = String(ta.value.split(/[.!?؟]+/).filter(x => x.trim().length).length);
        });
      }
      /* recording: only if the browser really can record. No recording is ever faked. */
      const recBtn = stage.querySelector('[data-recbtn]');
      if (recBtn) {
        const rid = recBtn.dataset.recbtn;
        const stateEl = stage.querySelector(`[data-recstate="${rid}"]`);
        const audio = stage.querySelector(`[data-recaudio="${rid}"]`);
        let rec = null, chunks = [], url = null, t0 = 0, tickRec = null;
        const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
        if (!canRec) {
          recBtn.disabled = true;
          if (stateEl) stateEl.textContent = 'هذا المتصفح لا يسمح بالتسجيل: سجّل بصوت هاتفك ثم قارن بالنموذج.';
        }
        recBtn.addEventListener('click', async () => {
          if (rec && rec.state === 'recording') {
            rec.stop(); return;
          }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            chunks = []; rec = new MediaRecorder(stream);
            rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
            rec.onstop = () => {
              stream.getTracks().forEach(t => t.stop());
              clearInterval(tickRec);
              const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : 'audio/webm' });
              if (url) URL.revokeObjectURL(url);
              url = URL.createObjectURL(blob);
              if (audio) { audio.src = url; audio.hidden = false; }
              recBtn.textContent = 'أعد التسجيل';
              const secs = Math.round((Date.now() - t0) / 1000);
              if (stateEl) stateEl.textContent = `سجّلت ${secs} ثانية. اسمعه وقارنه بالنموذج.`;
            };
            rec.start(); t0 = Date.now();
            recBtn.textContent = 'أوقف التسجيل';
            if (stateEl) stateEl.textContent = 'يسجّل…';
            tickRec = setInterval(() => {
              if (stateEl) stateEl.textContent = `يسجّل… ${Math.round((Date.now() - t0) / 1000)} ث`;
            }, 500);
          } catch (err) {
            if (stateEl) stateEl.textContent = 'لم نتمكن من فتح الميكروفون. اسمح للتسجيل من إعدادات المتصفح.';
          }
        });
      }
      const rev = stage.querySelector('#tr-reveal');
      if (rev) rev.addEventListener('click', () => { state.shown[id] = true; saveState(state); draw(); });
      stage.querySelectorAll('[data-check]').forEach(cb => cb.addEventListener('change', () => {
        const arr = state.self[id] || (state.self[id] = it.checklist.map(() => false));
        arr[+cb.dataset.check] = cb.checked; saveState(state);
        const done = arr.filter(Boolean).length;
        const lab = stage.querySelector('#tr-self');
        if (lab) lab.textContent = `${done}/${it.checklist.length}`;
      }));
    } else {
      stage.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => {
        if (state.answers[id] !== undefined) return;
        state.answers[id] = +b.dataset.opt; state.shown[id] = true;
        saveState(state);
        paintItem(it, +b.dataset.opt);
      }));
    }
    const next = stage.querySelector('#tr-next');
    if (next) next.addEventListener('click', goNext);
    const skip = stage.querySelector('#tr-skip');
    if (skip) skip.addEventListener('click', () => { state.answers[id] = null; state.shown[id] = true; saveState(state); goNext(); });
  };

  const itemHTML = (it, n, answered, shown) => {
    const a = state.answers[it.id];
    return `<div class="card card-pad tr-item" style="margin-top:var(--sp-5)">
      <div class="row-between" style="gap:.4rem;flex-wrap:wrap">
        <div class="row" style="gap:.4rem">
          ${it.teil ? `<span class="chip">Teil ${it.teil}${it.teilTitle ? ' · ' + esc(cleanTeil(it.teilTitle)) : ''}</span>` : ''}
          ${it.src === 'new' ? '<span class="chip chip-soon">سؤال جديد</span>' : ''}
        </div>
        <span class="tiny num">${it.src === 'new' ? '' : ''}</span>
      </div>
      ${it.text ? `<div class="ex-why tr-text" style="margin-top:.6rem;background:var(--line-2)"><div class="de" style="white-space:pre-line">${esc(it.text)}</div></div>` : ''}
      <div class="ex-q" dir="${dirOf(cleanQ(it.q))}" style="margin-top:.7rem">${esc(cleanQ(it.q))}</div>
      ${it.say ? `<div class="listen-box"><button class="audio-btn" data-play="${it.id}" aria-label="اسمع">${ICON.speaker}</button>
        <div class="txt">${it.hasAudio ? 'سمع المقطع (تقدر تعاود)' : 'سمع المقطع بصوت المتصفح (تقدر تعاود)'}</div></div>` : ''}
      <div class="ex-opts" id="tr-opts" style="margin-top:.5rem">
        ${it.opts.map((o, j) => {
          let cls = 'opt';
          if (answered) { if (j === it.a) cls += ' right'; else if (j === a) cls += ' wrong'; }
          return `<button class="${cls}" data-opt="${j}" ${answered ? 'disabled' : ''}><span class="k">${'ABCD'[j]}</span><span dir="auto">${esc(o)}</span></button>`;
        }).join('')}
      </div>
      <div id="tr-fb">${answered ? feedbackHTML(it, a) : ''}</div>
      <p class="tiny tr-over" id="tr-over" ${state.over[it.id] ? '' : 'hidden'}>الوقت المقترح لهذا السؤال سالا. كمّل عادي: التدريب ما كيوقفش وما كيحسبش رسوب.</p>
      <div class="row" style="gap:.5rem;margin-top:.8rem;justify-content:flex-start;flex-wrap:wrap">
        ${answered ? `<button class="btn btn-primary btn-sm" id="tr-next">${state.i + 1 < n ? 'التالي' : 'شاهد النتيجة'} ${ICON.arrow}</button>` : `<button class="btn btn-ghost btn-sm" id="tr-skip">تجاوز بلا جواب</button>`}
      </div>
    </div>`;
  };

  const feedbackHTML = (it, a) => {
    const ok = a === it.a;
    return `<div class="ex-why tr-fb ${ok ? 'ok' : 'no'}" style="margin-top:.7rem">
      <div class="row" style="gap:.4rem;margin-bottom:.25rem">
        <b style="color:${ok ? 'var(--ok)' : 'var(--err)'}">${ok ? 'صحيح' : (a === null ? 'بلا جواب' : 'غلط')}</b>
        ${ok ? '' : `<span class="tiny">الصحيح: <b style="color:var(--ok)"><bdi>${esc(it.opts[it.a])}</bdi></b></span>`}
      </div>
      <div>${mix(esc(it.why))}</div>
      ${it.say ? `<div class="de tr-say" style="margin-top:.45rem">${esc(it.say)}</div>` : ''}
    </div>`;
  };

  const paintItem = (it, chosen) => {
    const opts = stage.querySelector('#tr-opts');
    opts.querySelectorAll('[data-opt]').forEach(b => {
      b.disabled = true;
      const j = +b.dataset.opt;
      if (j === it.a) b.classList.add('right');
      else if (j === chosen) b.classList.add('wrong');
    });
    stage.querySelector('#tr-fb').innerHTML = feedbackHTML(it, chosen);
    const foot = stage.querySelector('#tr-next') || stage.querySelector('#tr-skip');
    if (foot) {
      const nb = document.createElement('button');
      nb.className = 'btn btn-primary btn-sm'; nb.id = 'tr-next';
      nb.innerHTML = `${state.i + 1 < state.ids.length ? 'التالي' : 'شاهد النتيجة'} ${ICON.arrow}`;
      nb.addEventListener('click', goNext);
      foot.replaceWith(nb);
    }
  };

  const taskHTML = (it, n, answered, shown) => {
    const val = state.answers[it.id] || '';
    const words = String(val).trim().split(/\s+/).filter(Boolean).length;
    /* the unit the prompt is written in: a full stop, a question mark or an exclamation */
    const sentences = String(val).split(/[.!?؟]+/).filter(x => x.trim().length).length;
    const checks = state.self[it.id] || [];
    const done = checks.filter(Boolean).length;
    const isWrite = part.type === 'write';
    return `<div class="card card-pad tr-item" style="margin-top:var(--sp-5)">
      <div class="row-between" style="gap:.4rem;flex-wrap:wrap">
        <div class="row" style="gap:.4rem">
          ${it.teil ? `<span class="chip">Teil ${it.teil}</span>` : ''}
          ${it.points ? `<span class="chip chip-gold">${it.points} ${arN(it.points,'point')}</span>` : ''}
          ${it.src === 'new' ? '<span class="chip chip-soon">مهمة جديدة</span>' : ''}
        </div>
        <span class="tiny num">${state.i + 1}/${n}</span>
      </div>
      <div class="h4" style="margin-top:.5rem">${esc(it.title || '')}</div>
      <div class="small tr-prompt" style="white-space:pre-line;margin-top:.35rem">${esc(it.prompt || '')}</div>
      ${(it.redemittel && it.redemittel.length) ? `<div class="row" style="flex-wrap:wrap;gap:.3rem;margin-top:.5rem">${it.redemittel.map(r => `<span class="chip redem">${esc(r)}</span>`).join('')}</div>` : ''}
      ${isWrite ? `<textarea class="input tr-write" dir="ltr" data-write="${it.id}" placeholder="اكتب هنا… (${it.points ? it.points + ' نقطة' : ''})">${esc(val)}</textarea>
        <div class="row-between tiny" style="margin-top:.3rem;gap:.5rem;flex-wrap:wrap">
          <span>الكلمات: <b class="num" id="tr-wc">${words}</b>
            · الجمل: <b class="num" id="tr-sc">${sentences}</b>
            ${(function(){const m=/(\d+)\s*كلمة/.exec(it.prompt||'');return m?`<span style="color:var(--muted-2)"> · المطلوب نحو ${grp(m[1])} ${arN(m[1],'word')}</span>`:'';})()}
            ${(function(){const m=/(\d+)\s*(?:-|–|إلى)\s*(\d+)\s*جمل/.exec(it.prompt||'');return m?`<span style="color:var(--muted-2)"> · ${grp(m[1])}-${grp(m[2])} ${arN(m[2],'sentence')}</span>`:'';})()}
          </span>
          <span style="color:var(--muted)">لا تصحيح آلي للنص</span>
        </div>`
      : `<div class="listen-box" style="margin-top:.6rem"><button class="audio-btn" data-play-model="${it.id}" aria-label="اسمع النموذج">${ICON.speaker}</button>
          <div class="txt">استمع إلى النموذج، ثم قل المهمة بصوتك وقارن بنفسك.</div></div>
        <div class="tr-rec" data-rec="${it.id}" style="margin-top:.6rem">
          <div class="row" style="gap:.5rem;flex-wrap:wrap;align-items:center">
            <button class="btn btn-ghost btn-sm" data-recbtn="${it.id}">سجّل صوتك</button>
            <span class="tiny" data-recstate="${it.id}">لم تسجّل بعد</span>
          </div>
          <audio data-recaudio="${it.id}" controls hidden style="width:100%;margin-top:.5rem"></audio>
          <p class="tiny" style="margin:.35rem 0 0;color:var(--muted)">التسجيل يبقى في هذا الجهاز ولا يُرسل إلى أي مكان، ولا نحكم على نطقك آلياً: تسمعه أنت وتقارنه بالنموذج.</p>
        </div>`}
      ${shown ? `<div class="tr-model" style="margin-top:.7rem">
          <div class="tag">نموذج الجواب</div>
          <div class="de" style="white-space:pre-line;margin-top:.3rem">${esc(it.model)}</div>
          ${(it.checklist && it.checklist.length) ? `<hr class="divider">
          <div class="row-between"><div class="h4">قيّم نفسك</div><span class="tiny">غطّيت <b class="num" id="tr-self">${done}/${it.checklist.length}</b></span></div>
          <ul class="tr-checks">${it.checklist.map((c, i) => `<li><label><input type="checkbox" data-check="${i}" ${checks[i] ? 'checked' : ''}><span>${esc(c)}</span></label></li>`).join('')}</ul>
          <p class="tiny" style="margin:.5rem 0 0;color:var(--muted)">هذه قائمة تراجعها بنفسك: المنصة لا تحكم على الأسلوب ولا على الصياغة ولا على الإملاء. النموذج فوق هو المرجع.</p>` : ''}
        </div>`
      : `<button class="btn btn-navy btn-sm" id="tr-reveal" style="margin-top:.6rem">شاهد النموذج وقارن</button>`}
      <p class="tiny tr-over" id="tr-over" ${state.over[it.id] ? '' : 'hidden'}>الوقت المقترح لهذه المهمة سالا. كمّل عادي: التدريب ما كيوقفش.</p>
      <div class="row" style="gap:.5rem;margin-top:.8rem;justify-content:flex-start;flex-wrap:wrap">
        ${shown ? `<button class="btn btn-primary btn-sm" id="tr-next">${state.i + 1 < n ? 'التالي' : 'شاهد النتيجة'} ${ICON.arrow}</button>` : `<button class="btn btn-ghost btn-sm" id="tr-skip">تجاوز</button>`}
      </div>
    </div>`;
  };

  const goNext = () => {
    if (state.i + 1 < state.ids.length) {
      state.i += 1; state.itemStart = Date.now(); saveState(state);
      draw();
      window.scrollTo({top: 0, behavior: 'smooth'});
    } else {
      finishRun(state, part);
    }
  };

  /* replay buttons (audio / model audio) */
  stage.addEventListener('click', (e) => {
    const b = e.target.closest('[data-play]');
    if (b) { const it = byId(b.dataset.play); if (it) playItem(it, b); return; }
    const m = e.target.closest('[data-play-model]');
    if (m) { const it = byId(m.dataset.playModel); if (it) playItem({say: it.model, hasAudio: false}, m); }
  });

  const restart = el.querySelector('#tr-restart');
  if (restart) restart.addEventListener('click', () => {
    if (!confirm('هل تريد بدء تدريب جديد؟ ما هو جارٍ سيُلغى.')) return;
    if (tick) { clearInterval(tick); tick = null; }
    clearState(); state = null; restart.hidden = true; startCard();
  });
  if (ctx.resume && state.ids.length) { state.itemStart = Date.now(); draw(); } else { startCard(); }
  return () => { if (tick) clearInterval(tick); };
}

function finishRun(state, part) {
  const pool = poolOf(part);
  const byId = id => pool.find(x => x.id === id);
  const isObj = part.type === 'mcq' || part.type === 'listen';
  let right = 0, max = 0, selfSum = 0, selfMax = 0;
  const items = state.ids.map(id => {
    const it = byId(id);
    if (isObj) {
      max += 1;
      const chosen = state.answers[id];
      const ok = chosen === it.a;
      if (ok) right += 1;
      return {id, ok, chosen: chosen === undefined ? null : chosen, q: it.q};
    }
    const ck = (it.checklist || []).length;
    const checks = state.self[id] || [];
    const done = checks.filter(Boolean).length;
    selfMax += 1; selfSum += ck ? done / ck : 0;
    return {id, ok: ck ? done / ck >= 0.6 : false, self: ck ? Math.round(done / ck * 100) : 0, title: it.title};
  });

  const pct = isObj ? (max ? Math.round(right / max * 100) : 0) : Math.round(selfSum / Math.max(1, selfMax) * 100);
  const rec = {
    id: 'r' + Date.now().toString(36), level: state.level, part: state.part,
    at: new Date().toISOString(), pct, right: isObj ? right : Math.round(selfSum), max: isObj ? max : selfMax,
    selfAssessed: !isObj, items,
    seconds: Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)),
    paceSec: part.paceSec || 90,
    overCount: state.ids.filter(id => state.over[id]).length,
    n: state.ids.length
  };

  const h = hist();
  h.runs.unshift(rec);
  h.runs = h.runs.slice(0, 120);
  const k = pk(state.level, state.part);
  const st = h.byPart[k] || {runs: 0, best: 0, last: 0};
  st.runs += 1; st.last = pct; st.best = Math.max(st.best || 0, pct); st.at = rec.at;
  h.byPart[k] = st;
  store.save();
  addXp(isObj ? Math.max(3, right * 2) : 12);
  checkBadges();
  clearState();
  location.hash = `#/trainer/${state.level}/${state.part}/result`;
}

/* =========================================================
   4) result — score, misses, weakest parts
   ========================================================= */
export async function trainerResult(lid, pt) {
  const data = await D.trainer();
  const part = findPart(data, lid, pt);
  const rec = lastRun(lid, pt);
  if (!part || !rec) return shell(`<div class="page"><h1 class="h2">لا توجد نتيجة</h1><a class="btn btn-navy" href="#/trainer/${lid}">ارجع</a></div>`, {active: 'exam'});
  const L = data.levels[lid];
  const pool = poolOf(part);
  const byId = id => pool.find(x => x.id === id);
  const missed = rec.items.filter(x => !x.ok);
  const scores = L.parts.map(p => ({p, st: partStat(lid, p.id)})).filter(x => x.st)
    .sort((a, b) => a.st.last - b.st.last);
  const weakest = scores[0];
  const avgSec = Math.round(rec.seconds / Math.max(1, rec.n));
  const pace = rec.paceSec || 90;
  const at = new Date(rec.at);
  const dateStr = at.toLocaleDateString('ar-MA', {day: 'numeric', month: 'short'}) + ' · ' + at.toLocaleTimeString('ar-MA', {hour: '2-digit', minute: '2-digit'});
  const all = allScores(data).sort((a, b) => a.pct - b.pct);
  const globalWeak = all.length >= 3 && all[0] && all[0].level === lid && all[0].part === pt ? all[0] : null;
  const scoredHere = L.parts.filter(p => partStat(lid, p.id)).length;

  return shell(`<div class="page page-narrow">
    <div class="crumb"><a href="#/trainer">التدريب</a><span class="sep">/</span><a href="#/trainer/${lid}">${LEVEL_AR[lid]}</a><span class="sep">/</span><span>${esc(part.nameAr)}</span></div>

    <div class="result-hero tr-hero">
      <div class="ar-kicker" style="color:rgba(245,241,230,.6)">${LEVEL_AR[lid]} · ${esc(part.nameDe || part.name)} · ${esc(part.nameAr)}</div>
      <div class="big">${rec.pct}<small>%</small></div>
      <p style="color:rgba(247,244,236,.94);margin:.4rem 0 0">
        ${rec.selfAssessed ? `تصحيح ذاتي · ${rec.n} ${rec.n >= 3 ? 'مهام' : 'مهمة'}` : `${rec.right} من ${rec.max} جواب صحيح`}
        · ${dateStr}
      </p>
      <div class="row" style="justify-content:center;gap:.4rem;margin-top:.8rem;flex-wrap:wrap">
        <span class="chip ${rec.pct >= 75 ? 'chip-ok' : ''}">${rec.pct >= 75 ? 'جيد، واصل' : rec.pct >= 50 ? 'متوسط، يحتاج تدريباً' : 'هذا الجزء يحتاج عملاً'}</span>
        <span class="chip">${rec.selfAssessed ? `${arNP(Math.max(1, Math.round(rec.seconds / Math.max(1, rec.n) / 60)),'minute')} للمهمة · الإيقاع ${Math.round(pace / 60)} دقايق` : `${avgSec} ثانية للسؤال · الإيقاع ${pace} ثانية`}</span>
        ${rec.overCount ? `<span class="chip">${rec.overCount} ${rec.selfAssessed ? 'مهمة' : 'سؤال'} انتهى وقته</span>` : '<span class="chip">كل شيء في الوقت</span>'}
      </div>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="row-between" style="flex-wrap:wrap;gap:.4rem">
        <div class="h4">ما فاتك</div>
        <span class="tiny">${missed.length ? `${missed.length} من ${rec.n}` : 'ولا واحد'}</span>
      </div>
      ${missed.length ? missed.map(m => {
        const it = byId(m.id) || {};
        if (rec.selfAssessed) {
          return `<div class="tr-miss">
            <div class="small" style="font-weight:600;color:var(--ink)">${esc(m.title || 'مهمة')}</div>
            <div class="tiny">تصحيح ذاتي: ${m.self || 0}% من النقاط التي غطّيتها. أعد قراءة النموذج وقارن.</div>
          </div>`;
        }
        return `<div class="tr-miss">
          <div class="small" dir="${dirOf(cleanQ(it.q))}" style="font-weight:600;color:var(--ink)">${esc(cleanQ(it.q))}</div>
          <div class="tiny" style="margin-top:.2rem">جوابك: <b style="color:var(--err)"><bdi>${m.chosen === null ? 'بلا جواب' : esc((it.opts || [])[m.chosen] || '')}</bdi></b>
            · الصحيح: <b style="color:var(--ok)"><bdi>${esc((it.opts || [])[it.a] || '')}</bdi></b></div>
          <div class="tiny" style="margin-top:.15rem">${esc(it.why || '')}</div>
        </div>`;
      }).join('') : `<p class="small" style="margin:.4rem 0 0">بلا خطأ في هذا التدريب. زد طول التدريب أو غيّر الجزء لتبقى تحت الضغط.</p>`}
      ${missed.length ? `<p class="tiny" style="margin:.6rem 0 0">الأسئلة التي فاتتك تعود في تدريبات أخرى، لأن البنك يُخلط في كل مرة.</p>` : ''}
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">أضعف الأجزاء · ${LEVEL_AR[lid]}</div>
      <div class="skill-list" style="margin-top:.6rem">
        ${L.parts.map(p => {
          const st = partStat(lid, p.id);
          const v = st ? Math.round(st.last) : null;
          const isW = weakest && weakest.p.id === p.id;
          return `<a class="skill ${isW ? 'tr-weak' : ''}" href="#/trainer/${lid}/${p.id}">
            <span>${p.nameAr}${isW ? ' ⚑' : ''}</span>
            <div class="bar"><i style="width:${v || 0}%;background:${v === null ? 'var(--line)' : v < 50 ? 'var(--err)' : v < 75 ? 'var(--gold)' : 'var(--ok)'}"></i></div>
            <span class="v num">${v === null ? '—' : v + '%'}</span></a>`;
        }).join('')}
      </div>
      ${weakest && scoredHere >= 2 ? `<p class="small" style="margin:.7rem 0 0">أضعف جزء عندك في ${LEVEL_AR[lid]} الآن هو <b>${esc(weakest.p.nameAr)}</b> بـ${Math.round(weakest.st.last)}%.${globalWeak ? ' وهو أيضاً أضعف جزء في كل المستويات.' : ''}</p>
        <a class="btn btn-sm btn-primary" href="#/trainer/${lid}/${weakest.p.id}" style="margin-top:.6rem">تدريب على ${esc(weakest.p.nameAr)}</a>`
      : `<p class="small" style="margin:.7rem 0 0">تدرّبت حتى الآن على ${scoredHere === 1 ? 'جزء واحد فقط' : 'هذا الجزء فقط'} في ${LEVEL_AR[lid]}. أنجز تدريباً على جزء آخر لتظهر لك المقارنة، ولتعرف أي جزء يحتاج عملاً.</p>`}
    </div>

    <div class="row" style="gap:.5rem;margin-top:var(--sp-5);flex-wrap:wrap">
      <a class="btn btn-primary" href="#/trainer/${lid}/${pt}">أعد نفس الجزء</a>
      <a class="btn btn-ghost" href="#/trainer/${lid}">جزء آخر</a>
      <a class="btn btn-ghost" href="#/exam/${L.examId}">النموذج الكامل</a>
    </div>

    <div class="card card-pad" style="margin-top:var(--sp-5)">
      <div class="h4">كل الأجوبة</div>
      <div class="tr-review">
        ${rec.items.map((m, i) => {
          const it = byId(m.id) || {};
          if (rec.selfAssessed) return `<div class="tr-rev ${m.ok ? 'ok' : 'no'}"><b class="num">${i + 1}</b><span>${esc(m.title || '')} · ${m.self || 0}%</span></div>`;
          const chosen = m.chosen === null ? 'بلا جواب' : ((it.opts || [])[m.chosen] || '');
          return `<div class="tr-rev ${m.ok ? 'ok' : 'no'}"><b class="num">${i + 1}</b>
            <span style="min-width:0" dir="${dirOf(cleanQ(it.q))}">${esc(cleanQ(it.q))}<br><span class="tiny">${m.ok ? 'صحيح' : 'جوابك: '}${m.ok ? '' : `<bdi>${esc(chosen)}</bdi>`}</span></span></div>`;
        }).join('')}
      </div>
      <p class="tiny" style="margin:.6rem 0 0">${esc(data.notice)}</p>
    </div>
  </div>`, {active: 'exam'});
}
