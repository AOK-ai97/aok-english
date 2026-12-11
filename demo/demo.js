(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const FX=window.AOK_FX;const NS='http://www.w3.org/2000/svg';
const SN={winter:'❄️ Qiş',spring:'🌸 Bahor',summer:'☀️ Yoz',autumn:'🍂 Kuz'};
/* fasl */
function seasUI(){const p=localStorage.getItem('aok-season')||'auto';$$('#seas button').forEach(b=>b.classList.toggle('on',b.dataset.s===p));$('#seasNote').textContent=p==='auto'?`Avto: hozir ${SN[FX.auto()]} — oy almaşganda özi özgaradi.`:`Sinov: ${SN[p]} (avtomatikka qaytiş — «Avto»).`}
$$('#seas button').forEach(b=>b.onclick=()=>{FX.set(b.dataset.s);seasUI()});

/* bezak yoqilgan/o'chiq + eslatma */
const segOn=$('#segOn');segOn.querySelectorAll('button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===FX.on()));
$('#showToast').onclick=()=>{localStorage.removeItem('aok-fx-seen');FX.remind(true)};
/* bayramlar */
const FL=[['auto','🔄','Avto'],['newyear','🎄','Yangi yil'],['navruz','🌷','Navro\'z'],['ramazon','🌙','Hayit'],['independence','🇺🇿','Mustaqillik'],['women','💐','8-mart'],['teachers','🍎','Ustozlar kuni'],['lang','📜','Özbek tili'],['none','🚫','Bayramsiz']];
$('#fest').innerHTML=FL.map(([k,e,t])=>`<button type="button" class="fx-press" data-f="${k}"><b>${e}</b>${t}</button>`).join('');
const festSel=()=>{const v=localStorage.getItem('aok-fest')||'auto';$$('#fest button').forEach(b=>b.classList.toggle('on',b.dataset.f===v))};festSel();
$$('#fest button').forEach(b=>b.onclick=()=>{FX.setFest(b.dataset.f);festSel();seasUI();scrollTo({top:0,behavior:'smooth'})});
const DN=['','yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];const dd=d=>d.getDate()+'-'+DN[d.getMonth()+1];
const NM={newyear:'🎄 Yangi yil',women:'💐 8-mart',navruz:'🌷 Navro\'z',independence:'🇺🇿 Mustaqillik kuni',teachers:'🍎 Ustozlar kuni',lang:'📜 Özbek tili bayrami',ramazon:'🌙 Ramazon hayiti',qurbon:'🌙 Qurbon hayiti'};
const now=FX.festAuto();const FW=[...FX.festWin(new Date().getFullYear()),...FX.festWin(new Date().getFullYear()+1)].filter(w=>w[3]>=Date.now()-864e5).slice(0,8);
$('#festTb').innerHTML=FW.map(([k,a,d,b])=>`<tr${k===now?' class="now"':''}><td>${NM[k]} <small>(${dd(d)})</small>${k===now?' — hozir':''}</td><td>${dd(a)} – ${dd(b)}</td></tr>`).join('');
/* ikonkalar */
const IC=[['book','AOK kitoblar'],['bolt','Skills'],['shield','Checker'],['pen','Writing'],['mic','Speaking'],['head','Listening'],['read','Reading'],['chart','Natijalar'],['cap','Öqituvçi'],['home','Bosh sahifa'],['brain','AI tahlil'],['kids','Kids']];
$('#ics').innerHTML=IC.map(([k,t])=>`<figure><span class="fx-tile">${FX.icon(k)}</span>${t}</figure>`).join('');
/* kids qahramoni faslga qarab */
const KH={winter:'⛄',spring:'🌷',summer:'😎',autumn:'🦔'},KF={newyear:'🎅',navruz:'🌷',ramazon:'🌙',qurbon:'🌙',independence:'🇺🇿',women:'💐',teachers:'🍎',lang:'📚'};
seasUI();
const kz=()=>{$('#kzHero').textContent=(FX.on()&&KF[FX.fest()])||KH[FX.season()]};kz();document.addEventListener('aok:fx',()=>{kz();festSel()});
/* hero variantlari */
const CI=['brain','book','shield','pen','mic','head','chart','bolt'];
$('#cores').innerHTML=`<button type="button" class="dm-core dm-auto" data-c="auto"><span class="dm-ai">🔄</span><b>Avto</b><small>har 7 soniyada almaşadi · bosganda — keyingisi</small></button>`+Object.keys(FX.CORE_NAMES).map((k,i)=>`<button type="button" class="dm-core" data-c="${k}"><span class="big fx-core dm-cv">${FX.core(CI[i],k)}</span><b>${k}</b><small>${FX.CORE_NAMES[k]}</small></button>`).join('');
const coreSel=()=>{const v=localStorage.getItem('aok-core')||'auto';$$('#cores .dm-core').forEach(b=>b.classList.toggle('on',b.dataset.c===v))};coreSel();
$$('#cores .dm-core').forEach(b=>b.onclick=()=>{FX.setCore(b.dataset.c);coreSel();scrollTo({top:0,behavior:'smooth'})});
document.addEventListener('click',e=>{if(e.target.closest('.bhead span.big'))setTimeout(coreSel,50)});
$('#openMenu').onclick=()=>{const b=$('.nav-burger');if(b)b.click()};
/* segmentlar */
function seg(el,cb){const ind=el.querySelector('.ind'),bs=[...el.querySelectorAll('button')];const mv=()=>{const o=el.querySelector('button.on');if(!o)return;ind.style.left=o.offsetLeft+'px';ind.style.width=o.offsetWidth+'px'};
 bs.forEach(b=>b.addEventListener('click',()=>{bs.forEach(x=>x.classList.toggle('on',x===b));mv();cb&&cb(b)}));mv();addEventListener('resize',mv);setTimeout(mv,300)}
seg($('#seg1'));seg($('#segOn'),b=>FX.setOn(b.dataset.v==='1'));seg($('#segB'));seg($('#mb'));
$('#sw1').onclick=e=>e.currentTarget.classList.toggle('on');
$('#btnGo').addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();FX.confetti(r.left+r.width/2,r.top)});
/* ko'rinishga kirganda ishga tushadi */
const onView=(el,f)=>{const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){io.disconnect();f()}},{threshold:.35});io.observe(el)};

