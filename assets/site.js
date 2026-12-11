(()=>{
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const norm=s=>s.toLowerCase().replace(/[’‘`]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g," ").replace(/[.!?,;:]+$/,"").trim();
const syn={t:["t","true"],true:["t","true"],f:["f","false"],false:["f","false"],ng:["ng","not given","ni","no information"],"not given":["ng","not given","ni","no information"],"no information":["ng","not given","ni","no information"]};
function alts(k){let a=[k];const m=k.match(/^(.*?)\s*\((.*?)\)\s*$/);if(m)a=[m[1],m[2],k];return [...new Set(a.flatMap(x=>x.split(/\s+\/\s+/)).map(norm).flatMap(x=>syn[x]||[x]))];}
const B=document.body.dataset.book,U=document.body.dataset.unit;
document.querySelectorAll('.blk.q').forEach((b,bi)=>{
 const panel=b.closest('.panel');const pid=panel?panel.id:'x';
 const groups=b.querySelectorAll('.lrow[data-k],.mcq[data-k]');
 groups.forEach(r=>r.querySelectorAll('.opt').forEach(o=>{o.setAttribute('aria-pressed','false');o.addEventListener('click',()=>{r.querySelectorAll('.opt').forEach(x=>{x.setAttribute('aria-pressed','false');x.classList.remove('ok','bad')});o.setAttribute('aria-pressed','true')})}));
 const sc=b.querySelector('.score');
 b.querySelector('.btn-check').addEventListener('click',()=>{let ok=0,tot=0;
  b.querySelectorAll('input.ans').forEach(i=>{tot++;i.classList.remove('ok','bad');const f=i.nextElementSibling;if(f&&f.classList.contains('fix'))f.remove();
   if(alts(i.dataset.k).includes(norm(i.value))){ok++;i.classList.add('ok')}else{i.classList.add('bad');const s=document.createElement('span');s.className='fix';s.textContent='→ '+i.dataset.k;i.after(s)}});
  groups.forEach(r=>{tot++;const sel=r.querySelector('.opt[aria-pressed="true"]');r.querySelectorAll('.opt').forEach(x=>x.classList.remove('ok','bad'));
   const right=r.querySelector('.opt[data-l="'+r.dataset.k+'"]');if(sel&&sel===right){ok++;sel.classList.add('ok')}else{if(sel)sel.classList.add('bad');if(right)right.classList.add('ok')}});
  sc.textContent=ok+' / '+tot;sc.classList.toggle('full',ok===tot);
  if(B&&U)store.set(`aok:${B}:${U}:${pid}:${bi}`,ok+'/'+tot);});
 b.querySelector('.btn-reset').addEventListener('click',()=>{b.querySelectorAll('input.ans').forEach(i=>{i.value='';i.classList.remove('ok','bad')});b.querySelectorAll('.fix').forEach(x=>x.remove());b.querySelectorAll('.opt').forEach(o=>{o.classList.remove('ok','bad');o.setAttribute('aria-pressed','false')});sc.textContent=''});
});
// tabs
const views=[...document.querySelectorAll('.panel')].map(p=>p.id.slice(2));
if(views.length){const show=()=>{let h=location.hash.slice(1);if(!views.includes(h))h=views[0];views.forEach(v=>{document.getElementById('p-'+v).hidden=v!==h;const a=document.querySelector('.seg a[href="#'+v+'"]');if(a)a.setAttribute('aria-current',v===h?'page':'false')})};window.addEventListener('hashchange',show);show();}
// teacher gate — AES-GCM shifrlangan kontent, parol bilan ochiladi
const g=document.getElementById('gate');
if(g){const box=document.getElementById('tcontent');const IT=+g.dataset.it||310000;
 const dec=async(pw)=>{const raw=Uint8Array.from(atob(box.dataset.enc),c=>c.charCodeAt(0));const salt=raw.slice(0,16),iv=raw.slice(16,28),ct=raw.slice(28);
  const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:IT,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,ct));};
 const open_=async(pw,silent)=>{try{const html=await dec(pw);const t=document.createElement('template');t.innerHTML=html;box.replaceChildren(t.content);box.hidden=false;g.hidden=true;try{sessionStorage.setItem('aokT',pw)}catch(e){}return true}catch(e){if(!silent)document.getElementById('terr').textContent="Parol notöğri. Qaytadan kiriting.";return false}};
 try{const s=sessionStorage.getItem('aokT');if(s)open_(s,true)}catch(e){}
 g.addEventListener('submit',async ev=>{ev.preventDefault();const b=g.querySelector('button');b.disabled=true;await open_(document.getElementById('tpass').value,false);b.disabled=false;});}
// book progress
const cards=document.querySelectorAll('.ucard[data-u]');
if(cards.length){let done=0;cards.forEach(c=>{let ok=0,tot=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(`aok:${c.dataset.b}:${c.dataset.u}:p-wb:`)){const [a,t]=localStorage.getItem(k).split('/').map(Number);ok+=a;tot+=t}}}catch(e){}
 const st=c.querySelector('.st');if(tot){st.textContent='Workbook: '+ok+' / '+tot+' ✓';st.classList.add('done');done++}});
 const f=document.querySelector('.prog .fill'),l=document.querySelector('.prog .lbl');if(f){f.style.width=(100*done/cards.length)+'%';l.textContent=done+' / '+cards.length+' unit bajarildi'}}
})();
(()=>{
const me=document.currentScript||document.querySelector('script[data-root]');const ROOT=(me&&me.dataset.root)||'./';
// ---------- PWA: service worker + avtomatik yangilanish ----------
if('serviceWorker' in navigator){
 window.addEventListener('load',()=>{
  navigator.serviceWorker.register(ROOT+'sw.js',{scope:ROOT,updateViaCache:'none'}).then(reg=>{
   const ask=()=>{try{reg.update()}catch(e){}};
   setInterval(ask,30*60*1000); document.addEventListener('visibilitychange',()=>{if(!document.hidden)ask()});
   reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)w.postMessage('skip')})});
  }).catch(()=>{});
  let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=true;location.reload()});
 });
}
// ---------- O'rnatish tugmasi ----------
const btn=document.getElementById('instBtn'),modal=document.getElementById('instModal'),txt=document.getElementById('instText');
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ua=navigator.userAgent;const isIOS=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let deferred=null;
const show=(html)=>{if(!modal)return;txt.innerHTML=html;modal.hidden=false};
if(modal)document.getElementById('instClose').addEventListener('click',()=>modal.hidden=true);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(btn&&!standalone)btn.hidden=false});
if(btn&&!standalone&&isIOS)btn.hidden=false;
if(btn)btn.addEventListener('click',async()=>{
 if(deferred){deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;btn.hidden=true;return}
 if(isIOS)show("1) Saytni <b>Safari</b>da oching.<br>2) Pastdagi <b>Ulashish ⬆️</b> tugmasini bosing.<br>3) <b>“Add to Home Screen”</b> (Boş ekranga qöşiş) ni tanlang.<br>4) <b>Add</b> ni bosing.");
 else show("Brauzer menyusini oçing (⋮) va <b>“Ilovani örnatiş”</b> yoki <b>“Add to Home screen”</b> ni tanlang. Kompyuterda manzil qatoridagi ⊕ belgisini bosing.");
});
window.addEventListener('appinstalled',()=>{if(btn)btn.hidden=true});
// ---------- Himoya: nusxa olish, chop etish, skrinshotni qiyinlashtirish ----------
const editable=t=>t&&(t.closest('input,textarea'));
const toast=(m)=>{const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)};
['copy','cut'].forEach(ev=>document.addEventListener(ev,e=>{if(!editable(e.target)){e.preventDefault();toast("Nusxa olish taqiqlangan · © AOK English")}}));
document.addEventListener('contextmenu',e=>{if(!editable(e.target))e.preventDefault()});
document.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('selectstart',e=>{if(!editable(e.target))e.preventDefault()});
document.addEventListener('keydown',e=>{
 const k=(e.key||'').toLowerCase(),m=e.ctrlKey||e.metaKey;
 if(k==='printscreen'||e.keyCode===44){try{navigator.clipboard.writeText('© AOK English')}catch(_){}document.body.classList.add('guarded');setTimeout(()=>document.body.classList.remove('guarded'),1500);toast("Skrinshot taqiqlangan");}
 if(m&&['c','x','s','p','u'].includes(k)&&!editable(e.target)){e.preventDefault();toast("Bu amal taqiqlangan · © AOK English")}
 if(m&&k==='a'&&!editable(e.target))e.preventDefault();
 if(m&&e.shiftKey&&['s','4','5','3'].includes(k)){document.body.classList.add('guarded')}
});
document.addEventListener('keyup',e=>{if((e.key||'').toLowerCase()==='printscreen'){try{navigator.clipboard.writeText('© AOK English')}catch(_){}}});
// oyna fokusni yo'qotsa (skrinshot vositasi, ilovalar ro'yxati) — kontent yashiriladi
const hide=()=>document.body.classList.add('guarded'),unhide=()=>document.body.classList.remove('guarded');
window.addEventListener('blur',hide);window.addEventListener('focus',unhide);
document.addEventListener('visibilitychange',()=>{document.hidden?hide():unhide()});
window.addEventListener('beforeprint',hide);window.addEventListener('afterprint',unhide);
// o'quvchi ismi bilan suv belgisi (Checker'ga PIN bilan kirgan qurilmada) — skrinshot kimdan chiqqani ko'rinadi
try{const nm=localStorage.getItem('aok_name');if(nm){const t=(nm+' · '+new Date().toLocaleDateString('uz')).replace(/[<>&"]/g,'');const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='170'><text x='0' y='100' transform='rotate(-24 150 85)' font-family='Arial' font-size='15' font-weight='700' fill='%23345'>${encodeURIComponent(t)}</text></svg>`;
 const w=document.createElement('div');w.className='wm2';w.setAttribute('aria-hidden','true');w.style.backgroundImage=`url("data:image/svg+xml;utf8,${svg}")`;document.body.appendChild(w)}}catch(e){}
})();

