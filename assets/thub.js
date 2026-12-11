/* Öqituvçi paneli — bosh ekran plitkalar (1-variant). checker.js'dan keyin yuklanadi. */
(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const st2=$('[data-step="2"]'),tabs=$('.ttabs'),km=$('#kMode');if(!st2||!tabs)return;
const KIND=()=>/Speaking/.test((km&&km.textContent)||'')?'speaking':'writing';
const BIG=[["writing","✍️","Writing","Baza · Vazifa · Exam"],["speaking","🎤","Speaking","Baza · Vazifa · Exam"]];
const SMALL=[["stu","👥","Öquvçilar","Röyxat · PIN kodlar","#5DCAA5"],["res","📊","Natijalar","Barça topşiriqlar","#5BB8E6"],["cand","👤","Talabgorlar","5 xonali kodlar","#A99CF5"],["log","🕓","Faoliyat","Kim, qaçon, nima qildi","#E9B63C"],["ai","🤖","AI sarfi","Bugungi limit","#F4A6C4"],["game","🎲","Öyinlar","Sinf öyinlari","#F0815A"]];
const SUB=[["bank","📚","Baza"],["hw","📌","Vazifa"],["exam","📝","Exam"]];
const hub=document.createElement('div');hub.className='th-hub';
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
tabs.before(hub,head);
const panels=()=>$$('.ttp');
let inner=false;const show=t=>{const b=tabs.querySelector(`button[data-t="${t}"]`);if(b){inner=true;b.click();inner=false}};
const home=()=>{hub.hidden=false;head.hidden=true;tabs.hidden=true;if(km)km.hidden=true;panels().forEach(p=>p.hidden=true);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}window.scrollTo({top:0,behavior:'smooth'})};
const open=(title,sub,t)=>{hub.hidden=true;head.hidden=false;tabs.hidden=true;if(km)km.hidden=true;
 head.innerHTML=`<button type="button" class="th-back">← Bosh ekran</button><b>${title}</b>${sub?`<div class="th-sub">${SUB.map(([k,i,n])=>`<button type="button" data-t="${k}" class="${k===t?'on':''}">${i} ${n}</button>`).join('')}</div>`:''}`;
 head.querySelector('.th-back').onclick=home;head.querySelectorAll('.th-sub button').forEach(b=>b.onclick=()=>{head.querySelectorAll('.th-sub button').forEach(x=>x.classList.toggle('on',x===b));show(b.dataset.t)});
 show(t);window.scrollTo({top:0,behavior:'smooth'})};
hub.addEventListener('click',async e=>{const b=e.target.closest('.th-t');if(!b)return;
 if(b.dataset.k){const k=b.dataset.k;if(KIND()!==k){const sw=$('#kSwitch');if(sw){b.classList.add('wait');sw.click();for(let i=0;i<60&&KIND()!==k;i++)await new Promise(r=>setTimeout(r,100));b.classList.remove('wait')}}
  open(k==='writing'?'✍️ Writing':'🎤 Speaking',true,'bank')}
 else{const t=b.dataset.p;const sm=SMALL.find(x=>x[0]===t);open(sm[1]+' '+sm[2],false,t)}});
tabs.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b||inner)return;const t=b.dataset.t;const sub=SUB.find(x=>x[0]===t),sm=SMALL.find(x=>x[0]===t); // pastki paneldan bosilsa
 setTimeout(()=>{if(sub)open(KIND()==='writing'?'✍️ Writing':'🎤 Speaking',true,t);else if(sm)open(sm[1]+' '+sm[2],false,t)},0)});
new MutationObserver(()=>{if(!st2.hidden&&!st2.dataset.thub){st2.dataset.thub='1';home()}}).observe(st2,{attributes:true,attributeFilter:['hidden']});
if(!st2.hidden){st2.dataset.thub='1';home()}
})();
