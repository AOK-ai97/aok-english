/* AOK FX — 4 fasl (avtomatik: dekabr–fevral qish, mart–may bahor, iyun–avgust yoz, sentabr–noyabr kuz) + jonli tugmalar.
   window.AOK_FX.set('auto'|'winter'|'spring'|'summer'|'autumn'), .get(), .confetti(x,y), .count(el,to) */
(function(){
'use strict';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const SEAS=['winter','spring','summer','autumn'];
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const auto=()=>{const m=new Date().getMonth();return m===11||m<2?'winter':m<5?'spring':m<8?'summer':'autumn'};
const pref=()=>{const s=LS.get('aok-season');return SEAS.includes(s)||s==='off'?s:'auto'};
const get=()=>{const p=pref();return p==='auto'?auto():p};
const root=document.documentElement;
let cur=null;

/* ---------- zarrachalar ---------- */
const sky={cv:null,ctx:null,ps:[],raf:0,last:0,W:0,H:0,dpr:1,
 init(){if(this.cv)return;const c=this.cv=document.createElement('canvas');c.className='fx-sky';c.setAttribute('aria-hidden','true');document.body.appendChild(c);this.ctx=c.getContext('2d');
  addEventListener('resize',()=>this.size());document.addEventListener('visibilitychange',()=>document.hidden?this.stop():this.start());this.size()},
 size(){const d=this.dpr=Math.min(2,devicePixelRatio||1);this.W=innerWidth;this.H=innerHeight;this.cv.width=this.W*d;this.cv.height=this.H*d;this.cv.style.width=this.W+'px';this.cv.style.height=this.H+'px'},
 count(){const a=this.W*this.H/(390*800);return Math.round(({winter:46,spring:22,summer:20,autumn:20}[cur]||0)*Math.min(2.2,Math.max(.6,a)))},
 mk(top){const W=this.W,H=this.H,r=Math.random;const p={x:r()*W,y:top?-20-r()*H*.3:r()*H,ph:r()*6.28,rot:r()*6.28};
  if(cur==='winter'){p.s=1+r()*2.4;p.vy=18+p.s*14;p.vx=-6+r()*12;p.a=.45+r()*.5}
  else if(cur==='spring'){p.s=4+r()*3.5;p.vy=22+r()*22;p.vx=10+r()*18;p.vr=(r()-.5)*2;p.c=['#FFC4DA','#FFB0CC','#FFD9E6','#FF9CC2'][r()*4|0]}
  else if(cur==='summer'){p.s=1.4+r()*2.2;p.vy=-(6+r()*12);p.vx=-5+r()*10;p.tw=1+r()*2;if(top)p.y=H+10}
  else {p.s=6+r()*5;p.vy=26+r()*26;p.vx=-8+r()*16;p.vr=(r()-.5)*2.4;p.c=['#E8772E','#D9481C','#F2B134','#B5651D','#C9302C'][r()*5|0]}
  return p},
 reset(){if(!this.cv)return;this.ps=[];if(!cur||cur==='off'||RM.matches){this.stop();this.ctx.clearRect(0,0,this.cv.width,this.cv.height);return}const n=this.count();for(let i=0;i<n;i++)this.ps.push(this.mk(false));this.start()},
 start(){if(this.raf||!this.ps.length||RM.matches)return;this.last=performance.now();const f=t=>{this.raf=requestAnimationFrame(f);const dt=Math.min(.05,(t-this.last)/1000);this.last=t;this.step(dt,t/1000)};this.raf=requestAnimationFrame(f)},
 stop(){cancelAnimationFrame(this.raf);this.raf=0},
 step(dt,T){const c=this.ctx,d=this.dpr,W=this.W,H=this.H;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  for(let i=0;i<this.ps.length;i++){let p=this.ps[i];p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(T*1.3+p.ph)*14)*dt;if(p.vr)p.rot+=p.vr*dt;
   if(p.y>H+24||p.y<-40||p.x<-40||p.x>W+40){p=this.ps[i]=this.mk(true);if(cur!=='summer')p.x=Math.random()*W}
   this.draw(c,p,T)}},
 draw(c,p,T){
  if(cur==='winter'){c.globalAlpha=p.a;c.fillStyle='#fff';c.shadowColor='rgba(170,210,255,.9)';c.shadowBlur=4;c.beginPath();c.arc(p.x,p.y,p.s,0,6.283);c.fill();c.shadowBlur=0;return}
  if(cur==='summer'){const a=.35+.45*(.5+.5*Math.sin(T*p.tw*2+p.ph));const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s*4);g.addColorStop(0,`rgba(255,236,150,${a})`);g.addColorStop(1,'rgba(255,190,60,0)');c.globalAlpha=1;c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,p.s*4,0,6.283);c.fill();return}
  c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.scale(1,Math.abs(Math.sin(T*2+p.ph))*.7+.3);c.globalAlpha=.9;c.fillStyle=p.c;c.beginPath();
  if(cur==='spring'){c.moveTo(0,-p.s);c.bezierCurveTo(p.s*.9,-p.s*.6,p.s*.7,p.s*.7,0,p.s);c.bezierCurveTo(-p.s*.7,p.s*.7,-p.s*.9,-p.s*.6,0,-p.s);c.fill()}
  else{const s=p.s;c.moveTo(0,-s);c.quadraticCurveTo(s*.9,-s*.3,s*.35,s*.2);c.quadraticCurveTo(s*.8,s*.4,0,s);c.quadraticCurveTo(-s*.8,s*.4,-s*.35,s*.2);c.quadraticCurveTo(-s*.9,-s*.3,0,-s);c.fill();c.strokeStyle='rgba(90,40,10,.45)';c.lineWidth=.8;c.beginPath();c.moveTo(0,-s*.8);c.lineTo(0,s*1.25);c.stroke()}
  c.restore()}};