/* ④ daraja o'lchagichi (0–75 ball → A0..C1) */
const LV=[['A0',0],['A1',15],['A2',28],['B1',38],['B2',51],['C1',65]];let lvv=0;
const lvName=v=>LV.filter(x=>v>=x[1]).pop()[0];
function lvSet(v,d){v=Math.max(0,Math.min(75,v));lvv=v;$('#lvF').style.width=(v/75*100)+'%';FX.count($('#lvS'),v,0);setTimeout(()=>$('#lvS').textContent=Math.round(v)+' / 75 ball',950);
 const n=lvName(v);const L=$('#lvL');if(L.textContent!==n){L.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:450,easing:'cubic-bezier(.3,1.6,.5,1)'})}L.textContent=n;
 $$('#lvT span').forEach(s=>s.classList.toggle('on',s.textContent===n));const D=$('#lvD');if(d){D.className='lv-d '+(d>0?'up':'dn');D.textContent=(d>0?'▲ +':'▼ ')+d}}
onView($('#lv'),()=>lvSet(44));
$('#lvUp').onclick=()=>{const d=3+Math.round(Math.random()*4);lvSet(lvv+d,d)};$('#lvDn').onclick=()=>{const d=-(2+Math.round(Math.random()*4));lvSet(lvv+d,d)};