/* ---- AOK himoyalangan audio ---- */
(()=>{const _m=[155,176,219,99,100,117,160,68,146,143,30,117,75,193,223,252,47,188,236,41,219,67,137,24,233,129,81,189,12,203,14,182];let _k;const C=new Map();
const key=()=>_k||(_k=crypto.subtle.importKey('raw',new Uint8Array(_m.map((v,i)=>(((v-i*13)%256+256)*183)%256)),'AES-GCM',false,['decrypt']));
const load=h=>{if(!C.has(h))C.set(h,(async()=>{const r=await fetch(h,{credentials:'same-origin'});if(!r.ok)throw 0;const b=new Uint8Array(await r.arrayBuffer());const d=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await key(),b.subarray(12));return URL.createObjectURL(new Blob([d],{type:'audio/mpeg'}))})());return C.get(h)};
Object.defineProperty(window,'AOKA',{value:load,writable:false});
addEventListener('pagehide',()=>{C.forEach(p=>p.then(u=>URL.revokeObjectURL(u)).catch(()=>{}))});
const fmt=t=>isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
let playing=null;
document.querySelectorAll('.aplayer').forEach(el=>{
 el.innerHTML='<button type="button" class="ap-play" aria-label="Ijro etish">▶</button><input class="ap-seek" type="range" min="0" max="1000" value="0" aria-label="Joy"><span class="ap-time">0:00 / 0:00</span><span class="ap-rates"><button type="button" data-r="0.75">0.75×</button><button type="button" data-r="1" class="on">1×</button><button type="button" data-r="1.25">1.25×</button></span>';
 const btn=el.querySelector('.ap-play'),seek=el.querySelector('.ap-seek'),tm=el.querySelector('.ap-time');let a=null,rate=1,drag=false;
 const ui=()=>{if(!a)return;tm.textContent=fmt(a.currentTime)+' / '+fmt(a.duration);if(!drag&&a.duration)seek.value=Math.round(a.currentTime/a.duration*1000);btn.textContent=a.paused?'▶':'⏸'};
 async function get(){if(a)return a;btn.textContent='⏳';try{a=new Audio(await load(el.dataset.audio))}catch(e){btn.textContent='⚠';tm.textContent='Audio yuklanmadi';throw e}
  a.preservesPitch=true;a.playbackRate=rate;['timeupdate','loadedmetadata','play','pause','ended'].forEach(ev=>a.addEventListener(ev,ui));return a}
 btn.addEventListener('click',async()=>{const x=await get();if(x.paused){if(playing&&playing!==x)playing.pause();playing=x;x.play().catch(()=>{})}else x.pause()});
 seek.addEventListener('input',()=>{drag=true});seek.addEventListener('change',async()=>{const x=await get();if(x.duration)x.currentTime=seek.value/1000*x.duration;drag=false});
 el.querySelectorAll('[data-r]').forEach(b=>b.addEventListener('click',()=>{rate=+b.dataset.r;el.querySelectorAll('[data-r]').forEach(z=>z.classList.toggle('on',z===b));if(a)a.playbackRate=rate}));
});
document.addEventListener('contextmenu',e=>{if(e.target.closest('audio,.aplayer'))e.preventDefault()},true);
})();
;try{const a=document.querySelector('.bar nav a[aria-current="page"]');if(a&&a.parentElement.scrollWidth>a.parentElement.clientWidth)a.parentElement.scrollLeft=a.offsetLeft-(a.parentElement.clientWidth-a.offsetWidth)/2}catch(e){}
;(()=>{ // 📱 Navigatsiya: ☰ → chapdan shaffof oyna (til, ekran rejimi) · pastda shaffof panel. Asl tugmalar joyida qoladi — panel mantig'i o'zgarmaydi.
try{
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const html=document.documentElement;
// ---- ekran rejimi ----
const applyTheme=t=>{if(t==='light'||t==='dark')html.dataset.theme=t;else delete html.dataset.theme};applyTheme(LS.get('aok-theme'));
// ---- til (i18n) ----
const I={lang:LS.get('aok-lang')||'uz',d:{},orig:new WeakMap()};window.AOK_I18N=I;
const SVG=(p,extra='')=>`<svg viewBox="0 0 24 24" aria-hidden="true"${extra}><path d="${p}"/></svg>`;
const IC={teacher:'M3 4h18v12H3zM8 20l4-4 4 4M7 8h6M7 11h9',course:'M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z',
 kids:'M12 3.2l2.6 5.3 5.8.9-4.2 4.1 1 5.8L12 16.6l-5.2 2.7 1-5.8-4.2-4.1 5.8-.9zM10 12.5h.01M14 12.5h.01',home:'M3.5 11.2 12 4l8.5 7.2M6 9.8V20h4.5v-5.5h3V20H18V9.8',
 skills:'M13.5 2.5 4.5 14h7l-1 7.5 9-11.5h-7z',checker:'M12 3l7.5 2.8V12c0 4.3-3.1 7.7-7.5 9-4.4-1.3-7.5-4.7-7.5-9V5.8zM8.6 12.2l2.4 2.4 4.6-4.8',
 authors:'M15.5 19v-.8a3.5 3.5 0 0 0-7 0v.8M12 11.2a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18.5 18.5v-.5a3 3 0 0 0-2-2.8M17 5.5a2.6 2.6 0 0 1 0 5M5.5 18.5v-.5a3 3 0 0 1 2-2.8M7 5.5a2.6 2.6 0 0 0 0 5',
 install:'M12 3.5v11M7.5 10.5 12 15l4.5-4.5M5 20.5h14',bank:'M12 3.5l8.5 4.6L12 12.7 3.5 8.1zM3.5 12.3 12 17l8.5-4.7M3.5 16.4 12 21l8.5-4.6',
 hw:'M9 3.5h6v3.2H9zM7.2 5H5.5v15.5h13V5h-1.7M8.5 11h7M8.5 15h5',exam:'M4 20h4.2L19.5 8.7l-4.2-4.2L4 15.8zM13.8 6l4.2 4.2',
 res:'M4 20.5V11M10 20.5V4M16 20.5v-6.5M21.5 20.5h-19',stu:'M15.5 19v-.8a3.5 3.5 0 0 0-7 0v.8M12 11.2a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18.5 18.5v-.5a3 3 0 0 0-2-2.8M17 5.5a2.6 2.6 0 0 1 0 5M5.5 18.5v-.5a3 3 0 0 1 2-2.8M7 5.5a2.6 2.6 0 0 0 0 5',
 cand:'M10 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M3.8 19.5a6.2 6.2 0 0 1 12.4 0M19 8v6.5M15.8 11.2h6.4',log:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.2V12l3.2 2',
 ai:'M12 3.5l1.9 5.1L19 10.5l-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
 game:'M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01',me:'M3.5 17 9 11.5l4 4 7.5-7.5M15 8h5.5v5.5',menu:'M4 7h16M4 12h10M4 17h13'};IC.baza=IC.bank;
const GR={teacher:['#ff8a65','#e2502f'],course:['#7c5cff','#4f7dff'],kids:['#ff9a5a','#ff5f8a'],home:['#2b5ce6','#14275c'],skills:['#19c39a','#0f9b74'],checker:['#ff5c8a','#e8395f'],authors:['#8e6bff','#5a48d6'],install:['#3bb6ff','#1f7fe0'],
 bank:['#4f7dff','#2c4fd1'],hw:['#ff9a3c','#f06a1d'],exam:['#ff5c8a','#d9346b'],res:['#19c39a','#0e8f6b'],stu:['#8e6bff','#5a48d6'],cand:['#3bb6ff','#1f7fe0'],log:['#9aa5b8','#66738a'],ai:['#c05cff','#7b3df0'],game:['#ffb020','#f07a00'],me:['#19c39a','#0e8f6b'],baza:['#4f7dff','#2c4fd1']};
const AOKC={'AOK 1':['#9ed46a','#5f9e2e'],'AOK 2':['#5ec3f2','#2a8fd0'],'AOK 3':['#ff9a6e','#e0603a'],'AOK 4':['#f6c84f','#d59a12']};
const gi=(k,big)=>{const g=GR[k]||['#9aa5b8','#66738a'];return `<i class="gi" style="--g1:${g[0]};--g2:${g[1]}">${SVG(IC[k]||IC.menu, k==='game'?' style="stroke-width:2.4"':'')}</i>`};
const gnum=(t)=>{const g=AOKC[t]||['#9aa5b8','#66738a'];return `<i class="gi" style="--g1:${g[0]};--g2:${g[1]}"><b>${t.replace('AOK ','')}</b></i>`};
const TXT={uz:{home:'Bosh sahifa',menu:'Menyu',books:'Kitoblar',sections:'Bo\'limlar',panel:'Panel',authors:'Mualliflar',install:'O\'rnatish',lang:'Til',theme:'Ekran rejimi',light:'Yorug\'',dark:'Tungi',auto:'Avto',course:'Course',close:'Yopiş',set:'Sozlamalar',setSub:'Til, rang va bezak'},
 en:{home:'Home',menu:'Menu',books:'Books',sections:'Sections',panel:'Panel',authors:'Authors',install:'Install',lang:'Language',theme:'Display mode',light:'Light',dark:'Dark',auto:'Auto',course:'Course',close:'Close',set:'Settings',setSub:'Language, colours and look'},
 ru:{home:'Главная',menu:'Меню',books:'Книги',sections:'Разделы',panel:'Панель',authors:'Авторы',install:'Установить',lang:'Язык',theme:'Режим экрана',light:'Светлый',dark:'Тёмный',auto:'Авто',course:'Курс',close:'Закрыть',set:'Настройки',setSub:'Язык, цвета и оформление'}};
const T=k=>(TXT[I.lang]||TXT.uz)[k]||TXT.uz[k];
// ---- tarjima: lug'at (assets/i18n/en.json, ru.json) — matn tugunlari va placeholder/title; dinamik matn ham (MutationObserver) ----
const base=(document.querySelector('script[src*="site.js"]')||{}).src||'';const I18N_URL=l=>base.replace(/site\.js(\?.*)?$/,'i18n/'+l+'.json$1');
const norm=s=>s.replace(/\s+/g,' ').trim();
let busy=false,PRX=null;const UZT=/[oOgG]['ʻ’`][a-z]|\b(va|bilan|uchun|ta|yoki|hali|kerak|emas|savol\w*|javob\w*|natija\w*|vazifa\w*|tekshir\w*|qiling|bering|yozing|toping|tanlang|qoldi|bor|yo'q)\b/i;
function partial(k){if(!UZT.test(k))return null;if(PRX===null){const ks=Object.keys(I.d).filter(x=>x.length>=4).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));PRX=ks.length?new RegExp("(?<![\\p{L}'ʻ’])(?:"+ks.join('|')+")(?![\\p{L}'ʻ’])","gu"):false}
  if(!PRX)return null;let hit=false;const out=k.replace(PRX,m=>{hit=true;return I.d[m]});return hit?out:null}
function trNode(n){if(n.nodeType===3){const p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(p.tagName)||p.closest('[data-noi18n],.bnav,.drw'))return;
   let o=I.orig.get(n);const curv=n.nodeValue;if(o!=null&&curv!==o&&curv!==n._tv){o=curv;I.orig.set(n,o)}if(o==null)o=curv; // JS matnni o'zgartirgan bo'lsa — yangi asl matn
   if(I.lang==='uz'){if(curv!==o)n.nodeValue=o;return}
   const k=norm(o);if(!k||!/[a-zA-Z]/.test(k))return;const v=I.d[k];
   const v2=v!=null?v:partial(k);
   if(v2!=null){I.orig.set(n,o);const nv=o.match(/^\s*/)[0]+v2+o.match(/\s*$/)[0];n._tv=nv;if(curv!==nv)n.nodeValue=nv}else if(curv!==o)n.nodeValue=o}
 else if(n.nodeType===1){if(/^(SCRIPT|STYLE)$/.test(n.tagName))return;for(const a of ['placeholder','title','aria-label']){if(!n.hasAttribute(a))continue;const ka='data-i18n-'+a;const o=n.getAttribute(ka)??n.getAttribute(a);const v=I.lang==='uz'?null:I.d[norm(o)];
   if(v!=null){if(!n.hasAttribute(ka))n.setAttribute(ka,o);n.setAttribute(a,v)}else if(n.hasAttribute(ka)&&I.lang==='uz'){n.setAttribute(a,o)}}
   for(const c of n.childNodes)trNode(c)}}
