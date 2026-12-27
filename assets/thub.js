/* Öqituvçi paneli — bosh ekran plitkalar (1-variant). checker.js'dan keyin yuklanadi. */
(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const st2=$('[data-step="2"]'),tabs=$('.ttabs'),km=$('#kMode');if(!st2||!tabs)return;
const KIND=()=>{const sp=km&&km.querySelector('span');return /Speaking/.test((sp&&sp.textContent)||'')?'speaking':'writing'}; // faqat «… rejimi» yozuvidan (tugmada ikkalasi ham bor)
const BIG=[["writing","✍️","Writing","Baza · Vazifa · Exam"],["speaking","🎤","Speaking","Baza · Vazifa · Exam"]];
const SMALL=[["stu","👥","Öquvçilar","Röyxat · PIN kodlar","#5DCAA5"],["res","📊","Natijalar","Barça topşiriqlar","#5BB8E6"],["cand","👤","Talabgorlar","5 xonali kodlar","#A99CF5"],["log","🕓","Faoliyat","Kim, qaçon, nima qildi","#E9B63C"],["ai","🤖","AI sarfi","Bugungi limit","#F4A6C4"],["game","🎲","Öyinlar","Sinf öyinlari","#F0815A"],["listen","🎧","Listening xona","QR · hammaga birga","#3BA3D9"],["wheel","🎡","Baraban · Open box","Kartoçka tanlaş öyini","#E8A317"],["inbox","📨","Support xabarlari","Bot kuzatuvi va takliflari","#7C6CF2"]];
const SUB=[["bank","📚","Baza"],["hw","📌","Vazifa"],["exam","📝","Exam"]];
const API=(window.AOK_API||'').replace(/\/$/,''),LSP=window.AOK_LS||'',TC=()=>{try{return localStorage.getItem(LSP+'aok_tcode')||''}catch(e){return''}};
const post=(u,b)=>fetch(API+u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tcode:TC(),...b})}).then(r=>r.json());
const css=document.createElement('style');css.textContent='.th-t[data-p="inbox"]{position:relative!important}.th-badge{position:absolute;top:10px;right:10px;min-width:26px;height:26px;padding:0 7px;border-radius:999px;background:#E5322D;color:#fff;font:800 14px/26px Lexend,system-ui,sans-serif;text-align:center;box-shadow:0 0 0 3px rgba(255,255,255,.9),0 4px 10px rgba(229,50,45,.5);animation:thpulse 1.6s ease-in-out infinite}@keyframes thpulse{50%{transform:scale(1.12)}}@media (prefers-reduced-motion:reduce){.th-badge{animation:none}}.th-inbox{display:flex;flex-direction:column;gap:12px}.th-msg{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 16px;line-height:1.55;color:#1d2b44;white-space:pre-wrap;word-break:break-word}.th-msg.new{border-color:#E5322D;box-shadow:0 0 0 2px rgba(229,50,45,.15)}.th-msg .mt{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:700;color:#6b7787;margin-bottom:6px;white-space:normal}.th-msg .mt .nw{color:#E5322D}.th-empty{text-align:center;color:#6b7787;padding:30px 10px}';document.head.appendChild(css);
const hub=document.createElement('div');hub.className='th-hub';const box=document.createElement('div');box.className='th-inbox';box.hidden=true;
hub.innerHTML=`<div class="th-big">${BIG.map(([k,i,t,s])=>`<button type="button" class="th-t th-${k}" data-k="${k}"><i>${i}</i><b>${t}</b><small>${s}</small></button>`).join('')}</div>
<div class="th-small">${SMALL.map(([k,i,t,d,c])=>`<button type="button" class="th-t th-s" data-p="${k}" style="--c:${c}"><i>${i}</i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>`;
document.body.classList.add('thub');
const hello=document.createElement('div');hello.className='th-hello';const who=$('#tWho');
const greet=()=>{const h=new Date().getHours();return h<11?'Xayrli tong':h<17?'Xayrli kun':'Xayrli keç'};
const drawHello=()=>{if(!who)return;const t=who.textContent||'';const m=t.match(/👋\s*([^·]+)·[^·]*·\s*Guruhlar:\s*(.*)$/);const nm=m?m[1].trim():'';const gs=m?m[2].split(',').map(x=>x.trim()).filter(x=>x&&x!=='—'):[];
 const D=new Date(),d=['Yakşanba','Duşanba','Seşanba','Çorşanba','Payşanba','Juma','Şanba'][D.getDay()]+', '+D.getDate()+'-'+['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'][D.getMonth()];
 hello.innerHTML=`<div class="th-av">👩‍🏫</div><div class="th-hi"><small></small><b></b><div class="th-gs"></div></div>`;hello.querySelector('small').textContent=d;hello.querySelector('b').textContent=greet()+(nm?', '+nm:'')+'!';
 hello.querySelector('.th-gs').innerHTML=gs.map(()=>'<span></span>').join('');[...hello.querySelectorAll('.th-gs span')].forEach((s,i)=>s.textContent='👥 '+gs[i])};
if(who){who.hidden=true;who.before(hello);new MutationObserver(drawHello).observe(who,{childList:true,characterData:true,subtree:true});drawHello()}
const head=document.createElement('div');head.className='th-head';head.hidden=true;
tabs.before(hub,head);head.after(box);setInterval(()=>{if(!hub.hidden)poll()},120000);
const panels=()=>$$('.ttp');
let inner=false;const show=t=>{const b=tabs.querySelector(`button[data-t="${t}"]`);if(b){inner=true;b.click();inner=false}};
const home=()=>{hub.hidden=false;head.hidden=true;box.hidden=true;poll();tabs.hidden=true;if(km)km.hidden=true;panels().forEach(p=>p.hidden=true);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}window.scrollTo({top:0,behavior:'smooth'})};
const open=(title,sub,t)=>{hub.hidden=true;head.hidden=false;tabs.hidden=true;if(km)km.hidden=true;box.hidden=true;
 head.innerHTML=`<button type="button" class="th-back">← Bosh ekran</button><b>${title}</b>${sub?`<div class="th-sub">${SUB.map(([k,i,n])=>`<button type="button" data-t="${k}" class="${k===t?'on':''}">${i} ${n}</button>`).join('')}</div>`:''}`;
 head.querySelector('.th-back').onclick=home;head.querySelectorAll('.th-sub button').forEach(b=>b.onclick=()=>{head.querySelectorAll('.th-sub button').forEach(x=>x.classList.toggle('on',x===b));show(b.dataset.t)});
 if(t)show(t);else panels().forEach(p=>p.hidden=true);window.scrollTo({top:0,behavior:'smooth'})};
const safe=t=>String(t||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/&lt;(\/?)(b|i)&gt;/g,'<$1$2>');
const KN={ins:'💡 Haftalik tavsiya',lvl:'📈 Daraja',pay:'💳 Kalit'};
const badge=n=>{const t=hub.querySelector('[data-p="inbox"]');if(!t)return;let x=t.querySelector('.th-badge');if(!n){if(x)x.remove();return}if(!x){x=document.createElement('span');x.className='th-badge';t.appendChild(x)}x.textContent=n>99?'99+':String(n)};
const poll=()=>{if(!TC()||!API)return;post('/teacher/inbox',{}).then(j=>{if(j&&j.ok)badge(j.unread)}).catch(()=>{})};
const openInbox=async()=>{open('📨 Support xabarlari',false,null);box.hidden=false;box.innerHTML='<div class="th-empty">Yuklanmoqda…</div>';
 try{const j=await post('/teacher/inbox',{});const it=(j&&j.items)||[];box.innerHTML=it.length?it.map(m=>`<div class="th-msg${m.at>j.seen?' new':''}"><div class="mt"><span>${KN[m.kind]||'📨 Xabar'}${m.g?' · '+safe(m.g):''}${m.at>j.seen?' · <span class="nw">yangi</span>':''}</span><span>${(d=>d.getDate()+'-'+['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'][d.getMonth()]+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'))(new Date(m.at))}</span></div>${safe(m.text)}</div>`).join(''):'<div class="th-empty">Hozircha xabar yöq. Support Teacher har yakşanba kuzatuv va takliflarni şu yerga ham yuboradi 💡</div>';
  if(j&&j.unread){await post('/teacher/inbox/read',{});badge(0)}}catch(e){box.innerHTML='<div class="th-empty">⚠️ Yuklab bölmadi. Internetni tekşirib, qayta oching.</div>'}};
