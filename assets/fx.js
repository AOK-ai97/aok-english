/* AOK FX — fasl + bayram bezaklari (avtomatik), zamonaviy jonli ikonkalar, jonli tugmalar.
   Fasl: dekabr–fevral qish, mart–may bahor, iyun–avgust yoz, sentabr–noyabr kuz.
   Bayram: FEST jadvali (sanalar bo'yicha o'zi yoqiladi).
   window.AOK_FX: set(season), setFest(key|'auto'|'none'), setOn(bool), season(), fest(), confetti(x,y), count(el,to), core(ic), icon(ic) */
(function(){
'use strict';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const SEAS=['winter','spring','summer','autumn'];
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const root=document.documentElement;
const md=d=>String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const auto=(d=new Date())=>{const m=d.getMonth();return m===11||m<2?'winter':m<5?'spring':m<8?'summer':'autumn'};

/* ---------- bayramlar ---------- */
// [kalit, dan (OO-KK), gacha (OO-KK)] — har yili; FEST_Y — hayitlar (har yil rasmiy e'londan keyin aniqlashtiriladi)
// bayram kuni (OO-KK). Bezak bayramdan 7 kun oldin yoqiladi, 3 kun keyin o'chadi.
const FEST=[['newyear','01-01'],['women','03-08'],['navruz','03-21'],['independence','09-01'],['teachers','10-01'],['lang','10-21']];
// hayitlar oy kalendariga bog'liq — har yil rasmiy e'londan keyin aniqlashtiriladi
const FEST_Y={2027:[['ramazon','03-10'],['qurbon','05-16']],2028:[['ramazon','02-27'],['qurbon','05-05']],2029:[['ramazon','02-15'],['qurbon','04-24']]};
const PRE=7,POST=3,DAY=864e5;
const dOf=(y,mmdd)=>{const [m,d]=mmdd.split('-').map(Number);return new Date(y,m-1,d)};
function festAll(y){return [...FEST.map(([k,d])=>[k,dOf(y,d)]),...(FEST_Y[y]||[]).map(([k,d])=>[k,dOf(y,d)])]}
function festAuto(now=new Date()){const t=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();let best='',bd=1e9;
 for(const y of [now.getFullYear()-1,now.getFullYear(),now.getFullYear()+1])for(const [k,dt] of festAll(y)){const x=dt.getTime(),dd=(t-x)/DAY;if(dd>=-PRE&&dd<=POST){const dist=Math.abs(dd)+(dd>0?.5:0);if(dist<bd){bd=dist;best=k}}}
 return best}
const festWin=y=>festAll(y).map(([k,dt])=>[k,new Date(dt.getTime()-PRE*DAY),dt,new Date(dt.getTime()+POST*DAY)]).sort((a,b)=>a[2]-b[2]);
const nyYear=()=>{const d=new Date();return d.getMonth()===11?d.getFullYear()+1:d.getFullYear()};
const FI={
 newyear:{e:'🎄',t:()=>L('newyear')(nyYear())},
 navruz:{e:'🌷',t:()=>L('navruz')},
 ramazon:{e:'🌙',t:()=>L('ramazon')},
 qurbon:{e:'🌙',t:()=>L('qurbon')},
 independence:{e:'🇺🇿',t:()=>L('independence')(new Date().getFullYear()-1991)},
 women:{e:'💐',t:()=>L('women')},
 teachers:{e:'🍎',t:()=>L('teachers')},
 lang:{e:'📜',t:()=>L('lang')}};
const LANG=()=>{const l=LS.get('aok-lang');return l==='en'||l==='ru'?l:'uz'};
const D={
 uz:{set:'Sozlamalar',sub:'Mavsumiy yoki Klassik',look:'Sayt körinişi',seasonal:'Mavsumiy',classic:'Klassik',seasonalD:'Fasl va bayram bezaklari sana böyiça özi almaşadi',classicD:'Bezaksiz, oddiy köriniş',nowIs:'Hozir',deco:'Bezaklar',auto:'Avto',off:'Öçiq',on:'Yoqiq',season:'Fasl',fest:'Bayram bezagi',core:'Sarlavha belgisi',coreAuto:'Özi almaşadi',motion:'Harakatlar',full:'Töliq',low:'Kamroq',close:'Yopiş',
  w:'Qiş',sp:'Bahor',su:'Yoz',au:'Kuz',fests:'Bayramlar',fN:{newyear:'Yangi yil',navruz:'Navro\'z',ramazon:'Hayit',independence:'Mustaqillik',women:'8-mart',teachers:'Ustozlar kuni',lang:'Özbek tili'},came:'fasli keldi',upd:'Sayt bezagi avtomatik yangilandi.',offq:'Hozir Klassik köriniş. Bayram bezagini yoqaymi?',turnOff:'Öçirib qöyiş',cool:'Zör!',no:'Kerak emas',yes:'Yoqiş',offd:'Klassik köriniş yoqildi. Mavsumiyga ☰ → Sozlamalar orqali qaytasiz.',hint:'Fasl va bayramlar sana böyiça özi almaşadi.',
  newyear:y=>`Yangi ${y}-yilingiz bilan!`,navruz:'Navro\'z muborak!',ramazon:'Ramazon hayiti muborak!',qurbon:'Qurbon hayiti muborak!',independence:n=>`Mustaqillik kuni muborak! ${n} yil`,women:'8-mart muborak!',teachers:'Ustozlar kuni muborak!',lang:'Özbek tili bayrami muborak!'},
 en:{set:'Settings',sub:'Seasonal or Classic',look:'Site look',seasonal:'Seasonal',classic:'Classic',seasonalD:'Season and holiday decor change automatically by date',classicD:'Plain look, no decorations',nowIs:'Now',deco:'Decorations',auto:'Auto',off:'Off',on:'On',season:'Season',fest:'Holiday decor',core:'Header emblem',coreAuto:'Changes by itself',motion:'Motion',full:'Full',low:'Reduced',close:'Close',
  w:'Winter',sp:'Spring',su:'Summer',au:'Autumn',fests:'Holidays',fN:{newyear:'New Year',navruz:'Navruz',ramazon:'Eid',independence:'Independence',women:'March 8',teachers:'Teachers\' Day',lang:'Uzbek Language'},came:'is here',upd:'Site decor updated automatically.',offq:'Classic look is on. Turn on holiday decor?',turnOff:'Turn off',cool:'Nice!',no:'No thanks',yes:'Turn on',offd:'Classic look is on. Switch back in ☰ → Settings.',hint:'Seasons and holidays change automatically by date.',
  newyear:y=>`Happy New Year ${y}!`,navruz:'Happy Navruz!',ramazon:'Happy Eid al-Fitr!',qurbon:'Happy Eid al-Adha!',independence:n=>`Happy Independence Day! ${n} years`,women:'Happy Women\'s Day!',teachers:'Happy Teachers\' Day!',lang:'Happy Uzbek Language Day!'},
 ru:{set:'Настройки',sub:'Сезонный или Классический',look:'Вид сайта',seasonal:'Сезонный',classic:'Классический',seasonalD:'Сезонный и праздничный декор меняется сам по дате',classicD:'Простой вид без украшений',nowIs:'Сейчас',deco:'Украшения',auto:'Авто',off:'Выкл',on:'Вкл',season:'Сезон',fest:'Праздничный декор',core:'Эмблема заголовка',coreAuto:'Меняется сама',motion:'Анимация',full:'Полная',low:'Меньше',close:'Закрыть',
  w:'Зима',sp:'Весна',su:'Лето',au:'Осень',fests:'Праздники',fN:{newyear:'Новый год',navruz:'Навруз',ramazon:'Хайит',independence:'Независимость',women:'8 Марта',teachers:'День учителя',lang:'Узбекский язык'},came:'пришла',upd:'Оформление сайта обновилось автоматически.',offq:'Сейчас классический вид. Включить праздничный декор?',turnOff:'Выключить',cool:'Класс!',no:'Не надо',yes:'Включить',offd:'Включён классический вид. Вернуть можно в ☰ → Настройки.',hint:'Сезоны и праздники меняются автоматически по дате.',
  newyear:y=>`С Новым ${y} годом!`,navruz:'С праздником Навруз!',ramazon:'С праздником Рамазан хайит!',qurbon:'С праздником Курбан хайит!',independence:n=>`С Днём независимости! ${n} лет`,women:'С 8 Марта!',teachers:'С Днём учителя!',lang:'С Днём узбекского языка!'}};
const L=k=>(D[LANG()]||D.uz)[k]??D.uz[k];
const SN={winter:'❄️ '+'',spring:'🌸 ',summer:'☀️ ',autumn:'🍂 '};const SNk={winter:'w',spring:'sp',summer:'su',autumn:'au'};const snm=s=>SN[s]+L(SNk[s]);

const on=()=>LS.get('aok-fx')!=='off';
const PREV=()=>root.dataset.preview==='1'; // faqat namuna sahifasida qo'lda sinash
const low=()=>RM.matches;
const BOT=!!navigator.webdriver; // render/skrinshot paytida bezak va eslatma yo'q
const season=()=>{const s=PREV()&&LS.get('aok-season');return SEAS.includes(s)?s:auto()};
const fest=()=>{const f=PREV()&&LS.get('aok-fest');return f==='none'?'':FI[f]?f:festAuto()};
let cur=null,curF='';

/* ---------- zarrachalar + mushaklar ---------- */
const KIND=()=>({newyear:'snow',navruz:'navruz',women:'petal',independence:'flag',teachers:'conf',lang:'conf',ramazon:'gold',qurbon:'gold'}[curF]||({winter:'snow',spring:'petal',summer:'glow',autumn:'leaf'}[cur]));
// tayyor rasmchalar (har kadrda gradient/soya hisoblamaslik uchun)
const SPR={};(()=>{const mk=(f)=>{const c=document.createElement('canvas');c.width=c.height=32;f(c.getContext('2d'));return c};
 SPR.snow=mk(x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.45,'rgba(255,255,255,.95)');g.addColorStop(.6,'rgba(200,225,255,.35)');g.addColorStop(1,'rgba(200,225,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32)});
 SPR.glow=mk(x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,236,150,1)');g.addColorStop(1,'rgba(255,190,60,0)');x.fillStyle=g;x.fillRect(0,0,32,32)})})();
// kuchsiz telefon: kam yadro / kam xotira / «trafikni tejash»
const WEAK=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=3||!!(navigator.connection&&navigator.connection.saveData);
function LITE(){try{sessionStorage.setItem('aok-lite','1')}catch(e){}root.dataset.lite='1';sky.reset()}
const sky={cv:null,ctx:null,ps:[],fw:[],raf:0,last:0,W:0,H:0,dpr:1,nextFw:0,
 init(){if(this.cv)return;const c=this.cv=document.createElement('canvas');c.className='fx-sky';c.setAttribute('aria-hidden','true');document.body.appendChild(c);this.ctx=c.getContext('2d');
  addEventListener('resize',()=>this.size());document.addEventListener('visibilitychange',()=>document.hidden?this.stop():this.start());this.size()},
 size(){const d=this.dpr=1;this.W=innerWidth;this.H=innerHeight;this.cv.width=this.W*d;this.cv.height=this.H*d;this.cv.style.width=this.W+'px';this.cv.style.height=this.H+'px'},
 count(){const a=this.W*this.H/(390*800);const base={snow:30,petal:16,glow:14,leaf:14,navruz:16,flag:18,conf:16,gold:12}[KIND()]||0;return Math.round(base*Math.min(1.8,Math.max(.6,a))*(root.dataset.zone==='read'?.45:1)*(WEAK?.6:1))},
 mk(top){const W=this.W,H=this.H,r=Math.random,k=KIND();const p={k,x:r()*W,y:top?-20-r()*H*.3:r()*H,ph:r()*6.28,rot:r()*6.28};
  if(k==='snow'){p.s=1+r()*2.4;p.vy=18+p.s*14;p.vx=-6+r()*12;p.a=.45+r()*.5}
  else if(k==='petal'||k==='navruz'){p.s=4+r()*3.5;p.vy=22+r()*22;p.vx=10+r()*18;p.vr=(r()-.5)*2;const cs=k==='navruz'?['#FF4D6D','#FFB0CC','#7BD389','#4CAF50','#FFD04D']:['#FFC4DA','#FFB0CC','#FFD9E6','#FF9CC2'];p.c=cs[r()*cs.length|0];if(k==='navruz'&&r()<.4)p.lf=1}
  else if(k==='glow'||k==='gold'){p.s=1.4+r()*2.2;p.vy=-(6+r()*12);p.vx=-5+r()*10;p.tw=1+r()*2;if(top)p.y=H+10;p.gold=k==='gold'}
  else if(k==='leaf'){p.s=6+r()*5;p.vy=26+r()*26;p.vx=-8+r()*16;p.vr=(r()-.5)*2.4;p.c=['#E8772E','#D9481C','#F2B134','#B5651D','#C9302C'][r()*5|0]}
  else {p.s=3+r()*3;p.vy=40+r()*40;p.vx=-10+r()*20;p.vr=(r()-.5)*6;const cs=k==='flag'?['#1EB5E8','#FFFFFF','#1FA34A','#E53935']:['#FF7AA8','#FFD04D','#7CC4FF','#7DFFB0','#B98CFF'];p.c=cs[r()*cs.length|0]}
  return p},
 reset(){if(!this.cv)return;this.ps=[];this.fw=[];if(!cur||!on()||low()||BOT||root.dataset.lite){this.stop();this.ctx.clearRect(0,0,this.cv.width,this.cv.height);return}const n=this.count();for(let i=0;i<n;i++)this.ps.push(this.mk(false));this.nextFw=0;this.start()},
 start(){if(this.raf||!this.ps.length||RM.matches||document.hidden)return;this.last=performance.now();this.slow=0;this.n=0;const f=t=>{this.raf=requestAnimationFrame(f);if(t-this.last<31)return;const ms=t-this.last,dt=Math.min(.06,ms/1000);this.last=t;
  if(++this.n>20&&this.n<140&&ms>60)this.slow++;if(this.slow>25){this.stop();LITE();return} // telefon qiynalyapti — bezakni yengillashtiramiz
  this.step(dt,t/1000)};this.raf=requestAnimationFrame(f)},
 stop(){cancelAnimationFrame(this.raf);this.raf=0},
 boom(){const r=Math.random,x=this.W*(.15+r()*.7),y=this.H*(.08+r()*.28);const cols=curF==='independence'?['#1EB5E8','#fff','#1FA34A']:['#FFD04D','#FF5E7E','#7CC4FF','#7DFFB0','#C9A2FF'];const c=cols[r()*cols.length|0];
  for(let i=0;i<42;i++){const a=i/42*6.283,v=70+r()*70;this.fw.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,c})}},
 step(dt,T){const c=this.ctx,d=this.dpr,W=this.W,H=this.H;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  for(let i=0;i<this.ps.length;i++){let p=this.ps[i];p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(T*1.3+p.ph)*14)*dt;if(p.vr)p.rot+=p.vr*dt;
   if(p.y>H+24||p.y<-40||p.x<-40||p.x>W+40){p=this.ps[i]=this.mk(true);if(p.vy>0)p.x=Math.random()*W}
   this.draw(c,p,T)}
  if((curF==='newyear'||curF==='independence')&&root.dataset.zone!=='read'){if(T>this.nextFw){this.boom();this.nextFw=T+2.2+Math.random()*2.5}
   for(const f of this.fw){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=60*dt;f.vx*=.985;c.globalAlpha=Math.max(0,1-f.t/1.3);c.fillStyle=f.c;c.beginPath();c.arc(f.x,f.y,1.8,0,6.283);c.fill()}
   this.fw=this.fw.filter(f=>f.t<1.3)}
  c.globalAlpha=1},
 draw(c,p,T){const k=p.k;
  if(k==='snow'){c.globalAlpha=p.a;c.drawImage(SPR.snow,p.x-p.s*2,p.y-p.s*2,p.s*4,p.s*4);return}
  if(k==='glow'||k==='gold'){c.globalAlpha=.35+.45*(.5+.5*Math.sin(T*p.tw*2+p.ph));c.drawImage(SPR.glow,p.x-p.s*4,p.y-p.s*4,p.s*8,p.s*8);return}
  c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.scale(1,Math.abs(Math.sin(T*2+p.ph))*.7+.3);c.globalAlpha=.9;c.fillStyle=p.c;c.beginPath();const s=p.s;
  if(k==='flag'||k==='conf'){c.fillRect(-s,-s*.6,s*2,s*1.2)}
  else if(p.lf){c.ellipse(0,0,s*.45,s*1.3,0,0,6.283);c.fill()}
  else if(k==='petal'||k==='navruz'){c.moveTo(0,-s);c.bezierCurveTo(s*.9,-s*.6,s*.7,s*.7,0,s);c.bezierCurveTo(-s*.7,s*.7,-s*.9,-s*.6,0,-s);c.fill()}
  else{c.moveTo(0,-s);c.quadraticCurveTo(s*.9,-s*.3,s*.35,s*.2);c.quadraticCurveTo(s*.8,s*.4,0,s);c.quadraticCurveTo(-s*.8,s*.4,-s*.35,s*.2);c.quadraticCurveTo(-s*.9,-s*.3,0,-s);c.fill();c.strokeStyle='rgba(90,40,10,.45)';c.lineWidth=.8;c.beginPath();c.moveTo(0,-s*.8);c.lineTo(0,s*1.25);c.stroke()}
  c.restore()}};

/* ---------- tepa panel burchagi ---------- */
const GLOW=id=>`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const BALL=(id,c1,c2)=>`<radialGradient id="${id}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".18" stop-color="${c1}"/><stop offset=".75" stop-color="${c2}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`;
const STAR=(x,y,s,d)=>`<path class="fx-tw" style="animation-delay:${d}s" d="M${x} ${y-s}Q${x} ${y} ${x+s} ${y}Q${x} ${y} ${x} ${y+s}Q${x} ${y} ${x-s} ${y}Q${x} ${y} ${x} ${y-s}Z" fill="#fff"/>`;
const DECO={
 winter:`<svg viewBox="0 0 120 86"><g fill="none" stroke="#DDEEFF" stroke-width="1.6" stroke-linecap="round" opacity=".9"><g class="fx-sun"><path d="M92 4v28M78 11l28 14M78 25l28-14M86 6l6 4 6-4M86 30l6-4 6 4"/></g></g><path d="M40 0c10 14 30 10 44 4" stroke="#fff" stroke-width="3" fill="none" opacity=".55"/><circle cx="58" cy="9" r="2" fill="#fff"/><circle cx="70" cy="7" r="2.4" fill="#fff"/><circle cx="48" cy="6" r="1.6" fill="#fff"/></svg>`,
 spring:`<svg viewBox="0 0 120 86"><g class="fx-sway"><path d="M120 6C96 10 80 18 62 34" stroke="#6B3A2E" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M92 13c-2 8-6 12-12 16" stroke="#6B3A2E" stroke-width="2" fill="none"/>${[[64,32],[78,22],[96,12],[82,30],[106,8],[70,24]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${i%2?.8:1})">${[0,72,144,216,288].map(a=>`<ellipse rx="3.4" ry="5" cy="-5" fill="#FFB7D2" transform="rotate(${a})"/>`).join('')}<circle r="1.8" fill="#E0528C"/></g>`).join('')}</g></svg>`,
 summer:`<svg viewBox="0 0 120 86"><g class="fx-sun"><circle cx="92" cy="18" r="11" fill="#FFD04D"/>${[...Array(12)].map((_,i)=>`<rect x="91" y="-1" width="2" height="7" rx="1" fill="#FFC23A" transform="rotate(${i*30} 92 18)"/>`).join('')}</g><circle cx="92" cy="18" r="16" fill="rgba(255,208,77,.18)"/></svg>`,
 autumn:`<svg viewBox="0 0 120 86"><g class="fx-sway"><path d="M120 4C100 8 86 16 70 30" stroke="#5A3216" stroke-width="3" fill="none" stroke-linecap="round"/>${[[74,28,'#D9481C',-20],[88,18,'#F2B134',10],[104,10,'#E8772E',-35],[96,26,'#C9302C',25]].map(([x,y,c,r])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0-9 3-4 8-5 5 0 8 4 2 3 0 9-2 3-8 4-5 0-8-5-3-4Z" fill="${c}"/>`).join('')}</g></svg>`,
 ny:`<svg viewBox="0 0 120 86"><defs>${BALL('db1','#FF5C7A','#B0102E')}${BALL('db2','#FFE08A','#C98A0B')}${BALL('db3','#7FD8FF','#1662C4')}</defs>${[[70,22,'db2',7,0],[88,38,'db1',9,.6],[106,18,'db3',7,1.1]].map(([x,l,g,r,d])=>`<g class="fx-swing" style="animation-delay:-${d}s;transform-origin:${x}px 0"><path d="M${x} 0v${l}" stroke="rgba(255,255,255,.5)"/><rect x="${x-2.5}" y="${l-1}" width="5" height="3" fill="#E8C35A"/><circle cx="${x}" cy="${l+2+r}" r="${r}" fill="url(#${g})"/></g>`).join('')}</svg>`,
 hayit:`<svg viewBox="0 0 120 86"><path d="M101 6a14 14 0 1 0 10 24 11 11 0 1 1-10-24Z" fill="#FFD77A"/>${[[62,30,'#FFB347'],[80,40,'#FF7A59'],[44,22,'#FFD04D']].map(([x,l,c],i)=>`<g class="fx-lan" style="animation-delay:${i*.4}s;transform-origin:${x}px 0"><path d="M${x} 0v${l-12}" stroke="#C9A24A" stroke-width="1.2"/><path d="M${x-6} ${l-10}h12l-2 14h-8Z" fill="${c}" stroke="#8A5A1A" stroke-width="1"/><circle cx="${x}" cy="${l-3}" r="2.6" fill="#FFF3C4" class="fx-flick"/></g>`).join('')}</svg>`};
function deco(){const bar=document.querySelector('.bar');if(!bar)return;let d=bar.querySelector(':scope>.fx-deco');if(!on()||BOT){if(d)d.remove();return}if(!d){d=document.createElement('div');d.className='fx-deco';d.setAttribute('aria-hidden','true');bar.prepend(d)}d.innerHTML=(curF==='ramazon'||curF==='qurbon')?DECO.hayit:curF==='newyear'?DECO.ny:(DECO[cur]||'')}

/* ---------- bayram: lenta, chiroqlar, hero belgisi ---------- */
const BULBS=['#FF4D6D','#FFD04D','#4DD9FF','#7DFF8A','#C98BFF'];
const garland=w=>{const n=Math.ceil(w/34)+1;let d='M0,3';for(let i=1;i<=n;i++)d+=` Q${i*34-17},14 ${i*34},3`;let s=`<svg class="fx-gar" viewBox="0 0 ${n*34} 26" preserveAspectRatio="xMinYMin slice" aria-hidden="true"><path d="${d}" fill="none" stroke="#2E3B2E" stroke-width="1.6"/>`;
 for(let i=0;i<n;i++){const x=i*34+17,c=BULBS[i%5];s+=`<g transform="translate(${x} 8)"><rect x="-2.5" y="0" width="5" height="4" rx="1" fill="#556"/><ellipse class="fx-bulb" style="--c:${c};animation-delay:${(i%5)*.28}s" cx="0" cy="10" rx="4.2" ry="6.2" fill="${c}"/></g>`}return s+'</svg>'};
const HERO={
 // Yangi yil: 3D yaltiroq sharlar tebranadi + neon yozuv
 newyear:()=>`<div class="fx-ny"><svg class="fx-balls" viewBox="0 0 150 92" aria-hidden="true"><defs>${BALL('hb1','#FF5C7A','#B0102E')}${BALL('hb2','#FFE08A','#C98A0B')}${BALL('hb3','#7FD8FF','#1662C4')}${BALL('hb4','#B9F7C9','#16834A')}</defs>
  ${[[18,40,'hb1',11,0],[50,22,'hb2',9,.5],[82,48,'hb3',13,1],[116,26,'hb4',9,.3],[140,44,'hb1',8,.8]].map(([x,l,g,r,d])=>`<g class="fx-swing" style="animation-delay:-${d}s;transform-origin:${x}px 0"><path d="M${x} 0v${l}" stroke="rgba(255,255,255,.55)" stroke-width="1"/><rect x="${x-3}" y="${l-1}" width="6" height="4" rx="1" fill="#E8C35A"/><circle cx="${x}" cy="${l+3+r}" r="${r}" fill="url(#${g})"/><path d="M${x-r*.75} ${l+3+r}q${r*.75} ${r*.35} ${r*1.5} 0" stroke="rgba(255,255,255,.45)" fill="none" stroke-width="1"/></g>`).join('')}
  ${STAR(34,70,4,0)}${STAR(100,80,3,.7)}${STAR(64,62,3,1.3)}</svg><div class="fx-neon"><span class="n1">Happy New Year</span><span class="n2">${nyYear()}</span></div></div>`,
 // Navro'z: aylanuvchi oltin islimiy naqsh, metall qozon, yaltiroq sumalak, bug', lolalar
 navruz:()=>`<svg class="fx-nv" viewBox="0 0 140 130" aria-label="Sumalak"><defs><linearGradient id="hg1" x1="0" x2="1"><stop offset="0" stop-color="#FFE7A3"/><stop offset=".5" stop-color="#E0A93B"/><stop offset="1" stop-color="#FFE7A3"/></linearGradient>
  <linearGradient id="hk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5A5F6E"/><stop offset=".45" stop-color="#2A2D36"/><stop offset="1" stop-color="#111318"/></linearGradient>
  <radialGradient id="hs" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#C98A52"/><stop offset=".55" stop-color="#7A3A16"/><stop offset="1" stop-color="#3A1806"/></radialGradient>
  <linearGradient id="ht" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FF6B8A"/><stop offset="1" stop-color="#C2183C"/></linearGradient>${GLOW('hgl')}<filter id="hbl"><feGaussianBlur stdDeviation="1.6"/></filter></defs>
  <g class="fx-rot" style="transform-origin:70px 52px" filter="url(#hgl)" fill="none" stroke="url(#hg1)" stroke-width="1.3" opacity=".9"><circle cx="70" cy="52" r="46" stroke-dasharray="3 5"/>${[...Array(8)].map((_,i)=>`<path transform="rotate(${i*45} 70 52)" d="M70 10c9 10 9 20 0 28c-9-8-9-18 0-28Z"/>`).join('')}<circle cx="70" cy="52" r="20"/></g>
  <g class="fx-steam" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="4" stroke-linecap="round" filter="url(#hbl)"><path d="M54 48c-6-8 6-12 0-20"/><path d="M70 44c-6-8 6-12 0-20" style="animation-delay:.6s"/><path d="M86 48c-6-8 6-12 0-20" style="animation-delay:1.2s"/></g>
  <path d="M26 64c0 28 20 44 44 44s44-16 44-44Z" fill="url(#hk)"/><ellipse cx="70" cy="64" rx="46" ry="10" fill="#3A3D48"/><ellipse cx="70" cy="63.5" rx="40" ry="7" fill="url(#hs)"/><ellipse class="fx-shine" cx="58" cy="61.5" rx="12" ry="2" fill="rgba(255,255,255,.35)"/>
  <path d="M34 76c6 18 20 26 36 26" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3" stroke-linecap="round"/><path d="M18 64h12M110 64h12" stroke="#2A2D36" stroke-width="7" stroke-linecap="round"/>
  ${[[14,118,-8],[126,118,8]].map(([x,y,r],i)=>`<g class="fx-sway2" style="transform-origin:${x}px ${y}px;animation-delay:${i*.7}s"><path d="M${x} ${y}V${y-30}" stroke="#3E9E4A" stroke-width="2.4"/><path d="M${x} ${y-10}q${r} -6 ${r*1.2} -18" stroke="#3E9E4A" stroke-width="2" fill="none"/><path d="M${x-7} ${y-40}q0 12 7 12q7 0 7-12l-3.5 4-3.5-6-3.5 6Z" fill="url(#ht)"/></g>`).join('')}</svg>`,
 // Hayit: aylanuvchi 8 qirrali yulduz naqshi, nurli hilol, shisha chiroqlar
 ramazon:()=>`<svg class="fx-hy" viewBox="0 0 140 120" aria-hidden="true"><defs><linearGradient id="hy1" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#FFF1C2"/><stop offset=".6" stop-color="#F2C24F"/><stop offset="1" stop-color="#B8831C"/></linearGradient>
  <radialGradient id="hy2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".55"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient>
  <linearGradient id="hy3" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFB347" stop-opacity=".95"/><stop offset="1" stop-color="#E8590C" stop-opacity=".85"/></linearGradient>${GLOW('hyg')}</defs>
  <circle cx="64" cy="60" r="52" fill="url(#hy2)" class="fx-pulse"/>
  <g class="fx-rot" style="transform-origin:64px 60px" fill="none" stroke="url(#hy1)" stroke-width="1.2" opacity=".75"><rect x="30" y="26" width="68" height="68"/><rect x="30" y="26" width="68" height="68" transform="rotate(45 64 60)"/><circle cx="64" cy="60" r="24"/></g>
  <path filter="url(#hyg)" d="M70 22a38 38 0 1 0 26 62 30 30 0 1 1-26-62Z" fill="url(#hy1)"/>
  ${STAR(96,30,5,0)}${STAR(108,56,3.5,.8)}
  ${[[122,40,'.2'],[134,22,'.9']].map(([x,l,d])=>`<g class="fx-lan" style="animation-delay:${d}s;transform-origin:${x}px 0"><path d="M${x} 0v${l}" stroke="#E8C35A" stroke-width="1"/><path d="M${x-5} ${l}h10l2 4v12l-3 4h-8l-3-4v-12Z" fill="url(#hy3)" stroke="#8A5A1A" stroke-width=".8" filter="url(#hyg)"/><circle class="fx-flick" cx="${x}" cy="${l+10}" r="3" fill="#FFF3C4"/></g>`).join('')}</svg>`,
 // Mustaqillik: soyali hilpirovchi bayroq, 12 yulduz, porlash
 independence:()=>`<svg class="fx-flag" viewBox="0 0 140 100" aria-label="Bayroq"><defs><clipPath id="fxfc"><path class="fx-wave" d="M10 14q30-7 60 0t60 0v62q-30 7-60 0T10 76Z"/></clipPath><linearGradient id="fsh" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".3" stop-color="#fff" stop-opacity=".25"/><stop offset=".55" stop-color="#000" stop-opacity=".18"/><stop offset=".8" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>${GLOW('fgl')}</defs>
  <path d="M8 6v92" stroke="#D9DEE8" stroke-width="3" stroke-linecap="round"/><circle cx="8" cy="5" r="3.5" fill="#F2C24F" filter="url(#fgl)"/>
  <g clip-path="url(#fxfc)"><rect x="0" y="0" width="140" height="35" fill="#1EB5E8"/><rect y="35" width="140" height="2.5" fill="#E53935"/><rect y="37.5" width="140" height="18" fill="#fff"/><rect y="55.5" width="140" height="2.5" fill="#E53935"/><rect y="58" width="140" height="42" fill="#1FA34A"/>
  <path d="M32 17a8.5 8.5 0 1 0 5 15.5 7 7 0 1 1-5-15.5Z" fill="#fff"/>${[[44,19],[50,19],[56,19],[44,25],[50,25],[56,25],[44,31],[50,31],[56,31],[50,13],[56,13],[62,25]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`).join('')}<rect class="fx-fshine" x="-60" y="0" width="60" height="100" fill="url(#fsh)"/></g>
  ${STAR(124,10,4,0)}${STAR(132,88,3,.9)}</svg>`,
 // 8-mart: neon "8" chiziladi + lola chiziqlari
 women:()=>`<svg class="fx-w8" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="w8" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#FFD1E3"/><stop offset=".5" stop-color="#FF4D8D"/><stop offset="1" stop-color="#B620E0"/></linearGradient>${GLOW('w8g')}</defs>
  <path class="fx-draw8" filter="url(#w8g)" d="M60 58c-16 0-24-9-24-20s10-20 24-20 24 9 24 20-8 20-24 20c-18 0-28 10-28 23s12 23 28 23 28-10 28-23-10-23-28-23Z" fill="none" stroke="url(#w8)" stroke-width="7" stroke-linecap="round"/>
  ${[[100,96,'#FF4D8D',0],[16,98,'#FFB0CC',.6]].map(([x,y,c,d])=>`<g class="fx-sway2" style="transform-origin:${x}px ${y+20}px;animation-delay:${d}s"><path d="M${x} ${y+20}V${y}" stroke="#3E9E4A" stroke-width="2.2"/><path d="M${x-7} ${y-6}q0 12 7 12q7 0 7-12l-3.5 4-3.5-6-3.5 6Z" fill="${c}" filter="url(#w8g)"/></g>`).join('')}${STAR(98,24,4,.3)}${STAR(22,30,3,1)}</svg>`,
 // Ustozlar kuni: 3D yaltiroq olma + nurli kitob
 teachers:()=>`<svg class="fx-tc" viewBox="0 0 130 120" aria-hidden="true"><defs><radialGradient id="ta" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFB3A8"/><stop offset=".25" stop-color="#F0413A"/><stop offset=".8" stop-color="#9E0F18"/><stop offset="1" stop-color="#5A0710"/></radialGradient><linearGradient id="tl" x1="0" x2="1"><stop offset="0" stop-color="#9BE36B"/><stop offset="1" stop-color="#2E8B3A"/></linearGradient>${GLOW('tgl')}</defs>
  <g class="fx-float"><path d="M64 34c-20-12-40 4-35 27s22 40 35 33c13 7 30-10 35-33s-15-39-35-27Z" fill="url(#ta)"/><ellipse cx="47" cy="52" rx="6" ry="11" fill="#fff" opacity=".35" transform="rotate(-15 47 52)"/><path d="M64 34c0-9 4-16 10-20" stroke="#5A3216" stroke-width="4" fill="none" stroke-linecap="round"/><path class="fx-sway2" style="transform-origin:68px 26px" d="M68 26c9-10 22-8 25 0-9 5-17 5-25 0Z" fill="url(#tl)"/></g>
  <g filter="url(#tgl)" fill="none" stroke="#FFE08A" stroke-width="2" stroke-linejoin="round"><path d="M20 106c14-7 30-7 44 0 14-7 30-7 44 0V96c-14-7-30-7-44 0-14-7-30-7-44 0Z"/><path d="M64 96v10"/></g>${STAR(110,30,4,0)}${STAR(22,36,3,.8)}</svg>`,
 lang:()=>`<div class="fx-neon alt"><span class="n1">Özbek tili</span><span class="n2">21.10</span></div>`};
HERO.qurbon=HERO.ramazon;
function festUI(){document.querySelectorAll('.fx-rib,.fx-gar,.fx-fhero').forEach(e=>e.remove());if(!on()||!curF||BOT)return;const F=FI[curF];
 const bar=document.querySelector('.bar');
 if(bar&&LS.get('aok-rib-x')!==curF+md(new Date())){const r=document.createElement('div');r.className='fx-rib';r.innerHTML=`<span class="e">${F.e}</span><b>${F.t()}</b><button type="button" aria-label="${L('close')}">✕</button>`;bar.after(r);r.querySelector('button').onclick=()=>{LS.set('aok-rib-x',curF+md(new Date()));r.remove()}}
 if(curF==='newyear'){if(bar)bar.insertAdjacentHTML('beforeend',garland(Math.max(innerWidth,400)));const bn=document.querySelector('.bnav');if(bn)bn.insertAdjacentHTML('afterbegin',garland(Math.max(innerWidth,400)))}
 const hw=document.querySelector('.bhead .wrap,section.hero>.wrap');if(hw&&HERO[curF]&&root.dataset.zone!=='read'){const h=document.createElement('div');h.className='fx-fhero';h.innerHTML=HERO[curF]();hw.appendChild(h)}}

/* ---------- eslatma (toast) ---------- */
function toast(html,btns){document.querySelectorAll('.fx-toast').forEach(e=>e.remove());const t=document.createElement('div');t.className='fx-toast';t.setAttribute('role','status');t.innerHTML=`<div class="tx">${html}</div><div class="bt"></div>`;
 const bye=()=>{t.classList.add('out');setTimeout(()=>t.remove(),300)};
 btns.forEach(([l,f,pri])=>{const b=document.createElement('button');b.type='button';b.textContent=l;if(pri)b.className='pri';b.onclick=()=>{bye();f&&f()};t.querySelector('.bt').appendChild(b)});
 document.body.appendChild(t);setTimeout(()=>{if(t.isConnected)bye()},9000)}
function remind(force){if(BOT)return;const key=curF||cur;const seen=LS.get('aok-fx-seen');if(seen===key&&!force)return;LS.set('aok-fx-seen',key);if(!seen&&!curF&&!force)return;
 const nm=curF?`${FI[curF].e} <b>${FI[curF].t()}</b>`:`<b>${snm(cur)}</b> ${L('came')}`;
 if(on())toast(`${nm}<br><small>${L('upd')}</small>`,[[L('classic'),()=>{setOn(false);toast(L('offd'),[['OK',null,1]])}],[L('cool'),null,1]]);
 else if(curF)toast(`${nm}<br><small>${L('offq')}</small>`,[[L('no')],[L('seasonal'),()=>setOn(true),1]])}

/* ---------- zamonaviy jonli ikonkalar ---------- */
const P={
 book:'<path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5Z"/><path d="M12 6v13.5"/><path class="a-page" d="M12 6c2.2-1.3 4.8-1.6 7.5-.9v12.3"/>',
 bolt:'<path class="a-glow" d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
 shield:'<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6Z"/><path class="a-draw" d="m8.5 12 2.5 2.5 4.5-5"/><path class="a-scan" d="M6 8h12"/>',
 pen:'<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/><path class="a-draw" d="M10 21c2-1.5 4 1 6-.5s3 .5 4 0"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/><path class="a-wave" d="M2.5 8.5v5M21.5 8.5v5"/>',
 head:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path class="a-eq" d="M10 18v-3"/><path class="a-eq" style="animation-delay:.2s" d="M12 19v-6"/><path class="a-eq" style="animation-delay:.4s" d="M14 18v-3"/>',
 read:'<path d="M6 3h9l4 4v14H6Z"/><path d="M15 3v4h4"/><path d="M9 11h7M9 14.5h7M9 18h4"/><path class="a-scan" d="M5 10h15"/>',
 chart:'<path d="M3 21h18"/><path class="a-bar" d="M6 18v-5"/><path class="a-bar" style="animation-delay:.2s" d="M11 18V8"/><path class="a-bar" style="animation-delay:.4s" d="M16 18v-8"/><path class="a-draw" d="m5 9 5-4 4 3 6-5"/>',
 cap:'<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/><path class="a-glow" d="M21 9.5v5"/>',
 home:'<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path class="a-glow" d="M10 20v-5h4v5"/>',
 brain:'<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2.5 2.5 0 0 0-3-1Z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/><path class="a-draw" d="M8 10h2l1 2.5 1.5-5 1 2.5H16"/>',
 kids:'<path d="M12 2c3 2.5 4.5 6 4.5 10L14 15h-4l-2.5-3C7.5 8 9 4.5 12 2Z"/><circle cx="12" cy="9" r="1.8"/><path d="M8 13 5 16l3 1M16 13l3 3-3 1"/><path class="a-flame" d="M10.5 17c0 2 .7 3.5 1.5 5 .8-1.5 1.5-3 1.5-5"/>'};
let gid=0;
function icon(ic,cls=''){const id='fxg'+(++gid);return `<svg class="fx-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop offset="0" stop-color="var(--s-a,#5B8CFF)"/><stop offset="1" stop-color="var(--s-b,#2C4FB8)"/></linearGradient></defs><g fill="none" stroke="url(#${id})" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[ic]||P.brain}</g></svg>`}
// hero: 8 xil zamonaviy "yadro" (A–H). Tanlov: html[data-core] yoki localStorage 'aok-core'
const SA='var(--s-a,#5B8CFF)',SB='var(--s-b,#2C4FB8)';
const grad=id=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${SA}"/><stop offset="1" stop-color="${SB}" stop-opacity=".25"/></linearGradient></defs>`;
let TXTC='';const orb=ic=>`<span class="fx-orb">${TXTC?`<b class="fx-otx">${TXTC}</b>`:icon(ic,'xl')}</span>`;
const CORES={
 A:(ic,id)=>`<svg class="fx-rings" viewBox="0 0 120 120" aria-hidden="true">${grad(id)}
  <g class="r1"><circle cx="60" cy="60" r="56" fill="none" stroke="url(#${id})" stroke-width="1.5" stroke-dasharray="2 6"/><circle cx="60" cy="4" r="3" fill="${SA}"/></g>
  <g class="r2"><circle cx="60" cy="60" r="45" fill="none" stroke="url(#${id})" stroke-width="2.4" stroke-dasharray="60 26 14 26"/><circle cx="105" cy="60" r="2.6" fill="#fff"/></g>
  <g class="r3"><circle cx="60" cy="60" r="35" fill="none" stroke="${SA}" stroke-opacity=".5" stroke-width="1" stroke-dasharray="1 4"/><circle cx="25" cy="60" r="2" fill="${SA}"/><circle cx="60" cy="95" r="2" fill="#fff"/></g>
  <path class="r4" d="M60 14a46 46 0 0 1 46 46" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/>
  <g class="nn" stroke="${SA}" stroke-width="1" fill="none" stroke-opacity=".55">${[[8,24],[112,30],[14,98],[104,100],[60,-2]].map(([c,d],i)=>`<path d="M60 60L${c} ${d}"/><circle class="pulse" style="animation-delay:${i*.45}s;--x:${c-60}px;--y:${d-60}px" cx="60" cy="60" r="2" fill="#fff" stroke="none"/>`).join('')}</g></svg>${orb(ic)}`,
 // B — golografik kub (3D)
 B:ic=>`<span class="cB-scene"><span class="cB-cube">${['f','b','l','r','t','d'].map(f=>`<i class="cB-${f}"></i>`).join('')}</span></span><span class="cB-floor"></span>${orb(ic)}`,
 // C — suyuq shar (morf + aylanuvchi gradient)
 C:ic=>`<span class="cC-blob"></span><span class="cC-blob b2"></span><span class="cC-glass">${icon(ic,'xl')}</span>`,
 // D — radar
 D:(ic,id)=>`<svg class="cD" viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="${SA}" stroke-opacity=".45"><circle cx="60" cy="60" r="56"/><circle cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="24"/><path d="M4 60h112M60 4v112" stroke-dasharray="2 4"/></g>${[[30,36,0],[88,44,1.1],[78,90,2.2],[38,84,.6]].map(([x,y,d])=>`<circle class="cD-b" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="3.2" fill="#fff"/>`).join('')}</svg><span class="cD-sweep"></span>${orb(ic)}`,
 // E — neyron tarmoq
 E:(ic,id)=>{const N=[[60,8],[100,24],[114,62],[98,100],[60,114],[22,100],[6,62],[20,24],[40,40],[82,38],[86,80],[36,82]];const L=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0],[8,9],[9,10],[10,11],[11,8],[0,8],[1,9],[2,10],[3,10],[4,11],[5,11],[6,8],[7,8],[0,9],[2,9]];
  return `<svg class="cE" viewBox="0 0 120 120" aria-hidden="true">${grad(id)}<g stroke="url(#${id})" stroke-width="1.1" opacity=".8">${L.map(([a,b])=>`<path id="${id}l${a}_${b}" d="M${N[a][0]} ${N[a][1]}L${N[b][0]} ${N[b][1]}"/>`).join('')}</g>
  ${L.filter((_,i)=>i%2===0).map(([a,b],i)=>`<circle r="2.2" fill="#fff"><animateMotion dur="${1.6+(i%4)*.4}s" begin="${(i*.3).toFixed(1)}s" repeatCount="indefinite"><mpath href="#${id}l${a}_${b}"/></animateMotion></circle>`).join('')}
  ${N.map(([x,y],i)=>`<circle class="cE-n" style="animation-delay:${(i*.17).toFixed(2)}s" cx="${x}" cy="${y}" r="${i>7?3.4:2.6}" fill="${i>7?'#fff':SA}"/>`).join('')}</svg>${orb(ic)}`},
 // F — ekvalayzer halqa
 F:ic=>`<span class="cF">${[...Array(40)].map((_,i)=>`<i style="transform:rotate(${i*9}deg);--d:${((i*37)%40)/40*1.2}s"></i>`).join('')}</span>${orb(ic)}`,
 // G — atom
 G:(ic,id)=>`<svg class="cG" viewBox="0 0 120 120" aria-hidden="true">${grad(id)}${[0,60,120].map((r,i)=>`<g transform="rotate(${r} 60 60)"><ellipse id="${id}e${i}" cx="60" cy="60" rx="56" ry="20" fill="none" stroke="url(#${id})" stroke-width="1.6"/><circle r="3.4" fill="#fff" class="cG-e"><animateMotion dur="${2+i*.5}s" repeatCount="indefinite" path="M4 60a56 20 0 1 0 112 0a56 20 0 1 0 -112 0"/></circle></g>`).join('')}</svg>${orb(ic)}`,
 // H — olti burchakli portal
 H:(ic,id)=>{const hx=r=>[...Array(6)].map((_,i)=>{const a=Math.PI/3*i-Math.PI/2;return (60+r*Math.cos(a)).toFixed(1)+','+(60+r*Math.sin(a)).toFixed(1)}).join(' ');
  return `<svg class="cH" viewBox="0 0 120 120" aria-hidden="true">${grad(id)}<polygon class="h1" points="${hx(57)}" fill="none" stroke="url(#${id})" stroke-width="2" stroke-dasharray="14 6"/><polygon class="h2" points="${hx(46)}" fill="none" stroke="${SA}" stroke-width="1.2" stroke-opacity=".7"/><polygon class="h3" points="${hx(36)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 5"/><polygon class="h4" points="${hx(57)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="20 300"/></svg>${orb(ic)}`}};