/* ---------- tepa paneldagi burchak bezagi ---------- */
const DECO={
 winter:`<svg viewBox="0 0 120 86"><g fill="none" stroke="#DDEEFF" stroke-width="1.6" stroke-linecap="round" opacity=".9"><g class="fx-sun"><path d="M92 4v28M78 11l28 14M78 25l28-14M86 6l6 4 6-4M86 30l6-4 6 4"/></g></g><path d="M40 0c10 14 30 10 44 4" stroke="#fff" stroke-width="3" fill="none" opacity=".55"/><circle cx="58" cy="9" r="2" fill="#fff"/><circle cx="70" cy="7" r="2.4" fill="#fff"/><circle cx="48" cy="6" r="1.6" fill="#fff"/></svg>`,
 spring:`<svg viewBox="0 0 120 86"><g class="fx-sway"><path d="M120 6C96 10 80 18 62 34" stroke="#6B3A2E" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M92 13c-2 8-6 12-12 16" stroke="#6B3A2E" stroke-width="2" fill="none"/>${[[64,32],[78,22],[96,12],[82,30],[106,8],[70,24]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${i%2?.8:1})">${[0,72,144,216,288].map(a=>`<ellipse rx="3.4" ry="5" cy="-5" fill="#FFB7D2" transform="rotate(${a})"/>`).join('')}<circle r="1.8" fill="#E0528C"/></g>`).join('')}</g></svg>`,
 summer:`<svg viewBox="0 0 120 86"><g class="fx-sun"><circle cx="92" cy="18" r="11" fill="#FFD04D"/>${[...Array(12)].map((_,i)=>`<rect x="91" y="-1" width="2" height="7" rx="1" fill="#FFC23A" transform="rotate(${i*30} 92 18)"/>`).join('')}</g><circle cx="92" cy="18" r="16" fill="rgba(255,208,77,.18)"/></svg>`,
 autumn:`<svg viewBox="0 0 120 86"><g class="fx-sway"><path d="M120 4C100 8 86 16 70 30" stroke="#5A3216" stroke-width="3" fill="none" stroke-linecap="round"/>${[[74,28,'#D9481C',-20],[88,18,'#F2B134',10],[104,10,'#E8772E',-35],[96,26,'#C9302C',25]].map(([x,y,c,r])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0-9 3-4 8-5 5 0 8 4 2 3 0 9-2 3-8 4-5 0-8-5-3-4Z" fill="${c}"/>`).join('')}</g></svg>`};
function deco(){const bar=document.querySelector('.bar');if(!bar)return;let d=bar.querySelector(':scope>.fx-deco');if(cur==='off'){if(d)d.remove();return}if(!d){d=document.createElement('div');d.className='fx-deco';d.setAttribute('aria-hidden','true');bar.prepend(d)}d.innerHTML=DECO[cur]||''}

function apply(){const p=pref();cur=p==='off'?'off':get();if(cur==='off')delete root.dataset.season;else root.dataset.season=cur;deco();sky.reset();document.dispatchEvent(new CustomEvent('aok:season',{detail:cur}))}
function set(s){LS.set('aok-season',s==='auto'?null:s);apply()}

/* ---------- jonli tugmalar: to'lqin (ripple) ---------- */
const RIP='.fx-btn,.fx-rip-on,.bnav>*,.drw>a,.drw .it,.seg3 button,.nav-burger';
document.addEventListener('pointerdown',e=>{if(RM.matches)return;const b=e.target.closest(RIP);if(!b)return;const r=b.getBoundingClientRect();const s=Math.max(r.width,r.height)*2.2;
 const k=document.createElement('span');k.className='fx-rip';k.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
 const host=b.querySelector(':scope>.fx-clip')||b;if(getComputedStyle(host).position==='static')host.style.position='relative';if(host===b)b.style.overflow=b.style.overflow||'hidden';host.appendChild(k);setTimeout(()=>k.remove(),650)},{passive:true});
/* fx-btn ichiga yaltirash qatlami */
const prep=()=>document.querySelectorAll('.fx-btn:not([data-fxp])').forEach(b=>{b.dataset.fxp=1;const c=document.createElement('span');c.className='fx-clip';b.prepend(c)});
/* drawer bandlari ketma-ketligi */
const stag=()=>{const d=document.querySelector('.drw');if(d)[...d.children].forEach((x,i)=>x.style.setProperty('--i',i))};

/* ---------- konfetti va raqam sanash ---------- */
function confetti(x,y,n=26){if(RM.matches)return;const cs=getComputedStyle(root);const col=[cs.getPropertyValue('--s-a'),cs.getPropertyValue('--s-b'),'#7DFFB0','#FFD04D','#FF7AA8','#7CC4FF'];
 for(let i=0;i<n;i++){const e=document.createElement('i');e.className='fx-conf';e.style.background=col[i%col.length].trim()||'#FFD04D';e.style.left=x+'px';e.style.top=y+'px';document.body.appendChild(e);
  const a=Math.random()*Math.PI*2,v=120+Math.random()*180,dx=Math.cos(a)*v,dy=Math.sin(a)*v-160,rot=Math.random()*720;
  e.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx}px,${dy+260}px) rotate(${rot}deg)`,opacity:0}],{duration:900+Math.random()*500,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>e.remove()}}
function count(el,to,dec=0,dur=900){const from=parseFloat(el.dataset.v||el.textContent)||0;el.dataset.v=to;if(RM.matches){el.textContent=(+to).toFixed(dec);return}const t0=performance.now();
 const f=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=(from+(to-from)*e).toFixed(dec);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

window.AOK_FX={set,get,pref,auto,confetti,count,SEAS};
function boot(){sky.init();apply();prep();stag();new MutationObserver(()=>{prep();stag()}).observe(document.body,{childList:true,subtree:true});
 /* bar keyinroq paydo bo'lsa ham bezak qo'yiladi */ setTimeout(deco,300)}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();
})();
