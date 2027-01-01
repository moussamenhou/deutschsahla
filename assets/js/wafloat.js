/* DeutschSahla — the channel pill, and the dust it is made of.
   Home only. It assembles out of particles when the home page opens, and blows apart
   when you leave it. Between those two moments it costs nothing: one canvas for under
   a second, then no rAF, no listeners, and no element on a route it does not belong to.
   Reduced motion gets the plain pill, with no particles at all. */
import {CHANNEL_URL} from './support.js';

const MARK='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.53 0-3.03-.41-4.34-1.19l-.31-.18-3.22.84.86-3.14-.2-.32a8.2 8.2 0 0 1-1.26-4.35c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.24-8.23 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.4-.12-.56.13-.17.25-.65.81-.8.98-.15.16-.29.18-.54.06-.25-.12-1.06-.39-2.02-1.25-.75-.67-1.25-1.49-1.4-1.74-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.83-.2-.48-.4-.42-.56-.42-.14 0-.31-.02-.47-.02s-.43.06-.66.31c-.23.25-.86.85-.86 2.06 0 1.21.88 2.38 1 2.55.12.17 1.72 2.63 4.17 3.69.58.25 1.04.4 1.4.51.59.19 1.13.16 1.55.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.23-.17-.48-.29z"/></svg>';
const UP_CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';

const calm=()=>!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* On a cold load the splash is still up when the first render happens, and a piece of
   motion nobody can see is a piece of motion wasted. So the first assemble waits for
   the splash to leave the document; every later arrival is immediate. */
function whenRevealed(cb){
  const sp=document.getElementById('splash');
  if(!sp){cb();return;}
  let done=false,mo=null;
  const go=()=>{
    if(done)return;
    done=true;
    if(mo)mo.disconnect();
    cb();
  };
  if(window.MutationObserver){
    mo=new MutationObserver(()=>{if(!document.getElementById('splash'))go();});
    mo.observe(document.body,{childList:true});
  }
  setTimeout(go,4000);   /* the splash has its own 3.5s ceiling; this is only a backstop */
}

/* The hero ends with its own call to action and the pill sits at the bottom of the
   viewport, so on a phone the two landed on top of each other on the first screen.
   While any part of the hero is on screen the pill steps aside and takes no tap; it comes
   back on scroll. Clearance was the other option and it does not survive a longer button
   or a longer translation, so the pill yields instead. */
let heroIO=null;
function guardHero(a){
  if(heroIO){heroIO.disconnect();heroIO=null;}
  const hero=document.querySelector('.hero');
  if(!hero||!window.IntersectionObserver)return;
  heroIO=new IntersectionObserver(es=>{
    for(const e of es)a.classList.toggle('is-hero',e.isIntersecting);
  },{threshold:0});
  heroIO.observe(hero);
}

let pill=null, frame=0, cv=null;

function stop(){
  if(frame){cancelAnimationFrame(frame);frame=0;}
  if(cv){cv.remove();cv=null;}
}

function buildPill(){
  const a=document.createElement('a');
  a.className='wa-float';
  a.href=CHANNEL_URL;
  a.target='_blank';
  a.rel='noopener';
  a.setAttribute('aria-label','تابع قناة DeutschSahla على واتساب');
  a.innerHTML=`<span class="wa-float-ic">${MARK}</span><span class="wa-float-tx">قناة DeutschSahla على واتساب</span><span class="wa-float-up">${UP_CHEV}</span>`;
  return a;
}

/* a canvas laid over the pill, with room around it for the particles to fly in from
   or out to; it never takes a pointer event, so nothing under it is ever blocked */
function sheet(rect,pad,z){
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const c=document.createElement('canvas');
  const w=rect.width+pad*2, h=rect.height+pad*2;
  c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
  c.style.cssText=`position:fixed;left:${rect.left-pad}px;top:${rect.top-pad}px;width:${w}px;height:${h}px;pointer-events:none;z-index:${z}`;
  document.body.appendChild(c);
  const ctx=c.getContext('2d');
  ctx.scale(dpr,dpr);
  return {c,ctx,w,h};
}

/* points spread inside the pill's own shape, corners rejected so the dust starts and
   ends where the pill actually is */
function dustInside(w,h,n){
  const r=h/2, out=[];
  let guard=0;
  while(out.length<n&&guard++<n*40){
    const x=Math.random()*w, y=Math.random()*h;
    const cx=Math.min(Math.max(x,r),Math.max(r,w-r)), cy=Math.min(Math.max(y,r),Math.max(r,h-r));
    const dx=x-cx, dy=y-cy;
    if(r>0&&dx*dx+dy*dy>r*r)continue;
    out.push({x,y});
  }
  return out;
}

const count=w=>Math.max(22,Math.min(56,Math.round(w/4)));