const CORE_NAMES={A:'AI yadro',B:'Golografik kub',C:'Suyuq shar',D:'Radar',E:'Neyron tarmoq',F:'Ekvalayzer halqa',G:'Atom',H:'Olti burçak portal'};
const ORDER=Object.keys(CORES);let ci=0,ctm=0;
const fixedCore=()=>{const v=(PREV()&&LS.get('aok-core'))||root.dataset.core;return CORES[v]?v:''};
function core(ic,v,txt){v=v||fixedCore()||ORDER[ci];if(!CORES[v])v='A';const id='fxc'+(++gid);TXTC=txt||'';const h=`<span class="fx-core-in fx-c${v}">${CORES[v](ic,id)}</span>`;TXTC='';return h}
// almashish: avtomatik (har 7 s) va bosganda — keyingisi
function swapCore(v){document.querySelectorAll('.bhead span.big[data-fxc],.uhead span.big[data-fxc]').forEach(b=>{const ic=b.dataset.ic||heroIc();b.classList.remove('fx-in');b.classList.add('fx-out');
 setTimeout(()=>{b.innerHTML=core(ic,v,b.dataset.txt)+`<span class="fx-cname">${v} · ${CORE_NAMES[v]}</span>`;b.classList.remove('fx-out');void b.offsetWidth;b.classList.add('fx-in')},300)})}