const trAll=()=>{busy=true;try{trNode(document.body);const tt=document.querySelector('title');if(tt)trNode(tt)}finally{busy=false}};
async function setLang(l){I.lang=l;LS.set('aok-lang',l==='uz'?null:l);html.lang=l;
  PRX=null;if(l!=='uz'){try{const r=await fetch(I18N_URL(l));I.d=r.ok?await r.json():{}}catch(e){I.d={}}}else I.d={};
  trAll();try{render&&document.body.classList.contains('drw-open')&&render()}catch(e){}document.dispatchEvent(new CustomEvent('aok-lang',{detail:l}))}
new MutationObserver(ms=>{if(busy||I.lang==='uz')return;busy=true;try{for(const m of ms){if(m.type==='characterData')trNode(m.target);else m.addedNodes.forEach(trNode)}}finally{busy=false}}).observe(document.body,{subtree:true,childList:true,characterData:true});
if(I.lang!=='uz')setLang(I.lang);
window.AOK_SITE={setLang:async l=>{await setLang(l);try{sig='';sync()}catch(e){}},lang:()=>I.lang,theme:()=>LS.get('aok-theme')||'auto',setTheme:v=>{LS.set('aok-theme',v==='auto'?null:v);applyTheme(v)},T:k=>T(k)};
const MQ=matchMedia('(max-width:820px)'),bar=document.querySelector('header.bar'),nav=bar&&bar.querySelector('nav');if(!bar||!nav)return;
const root=(document.querySelector('script[data-root]')||{}).dataset?.root??'';
const links=[...nav.querySelectorAll('a')].map(a=>({t:a.textContent.trim(),h:a.getAttribute('href'),cur:a.getAttribute('aria-current')==='page'}));
const L=t=>links.find(l=>l.t===t)||{};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const src=document.querySelector('.ttabs')||[...document.querySelectorAll('.tabs:not(.ktabs)')].find(x=>x.querySelector('button[data-t]'));
const vis=e=>!e.closest('[hidden]')&&!e.hidden;
const label=b=>{const s=b.querySelector('span');let t=(s||b).textContent.trim();const ti=b.querySelector('.ti');if(ti&&!s)t=t.replace(ti.textContent,'').trim();return t.replace(/^\S*\p{Extended_Pictographic}\S*\s*/u,'').trim()};
const burger=el('button','nav-burger','<span></span>');burger.type='button';burger.setAttribute('aria-expanded','false');bar.querySelector('.wrap').prepend(burger);
const ov=el('div','drw-ov'),drw=el('aside','drw');document.body.append(ov,drw);
const bn=el('nav','bnav');document.body.append(bn);
const open=o=>{document.body.classList.toggle('drw-open',o);burger.setAttribute('aria-expanded',o?'true':'false');if(o)render()};
burger.onclick=()=>open(!document.body.classList.contains('drw-open'));ov.onclick=()=>open(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)});
const panelOn=()=>src&&vis(src)&&[...src.querySelectorAll('button')].some(vis);
const pbtns=()=>[...src.querySelectorAll('button')].filter(b=>!b.hidden);
const cur=h=>{try{return new URL(h,location.href).pathname===location.pathname}catch(e){return false}};
function render(){
  burger.setAttribute('aria-label',T('menu'));
  const P=panelOn(),pb=P?pbtns():[];let h=`<div class="drw-h"><span class="lg">${gi('home')}AOK English</span><button type="button" class="drw-x" aria-label="${esc(T('close'))}">✕</button></div>`;
  if(P&&pb.length>4){h+=`<div class="drw-s">${esc(T('panel'))}</div>`;pb.slice(4).forEach((b,i)=>{h+=`<button type="button" class="it${b.classList.contains('on')?' on':''}" data-pi="${i+4}">${gi(b.dataset.t)}${esc(label(b))}</button>`})}
  h+=`<div class="drw-s">${esc(T('books'))}</div>`+['AOK 1','AOK 2','AOK 3','AOK 4'].map(t=>L(t).h?`<a href="${esc(L(t).h)}"${L(t).cur?' class="on"':''}>${gnum(t)}${esc(t)}</a>`:'').join('');
  h+=`<div class="drw-s">${esc(T('sections'))}</div><a href="${esc(root)}index.html"${cur(root+'index.html')?' class="on"':''}>${gi('home')}${esc(T('home'))}</a>`+[['Skills','skills'],['Kids','kids'],['Checker','checker'],['@teacher','teacher'],['Mualliflar','authors']].map(([t,k])=>{const x=t==='@teacher'?(links.find(l=>/checker\/teacher/.test(l.h||''))||{}):L(t);return x.h?`<a href="${esc(x.h)}"${x.cur?' class="on"':''}>${gi(k)}${esc(t==='Mualliflar'?T('authors'):t==='@teacher'?x.t:t)}</a>`:''}).join('');
  const ib=document.getElementById('instBtn');if(ib&&!ib.hidden)h+=`<button type="button" class="it" data-inst="1">${gi('install')}${esc(T('install'))}</button>`;
  const xp=document.getElementById('xp');if(xp)h+=`<div class="drw-xp">${esc(xp.textContent)}</div>`;
  const th=LS.get('aok-theme')||'auto';
  if(window.AOK_FX)h+=`<div class="drw-foot"></div>`;else h+=`<div class="drw-foot"><div class="lb">${esc(T('lang'))}</div><div class="seg3" data-g="lang">${['uz','en','ru'].map(l=>`<button type="button" data-v="${l}"${I.lang===l?' class="on"':''}>${l.toUpperCase()}</button>`).join('')}</div>
   <div class="lb">${esc(T('theme'))}</div><div class="seg3" data-g="theme">${[['light','☀️'],['dark','🌙'],['auto','🌓']].map(([v,e])=>`<button type="button" data-v="${v}"${th===v?' class="on"':''}>${e}<small>${esc(T(v))}</small></button>`).join('')}</div></div>`;
  if(window.AOK_FX)h=h.replace('<div class="drw-foot">','<div class="drw-foot">'+`<button type="button" class="drw-setbtn"><span class="gw">${AOK_FX.GEAR}</span><span><b>${esc(T('set'))}</b><small>${esc(T('setSub'))}</small></span><span class="ar">›</span></button>`);
  drw.innerHTML=h;drw.setAttribute('aria-label',T('menu'));drw.querySelector('.drw-x').onclick=()=>open(false);
  drw.querySelectorAll('[data-pi]').forEach(x=>x.onclick=()=>{pbtns()[+x.dataset.pi]?.click();open(false);scrollTo({top:0,behavior:'smooth'})});
  const sb=drw.querySelector('.drw-setbtn');if(sb)sb.onclick=()=>{open(false);setTimeout(()=>AOK_FX.openSettings(),220)};
  const ii=drw.querySelector('[data-inst]');if(ii)ii.onclick=()=>{open(false);ib.click()};
  drw.querySelectorAll('[data-g="theme"] button').forEach(b=>b.onclick=()=>{const v=b.dataset.v;LS.set('aok-theme',v==='auto'?null:v);applyTheme(v);render()});
  drw.querySelectorAll('[data-g="lang"] button').forEach(b=>b.onclick=()=>{setLang(b.dataset.v);render();sig='';sync()});
}
let sig='';function sync(){
  const m=MQ.matches,P=m&&panelOn();if(src)src.classList.toggle('nav-src-hide',!!P);
  document.body.classList.toggle('has-bnav',m);if(!m){if(document.body.classList.contains('drw-open'))open(false);return}
  let items;
  if(P){const pp=pbtns().slice(0,4).map((b,i)=>({k:b.dataset.t,tx:label(b),on:b.classList.contains('on'),i}));items=[pp[0],pp[1],{k:'home',tx:T('home'),h:root+'index.html',home:1},pp[2],pp[3]].filter(Boolean)}
  else{const crs=L('AOK 1').h?root+'index.html#books':null;items=[{k:'checker',tx:'Checker',h:L('Checker').h,on:L('Checker').cur},{k:'skills',tx:'Skills',h:L('Skills').h,on:L('Skills').cur},{k:'home',tx:T('home'),h:root+'index.html',on:cur(root+'index.html'),home:1},{k:'kids',tx:'Kids',h:L('Kids').h,on:L('Kids').cur},{k:'course',tx:T('course'),h:crs,on:['AOK 1','AOK 2','AOK 3','AOK 4'].some(t=>L(t).cur)}].filter(x=>x.h)}
  const ns=JSON.stringify(items)+I.lang;if(ns===sig)return;sig=ns;
  bn.setAttribute('aria-label',T('sections'));
  bn.innerHTML=items.map(x=>{const a=`${x.on?' aria-current="page"':''} class="${[x.on?'on':'',x.home?'home':''].join(' ').trim()}"`;const inner=`${gi(x.k)}${x.home?'':`<span>${esc(x.tx)}</span>`}`;
    return x.h!=null?`<a href="${esc(x.h)}"${a}${x.home?` aria-label="${esc(x.tx)}"`:''}>${inner}</a>`:`<button type="button" data-pi="${x.i}"${a}>${inner}</button>`}).join('');
  bn.querySelectorAll('[data-pi]').forEach(x=>x.onclick=()=>{pbtns()[+x.dataset.pi]?.click();sync();scrollTo({top:0,behavior:'smooth'})});
}