/* ⑤ natijalar grafigi */
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const rnd=(n,b,s)=>{let v=b,o=[];for(let i=0;i<n;i++){v=Math.max(10,Math.min(72,v+(R()-.38)*s));o.push(Math.round(v))}return o};
const DATA={w:{7:[29,36,33,41,39,46,49],30:rnd(12,30,9),90:rnd(20,18,8)},s:{7:[31,28,35,37,34,40,44],30:rnd(12,26,9),90:rnd(20,16,8)}};
let P='7',K='w',cur=null;const ch=$('#ch');const W=320,H=190,pad=[28,10,14,24];
ch.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="chg" x1="0" x2="1"><stop offset="0" stop-color="var(--s-a)"/><stop offset="1" stop-color="var(--s-b)"/></linearGradient><linearGradient id="cha" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--s-a)" stop-opacity=".35"/><stop offset="1" stop-color="var(--s-a)" stop-opacity="0"/></linearGradient></defs>
${[15,38,51,65].map(v=>{const y=pad[1]+(1-v/75)*(H-pad[1]-pad[3]);return`<line class="gd" x1="${pad[0]}" x2="${W-pad[2]}" y1="${y}" y2="${y}"/><text class="gt" x="0" y="${y+4}">${lvName(v)}</text>`}).join('')}<path class="ar"/><path class="ln"/><g class="pts"></g></svg>`;
const sv=ch.querySelector('svg'),ln=sv.querySelector('.ln'),ar=sv.querySelector('.ar'),pg=sv.querySelector('.pts');
const xy=(arr)=>arr.map((v,i)=>[pad[0]+i*(W-pad[0]-pad[2])/(arr.length-1),pad[1]+(1-v/75)*(H-pad[1]-pad[3])]);
const path=pts=>pts.map((p,i)=>{if(!i)return`M${p[0]},${p[1]}`;const q=pts[i-1],cx=(q[0]+p[0])/2;return`C${cx},${q[1]} ${cx},${p[1]} ${p[0]},${p[1]}`}).join('');
const resample=(arr,n)=>[...Array(n)].map((_,i)=>{const t=i*(arr.length-1)/(n-1),a=Math.floor(t),b=Math.min(arr.length-1,a+1);return arr[a]+(arr[b]-arr[a])*(t-a)});
function draw(vals,first){const N=20,to=resample(vals,N),from=cur||to.map(()=>0);const t0=performance.now();cur=to;tipX();
 const f=t=>{const k=Math.min(1,(t-t0)/800),e=1-Math.pow(1-k,3);const v=from.map((a,i)=>a+(to[i]-a)*e);const pts=xy(v);const d=path(pts);ln.setAttribute('d',d);ar.setAttribute('d',d+`L${pts[N-1][0]},${H-pad[3]}L${pts[0][0]},${H-pad[3]}Z`);if(k<1)requestAnimationFrame(f);else dots(vals)};
 pg.innerHTML='';requestAnimationFrame(f)}
function dots(vals){const pts=xy(vals);pg.innerHTML='';const dl=vals.length;pts.forEach((p,i)=>{const c=document.createElementNS(NS,'circle');c.setAttribute('cx',p[0]);c.setAttribute('cy',p[1]);c.setAttribute('r',dl>12?3.6:5);c.setAttribute('class','pt');
 c.style.opacity=0;c.animate([{opacity:0,transform:'scale(0)'},{opacity:1,transform:'scale(1)'}],{duration:300,delay:i*25,fill:'forwards'});c.style.transformBox='fill-box';c.style.transformOrigin='center';
 c.addEventListener('click',()=>tip(i,vals,p,c));pg.appendChild(c)})}
let tipEl=null;const tipX=()=>{if(tipEl){tipEl.remove();tipEl=null}pg.querySelectorAll('.on').forEach(x=>x.classList.remove('on'))};
function tip(i,vals,p,c){tipX();c.classList.add('on');const r=sv.getBoundingClientRect(),sx=r.width/W,sy=r.height/H;const v=vals[i];const days=+P;const dd=new Date(Date.now()-(vals.length-1-i)*(days/vals.length)*864e5);
 const t=tipEl=document.createElement('div');t.className='tip';t.innerHTML=`<i>${dd.getDate()}.${String(dd.getMonth()+1).padStart(2,'0')} · ${K==='w'?'Writing':'Speaking'}</i><br><b>${v}/75 · ${lvName(v)}</b><br><i>${K==='w'?'Task 1.1 · 1.2 · Part 2':'Part 1 · 2 · 3'}</i>`;ch.appendChild(t);
 const tw=t.offsetWidth;let x=p[0]*sx-tw/2;x=Math.max(0,Math.min(r.width-tw,x));t.style.left=x+'px';t.style.top=(p[1]*sy-t.offsetHeight-14)+'px'}
sv.addEventListener('click',e=>{if(e.target.tagName!=='circle')tipX()});
seg($('#segP'),b=>{P=b.dataset.p;draw(DATA[K][P])});seg($('#segK'),b=>{K=b.dataset.k;draw(DATA[K][P])});
onView(ch,()=>draw(DATA[K][P],true));

/* ⑥ mezonlar */
const CR=[['Task Achievement',4.5,6,'Barça savollarga javob berdingiz, faqat 2-savolga misol yetişmadi.'],['Coherence',4,6,'Abzatslar yaxşi, lekin bağlovçilar (However, Moreover) kam.'],['Vocabulary',3.5,6,'Mavzuga oid sözlar bor, ba\'zilari takrorlangan.'],['Grammar',4,6,'Past Simple töğri, 3 ta artikl xatosi.']];
$('#cr').innerHTML=CR.map(c=>`<div class="cr-it"><div class="cr-h"><span>${c[0]}</span><span>${c[1]} / ${c[2]}</span></div><div class="cr-bar"><i></i></div><div class="cr-x">${c[3]}</div></div>`).join('');
$$('#cr .cr-it').forEach(x=>x.onclick=()=>x.classList.toggle('open'));
onView($('#cr'),()=>$$('#cr .cr-bar i').forEach((i,k)=>setTimeout(()=>i.style.width=(CR[k][1]/CR[k][2]*100)+'%',k*140)));

/* ⑦ natija halqasi */
const C=2*Math.PI*48;$('#rg').innerHTML=`<svg viewBox="0 0 118 118"><defs><linearGradient id="rgg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="var(--s-a)"/><stop offset="1" stop-color="var(--s-b)"/></linearGradient></defs><circle class="bg" cx="59" cy="59" r="48"/><circle class="fg" cx="59" cy="59" r="48" stroke-dasharray="${C}" stroke-dashoffset="${C}"/><text class="num" x="59" y="62" text-anchor="middle">0</text><text class="sub" x="59" y="80" text-anchor="middle">/ 75</text></svg><div class="rg-info"><b>B2</b><span class="dm-note">CEFR ball · 2 imtihonçi tekşirdi</span></div>`;
function ring(){const fg=$('#rg .fg'),num=$('#rg .num');fg.style.transition='none';fg.style.strokeDashoffset=C;num.dataset.v=0;fg.getBBox();requestAnimationFrame(()=>{fg.style.transition='';fg.style.strokeDashoffset=C*(1-52/75);FX.count(num,52,0,1300);
 setTimeout(()=>{const r=$('#rg svg').getBoundingClientRect();FX.confetti(r.left+r.width/2,r.top+r.height/2,22)},1250)})}
