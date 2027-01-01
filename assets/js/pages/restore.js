/* DeutschSahla — putting progress back from a link. The site has no account, so the
   learner's own link is the account: it carries the XP, the streak, the goal and the
   lessons done. Nothing is deleted here; a restore only adds. */
import {esc,store,toast,arN,grp} from '../core.js';
import {shell} from '../ui.js';
import {readProgress,applyProgress} from '../keep.js';

export default function restorePage(code){
  const o=readProgress(code);
  if(!o)return shell(`<div class="page page-narrow"><div class="card card-pad center">
    <h1 class="h2">الرابط غير صالح</h1>
    <p class="small">الرابط الذي فتحته ليس رابط تقدّم صحيحاً، أو أن جزءاً منه ناقص. جرّب تنسخه كاملاً من المكان الذي حفظته فيه.</p>
    <a class="btn btn-navy" href="#/">الرئيسية</a></div></div>`,{active:''});
  const lessons=(o.les||[]).length;
  const html=shell(`<div class="page page-narrow"><div class="card card-pad">
    <div class="kicker">استعادة</div>
    <h1 class="h2">تقدمك اللي فهاد الرابط</h1>
    <div class="stat-grid" style="margin-top:var(--sp-4)">
      <div class="stat"><div class="k">نقاط</div><b>${o.xp||0}</b><div class="sub">XP</div></div>
      <div class="stat"><div class="k">أيام متتالية</div><b>${(o.st&&o.st.c)||0}</b><div class="sub">أفضل سلسلة فهاد الرابط</div></div>
      <div class="stat"><div class="k">دروس</div><b>${lessons}</b><div class="sub">${arN(lessons,'lesson')} مكملة</div></div>
    </div>
    <p class="small" style="margin-top:var(--sp-4)">الاستعادة ما كتمسح والو: كتزيد غير اللي ناقص عندك فهاد الجهاز.</p>
    <button class="btn btn-primary" id="restoreGo">استعد التقدم</button>
    <a class="btn btn-ghost" href="#/">بلا، خليني نبدا من هنا</a>
  </div></div>`,{active:''});
  return {html,mount:(el)=>{
    el.querySelector('#restoreGo').addEventListener('click',()=>{
      const r=applyProgress(o);
      toast(`رجعنا ${grp(r.xp)} ${arN(r.xp,'point')} و${grp(r.lessons)} ${arN(r.lessons,'lesson')}`);
      location.hash='#/';
    });
  }};
}