sync();MQ.addEventListener?MQ.addEventListener('change',sync):MQ.addListener(sync);
new MutationObserver(()=>requestAnimationFrame(sync)).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','class']});
}catch(e){console.log('nav',e)}})();
;/* Kattalashuvchi dok — yuqori menyu (kompyuter) */
(()=>{const nav=document.querySelector('header.bar nav');if(!nav||nav.classList.contains('dock'))return;
const sv=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={skills:sv('<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>'),kids:sv('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 007 0"/><path d="M9 9.5h.01M15 9.5h.01"/>'),check:sv('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 12l3 3 5-6"/>'),teach:sv('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20l4-4 4 4M7 9h6M7 12h10"/>'),auth:sv('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3 3 0 010 6M21 20c0-2.6-1.6-4.8-3.9-5.6"/>')};
const M=[[/aok1\//,'n1','#A8D86B','A0 → A2'],[/aok2\//,'n2','#5BB8E6','A2 → B1'],[/aok3\//,'n3','#F0815A','B1 → B2'],[/aok4\//,'n4','#E9B63C','B2 → C1'],
 [/skills\//,'skills','#A99CF5','Grammar · Vocabulary'],[/kids\//,'kids','#F4A6C4','Bolalar uçun'],[/checker\/teacher/,'teach','#FF8A65','Writing · Speaking'],[/checker\//,'check','#5DCAA5','AI tekşiruv'],[/mualliflar/,'auth','#C9D3E0','']];
nav.classList.add('dock');
[...nav.querySelectorAll('a')].forEach(a=>{const h=a.getAttribute('href')||'';const m=M.find(x=>x[0].test(h));if(!m)return;const lb=a.textContent.trim();
 a.textContent='';a.style.setProperty('--c',m[2]);const ic=document.createElement('span');
 if(m[1][0]==='n'){ic.className='dk-ic num';ic.innerHTML=`<small>AOK</small>${m[1].slice(1)}`}else{ic.className='dk-ic';ic.innerHTML=I[m[1]]}
 const t=document.createElement('span');t.className='dk-t';t.textContent=lb;
 const tip=document.createElement('span');tip.className='dk-lb';tip.textContent=m[3]||lb;a.append(ic,t);if(m[3])a.append(tip)});
const items=[...nav.querySelectorAll('a')];let raf=0,mx=null;
const upd=()=>{raf=0;items.forEach(a=>{if(mx==null){a.style.removeProperty('--s');return}const r=a.getBoundingClientRect(),d=Math.abs(mx-(r.left+r.width/2));a.style.setProperty('--s',(1+.32*Math.max(0,1-d/120)).toFixed(3))})};
nav.addEventListener('mousemove',e=>{if(matchMedia('(max-width:820px),(prefers-reduced-motion:reduce)').matches)return;mx=e.clientX;if(!raf)raf=requestAnimationFrame(upd)});
nav.addEventListener('mouseleave',()=>{mx=null;if(!raf)raf=requestAnimationFrame(upd)});})();
;/* 3D panellar — kursor kelganda egiladi, nur ergashadi */
(()=>{if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
const SEL='.ucard,.cell,.dir,.step,.sk,.lvl,.ck-task,.th-t,.kgo-b,.card,.unit,.u-card,.bk,.book,.kcard,[data-tilt]';
let cur=null,raf=0,ev=null;
const ok=el=>{if(!el||matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.lite!=null)return false;const r=el.getBoundingClientRect();return r.width>=80&&r.height>=48&&r.width<900};
const reset=el=>{el.style.transform='';el.classList.remove('t3d-on');el.style.removeProperty('--gx');el.style.removeProperty('--gy')};
const frame=()=>{raf=0;if(!cur||!ev)return;const r=cur.getBoundingClientRect(),px=(ev.clientX-r.left)/r.width,py=(ev.clientY-r.top)/r.height;
 const big=r.width>420?.5:1,rx=(.5-py)*14*big,ry=(px-.5)*16*big;
 cur.style.transform=`perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(14px) scale(1.025)`;
 cur.style.setProperty('--gx',(px*100).toFixed(1)+'%');cur.style.setProperty('--gy',(py*100).toFixed(1)+'%')};
document.addEventListener('pointermove',e=>{const el=e.target.closest&&e.target.closest(SEL);
 if(el!==cur){if(cur)reset(cur);cur=ok(el)?el:null;if(cur){if(getComputedStyle(cur).position==='static')cur.style.position='relative';cur.classList.add('t3d','t3d-on')}}
 if(cur){ev=e;if(!raf)raf=requestAnimationFrame(frame)}},{passive:true});
document.addEventListener('pointerleave',()=>{if(cur)reset(cur);cur=null});
document.addEventListener('scroll',()=>{if(cur){reset(cur);cur=null}},{passive:true});})();