onView($('#rg'),ring);$('#rgAgain').onclick=ring;

/* ⑧ o'qituvchi diagrammasi */
const ST=[['Aziza Karimova',58],['Bexruz Islomjonov',41],['Suxrob Aliyev',47],['Madina Yusupova',63],['Otabek Xamidov',35],['Dilnoza Rahimova',52]];
const col=v=>v>=51?'linear-gradient(90deg,#3ad1a0,#1E7A46)':v>=38?'linear-gradient(90deg,var(--s-a),var(--s-b))':'linear-gradient(90deg,#ffb36b,#e0601c)';
$('#tb').innerHTML=ST.map(s=>`<div class="tb-it"><span class="tb-n">${s[0]}</span><div class="tb-bar"><i style="background:${col(s[1])}"></i></div><span class="tb-v" data-v="0">0</span><div class="tb-x"></div></div>`).join('');
$$('#tb .tb-it').forEach((x,k)=>x.onclick=()=>{const o=x.classList.toggle('open');if(o&&!x.querySelector('.tb-x svg')){const v=rnd(8,ST[k][1]-8,6);v.push(ST[k][1]);const lo=Math.min(...v)-3,hi=Math.max(...v)+3;const pts=v.map((a,i)=>[4+i*(312/(v.length-1)),64-((a-lo)/(hi-lo))*58]);
 x.querySelector('.tb-x').innerHTML=`<svg viewBox="0 0 320 70"><path d="${path(pts)}" fill="none" stroke="url(#chg)" stroke-width="2.6" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur=".9s" fill="freeze"/></path><circle cx="${pts[pts.length-1][0]}" cy="${pts[pts.length-1][1]}" r="4.5" fill="var(--s-b)"/></svg>`}});
onView($('#tb'),()=>$$('#tb .tb-it').forEach((x,k)=>setTimeout(()=>{x.querySelector('i').style.width=(ST[k][1]/75*100)+'%';FX.count(x.querySelector('.tb-v'),ST[k][1],0,1000)},k*110)));

/* ⑨ kitob mashqi */
$$('#bko button').forEach(b=>b.onclick=()=>{if(b.dataset.ok){b.classList.remove('ok');void b.offsetWidth;b.classList.add('ok');const r=b.getBoundingClientRect();FX.confetti(r.left+r.width/2,r.top+r.height/2,20)}else{b.classList.remove('no');void b.offsetWidth;b.classList.add('no');setTimeout(()=>b.classList.remove('no'),600)}});
})();