function assemble(el){
  const rect=el.getBoundingClientRect();
  if(!rect.width||calm()){
    el.style.opacity='';
    el.style.transform='';
    el.style.pointerEvents='';
    el.classList.add('in');
    return;
  }
  const pad=64;
  const {c,ctx}=sheet(rect,pad,241);
  cv=c;
  const parts=dustInside(rect.width,rect.height,count(rect.width)).map(t=>{
    const a=Math.random()*Math.PI*2, d=40+Math.random()*120;
    return {
      tx:t.x+pad, ty:t.y+pad,
      sx:t.x+pad+Math.cos(a)*d, sy:t.y+pad+Math.sin(a)*d,
      s:1.2+Math.random()*2.2, ph:Math.random()*6.28
    };
  });
  el.style.opacity='0';
  el.style.transform='scale(.94)';
  el.style.willChange='opacity,transform';
  el.style.pointerEvents='none';
  const D=700, t0=performance.now();
  const ease=t=>1-Math.pow(1-t,3);
  const tick=now=>{
    const p=Math.min(1,(now-t0)/D), e=ease(p);
    ctx.clearRect(0,0,rect.width+pad*2,rect.height+pad*2);
    for(const q of parts){
      const x=q.sx+(q.tx-q.sx)*e;
      const y=q.sy+(q.ty-q.sy)*e-Math.sin(e*Math.PI)*9*Math.sin(q.ph);
      ctx.globalAlpha=Math.max(0,Math.min(1,p*3)*(1-Math.max(0,(p-.72)/.28)));
      ctx.fillStyle=q.ph>3.14?'#8BE8B4':'#2ECC71';
      ctx.beginPath();ctx.arc(x,y,q.s,0,6.2832);ctx.fill();
    }
    const pe=Math.max(0,(p-.22)/.78);
    el.style.opacity=String(pe);
    el.style.transform=`scale(${(.94+.06*pe).toFixed(3)})`;
    if(p<1){frame=requestAnimationFrame(tick);}
    else{
      stop();
      el.style.opacity='';
      el.style.transform='';
      el.style.willChange='';
      el.style.pointerEvents='';
      el.classList.add('in');
    }
  };
  frame=requestAnimationFrame(tick);
}

function dissolve(el,after){
  const rect=el.getBoundingClientRect();
  const drop=()=>{el.remove();if(pill===el)pill=null;if(after)after();};
  if(!rect.width||calm()){drop();return;}
  const pad=120;
  const {c,ctx}=sheet(rect,pad,241);
  cv=c;
  const parts=dustInside(rect.width,rect.height,count(rect.width)).map(s=>{
    const a=Math.random()*Math.PI*2, v=90+Math.random()*250;
    return {x:s.x+pad,y:s.y+pad,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,s:1.2+Math.random()*2.2,tone:Math.random()};
  });
  el.style.transition='opacity .16s linear,transform .16s linear';
  el.style.opacity='0';
  el.style.transform='scale(1.06)';
  /* invisible is not gone: for the length of the burst it takes no tap and is not read */
  el.style.pointerEvents='none';
  el.setAttribute('aria-hidden','true');
  const D=640, t0=performance.now();
  let last=t0;
  const tick=now=>{
    const dt=Math.min(.05,(now-last)/1000);last=now;
    const p=Math.min(1,(now-t0)/D);
    ctx.clearRect(0,0,rect.width+pad*2,rect.height+pad*2);
    for(const q of parts){
      q.vy+=620*dt;
      q.vx*=(1-1.7*dt);
      q.x+=q.vx*dt;
      q.y+=q.vy*dt;
      ctx.globalAlpha=Math.max(0,1-p*p);
      ctx.fillStyle=q.tone>.5?'#8BE8B4':'#2ECC71';
      ctx.beginPath();ctx.arc(q.x,q.y,q.s,0,6.2832);ctx.fill();
    }
    if(p<1){frame=requestAnimationFrame(tick);}
    else{stop();drop();}
  };
  frame=requestAnimationFrame(tick);
}

/* called on every route change, before the new page is rendered: the pill belongs to
   the home page and to nothing else */
/* the hash is the truth about where we are. render() calls this with the path it
   just resolved, but on a cold load the pill can mount a tick after a route change,
   which left the channel button sitting on the exam review over the explanation.
   So the mount itself checks the hash, and a mount that lost the race is dropped. */
const onHome=()=>{
  const h=location.hash.replace(/^#/,'');
  return h===''||h==='/'||h.startsWith('/?');
};

export function syncChannelFloat(isHome){
  if(isHome){
    if(pill)return;
    if(!onHome())return;
    stop();
    pill=buildPill();
    document.body.appendChild(pill);
    document.body.classList.add('has-wa');
    const fresh=pill;
    fresh.style.pointerEvents='none';   /* nothing to tap until it is whole */
    /* syncChannelFloat runs before the new page is rendered, so the hero does not exist
       yet at this point: the guard has to be attached after the splash leaves, which is
       after the first render, with one frame in hand for the router to finish. */
    whenRevealed(()=>{
      if(pill!==fresh)return;
      if(!onHome()){pill=null;fresh.remove();document.body.classList.remove('has-wa');return;}
      assemble(fresh);
      guardHero(fresh);
      requestAnimationFrame(()=>{if(pill===fresh)guardHero(fresh);});
    });
    return;
  }
  document.body.classList.remove('has-wa');
  if(heroIO){heroIO.disconnect();heroIO=null;}
  if(!pill)return;
  const gone=pill;
  pill=null;
  dissolve(gone);
}