hub.addEventListener('click',async e=>{const b=e.target.closest('.th-t');if(!b)return;
 if(b.dataset.p==='listen'){location.href='room.html';return}
 if(b.dataset.p==='wheel'){location.href='wheel.html';return}
 if(b.dataset.p==='inbox'){openInbox();return}
 if(b.dataset.k){const k=b.dataset.k;if(KIND()!==k){const sw=$('#kSwitch');if(sw){b.classList.add('wait');sw.click();for(let i=0;i<60&&KIND()!==k;i++)await new Promise(r=>setTimeout(r,100));b.classList.remove('wait')}}
  open(k==='writing'?'✍️ Writing':'🎤 Speaking',true,'bank')}
 else{const t=b.dataset.p;const sm=SMALL.find(x=>x[0]===t);open(sm[1]+' '+sm[2],false,t)}});
tabs.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b||inner)return;const t=b.dataset.t;const sub=SUB.find(x=>x[0]===t),sm=SMALL.find(x=>x[0]===t); // pastki paneldan bosilsa
 setTimeout(()=>{if(sub)open(KIND()==='writing'?'✍️ Writing':'🎤 Speaking',true,t);else if(sm)open(sm[1]+' '+sm[2],false,t)},0)});
new MutationObserver(()=>{if(!st2.hidden&&!st2.dataset.thub){st2.dataset.thub='1';home()}}).observe(st2,{attributes:true,attributeFilter:['hidden']});
if(!st2.hidden){st2.dataset.thub='1';home()}
})();