function nextCore(){ci=(ci+1)%ORDER.length;swapCore(ORDER[ci]);autoCore()}
function autoCore(){clearInterval(ctm);if(fixedCore()||low())return;ctm=setInterval(()=>{if(!document.hidden)nextCore()},7000)}
function setCore(v){if(v==='auto'||!CORES[v]){LS.set('aok-core',null);autoCore();return}LS.set('aok-core',v);ci=ORDER.indexOf(v);clearInterval(ctm);swapCore(v)}
document.addEventListener('click',e=>{const b=e.target.closest('.bhead span.big[data-fxc],.uhead span.big[data-fxc]');if(!b)return;if(fixedCore()){ci=ORDER.indexOf(fixedCore());LS.set('aok-core',null)}nextCore()});
function heroIc(){const p=location.pathname;return /\/kids\//.test(p)?'kids':/\/checker\/writing/.test(p)?'pen':/\/checker\/speaking/.test(p)?'mic':/\/checker\/teacher/.test(p)?'cap':/\/checker\//.test(p)?'shield':/\/skills\//.test(p)?(/listen/.test(p)?'head':/read/.test(p)?'read':/speak/.test(p)?'mic':/writ/.test(p)?'pen':'bolt'):/\/aok\d\//.test(p)?'book':'brain'}
const KH={winter:'⛄',spring:'🌷',summer:'😎',autumn:'🦔'},KF={newyear:'🎅',navruz:'🌷',ramazon:'🌙',qurbon:'🌙',independence:'🇺🇿',women:'💐',teachers:'🍎',lang:'📚'};
const ROCKET=`<svg class="kz-rocket" viewBox="0 0 80 120" aria-hidden="true"><path class="kz-fl" d="M30 92q10 30 20 0Z" fill="#FFB020"/><path class="kz-fl" d="M35 92q5 18 10 0Z" fill="#FFF07A"/><path d="M40 6c18 16 24 40 20 72H20C16 46 22 22 40 6Z" fill="#fff" stroke="#2B2B48" stroke-width="3"/><path d="M40 6c8 7 13 16 16 26H24c3-10 8-19 16-26Z" fill="#FF4D6D" stroke="#2B2B48" stroke-width="3"/><circle cx="40" cy="48" r="10" fill="#4DD9FF" stroke="#2B2B48" stroke-width="3"/><circle cx="36" cy="45" r="3" fill="#fff"/><path d="M20 62 6 82l16-2M60 62l14 20-16-2" fill="#FF4D6D" stroke="#2B2B48" stroke-width="3" stroke-linejoin="round"/><path d="M24 78h32v10H24Z" fill="#B98CFF" stroke="#2B2B48" stroke-width="3"/></svg>`;
function kidHero(){document.querySelectorAll('.uhead>.wrap:not([data-fxk])').forEach(w=>{w.dataset.fxk=1;const k=document.createElement('span');k.className='fx-kid';k.setAttribute('aria-hidden','true');w.prepend(k)});
 document.querySelectorAll('.fx-kid').forEach(k=>{k.innerHTML=ROCKET+`<b class="kz-hop">${(on()&&KF[curF])||KH[cur]||'⭐'}</b>`})}
function upgradeHero(){if(root.dataset.zone==='kids'){kidHero();return}if(root.dataset.zone==='read')return;
 document.querySelectorAll('.bhead span.big:not([data-fxc])').forEach(b=>{b.dataset.fxc=1;const t=b.textContent.trim();if(t&&t.length<=2&&!b.dataset.ic)b.dataset.txt=t;b.classList.add('fx-core');b.innerHTML=core(b.dataset.ic||heroIc(),null,b.dataset.txt)});
 document.querySelectorAll('.uhead>.wrap:not([data-fxc])').forEach(w=>{w.dataset.fxc=1;const b=document.createElement('span');b.className='big fx-core fx-uc';b.dataset.fxc=1;b.innerHTML=core(heroIc());w.prepend(b)})}

/* ---------- qo'llash ---------- */
function zone(){const p=location.pathname;if(!root.dataset.zone)root.dataset.zone=/\/kids\//.test(p)?'kids':/\/aok\d\/unit-|\/skills\/.+\.html/.test(p)?'read':'site'}
function apply(){cur=season();curF=fest();if(low())root.dataset.motion='low';else delete root.dataset.motion;if(on()&&!BOT){root.dataset.season=cur;if(curF)root.dataset.fest=curF;else delete root.dataset.fest}else{delete root.dataset.season;delete root.dataset.fest}
 deco();festUI();sky.reset();homeIcon();if(root.dataset.zone==='kids')kidHero();document.dispatchEvent(new CustomEvent('aok:fx',{detail:{season:cur,fest:curF,on:on()}}))}
function set(s){LS.set('aok-season',s==='auto'?null:s);apply()}
function setFest(f){LS.set('aok-fest',f==='auto'?null:f);LS.set('aok-rib-x',null);apply()}
function setOn(v){LS.set('aok-fx',v?null:'off');apply()}

/* ---------- jonli tugmalar: to'lqin ---------- */
const RIP='.fx-btn,.fx-rip-on,.bnav>*,.drw>a,.drw .it,.seg3 button,.nav-burger,.kz-btn';
document.addEventListener('pointerdown',e=>{if(RM.matches)return;const b=e.target.closest(RIP);if(!b)return;const r=b.getBoundingClientRect();const s=Math.max(r.width,r.height)*2.2;
 const k=document.createElement('span');k.className='fx-rip';k.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
 const host=b.querySelector(':scope>.fx-clip')||b;if(getComputedStyle(host).position==='static')host.style.position='relative';if(host===b)b.style.overflow=b.style.overflow||'hidden';host.appendChild(k);setTimeout(()=>k.remove(),650)},{passive:true});
const prep=()=>document.querySelectorAll('.fx-btn:not([data-fxp])').forEach(b=>{b.dataset.fxp=1;const c=document.createElement('span');c.className='fx-clip';b.prepend(c)});
const stag=()=>{const d=document.querySelector('.drw');if(d)[...d.children].forEach((x,i)=>x.style.setProperty('--i',i))};

function confetti(x,y,n=26){if(RM.matches)return;const cs=getComputedStyle(root);const col=[cs.getPropertyValue('--s-a'),cs.getPropertyValue('--s-b'),'#7DFFB0','#FFD04D','#FF7AA8','#7CC4FF'];
 for(let i=0;i<n;i++){const e=document.createElement('i');e.className='fx-conf';e.style.background=col[i%col.length].trim()||'#FFD04D';e.style.left=x+'px';e.style.top=y+'px';document.body.appendChild(e);
  const a=Math.random()*Math.PI*2,v=120+Math.random()*180,dx=Math.cos(a)*v,dy=Math.sin(a)*v-160,rot=Math.random()*720;
  e.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx}px,${dy+260}px) rotate(${rot}deg)`,opacity:0}],{duration:900+Math.random()*500,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>e.remove()}}
function count(el,to,dec=0,dur=900){const from=parseFloat(el.dataset.v||el.textContent)||0;el.dataset.v=to;if(RM.matches){el.textContent=(+to).toFixed(dec);return}const t0=performance.now();
 const f=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=(from+(to-from)*e).toFixed(dec);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

/* ---------- 🏠 pastki paneldagi markaziy tugma: fasl/bayram belgisi ---------- */
const HI={
 winter:`<svg viewBox="0 0 48 48" class="hi-rot"><g stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19"/><path d="M18 8l6 5 6-5M18 40l6-5 6 5M6 21l8-1-3-7M42 27l-8 1 3 7M6 27l8 1-3 7M42 21l-8-1 3-7"/></g><circle cx="24" cy="24" r="3.4" fill="#fff"/></svg>`,
 spring:`<svg viewBox="0 0 48 48"><g class="hi-sway"><path d="M6 42C16 34 26 26 40 10" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M22 30c-2-6-1-10 2-13M30 21c4-1 8 0 10 3" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>${[[24,16,1],[40,24,.8],[14,34,.85],[36,12,.7]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">${[0,72,144,216,288].map(a=>`<ellipse rx="3.6" ry="5.4" cy="-5" fill="#FFE3EE" transform="rotate(${a})"/>`).join('')}<circle r="2.4" fill="#FF4D8D"/></g>`).join('')}</g></svg>`,
 summer:`<svg viewBox="0 0 48 48"><g class="hi-rot">${[...Array(12)].map((_,i)=>`<rect x="22.5" y="2" width="3" height="8" rx="1.5" fill="#FFF3B0" transform="rotate(${i*30} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="10.5" fill="#FFF3B0"/><circle cx="24" cy="24" r="8" fill="#FFD04D"/></svg>`,
 autumn:`<svg viewBox="0 0 48 48"><g class="hi-sway"><path d="M24 4l4 8 7-3-1 8 8 1-6 6 5 5-8 1 1 7-7-4-3 7-3-7-7 4 1-7-8-1 5-5-6-6 8-1-1-8 7 3Z" fill="#FFD04D" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 14v30" stroke="#B5651D" stroke-width="2.4" stroke-linecap="round"/><path d="M24 26l-6-5M24 26l6-5M24 33l-5-3M24 33l5-3" stroke="#E8A030" stroke-width="1.6" stroke-linecap="round"/></g></svg>`,
 newyear:`<svg viewBox="0 0 48 48"><g class="hi-sway"><rect x="20" y="5" width="8" height="6" rx="1.5" fill="#FFE08A"/><circle cx="24" cy="27" r="15" fill="#fff"/><circle cx="24" cy="27" r="12.5" fill="#E0303F"/><path d="M12 25q12 6 24 0" stroke="#FFE08A" stroke-width="2.4" fill="none"/><ellipse cx="19" cy="21" rx="3" ry="4.5" fill="#fff" opacity=".55"/></g></svg>`,
 navruz:`<svg viewBox="0 0 48 48"><g class="hi-sway"><path d="M24 44V22" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M24 36c-6-2-9-7-9-12 5 1 8 5 9 9" fill="#BDF5B0"/><path d="M14 10c0 12 4 16 10 16s10-4 10-16l-5 5-5-9-5 9Z" fill="#FF4D6D" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></g></svg>`,
 ramazon:`<svg viewBox="0 0 48 48"><path d="M28 6a17 17 0 1 0 12 30 13.5 13.5 0 1 1-12-30Z" fill="#FFE7A3"/><path class="hi-tw" d="M36 12l1.6 3.4 3.6.4-2.7 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.5 3.6-.4Z" fill="#fff"/></svg>`,
 independence:`<svg viewBox="0 0 48 48"><path d="M9 6v38" stroke="#fff" stroke-width="3" stroke-linecap="round"/><g class="hi-wave"><path d="M11 8h28v9H11Z" fill="#1EB5E8"/><path d="M11 17h28v1.5H11Z" fill="#E53935"/><path d="M11 18.5h28v6H11Z" fill="#fff"/><path d="M11 24.5h28V26H11Z" fill="#E53935"/><path d="M11 26h28v9H11Z" fill="#1FA34A"/></g></svg>`,
 women:`<svg viewBox="0 0 48 48"><g class="hi-sway"><path d="M24 44V24" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M24 34c-6-2-9-6-9-11 5 1 8 4 9 8" fill="#BDF5B0"/>${[0,72,144,216,288].map(a=>`<ellipse rx="5" ry="7.5" cy="-7" fill="#FFD1E3" transform="translate(24 16) rotate(${a})"/>`).join('')}<circle cx="24" cy="16" r="4" fill="#FF4D8D"/></g></svg>`,
 teachers:`<svg viewBox="0 0 48 48"><g class="hi-sway"><path d="M24 14c-9-6-19 2-17 13s10 18 17 15c7 3 15-4 17-15s-8-19-17-13Z" fill="#fff"/><path d="M24 16c-7-4-14 2-13 10s8 14 13 12c5 2 12-4 13-12s-6-14-13-10Z" fill="#E53935"/><path d="M24 14c0-5 2-8 5-10" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M27 9c4-5 10-4 11 0-4 3-8 3-11 0Z" fill="#9BE36B"/></g></svg>`,
 lang:`<svg viewBox="0 0 48 48"><path d="M8 12c6-3 11-3 16 1 5-4 10-4 16-1v26c-6-3-11-3-16 1-5-4-10-4-16-1Z" fill="#fff"/><path d="M24 13v26" stroke="#1565C0" stroke-width="2"/><path class="hi-tw" d="M13 19h7M13 24h7M28 19h7M28 24h7" stroke="#1565C0" stroke-width="2" stroke-linecap="round"/></svg>`};
HI.qurbon=HI.ramazon;
function homeIcon(){document.querySelectorAll('.bnav .home .gi').forEach(g=>{const k=on()&&!BOT?(curF||cur):'';if(g.dataset.hk===k)return;
 if(!g.dataset.orig)g.dataset.orig=g.innerHTML;g.dataset.hk=k;g.innerHTML=k&&HI[k]?HI[k]:g.dataset.orig;g.classList.toggle('fx-hi',!!(k&&HI[k]))})}

/* ---------- ⚙️ Sozlamalar oynasi ---------- */
const GEAR=`<svg class="fx-gearic" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="fxgear" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop offset="0" stop-color="var(--s-a,#5B8CFF)"/><stop offset="1" stop-color="var(--s-b,#2C4FB8)"/></linearGradient></defs><g fill="none" stroke="url(#fxgear)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path class="g-rot" d="M12 2.8l1.6 2.4 2.8-.6.6 2.8 2.4 1.6-1.2 2.6 1.2 2.6-2.4 1.6-.6 2.8-2.8-.6L12 21.2l-1.6-2.4-2.8.6-.6-2.8-2.4-1.6L5.8 12 4.6 9.4 7 7.8l.6-2.8 2.8.6Z"/><circle cx="12" cy="12" r="3.2"/><path class="g-spark" d="M12 8.8v-.01"/></g></svg>`;
function openSettings(){closeSettings();const ov=document.createElement('div');ov.className='fxs-ov';const sh=document.createElement('div');sh.className='fxs';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label',L('set'));
 const now=curF?`${FI[curF].e} ${FI[curF].t()}`:snm(auto());
 sh.innerHTML=`<div class="fxs-h"><span class="fxs-ic">${GEAR}</span><div><b>${L('set')}</b><small>${L('look')}</small></div><button type="button" class="fxs-x" aria-label="${L('close')}">✕</button></div>
 <div class="fxs-b">${window.AOK_SITE?(()=>{const S=AOK_SITE,T=S.T,lg=S.lang(),th=S.theme();return `<div class="fxs-sec">🌐 ${T('lang')}</div><div class="fxs-seg" data-g="lang">${[['uz',"O'zbekça"],['en','English'],['ru','Русский']].map(([v,n])=>`<button type="button" data-v="${v}"${lg===v?' class="on"':''}><b>${v.toUpperCase()}</b><small>${n}</small></button>`).join('')}</div>
  <div class="fxs-sec">🎨 ${T('theme')}</div><div class="fxs-seg" data-g="theme">${[['light','☀️'],['dark','🌙'],['auto','🌓']].map(([v,e])=>`<button type="button" data-v="${v}"${th===v?' class="on"':''}><b>${e}</b><small>${T(v)}</small></button>`).join('')}</div>
  <div class="fxs-sec">✨ ${L('look')}</div>`})():''}<div class="fxs-mode">
  <button type="button" data-m="1"${on()?' class="on"':''}><span class="mi">🌸</span><b>${L('seasonal')}</b><small>${L('seasonalD')}</small><em>${L('nowIs')}: ${now}</em></button>
  <button type="button" data-m="0"${on()?'':' class="on"'}><span class="mi">◻️</span><b>${L('classic')}</b><small>${L('classicD')}</small></button>
 </div></div>`;
 document.body.append(ov,sh);requestAnimationFrame(()=>{ov.classList.add('in');sh.classList.add('in')});
 const x=()=>closeSettings();ov.onclick=x;sh.querySelector('.fxs-x').onclick=x;
 sh.querySelectorAll('.fxs-seg[data-g="lang"] button').forEach(b=>b.onclick=async()=>{sh.querySelectorAll('.fxs-seg[data-g="lang"] button').forEach(z=>z.classList.toggle('on',z===b));await AOK_SITE.setLang(b.dataset.v);closeSettings();setTimeout(openSettings,320)});
 sh.querySelectorAll('.fxs-seg[data-g="theme"] button').forEach(b=>b.onclick=()=>{sh.querySelectorAll('.fxs-seg[data-g="theme"] button').forEach(z=>z.classList.toggle('on',z===b));AOK_SITE.setTheme(b.dataset.v)});
 sh.querySelectorAll('.fxs-mode button').forEach(b=>b.onclick=()=>{sh.querySelectorAll('.fxs-mode button').forEach(z=>z.classList.toggle('on',z===b));setOn(b.dataset.m==='1')});
 document.addEventListener('keydown',escS)}
const escS=e=>{if(e.key==='Escape')closeSettings()};
function closeSettings(){document.removeEventListener('keydown',escS);document.querySelectorAll('.fxs,.fxs-ov').forEach(e=>{e.classList.remove('in');setTimeout(()=>e.remove(),300)})}
// katta ekranda (☰ menyu yo'q) — tepa panelda ⚙️ tugma
function gearBtn(){const w=document.querySelector('.bar>.wrap');if(!w||w.querySelector('.fx-gear'))return;const b=document.createElement('button');b.type='button';b.className='fx-gear';b.setAttribute('aria-label',L('set'));b.title=L('set');b.innerHTML=GEAR;b.onclick=openSettings;w.appendChild(b)}

window.AOK_FX={openSettings,closeSettings,GEAR,L,setCore,nextCore,fixedCore,CORE_NAMES,set,setFest,setOn,on,get:season,season,fest,festAuto,auto,FI,SN,FEST,FEST_Y,festWin,confetti,count,icon,core,toast,remind,SEAS};
function boot(){zone();try{if(sessionStorage.getItem('aok-lite'))root.dataset.lite='1'}catch(e){}sky.init();apply();upgradeHero();autoCore();gearBtn();
 new MutationObserver(()=>{festUI();document.querySelectorAll('.fx-gear').forEach(b=>{b.title=L('set');b.setAttribute('aria-label',L('set'))})}).observe(root,{attributes:true,attributeFilter:['lang']});prep();stag();
 let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;prep();stag();upgradeHero();homeIcon();const bn=document.querySelector('.bnav');if(curF==='newyear'&&on()&&bn&&!bn.querySelector('.fx-gar'))bn.insertAdjacentHTML('afterbegin',garland(Math.max(innerWidth,400)))})}).observe(document.body,{childList:true,subtree:true});
 setTimeout(()=>{deco();if(!document.querySelector('.fx-rib'))festUI()},300);setTimeout(()=>remind(),1800)}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();
})();
