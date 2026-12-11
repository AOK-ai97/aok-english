/* AOK English — AI Checker v4 (writing · speaking · teacher · PIN · profil · Jo'nat) */
(()=>{
const API=(window.AOK_API||"").replace(/\/$/,"");
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const LSP=window.AOK_LS||"";const ls={get:k=>{try{return localStorage.getItem(LSP+k)||""}catch(e){return""}},set:(k,v)=>{try{localStorage.setItem(LSP+k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(LSP+k)}catch(e){}}};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=x=>(Math.round((+x||0)*2)/2).toString();
// Rasmiy ballar: Writing 1.1=5, 1.2=6, 2=6 (jami 17); Speaking 1.1/1.2/2=5, 3=6 (jami 21). Eski natijalarda max yo'q — 5.
const totOf=d=>d.kind==="speaking"?(d.total!=null?d.total:d.overall):d.total,mxOf=d=>d.kind==="speaking"?(d.max||5):(d.max||5);
const s75Of=d=>d.s75!=null?` · <b>${d.s75}</b> / 75${d.level?" ("+d.level+")":""}`:"";
const cefrOf=x=>x>=65?"C1":x>=51?"B2":x>=38?"B1":"B1 dan past";
const brk=r=>{const W=[["t11","1.1"],["t12","1.2"],["t2","2"]],S=[["p11","1.1"],["p12","1.2"],["p2","2"],["p3","3"]];const sp=r.parts!=null||r.p11!=null||r.p3!=null,a=(sp?S:W).filter(([k])=>r[k]!=null);return a.length?`<small style="display:block;opacity:.75">${a.map(([k,n])=>(sp?"P":"T")+n+": "+fmt(r[k])).join(" · ")}</small>`:""};
const txh=t=>esc(t).replace(/~~([\s\S]+?)~~/g,'<s class="xo">$1</s>'); // o'quvchi o'zi chizib tashlagan joylar
const initials=n=>(n||"?").trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase();
const p2=n=>String(n).padStart(2,"0");
const dt=t=>{const d=new Date(t);return isNaN(d)?"":`${p2(d.getDate())}.${p2(d.getMonth()+1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const PAGE=document.body.dataset.ck;
const MODES={hw:"📌 Vazifa",baza:"📚 Baza",exam:"📝 Exam"};
const PNAME={"1.1":"Part 1.1","1.2":"Part 1.2","2":"Part 2","3":"Part 3",T1:"Task 1 (1.1 + 1.2)",T2:"Task 2 (Essay)"};
const QTYPES={"1.1":{s1:"S1 · Describe/Favourite",s2:"S2 · Habit/Routine",s3:"S3 · Opinion/Preference"},
 "1.2":{joy:"🏙 Joy",usul:"🔧 Usul",davr:"⏳ Davr (eski↔yangi)",kishi:"👥 Kişilar/ölçam"},
 "2":{voqea:"📅 Voqea/tajriba",inson:"🧑 Inson",joy:"📍 Joy",narsa:"🎁 Narsa",odat:"🔁 Odat/faoliyat"},
 "3":{taqiq:"🚫 Taqiq/majburiyat",taqqos:"⚖️ Taqqoslash",tasir:"💥 Ta'sir",masuliyat:"🏛 Mas'uliyat"},
 T1:{ozgarish:"📢 Özgariş/qoida",tadbir:"🎉 Tadbir/reja",sorovnoma:"📝 So'rovnoma",imkoniyat:"🎓 Imkoniyat",muammo:"⚠️ Muammo"},
 T2:{agree:"✅ Agree/Disagree",discuss:"⚖️ Discuss both views",advdis:"➕➖ Advantages/Disadvantages",problem:"🛠 Problem–Solution",causes:"🔍 Causes–Effects",twopart:"❓ Two-part question"}};
const qtName=x=>((QTYPES[x.part||x.wtype]||{})[x.qtype])||"";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function msg(t,err){const m=$("#ckMsg");if(!m)return;m.hidden=!t;m.className="ck-msg"+(err?" err":"");m.textContent=t||"";if(t)m.scrollIntoView({block:"nearest"})}
function loading(on,btn,t){if(btn)btn.disabled=on;const L=$("#ckLoad");if(!L)return;L.hidden=!on;if(t)L.querySelector("span").textContent=t}
async function post(path,body){
  if(!API) throw new Error("Checker hali ulanmagan.");
  let r;try{r=await fetch(API+path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body&&typeof body==="object"&&!Array.isArray(body)?{lang:(window.AOK_I18N&&AOK_I18N.lang)||"uz",...body}:body)})}catch(e){const er=new Error("Internet aloqasi yöq yoki uzildi.");er.net=true;throw er}
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok||j.error){const er=new Error(String(j.error||("Server xatosi "+r.status)).replace(/^BUSY: /,""));er.kvfull=!!j.kvfull;er.busy=!er.kvfull&&(!!j.busy||r.status===503||r.status===429);er.status=r.status;er.data=j;throw er}
  return j;
}
/* AI band bo'lsa — navbatda kutib, o'zi qayta yuboradi */
async function postRetry(path,body,label){
  for(let i=1;;i++){
    try{return await post(path,body)}
    catch(e){if(!(e.busy||e.net)||i>=30) throw e;
      for(let s=i<5?20:i<12?45:90;s>0;s--){loading(true,null,`⏳ Navbatda turibsiz — AI hozir boşqa öquvçilarni tekşiryapti. ${s} soniyadan keyin avtomatik qayta yuboriladi (uriniş ${i+1}/30). Sahifani yopmang — javoblaringiz saqlangan.`);await sleep(1000)}
      loading(true,null,label)}
  }
}
const step=n=>{$$("[data-step]").forEach(e=>e.hidden=e.dataset.step!==String(n));document.body.classList.toggle("sp-live",n===3&&PAGE==="speaking");window.scrollTo({top:0,behavior:"smooth"})}; // speaking imtihoni — butun ekran
const imgSrc=im=>typeof im==="string"?im:im&&im.url?im.url:(im&&im.data?("data:image/jpeg;base64,"+im.data):(im&&im.thumb)||"");
const b64=blob=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result.split(",")[1]);fr.onerror=rej;fr.readAsDataURL(blob)});
function compress(file,max=1800,q=.85){return new Promise((res,rej)=>{const img=new Image();const u=URL.createObjectURL(file);
  img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);const d=c.toDataURL("image/jpeg",q);res({mime:"image/jpeg",data:d.split(",")[1],thumb:d})};
  img.onerror=()=>rej(new Error("Rasm ochilmadi"));img.src=u})}
function beep(f=880,ms=220){try{const A=window._ac||(window._ac=new (window.AudioContext||window.webkitAudioContext)());const o=A.createOscillator(),g=A.createGain();o.frequency.value=f;o.connect(g);g.connect(A.destination);g.gain.setValueAtTime(.18,A.currentTime);o.start();o.stop(A.currentTime+ms/1000)}catch(e){}}
/* Savolni tabiiy ovozda o'qib berish (imtihondagidek): eng yaxshi inglizcha ovoz tanlanadi */
let TTSV=null;function ttsVoice(){if(TTSV)return TTSV;try{const vs=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang));if(!vs.length)return null;
  const sc=v=>(/natural|neural|online/i.test(v.name)?50:0)+(/google/i.test(v.name)?30:0)+(/(sonia|libby|ryan|aria|jenny|guy|samantha|daniel|serena|karen|moira|arthur|martha)/i.test(v.name)?20:0)+(/en[-_]gb/i.test(v.lang)?8:/en[-_]us/i.test(v.lang)?6:0)+(v.localService?0:3);
  TTSV=vs.sort((a,b)=>sc(b)-sc(a))[0];return TTSV}catch(e){return null}}
try{speechSynthesis.onvoiceschanged=()=>{TTSV=null}}catch(e){}
// Asosiy yo'l: oldindan yasalgan tabiiy ovozli mp3 (assets/tts/<xesh>.mp3, Microsoft Neural ovozi) — har qanday telefon/Telegram brauzerida ishlaydi.
// mp3 hali yo'q bo'lsa — qurilmaning o'z ovozi (speechSynthesis).
const ttsNorm=t=>String(t||"").replace(/\s+/g," ").trim();
function ttsHash(t){t=ttsNorm(t);let a=0x811c9dc5,b=0x01000193^t.length;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=Math.imul(b^c,2246822519)>>>0;b=(b^(b>>>13))>>>0}return a.toString(16).padStart(8,"0")+b.toString(16).padStart(8,"0")}
const P3TAIL=" You have one minute to prepare. Then speak for two minutes about both sides.";
const SIL="data:audio/wav;base64,UklGRmQGAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
let TTSA=null;
function ttsPrime(){ // birinchi bosishda (gesture) ovoz qulfini ochish — iOS/Android/Telegram
  try{if(!TTSA){TTSA=new Audio();TTSA.preload="auto";TTSA.setAttribute("playsinline","")}TTSA.src=SIL;const p=TTSA.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}
  try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}catch(e){}}
function speakSynth(text,fin){if(!window.speechSynthesis)return fin("none");
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);const v=ttsVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang="en-GB";u.rate=.92;u.pitch=1;
    u.onend=()=>setTimeout(()=>fin("end"),250);u.onerror=()=>fin("err");speechSynthesis.speak(u)}catch(e){fin("err")}}
function readAloud(text){text=ttsNorm(text);return new Promise(res=>{let done=false;
  const fin=r=>{if(done)return;done=true;clearTimeout(to);try{TTSA&&TTSA.pause()}catch(e){}try{speechSynthesis.cancel()}catch(e){}CUR=null;res(r)};
  if(!text)return res("none");
  const to=setTimeout(()=>fin("time"),Math.min(90000,4000+text.split(/\s+/).length*600));CUR={fin,phase:"read"};
  const url=new URL("../assets/tts/"+ttsHash(text)+".mp3",location.href).href;
  try{if(!TTSA){TTSA=new Audio();TTSA.setAttribute("playsinline","")}
    TTSA.onended=()=>setTimeout(()=>fin("end"),200);TTSA.onerror=()=>{if(!done)speakSynth(text,fin)};
    TTSA.src=url;const p=TTSA.play();if(p&&p.catch)p.catch(()=>{if(!done)speakSynth(text,fin)})}catch(e){speakSynth(text,fin)}})}
function sayWord(w){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(w);u.lang="en-GB";u.rate=.8;
  const vs=speechSynthesis.getVoices();const v=vs.find(v=>/en-GB/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
/* IndexedDB — tugallanmagan speakingni saqlash (sahifa yopilsa ham yo'qolmaydi) */
const idb=(()=>{let db;const open=()=>db||(db=new Promise((res,rej)=>{const r=indexedDB.open("aok-ck",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(m,f)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction("s",m);const q=f(t.objectStore("s"));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
  return{get:k=>tx("readonly",s=>s.get(k)).catch(()=>null),set:(k,v)=>tx("readwrite",s=>s.put(v,k)).catch(()=>{}),del:k=>tx("readwrite",s=>s.delete(k)).catch(()=>{})}})();

/* Faoliyat jurnali — o'qituvchi har bir harakatni sana/soat bilan ko'radi */
const LOG={buf:[],add(t,d){if(!ME)return;this.buf.push({t,at:Date.now(),...(d||{})});if(this.buf.length>=60)this.flush()},
  flush(beacon){if(!this.buf.length||!API||!ME)return;const body=JSON.stringify({code:ls.get("aok_code"),events:this.buf.splice(0)});
    if(beacon&&navigator.sendBeacon){try{navigator.sendBeacon(API+"/log",new Blob([body],{type:"text/plain"}));return}catch(e){}}
    fetch(API+"/log",{method:"POST",headers:{"content-type":"text/plain"},body,keepalive:true}).catch(()=>{})}};
setInterval(()=>LOG.flush(),300000); // har 5 daqiqada (server yozuvlarini tejash)
window.addEventListener("pagehide",()=>{LOG.add("leave");LOG.flush(true)});
document.addEventListener("visibilitychange",()=>{if(document.hidden)LOG.flush(true)});
/* Jo'natish navbati: internet uzilsa ham saqlanadi va o'zi qayta yuboriladi */
const OUTK="outbox";
async function outboxAll(){return (await idb.get(OUTK))||[]}
async function outboxPut(job){const L=(await outboxAll()).filter(j=>j.key!==job.key);L.push(job);await idb.set(OUTK,L)}
async function outboxDel(key){await idb.set(OUTK,(await outboxAll()).filter(j=>j.key!==key))}
async function sendJob(job){const fd=new FormData();fd.append("code",job.code);fd.append("key",job.key);fd.append("caption",job.caption);if(job.auto)fd.append("auto","1");if(job.title!=null){fd.append("title",job.title||"—");fd.append("total",String(job.total||0));fd.append("max",String(job.max||0))}
  (job.videos||[]).forEach((v,i)=>fd.append("video",v,`speaking${i}.${/mp4/.test(v.type)?"mp4":"webm"}`));(job.pages||[]).forEach((p,i)=>fd.append("page",p,`page${i+1}.png`));
  const r=await fetch(API+"/send",{method:"POST",body:fd});const j=await r.json().catch(()=>({}));
  if(!r.ok||j.error){const e=new Error(j.error||("Server xatosi "+r.status));e.fatal=r.status>=400&&r.status<500;throw e}return j}
let FLUSHING=false;
async function outboxFlush(){if(FLUSHING||!API)return;FLUSHING=true;try{for(const job of await outboxAll()){try{await sendJob(job);await outboxDel(job.key);LOG.add("outbox_sent",{key:job.key})}catch(e){if(e.fatal){await outboxDel(job.key);LOG.add("send_fail",{msg:e.message})}}}}finally{FLUSHING=false}}
setInterval(outboxFlush,20000);window.addEventListener("online",outboxFlush);

/* rasmni katta qilib ochish */
document.addEventListener("click",e=>{const im=e.target.closest(".ex-imgs img,.ck-thumbs img");if(!im)return;
  const o=document.createElement("div");o.className="lightbox";o.innerHTML=`<img src="${im.src}" alt=""><span>✕</span>`;o.onclick=()=>o.remove();document.body.appendChild(o)});
/* ================= SAVOL KARTASI ================= */
function itemHTML(it){
  if(it.kind==="writing"){
    if(it.wtype==="T1") return `<div class="ex-card"><div class="ex-h">Task 1 · Email</div><p class="ex-s">${esc(it.sender)}</p><div class="ck-mail">${esc(it.email)}</div>
      ${it.t11?`<p><b>Task 1.1</b> ${esc(it.t11)}</p>`:""}${it.t12?`<p><b>Task 1.2</b> ${esc(it.t12)}</p>`:""}</div>`;
    return `<div class="ex-card"><div class="ex-h">Task 2 · Essay</div><p>${esc(it.essay)}</p></div>`;
  }
  const im=(it.images||[]).map(x=>`<img src="${esc(imgSrc(x))}" alt="">`).join("");
  if(it.part==="3") return `<div class="ex-card"><div class="ex-h">Part 3</div><p class="ex-big">${esc(it.q[0])}</p>${p3table(it)}</div>`;
  return `<div class="ex-card"><div class="ex-h">${PNAME[it.part]}</div>${im?`<div class="ex-imgs n${(it.images||[]).length}">${im}</div>`:""}<ol>${(it.q||[]).map(q=>`<li>${esc(q)}</li>`).join("")}</ol></div>`;
}
const p3table=it=>`<table class="p3t"><tr><th>✅ FOR</th><th>❌ AGAINST</th></tr>${[0,1,2].map(i=>`<tr><td>${esc((it.for||[])[i]||"")}</td><td>${esc((it.against||[])[i]||"")}</td></tr>`).join("")}</table>`;

/* ================= HISOBOT (feedback) ================= */
const crTable=(t,label)=>`<table class="rep-tb"><tr><th>Kategoriya</th><th>Ball</th><th>Xatolar va maksimal ball oliş uçun tavsiya</th></tr>`+
  (t.criteria||[]).map(c=>`<tr><td>${esc(c.name)}</td><td>${fmt(c.score)} / ${t.max||5}</td><td>${esc(c.comment)}</td></tr>`).join("")+
  `<tr class="ov"><td>BALL</td><td>${fmt(t.overall)} / ${t.max||5}</td><td>${esc(label)} böyiça rasmiy şkalada baho</td></tr></table>`;
const errList=e=>(!e||!e.length)?`<p>✅ Xato topilmadi.</p>`:`<ol class="rep-err">`+e.map(x=>`<li><span class="w">${esc(x.wrong)}</span> → <span class="c">${esc(x.correct)}</span><span class="x">${esc(x.explain)}</span>${x.repeat?`<span class="rp">🔁 Qayta qilyapsiz — bu xato ${x.repeat}-marta (${esc(x.rule||"")})</span>`:""}</li>`).join("")+`</ol>`;
const idealBlock=t=>t.ideal?`<div class="rep-l">⭐ Ideal javob (maksimal ball) ${t.ideal_verified?'<span class="vbadge">✓ qayta tekşirildi</span>':''}</div><div class="rep-better">${esc(t.ideal)}</div>
  ${(t.max_tips||[]).length?`<div class="rep-l">🎯 Maksimal ball oliş uçun nima qiliş kerak</div><ol class="rep-tips">${t.max_tips.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>`:""}`:"";
const TASKS={"1.1":"Döstga norasmiy xat · ~50 söz","1.2":"Rasmiy xat · 120–150 söz","2":"Essay · ~180 söz"};
const cmpLine=d=>{if(!d.prev)return"";const cur=totOf(d),max=mxOf(d);const a=cur/max,b=d.prev.tot/(d.prev.max||max);
  const ar=a-b>.02?"↑ ösdi":b-a>.02?"↓ tushdi":"→ özgarmadi";return `<div class="rep-cmp ${a-b>.02?"up":b-a>.02?"dn":""}">📈 Oldingi natija (${dt(d.prev.at)}): <b>${fmt(d.prev.tot)} / ${d.prev.max||max}</b> → hozir <b>${fmt(cur)} / ${max}</b> · ${ar}</div>`};
const banners=d=>(d.late?`<div class="rep-off">⏰ <b>Muddatdan keç topşirildi.</b></div>`:"")+((d.repeats||0)?`<div class="rep-rep">🔁 <b>${d.repeats} ta xatoni avval ham qilgansiz</b> — ular quyida belgilangan. Şularga alohida e'tibor bering!</div>`:"");
const ptsHTML=(x,sp)=>{const P=x.points||[];if(!P.length)return "";const ic={ok:"✅",partial:"⚠️",miss:"❌"};
  return `<div class="rep-pts" style="background:#fffaf0;border:1.5px solid #e8d9a8;border-radius:10px;padding:8px 12px;margin:8px 0;color:#3b2f00"><b style="color:#7a5c00">${sp?"Savollar":"Topshiriq punktlari"} — nimaga javob berdingiz, nimaga bermadingiz</b>`+
    P.map(p=>`<div style="margin:3px 0">${ic[p.status]||"⚠️"} <b style="color:${p.status==="ok"?"#1b7a3a":p.status==="miss"?"#c62828":"#b07a00"}">${esc(p.point)}</b>${p.status!=="ok"&&+p.penalty>0?` <span style="background:#c62828;color:#fff;border-radius:999px;padding:0 7px;font-size:12px">−${fmt(+p.penalty)} ball</span>`:""}${p.note?` — ${esc(p.note)}`:""}${p.status!=="ok"&&p.sample?`<div style="color:#2e7d32;margin-left:22px">💡 Shunday ${sp?"aytsangiz":"yozsangiz"} bo'lardi: <i>${esc(p.sample)}</i></div>`:""}</div>`).join("")+`</div>`};
const qBlock=d=>(d._items||[]).length?`<details class="rep-blk rep-q"><summary><b>📋 Berilgan savollar</b> <small>${d._items.length} ta</small></summary>${d._items.map(itemHTML).join("")}</details>`:"";
function reportHTML(d){
  const name=d.student_name||"Öquvçi";const mode=(MODES[d.mode]||"")+(d.title?" · "+d.title:"");
  if(d.kind==="speaking"){
    let h=`<div class="rep" id="rep"><div class="rep-h"><div class="rep-badge">${esc(initials(name))}</div><div><h2>${esc(name)}</h2>
     <div class="sub">Speaking · ${esc(mode)} · ${(d.parts||[]).map(p=>`Part ${esc(p.part)}: <b>${fmt(p.overall)}</b>/${p.max||5}`).join(" · ")} · Jami: <b>${fmt(totOf(d))} / ${mxOf(d)}</b>${s75Of(d)}</div></div></div>
     ${cmpLine(d)}${banners(d)}${d.summary_uz?`<div class="rep-sum">${esc(d.summary_uz)}</div>`:""}${qBlock(d)}`;
    (d.parts||[]).forEach(p=>{h+=`<div class="rep-blk"><div class="rep-t"><b>Part ${esc(p.part)}</b><span>${esc(p.question||"")}</span></div>
      ${(p.unanswered||[]).length?`<div class="rep-off">❌ <b>Javob bermadingiz${p.overall===0?" — 0 ball":""}:</b> ${p.unanswered.map(esc).join(" · ")}</div>`:""}
      <div class="rep-l">Aytgan gaplari (özgarişsiz)</div><div class="rep-txt">${txh(p.transcript)}</div>${ptsHTML(p,1)}
      <div class="rep-l">Xatolar va töğri varianti</div>${errList(p.errors)}${crTable(p,"Part "+p.part)}${idealBlock(p)}</div>`});
    return h+`</div>`;
  }
  const tasks=d.tasks||[];
  let h=`<div class="rep" id="rep"><div class="rep-h"><div class="rep-badge">${esc(initials(name))}</div><div><h2>${esc(name)}</h2>
   <div class="sub">Writing · ${esc(d.topic_uz||"")} · ${esc(mode)} · ${tasks.map(t=>`Task ${esc(t.task)}: <b>${fmt(t.overall)}</b>/${t.max||5}`).join(" · ")} · Jami: <b>${fmt(d.total)} / ${mxOf(d)}</b>${s75Of(d)}</div></div></div>${cmpLine(d)}${banners(d)}${qBlock(d)}`;
  tasks.forEach(t=>{h+=`<div class="rep-blk"><div class="rep-t"><b>Task ${esc(t.task)}</b><span>${esc(TASKS[t.task]||"")}</span><em>${esc(t.word_count)} söz</em></div>
    ${t.missing?`<div class="rep-off">❌ <b>Javob bermadingiz — Task ${esc(t.task)} yozilmagan, 0 ball.</b></div>`:""}${t.on_topic===false?`<div class="rep-off">⚠️ <b>Mavzuga mos emas — ${fmt(t.overall)} ball.</b> ${esc(t.topic_check||"")}</div>`:""}
    <div class="rep-l">Yozgan matni (özgarişsiz · <s class="xo">chizilgan</s> va ( ) dagi sözlar baholanmaydi)</div><div class="rep-txt">${txh(t.transcript)}</div>${ptsHTML(t,0)}
    <div class="rep-l">Xatolar va töğri varianti</div>${errList(t.errors)}${crTable(t,"Task "+t.task)}${idealBlock(t)}</div>`});
  return h+`</div>`;
}
/* ---- talaffuz oynasi ---- */
function pronHTML(d,clips){
  const P=d.pron||[];if(!P.length) return `<div class="pron"><div class="pron-h">🗣 Talaffuz</div><p>✅ Aniq xato talaffuz qilingan söz topilmadi.</p></div>`;
  return `<div class="pron" id="pron"><div class="pron-h">🗣 Talaffuz xatolari <small>${P.length} ta söz · eşiting, soliştiring va qaytadan ayting</small></div>
   <table class="pron-t"><tr><th>Söz</th><th class="pbh">Tinglash va maşq</th><th>Natija</th></tr>${P.map((p,i)=>`<tr data-i="${i}">
    <td><b>${esc(p.word)}</b><small>/${esc(p.ipa||"")}/</small>${p.heard?`<small class="hd">Siz: «${esc(p.heard)}»</small>`:""}<small class="tp">${esc(p.tip||"")}</small></td>
    <td class="pb"><button type="button" data-a="mine" ${clips&&clips[(p.clip||1)-1]?"":"disabled"} title="Sizning talaffuzingiz">▶<span>Siz</span></button>
     <button type="button" data-a="right" title="To'g'ri talaffuz">🔊<span>Töğri</span></button>
     <button type="button" data-a="rec" title="Yozib oling">🎤<span>Ayting</span></button><small class="pleft" data-l></small></td>
    <td><div class="pct" data-p>—</div></td></tr>`).join("")}</table></div>`;
}
function wirePron(box,d,clips){
  const P=d.pron||[];const urls=(clips||[]).map(c=>c&&c.blob?URL.createObjectURL(c.blob):null);d._pct=d._pct||{};
  box.querySelectorAll("#pron tr[data-i]").forEach(tr=>{const p=P[+tr.dataset.i];const pc=tr.querySelector("[data-p]");
    tr.querySelector('[data-a="mine"]').onclick=async e=>{const c=(clips||[])[(p.clip||1)-1];if(!c||!c.blob)return;const btn=e.currentTarget;
      try{const A=window._ac||(window._ac=new (window.AudioContext||window.webkitAudioContext)());if(A.state==="suspended")await A.resume();
        if(!c.buf){c.buf=await A.decodeAudioData(await c.blob.arrayBuffer())}
        const s=Math.max(0,(+p.start||0)-.3),en=Math.min(c.buf.duration,Math.max((+p.end||0),s+.6)+.35);
        if(window._src)try{window._src.stop()}catch(_){}const src=A.createBufferSource();src.buffer=c.buf;src.connect(A.destination);
        src.start(0,Math.min(s,Math.max(0,c.buf.duration-.5)),Math.max(.6,en-s));window._src=src;btn.classList.add("play");src.onended=()=>btn.classList.remove("play")}
      catch(err){const u=urls[(p.clip||1)-1];if(u){const a=new Audio(u);a.play().catch(()=>{})}}};
    tr.querySelector('[data-a="right"]').onclick=()=>sayWord(p.word);
    const rb=tr.querySelector('[data-a="rec"]');let rec=null;const lk="aok_pl:"+(d.key||"")+":"+p.word,lf=tr.querySelector("[data-l]");
    const showLeft=n=>{try{ls.set(lk,String(n))}catch(_){}lf.textContent=n>0?`🎯 ${n} ta uriniş qoldi`:"⛔ urinişlar tugadi";lf.style.color=n>1?"":n===1?"#b07a00":"#b3261e";if(n<=0){rb.disabled=true;rb.title="3 ta uriniş tugadi"}};
    {let n=3;try{const v=ls.get(lk);if(v!=null&&v!=="")n=+v}catch(_){}if(d.left&&d.left[p.word]!=null)n=d.left[p.word];showLeft(n);if(d._pct[p.word]!=null){pc.textContent=d._pct[p.word]+"%";pc.style.background=`hsl(${Math.round(d._pct[p.word]*1.2)},72%,${d._pct[p.word]>55?38:45}%)`;pc.style.color="#fff"}}
    rb.onclick=async()=>{if(rec&&rec.state==="recording"){rec.stop();return}if(rb.disabled)return;
      try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const mt=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
        rec=new MediaRecorder(st,mt?{mimeType:mt}:{});const ch=[];rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
        rec.onstop=async()=>{st.getTracks().forEach(t=>t.stop());rb.classList.remove("on");const bl=new Blob(ch,{type:rec.mimeType||"audio/webm"});
          pc.textContent="⏳";pc.style.background="";
          try{const r=await post("/pron",{code:ls.get("aok_code"),rk:d.key||"",word:p.word,audio:await b64(bl),mime:bl.type});if(r.left!=null)showLeft(r.left);
            LOG.add("pron_try",{word:p.word,score:r.score});pc.textContent=r.score+"%";pc.style.background=`hsl(${Math.round(r.score*1.2)},72%,${r.score>55?38:45}%)`;pc.title=r.tip||"";pc.style.color="#fff";d._pct[p.word]=r.score;
            let t=tr.querySelector(".ptip");if(!t){t=document.createElement("small");t.className="ptip";pc.after(t)}t.textContent=(r.heard?`«${r.heard}» · `:"")+(r.tip||"")}
          catch(err){if(err.status===403){showLeft(0);if(err.data&&err.data.best!=null)d._pct[p.word]=err.data.best;pc.textContent=d._pct[p.word]!=null?d._pct[p.word]+"%":"⛔"}else{pc.textContent="⚠";pc.title=err.message}}};
        rec.start();rb.classList.add("on");setTimeout(()=>{if(rec.state==="recording")rec.stop()},3000)}catch(e){alert("Mikrofonga ruxsat bering")}};
  });
}
/* ---- A4 sahifalar: o'qituvchi uslubidagi feedback — ko'pi bilan 2 sahifa ----
   Har bir Task/Part: sarlavha tasmasi → o'quvchi matni (o'zgarishsiz) → tuzatishlar izohi → topshiriq punktlari → xatolar → ballar jadvali */
const B4CSS=`<style>.b4{font:14px/1.45 Arial,Helvetica,sans-serif;color:#13213c}.b4 .zbi{display:flow-root}
.b4 .zhd{display:flex;align-items:center;gap:10px;border-bottom:4px solid #1F3864;padding-bottom:9px;margin-bottom:6px}
.b4 .zic{background:#1F3864;color:#fff;border-radius:9px;font-size:20px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;flex:none}
.b4 .znm{font-size:25px;font-weight:800;color:#1F3864;flex:1;line-height:1.1}.b4 .znm small{display:block;font-size:12px;font-weight:400;color:#5b6b86;margin-top:2px}
.b4 .zchs{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;max-width:62%}.b4 .zch{border:1.5px solid #c9d3e3;border-radius:999px;padding:3px 10px;font-size:13px;color:#1F3864;background:#f4f7fc;white-space:nowrap}.b4 .zch.zd{background:#1F3864;color:#fff;border-color:#1F3864}
.b4 .ztb{background:#eaf0f8;border-radius:8px;padding:6px 12px;margin:8px 0 6px;display:flex;align-items:baseline;gap:10px}.b4 .ztb b{font-size:19px;color:#1F3864;white-space:nowrap}.b4 .ztb span{color:#5b6b86;font-size:13px;flex:1}
.b4 .ztb i{font-style:normal;border:1.5px solid #c9d3e3;border-radius:999px;padding:1px 9px;font-size:12px;background:#fff;color:#1F3864;white-space:nowrap}
.b4 .ztx{background:#f7f8fa;border:1px solid #e1e5ec;border-left:4px solid #9aa6b8;padding:7px 12px;font:15px/1.5 "Times New Roman",Times,Georgia,serif;white-space:pre-wrap;margin-bottom:6px}.b4 .ztx.zsp{font:14px/1.5 Arial,Helvetica,sans-serif}.b4 .ztx s{color:#c62828}
.b4 .znt{background:#fff6dc;border-left:4px solid #e0a800;padding:5px 10px;font-size:12.5px;margin-bottom:6px}
.b4 .zpb{background:#fffaf0;border:1.5px solid #e8d9a8;border-radius:10px;padding:7px 12px;margin-bottom:7px;font-size:13px}.b4 .zpb h4{margin:0 0 3px;color:#7a5c00;font-size:13.5px}.b4 .zpr{margin:2px 0}
.b4 .zpk{color:#1b7a3a;font-weight:700}.b4 .zpp{color:#b07a00;font-weight:700}.b4 .zpm{color:#c62828;font-weight:700}.b4 .zbd{background:#c62828;color:#fff;border-radius:999px;padding:0 7px;font-size:11px;font-weight:700;white-space:nowrap}
.b4 .zsm{color:#2e7d32;margin:1px 0 2px 24px}.b4 .zpf{color:#7a5c00;margin-top:3px}
.b4 ol{margin:2px 0 7px 22px;padding:0}.b4 li{margin:0 0 3px}.b4 .zw{color:#c62828;font-weight:700;font-size:14px}.b4 .zc{color:#1b7a3a;font-weight:700;font-size:14px}.b4 .zex{display:block;color:#5b6b86;font-size:12px}
.b4 table{width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:6px}.b4 th{background:#1F3864;color:#fff;text-align:left;padding:4px 8px}.b4 td{border:1px solid #d5ddeb;padding:4px 8px;vertical-align:top}.b4 td:first-child{font-weight:700;white-space:nowrap}
.b4 td.zs{text-align:center;color:#2f6f9f;font-weight:700;white-space:nowrap}.b4 tr.zov td{background:#e3ebf6;font-weight:700;font-size:14.5px;border-top:3px solid #1F3864}.b4 .zpt td{font-weight:400}</style>`;
const b4css=k=>k===1?B4CSS:B4CSS.replace(/(\d+(?:\.\d+)?)px/g,(m,n)=>(+n*k).toFixed(2)+"px");
const cl=(t,n)=>{t=String(t||"").replace(/\s+/g," ").trim();return t.length>n?t.slice(0,n-1).replace(/\s\S*$/,"")+"…":t};
const B4SUB={w:{"1.1":"Döstga norasmiy xat · ~50 söz","1.2":"Rasmiy xat · 120–150 söz","2":"Esse · 180+ söz"},s:{"1.1":"Qisqa savollar · 3 ta","1.2":"Rasmlarni taqqoslash · 3 ta savol","2":"Monolog · 3 ta savol","3":"Munozara · for / against"}};
function b4Head(d){const sp=d.kind==="speaking";const its=sp?(d.parts||[]):(d.tasks||[]);const k=x=>String(sp?x.part:x.task).replace(/(part|task)\s*/i,"");
  return `<div class="zhd"><div class="zic">${sp?"🎤":"✍️"}</div><div class="znm">${esc(d.student_name||"")}<small>${sp?"Speaking":"Writing"} · ${esc(d.title||MODES[d.mode]||"")} · ${dt(d.at||Date.now())}</small></div><div class="zchs">`+
    its.map(x=>`<span class="zch">${esc(k(x))}: <b>${x.missing?0:fmt(x.overall)}/${x.max||5}</b></span>`).join("")+
    `<span class="zch zd">Jami <b>${fmt(totOf(d))}/${mxOf(d)}</b></span>${d.s75!=null?`<span class="zch zd">CEFR <b>${d.s75}/75</b> · ${esc(d.level||"")}</span>`:""}</div></div>`}
function b4Blocks(d,o){const sp=d.kind==="speaking";const its=sp?(d.parts||[]):(d.tasks||[]);const B=[];
  its.forEach((x,ti)=>{const k=String(sp?x.part:x.task).replace(/(part|task)\s*/i,""),lab=(sp?"Part ":"Task ")+k,M=x.max||5,sub=B4SUB[sp?"s":"w"][k]||"";
    B.push({t:ti,band:1,h:`<div class="ztb"><b>${lab}</b><span>${esc(sub)}</span>${!sp&&x.word_count?`<i>${x.word_count} söz</i>`:""}</div>`,cont:`<div class="ztb"><b>${lab}</b><span>(davomi) — xatolar va baholaş</span></div>`});
    if(x.missing){B.push({t:ti,h:`<div class="znt">❌ ${sp?"Javob berilmagan":"Yozilmagan"} — 0 ball. Bu ${sp?"qism":"Task"} ham bajarilişi şart.</div>`});return}
    if(x.transcript)B.push({t:ti,h:`<div class="ztx${sp?" zsp":""}">${txh(x.transcript)}</div>`});
    const notes=[];if(x.self_note)notes.push("✎ Öquvçi tuzatişlari: "+esc(x.self_note));if(x.on_topic===false&&x.topic_check)notes.push("⚠️ "+esc(x.topic_check));
    if((x.unanswered||[]).length&&!(x.points||[]).length)notes.push("⚠️ Javob berilmagan: "+esc(x.unanswered.join("; ")));
    if(notes.length)B.push({t:ti,h:`<div class="znt">${notes.join("<br>")}</div>`});
    const P=x.points||[];if(P.length){const tr=(x.criteria||[]).find(c=>c.name==="Task Response");const bad=P.filter(p=>p.status!=="ok");
      B.push({t:ti,h:`<div class="zpb"><h4>${sp?"Savollar — nimaga javob berdingiz, nimaga bermadingiz":"Topshiriq punktlari — nimaga javob berdingiz, nimaga bermadingiz"}</h4>`+P.map(p=>{const st=p.status==="ok"?["✅","zpk"]:p.status==="partial"?["⚠️","zpp"]:["❌","zpm"];
        return `<div class="zpr">${st[0]} <span class="${st[1]}">${esc(p.point)}</span>${p.status!=="ok"&&+p.penalty>0?` <span class="zbd">−${fmt(+p.penalty)} ball</span>`:""}${p.note?` — ${esc(cl(p.note,o.n))}`:""}</div>`+
          (p.status!=="ok"&&p.sample?`<div class="zsm">💡 Shunday ${sp?"aytsangiz":"yozsangiz"} bo'lardi: <i>${esc(p.sample)}</i></div>`:"")}).join("")+
        (bad.length&&tr&&tr.score<M?`<div class="zpf">Javob berilmagan punktlar sababli <b>Task Response</b> balingiz <b>${M} dan ${fmt(tr.score)} ga</b> tushdi.</div>`:"")+`</div>`})}
    const E=(x.errors||[]);if(E.length)B.push({t:ti,h:`<ol>${E.slice(0,o.e).map(e=>`<li><span class="zw">${esc(cl(e.wrong,90))}</span> → <span class="zc">${esc(cl(e.correct,100))}</span>${e.explain?`<span class="zex">${esc(cl(e.explain,o.n))}</span>`:""}</li>`).join("")}</ol>${E.length>o.e?`<div class="zex" style="margin:-4px 0 6px 22px">… yana ${E.length-o.e} ta xato — saytdagi töliq tahlilda</div>`:""}`});
    B.push({t:ti,h:`<table><tr><th>Kategoriya</th><th style="text-align:center">Ball</th><th>Xatolar va yuqori ball uçun tavsiya</th></tr>`+(x.criteria||[]).map(c=>`<tr><td>${esc(c.name)}</td><td class="zs">${fmt(c.score)} / ${M}</td><td>${esc(cl(c.comment,o.c))}</td></tr>`).join("")+
      `<tr class="zov"><td>OVERALL</td><td class="zs">${fmt(x.overall)} / ${M}</td><td>${lab} bo'yicha umumiy baho</td></tr></table>`});
  });
  if(sp&&(d.pron||[]).length){const P=d.pron,pc=d._pct||{};B.push({t:99,band:1,h:`<div class="ztb"><b>Talaffuz</b><span>${P.length} ta söz — saytda yozib maşq qiling</span></div>`});
    B.push({t:99,h:`<table class="zpt"><tr><th>Söz</th><th>Töğri</th><th>Siz aytdingiz</th><th>Maslahat</th><th style="text-align:center">Maşq</th></tr>`+P.slice(0,o.p).map(p=>`<tr><td>${esc(p.word)}</td><td>${esc(p.ipa||"")}</td><td>${esc(cl(p.heard||"",24))}</td><td>${esc(cl(p.tip||"",70))}</td><td class="zs">${pc[p.word]!=null?pc[p.word]+"%":"—"}</td></tr>`).join("")+`</table>`})}
  if(d.repeats)B.push({t:100,h:`<div class="znt">🔁 Takroriy xatolar: <b>${d.repeats}</b> ta — oldingi işlardagi xatolar yana uçradi.</div>`});
  return B}
const B4L=[{k:1,e:99,n:200,c:260,p:15},{k:.94,e:10,n:150,c:200,p:12},{k:.88,e:8,n:120,c:160,p:10},{k:.82,e:6,n:100,c:130,p:8},{k:.76,e:5,n:80,c:110,p:6},{k:.7,e:4,n:70,c:90,p:5}];
function b4Paginate(d,o){const css=b4css(o.k),head=b4Head(d),B=b4Blocks(d,o);
  const el=document.createElement("div");el.className="a4";el.innerHTML=css+`<div class="b4">${head}<div class="zbk">${B.map(b=>`<div class="zbi">${b.h}</div>`).join("")}${B.filter(b=>b.cont).map(b=>`<div class="zbi zbc">${b.cont}</div>`).join("")}</div></div>`;document.body.appendChild(el);
  const top=el.getBoundingClientRect().top,bk=el.querySelector(".zbk"),hh=bk.getBoundingClientRect().top-top;const bis=[...el.querySelectorAll(".zbi:not(.zbc)")],cH=(el.querySelector(".zbc")||{getBoundingClientRect:()=>({height:0})}).getBoundingClientRect().height;
  B.forEach((b,i)=>b.ht=bis[i].getBoundingClientRect().height);el.remove();
  const cap=1123-34-8-hh;const pages=[[]];let used=0;
  B.forEach((b,i)=>{const need=b.band&&B[i+1]&&B[i+1].t===b.t?b.ht+Math.min(B[i+1].ht,160):b.ht;
    if(used+need>cap&&pages[pages.length-1].length){pages.push([]);used=0;const bb=B.find(x=>x.band&&x.t===b.t);if(!b.band&&bb&&bb.cont){pages[pages.length-1].push(bb.cont);used+=cH}}
    pages[pages.length-1].push(b.h);used+=b.ht});
  return pages.map(pg=>css+`<div class="b4">${head}${pg.map(h=>`<div class="zbi">${h}</div>`).join("")}</div>`)}
// Exam: "Sizga berilgan savollar" — feedbackdan alohida, rasmlari bilan, faqat 1 sahifa
const QPCSS=`<style>.zq h2{font-size:21px;color:#1F3864;margin:4px 0 8px}.zq .zqc{border:1.5px solid #d5ddeb;border-left:6px solid #1F3864;border-radius:10px;padding:8px 12px;margin:0 0 9px}
.zq .zqh{font-weight:800;color:#1F3864;font-size:16px;margin-bottom:4px}.zq .zqh span{font-weight:400;color:#5b6b86;font-size:13px}.zq .zqm{background:#f4f6fb;border-radius:7px;padding:6px 10px;white-space:pre-wrap;font-size:13.5px;margin:4px 0}
.zq .zqi{display:flex;gap:8px;margin:5px 0}.zq .zqi img{flex:1;min-width:0;height:var(--ih);object-fit:cover;border-radius:7px;border:1px solid #d5ddeb}.zq ol{margin:3px 0 0 22px;padding:0;font-size:14.5px}.zq li{margin:1px 0}
.zq .zqt{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:4px}.zq .zqt th{background:#1F3864;color:#fff;padding:4px 8px;text-align:left}.zq .zqt td{border:1px solid #d5ddeb;padding:4px 8px}.zq p{margin:3px 0}</style>`;
function qPage(d,ih,k,cut){const its=d._items||[];const T=t=>esc(cut?cl(t,cut):t);
  const card=it=>{const wim=(it.images||[]).length?`<div class="zqi">${it.images.map(x=>`<img src="${esc(imgSrc(x))}" alt="">`).join("")}</div>`:"";
    if(it.kind==="writing"){if(it.wtype==="T1")return `<div class="zqc"><div class="zqh">Task 1 <span>· Task 1.1 va 1.2 uçun email</span></div>${wim}${it.sender?`<p><i>${T(it.sender)}</i></p>`:""}<div class="zqm">${T(it.email||"")}</div>${it.t11?`<p><b>Task 1.1:</b> ${T(it.t11)}</p>`:""}${it.t12?`<p><b>Task 1.2:</b> ${T(it.t12)}</p>`:""}</div>`;
      return `<div class="zqc"><div class="zqh">Task 2 <span>· Esse</span></div>${wim}<div class="zqm">${T(it.essay||"")}</div></div>`}
    const im=(it.images||[]).map(x=>`<img src="${esc(imgSrc(x))}" alt="">`).join("");
    if(it.part==="3")return `<div class="zqc"><div class="zqh">Part 3 <span>· Munozara</span></div><p><b>${T((it.q||[])[0]||"")}</b></p><table class="zqt"><tr><th>✅ FOR</th><th>❌ AGAINST</th></tr>${[0,1,2].map(i=>`<tr><td>${T((it.for||[])[i]||"")}</td><td>${T((it.against||[])[i]||"")}</td></tr>`).join("")}</table></div>`;
    return `<div class="zqc"><div class="zqh">${esc(PNAME[it.part]||("Part "+it.part))}</div>${im?`<div class="zqi">${im}</div>`:""}<ol${it.part==="1.2"?' start="4"':""}>${(it.q||[]).map(q=>`<li>${T(q)}</li>`).join("")}</ol></div>`};
  const css=b4css(k)+(k===1?QPCSS:QPCSS.replace(/(\d+(?:\.\d+)?)px/g,(m,n)=>(+n*k).toFixed(2)+"px"));
  return css+`<div class="b4 zq" style="--ih:${ih}px">${b4Head(d)}<h2>📋 Sizga berilgan savollar</h2>${its.map(card).join("")}</div>`}
function a4H(html){const el=document.createElement("div");el.className="a4";el.innerHTML=html;document.body.appendChild(el);const h=el.scrollHeight;el.remove();return h}
async function a4Pages(box,d){
  let pages=null;for(const o of B4L){pages=b4Paginate(d,o);if(pages.length<=2)break}
  let qp=null;if(d.mode==="exam"&&(d._items||[]).length){ // savollar sahifasi — 1 sahifaga sig'guncha kichraytiriladi
    for(const [ih,k,cut] of [[230,1,0],[190,1,0],[160,.94,0],[130,.88,0],[105,.82,0],[85,.76,0],[70,.7,420],[60,.64,260]]){qp=qPage(d,ih,k,cut);if(a4H(qp)<=1123-34-6)break}}
  const all=qp?[qp,...pages]:pages;const out=[];for(let i=0;i<all.length;i++)out.push(...await a4Render(all[i],1,d,i+1,all.length));return out;
}
async function a4Render(html,maxP,d,start,total){
  const W=794,H=1123,S=1.6;const holder=document.createElement("div");holder.className="a4";holder.innerHTML=html;document.body.appendChild(holder);
  if(window.AOK_I18N&&AOK_I18N.lang!=="uz")await new Promise(r=>setTimeout(r,250)); // tarjima qo'llanishini kutish
  try{const cv=await html2canvas(holder,{scale:S,backgroundColor:"#ffffff",width:W,windowWidth:W,useCORS:true});
    const pw=cv.width,ph=Math.round(H*S),foot=Math.round(34*S),usable=ph-foot;const ctx=cv.getContext("2d");
    const white=y=>{const row=ctx.getImageData(0,y,pw,1).data;for(let i=0;i<row.length;i+=16){if(row[i]<245||row[i+1]<245||row[i+2]<245)return false}return true};
    const cuts=[0];let y=0;while(y+usable<cv.height&&cuts.length<maxP){let c=y+usable;for(let k=0;k<Math.round(200*S);k+=2){if(white(y+usable-k)){c=y+usable-k;break}}cuts.push(c);y=c}
    cuts.push(Math.min(cv.height,y+usable));const out=[];
    for(let i=0;i<cuts.length-1;i++){const pg=document.createElement("canvas");pg.width=pw;pg.height=ph;const g=pg.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,pw,ph);
      g.drawImage(cv,0,cuts[i],pw,cuts[i+1]-cuts[i],0,0,pw,cuts[i+1]-cuts[i]);
      g.fillStyle="#5b6b86";g.font=`${Math.round(12*S)}px sans-serif`;g.textAlign="center";g.fillText(`AOK English · ${d.student_name||""} · ${start+i}/${total}`,pw/2,ph-Math.round(14*S));
      out.push(await new Promise(r=>pg.toBlob(r,"image/png")))}
    return out}finally{holder.remove()}}
function tgCaption(d){
  const e=s=>esc(s).replace(/&quot;/g,'"');const L=[];
  if(d.kind==="speaking"){L.push(`🎤 <b>Speaking</b> · ${e(d.title||MODES[d.mode]||"")}`);L.push(`👤 ${e(d.student_name)}`);
    L.push(`⭐ Jami: <b>${fmt(totOf(d))} / ${mxOf(d)}</b>${d.s75!=null?` · <b>${d.s75}</b>/75 (${e(d.level||"")})`:""}${d.prev?` (oldingi: ${fmt(d.prev.tot)}/${d.prev.max||5}${totOf(d)/mxOf(d)>d.prev.tot/(d.prev.max||5)?" ↑":totOf(d)/mxOf(d)<d.prev.tot/(d.prev.max||5)?" ↓":" →"})`:""}`);
    (d.parts||[]).forEach(p=>L.push(`• Part ${e(String(p.part).replace(/part\s*/i,""))} — <b>${fmt(p.overall)}</b> / ${p.max||5}`));
    const pc=Object.entries(d._pct||{});if(pc.length)L.push(`🗣 Talaffuz mashqi: ${pc.map(([w,s])=>`${e(w)} ${s}%`).join(" · ")}`);else if((d.pron||[]).length)L.push(`🗣 Talaffuz xatolari: ${d.pron.length} ta söz`);
    if(d.away&&d.away.n)L.push(`🚪 Imtihondan ${d.away.n} marta chiqib ketgan (${Math.round(d.away.s)} s)`)}
  else{L.push(`✍️ <b>Writing</b> · ${e(d.title||MODES[d.mode]||"")}`);L.push(`👤 ${e(d.student_name)}`);
    L.push(`⭐ Jami: <b>${fmt(d.total)} / ${d.max}</b>${d.s75!=null?` · <b>${d.s75}</b>/75 (${e(d.level||"")})`:""}${d.prev?` (oldingi: ${fmt(d.prev.tot)}/${d.prev.max}${d.total/d.max>d.prev.tot/d.prev.max?" ↑":d.total/d.max<d.prev.tot/d.prev.max?" ↓":" →"})`:""}`);
    (d.tasks||[]).forEach(t=>L.push(`• Task ${e(String(t.task).replace(/task\s*/i,""))} — ${t.missing?"❌ yozilmagan (0)":`<b>${fmt(t.overall)}</b> / ${t.max||5}`}`))}
  if(d.repeats)L.push(`🔁 Takroriy xatolar: ${d.repeats} ta`);if(d.late)L.push("⏰ Muddatdan keç topşirildi");
  return L.join("\n");
}
async function sendTG(box,d,btn,auto){
  if(d._sent){msg("✅ Bu natija allaqachon guruhga yuborilgan — qayta taşlanmaydi.");return}
  btn.disabled=true;btn.textContent=auto?"⏳ Guruhga avtomatik yuborilmoqda…":"⏳ Tayyorlanmoqda…";
  let job=null;
  try{const pages=await a4Pages(box,d);
    job={key:d.key,title:d.title||"",total:totOf(d),max:mxOf(d),code:ls.get("aok_code"),caption:tgCaption(d)+(d.kind==="speaking"&&!VSEG.length?"\n🎥 Video yozilmagan (kamera öçiq yoki sahifa qayta oçilgan)":""),pages,videos:d.kind==="speaking"?VSEG.slice():[],auto:!!auto,at:Date.now()};
    await outboxPut(job);VSEG=[];               // navbatga yozildi — sahifa yopilsa ham yo'qolmaydi
    btn.textContent="⏳ Yuborilmoqda…";
    let ok=false,last="";
    for(let i=0;i<6&&!ok;i++){try{const r=await sendJob(job);ok=true;if(r.dup)LOG.add("send_dup")}catch(e){last=e.message;if(e.fatal)break;btn.textContent=`⏳ Internet sekin — qayta urinilmoqda (${i+2}/6)…`;await sleep(5000*(i+1))}}
    if(!ok) throw new Error(last||"yuborilmadi");
    await outboxDel(job.key);d._sent=true;LOG.add("sent_ok",{auto:auto?1:0,videos:job.videos.length,pages:pages.length});
    const hadVideo=job.videos.length;msg(hadVideo?"✅ Video va feedback guruhdagi topic'ingizga yuborildi.":"✅ Feedback guruhdagi topic'ingizga yuborildi.");
    if(d.kind==="speaking"&&(d.pron||[]).length){btn.disabled=false;btn.textContent="📤 Talaffuz natijasini jönatiş";btn.onclick=e=>sendPron(d,e.currentTarget)}
    else btn.textContent="✅ Telegram'ga yuborildi";
    const h=box.querySelector(".send-hint");if(h)h.textContent=d.kind==="speaking"&&(d.pron||[]).length?"✅ Video va feedback topic'ingizga tuşdi. Endi talaffuz maşqini bajaring (🎤 Ayting) va «📤 Talaffuz natijasini jönatiş»ni bosing. Maşq qilmasangiz, bot 30 daqiqadan keyin «talaffuz maşqini qilmadingiz» deb yozadi.":"✅ Feedback topic'ingizga tuşdi."}
  catch(e){LOG.add("send_fail",{msg:e.message});
    if(job){btn.disabled=true;btn.textContent="⏳ Navbatda — internet tiklanişi bilan özi yuboriladi";msg("⚠️ Hozir yuborilmadi ("+e.message+"). Natija saqlangan — internet tiklanişi bilan özi yuboriladi, sahifani yopsangiz ham keyingi kirişda yuboriladi.",true);d._sent=true}
    else{btn.disabled=false;btn.textContent="📤 Jo'nat";msg("❌ "+e.message,true)}}
}
async function sendPron(d,btn){
  const pc=Object.entries(d._pct||{});const allOut=(d.pron||[]).length&&(d.pron||[]).every(p=>{try{return d.left&&d.left[p.word]===0||ls.get("aok_pl:"+(d.key||"")+":"+p.word)==="0"}catch(_){return false}});
  if(!pc.length&&!allOut) return msg("Avval kamida bitta sözni 🎤 Ayting tugmasi bilan maşq qiling.",true);
  const sig=JSON.stringify(pc);if(d._pronSig===sig){msg("✅ Bu talaffuz natijasi allaqachon yuborilgan. Yana maşq qilsangiz, yangi natijani yuborişingiz mumkin.");return}
  btn.disabled=true;const e=s=>esc(s).replace(/&quot;/g,'"');
  const cap=`🗣 <b>Talaffuz mashqi</b> — ${e(d.student_name)}\n`+(pc.length?pc.map(([w,v])=>`${v>=80?"🟢":v>=55?"🟡":"🔴"} ${e(w)} — <b>${v}%</b>`).join("\n")+`\n\nÖrtaça: <b>${Math.round(pc.reduce((a,[,v])=>a+v,0)/pc.length)}%</b> · ${pc.length}/${(d.pron||[]).length} söz maşq qilindi`:`${(d.pron||[]).map(p=>e(p.word)).join(", ")} — urinişlar tugadi (natija olinmadi)`);
  try{const fd=new FormData();fd.append("code",ls.get("aok_code"));fd.append("key",d.key);fd.append("extra","pron");fd.append("caption",cap);fd.append("n",pc.length);fd.append("avg",pc.length?Math.round(pc.reduce((a,[,v])=>a+v,0)/pc.length):0);
    const r=await fetch(API+"/send",{method:"POST",body:fd});const j=await r.json().catch(()=>({}));if(!r.ok||j.error) throw new Error(j.error||("Server xatosi "+r.status));
    d._pronSig=sig;try{ls.set("aok_pd:"+d.key,"1")}catch(_){}msg("✅ Talaffuz natijalari topic'ingizga yuborildi.");btn.textContent="✅ Talaffuz yuborildi · yana maşq qilsangiz qayta bosing";btn.disabled=false}
  catch(err){btn.disabled=false;if(allOut){try{ls.set("aok_pd:"+d.key,"1")}catch(_){}d._pronSig=sig;msg("✅ Maşq yakunlandi — endi vazifani boşlaşingiz mumkin.");return}msg("❌ "+err.message,true)}
}
async function saveA4(box,d,btn){btn.disabled=true;try{const pages=await a4Pages(box,d);pages.forEach((p,i)=>{const a=document.createElement("a");a.download=`${(d.student_name||"oquvchi").replace(/\s+/g,"_")}_${d.kind}_${i+1}.png`;a.href=URL.createObjectURL(p);a.click()})}catch(e){alert("Saqlanmadi: "+e.message)}btn.disabled=false}
function showReport(box,d,clips,acts){
  const send=d.can_send&&PAGE!=="teacher"?`<button class="ck-go" data-act="send">📤 Jo'nat${d.kind==="speaking"&&VSEG.length?" (video + feedback)":""}</button>`:"";
  const autoSend=!!(send&&(d.mode==="hw"||d.mode==="exam"||d.cand));
  box.innerHTML=`<div class="rep-wrap">${(d.kind==="speaking"?pronHTML(d,clips):"")+reportHTML(d)}</div><div class="rep-acts">${send}${acts||""}<button class="pri" data-act="a4">📄 A4 sahifalarni saqlaş</button></div>
    ${send?`<p class="hint send-hint">${d.cand?"⏳ Natijangiz öqituvçingizga avtomatik yuborilmoqda…":autoSend?"⏳ Vazifa/Exam natijasi guruhdagi topic'ingizga avtomatik yuborilmoqda…":`📤 Jönat — feedback A4 sahifalarda guruhdagi topic'ingizga tushadi. Avval talaffuz maşqini bajarsangiz, foizlar ham qöşiladi.`}</p>`:""}`;
  box.hidden=false;box.scrollIntoView({behavior:"smooth"});
  if(d.kind==="speaking") wirePron(box,d,clips);
  box.querySelector('[data-act="a4"]').onclick=e=>saveA4(box,d,e.currentTarget);
  const sb=box.querySelector('[data-act="send"]');if(sb){sb.onclick=e=>sendTG(box,d,e.currentTarget);if(autoSend&&!d._sent)setTimeout(()=>sendTG(box,d,sb,true),600)}
}

/* ================= O'QUVCHI: kirish + oynalar ================= */
let HOME=null,ME=null;
async function studentLogin(btn){
  msg("");const code=$("#ck_code").value.trim();if(!code) return msg("PIN kodni kiriting.",true);
  loading(true,btn,"Kirilmoqda…");
  try{HOME=await post("/home",{code,kind:PAGE});ls.set("aok_code",code);ME=HOME.me;try{if(ME&&ME.name)localStorage.setItem("aok_name",ME.name)}catch(e){};renderHome();step(2);checkResume();wResume();LOG.add("login",{page:PAGE});outboxFlush()}catch(e){msg("❌ "+e.message,true)}
  loading(false,btn);
}
const left=t=>{const s=Math.max(0,t-Date.now())/1000;const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} kun ${h} soat`:h?`${h} soat ${m} daqiqa`:`${m} daqiqa`};
function renderHome(){
  const H=HOME;const parts=PAGE==="writing"?["T1","T2"]:["1.1","1.2","2","3"];
  try{lvMeter(HOME&&HOME.lvh)}catch(e){}
  const mb=$("#meBox");if(mb){mb.hidden=!ME;if(ME)mb.innerHTML=`👋 <b>${esc(ME.name)}</b>${ME.group?` · ${esc(ME.group)}`:""}${ME.linked?"":` <small>(Telegram topic hali ulanmagan)</small>`}`}
  const nm=$("#ck_name");if(nm)nm.closest("label").hidden=!!ME;
  const hw=H.homework;
  $("#pHw").innerHTML=hw?`<div class="hw-t">${esc(hw.title)} <small>${dt(hw.at)}</small></div>
     ${hw.due?`<div class="hw-due ${hw.due<Date.now()?"late":""}">⏰ Muddat: <b>${dt(hw.due)}</b> · ${hw.due<Date.now()?"muddat ötgan — baribir topşiring":left(hw.due)+" qoldi"}</div>`:""}
     ${hw.done?(hw.done.q?`<div class="hw-done">✅ Siz bu vazifani topşirgansiz (${dt(hw.done.at)}) · ⏳ keçasi tekşiriladi, natija Telegram topic'ingizga tushadi.</div>`:`<div class="hw-done">✅ Siz bu vazifani topşirgansiz (${dt(hw.done.at)}) · ${fmt(hw.done.tot)} / ${hw.done.max}. Qayta topşirişingiz mumkin.</div>`):""}
     ${hw.items.map(itemHTML).join("")}<button type="button" class="ck-go" data-start="hw">▶ Vazifani boshlash</button>`:`<div class="ck-msg">Hozirça uyga vazifa berilmagan.</div>`;
  $("#pBaza").innerHTML=`<p class="hint">Bir yoki bir neçta bölimni tanlang — savollar bazadan tasodifiy olinadi va ketma-ket beriladi.</p>
    <div class="sec-pick">${parts.map(p=>`<label><input type="checkbox" value="${p}" ${H.counts[p]?"":"disabled"}><span>${PNAME[p]}<small>${H.counts[p]||0} ta savol</small></span></label>`).join("")}</div>
    <label class="tp-l">Mavzu<select id="bTopic"><option value="">Barça mavzular</option>${Object.keys(H.topics).sort().map(t=>`<option>${esc(t)}</option>`).join("")}</select></label>
    <button type="button" class="ck-go" data-start="baza">▶ Boshlash</button>`;
  $("#pExam").innerHTML=H.exams.length?`<p class="hint">Imtihonni tanlang — savollar öqituvçi tanlagan töplamdan har kimga alohida tasodifiy tuziladi. ⚠️ Imtihon vaqti boşqa joyga çiqib ketsangiz ham töxtamaydi.</p>
    ${H.exams.map((e,i)=>`<label class="ck-asg"><input type="radio" name="exam" value="${esc(e.id)}" ${i?"":"checked"}><div><b>${esc(e.name)}</b><small>${e.due?"⏰ "+dt(e.due)+" gacha":dt(e.at)}</small></div></label>`).join("")}
    <button type="button" class="ck-go" data-start="exam">▶ Imtihonni boshlash</button>`:`<div class="ck-msg">Hozirça faol imtihon yöq.</div>`;
  const mt=$('.tabs button[data-t="me"]');if(mt)mt.hidden=!ME;
  {const C=ME&&ME.cand;const tb=t=>$(`.tabs button[data-t="${t}"]`);["hw","baza","exam"].forEach(t=>{const b=tb(t);if(b)b.hidden=!!C&&(t==="hw"||(t==="baza"&&!C.baza)||(t==="exam"&&!C.exam))});
   if(C){if(mb)mb.innerHTML=`👤 <b>${esc(ME.name)}</b> · Talabgor · ⏳ ${dt(C.until)} gacha · ${PAGE==="writing"?"✍️":"🎤"} ${C.left} ta tekşiruv qoldi`;
     const cur=$(".tabs button.on");if(!cur||cur.hidden){const f=["exam","baza"].map(tb).find(b=>b&&!b.hidden);if(f)tab(f.dataset.t)}}}
  {let pd=null;try{pd=H.pron&&ls.get("aok_pd:"+H.pron.key)}catch(_){}if(pd)H.pron=null;} // shu qurilmada allaqachon yuborilgan — darvoza ochiq
  if(H.pron){ // talaffuz darvozasi: avval o'tgan Speaking'dagi talaffuz mashqi
    const d=H.pron;d._pct=d._pct||{};const gate=`<div class="pgate"><div class="ck-msg" style="font-weight:700">🗣 Avval ötgan Speakinğdagi («${esc(d.title||"")}») talaffuz maşqini bajaring — şundan keyin yangi vazifani boşlay olasiz.</div>${pronHTML(d,null)}<button type="button" class="ck-go" id="pgSend">📤 Talaffuz natijasini yuboriş</button></div>`;
    for(const id of ["#pHw","#pBaza"]){const el=$(id);el.innerHTML=gate+el.innerHTML;el.querySelectorAll("[data-start]").forEach(b=>{b.disabled=true;b.title="Avval talaffuz maşqini bajaring"});}
    const box=$("#pHw");wirePron(box,d,null);const sb=box.querySelector("#pgSend");sb.onclick=async e=>{await sendPron(d,e.currentTarget);if(d._pronSig)refreshHome()};
    const b2=$("#pBaza");b2.querySelector(".pgate").innerHTML=`<div class="ck-msg" style="font-weight:700">🗣 Avval «Uyga vazifa» bölimida talaffuz maşqini bajaring — keyin Baza oçiladi.</div>`;
    tab("hw");return}
  tab(hw&&!hw.done?"hw":"baza");
}
function tab(t){$$(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===t));$$(".tabp").forEach(p=>p.hidden=p.dataset.t!==t);if(t==="me")loadMe()}
if(PAGE!=="teacher"&&$(".tabs")) $(".tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)tab(b.dataset.t)});
const codeIn=$("#ck_code");if(codeIn){codeIn.value=ls.get("aok_code");codeIn.addEventListener("keydown",e=>{if(e.key==="Enter")$("#goLogin").click()})}
if(!API) msg("⚙️ Checker hali ulanmagan. Öqituvçiga murojaat qiling.",true);

/* ================= 📈 NATIJALARIM (profil, chartlar, tahlil) ================= */
const COLORS=["#2E7D32","#1565C0","#EF6C00","#8E24AA","#C62828"];
let CHN=0;
// jonli grafik: silliq chiziq, gradient maydon, chizilish animatsiyasi, nuqtani bosganda qiymat, afsonani bosganda chiziqni yashirish
function lineSVG(series,labels,max,unit=""){
  const W=680,H=250,pl=34,pr=14,pt=14,pb=28,n=labels.length;if(n<1)return"";const id="ch"+(++CHN);
  const X=i=>pl+(n===1?(W-pl-pr)/2:i*(W-pl-pr)/(n-1)),Y=v=>pt+(H-pt-pb)*(1-v/max);
  let g="";for(let k=0;k<=5;k++){const v=max*k/5,y=Y(v);g+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" class="gl"/><text x="${pl-6}" y="${y+4}" text-anchor="end" class="ax">${Math.round(v*10)/10}${unit}</text>`}
  const step=Math.max(1,Math.ceil(n/8));labels.forEach((l,i)=>{if(i%step===0||i===n-1)g+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" class="ax">${esc(l)}</text>`});
  const smooth=P=>P.map((p,i)=>{if(!i)return`M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;const q=P[i-1],cx=((q[0]+p[0])/2).toFixed(1);return`C${cx} ${q[1].toFixed(1)} ${cx} ${p[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`}).join("");
  let defs="";series.forEach((s,si)=>{const c=s.color||COLORS[si%5];
    const segs=[];let cur=[];s.data.forEach((v,i)=>{if(v==null){if(cur.length)segs.push(cur);cur=[]}else cur.push([X(i),Y(v),i,v])});if(cur.length)segs.push(cur);
    let gg="";if(series.length===1){defs+=`<linearGradient id="${id}a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
      segs.forEach(sg=>{if(sg.length>1)gg+=`<path class="ar" d="${smooth(sg)}L${sg[sg.length-1][0].toFixed(1)} ${H-pb}L${sg[0][0].toFixed(1)} ${H-pb}Z" fill="url(#${id}a)"/>`})}
    segs.forEach(sg=>{gg+=`<path class="ln" pathLength="1" d="${smooth(sg)}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="--c:${c}"/>`});
    segs.flat().forEach(([x,y,i,v],k)=>{gg+=`<circle class="pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n>14?3.4:4.6}" fill="#fff" stroke="${c}" stroke-width="2.4" style="--d:${(0.6+k*0.04).toFixed(2)}s" data-l="${esc(labels[i])}" data-v="${Math.round(v*10)/10}${unit}" data-n="${esc(s.name)}" data-c="${c}"/>`});
    g+=`<g class="sr" data-si="${si}">${gg}</g>`});
  return `<div class="chart fxch"><svg viewBox="0 0 ${W} ${H}" role="img"><defs>${defs}</defs>${g}</svg><div class="lg">${series.map((s,si)=>`<span data-si="${si}" role="button" tabindex="0"><i style="background:${s.color||COLORS[si%5]}"></i>${esc(s.name)}</span>`).join("")}</div></div>`;
}
function wireCharts(root){root.querySelectorAll(".fxch:not([data-w])").forEach(ch=>{ch.dataset.w=1;const sv=ch.querySelector("svg");let tip=null,on=null;
  const close=()=>{if(tip)tip.remove();tip=null;if(on)on.classList.remove("on");on=null};
  sv.addEventListener("click",e=>{const c=e.target.closest(".pt");close();if(!c)return;on=c;c.classList.add("on");
    tip=document.createElement("div");tip.className="ch-tip";tip.innerHTML=`<i>${c.dataset.l} · ${c.dataset.n}</i><b style="color:${c.dataset.c}">${c.dataset.v}</b>`;ch.appendChild(tip);
    const r=sv.getBoundingClientRect(),cr=c.getBoundingClientRect(),hr=ch.getBoundingClientRect();let x=cr.left-hr.left+cr.width/2-tip.offsetWidth/2;x=Math.max(4,Math.min(hr.width-tip.offsetWidth-4,x));tip.style.left=x+"px";tip.style.top=(cr.top-hr.top-tip.offsetHeight-10)+"px"});
  ch.querySelectorAll(".lg span").forEach(l=>l.onclick=()=>{const g=sv.querySelector(`.sr[data-si="${l.dataset.si}"]`);const off=l.classList.toggle("off");if(g)g.classList.toggle("off",off);close()})})}
// mezonlar: jonli ustunlar, bosganda o'sha mezonning tarixi
function critBars(names,H){return `<div class="crb">${names.map((n,i)=>{const vals=H.map(e=>e.cr&&e.cr[n]!=null?e.cr[n]:null);const t=trend(vals);const v=vals.filter(x=>x!=null);const last=v.slice(-1)[0];
  const sp=v.slice(-10),lo=Math.min(...sp,5)-.3,hi=Math.max(...sp,0)+.3;const pts=sp.map((y,k)=>`${(4+k*(312/Math.max(1,sp.length-1))).toFixed(1)},${(52-(y-lo)/Math.max(.5,hi-lo)*46).toFixed(1)}`).join(" ");
  return `<div class="crb-it" tabindex="0"><div class="crb-h"><span>${esc(n)}</span><span><b>${last!=null?last:"—"}</b> / 5 <em class="${t==null?"":t>0.15?"up":t<-0.15?"dn":""}">${t==null?"":t>0.15?"▲ +"+t.toFixed(1):t<-0.15?"▼ "+t.toFixed(1):"●"}</em></span></div>
   <div class="crb-bar"><i style="--w:${last!=null?(last/5*100).toFixed(1):0}%;--c:${COLORS[i%5]};--d:${(i*.12).toFixed(2)}s"></i></div>
   <div class="crb-x">${sp.length>1?`<svg viewBox="0 0 320 56"><polyline pathLength="1" points="${pts}" style="--c:${COLORS[i%5]}"/></svg>`:""}<small>${t==null?"Dinamika uçun kamida 2 ta natija kerak.":t>0.15?`ösyapti (+${t.toFixed(1)})`:t<-0.15?`tushyapti (${t.toFixed(1)})`:"bir xil"} · ${v.length} ta natija</small></div></div>`}).join("")}</div>`}
function trend(vals){const v=vals.filter(x=>x!=null);if(v.length<2)return null;const k=Math.min(3,Math.floor(v.length/2))||1;const a=v.slice(-k),b=v.slice(-2*k,-k);if(!b.length)return null;
  const d=a.reduce((x,y)=>x+y,0)/a.length-b.reduce((x,y)=>x+y,0)/b.length;return d}
async function loadMe(){
  const box=$("#pMe");if(!box||!ME)return;box.innerHTML=`<div class="ck-load"><div class="ck-spin"></div><span>Natijalar yuklanmoqda…</span></div>`;
  let M;try{M=await post("/me",{code:ls.get("aok_code"),kind:PAGE})}catch(e){box.innerHTML=`<div class="ck-msg err">❌ ${esc(e.message)}</div>`;return}
  const H=(M.h||[]).filter(e=>e.k===PAGE);let h=`<div class="me-h">📈 <b>${esc(M.name)}</b> · ${esc(M.group||"")} — ${PAGE==="speaking"?"Speaking":"Writing"} natijalari</div>`;
  if(!H.length) h+=`<div class="ck-msg">Hali ${PAGE==="speaking"?"Speaking":"Writing"} topşirmagansiz. Birinçi natijadan keyin bu yerda çartlar paydo böladi.</div>`;
  else{
    const names=[...new Set(H.flatMap(e=>Object.keys(e.cr||{})))];
    const ov=H.map(e=>Math.round(e.tot/(e.max||5)*1000)/10);
    h+=`<div class="me-per" role="tablist"><span class="ind"></span><button type="button" data-p="7">1 hafta</button><button type="button" data-p="30">1 oy</button><button type="button" data-p="0" class="on">Hammasi</button></div><div id="meCharts"></div>`;
    h+=`<div class="me-l">📊 Mezonlar — oxirgi natija</div>`+critBars(names,H);
    const to=trend(ov);
    h+=`<div class="me-l">📊 Tahlil</div><div class="me-an ${to==null?"":to>2?"up":to<-2?"dn":""}">${to==null?"Tahlil uçun kamida 2 ta natija kerak.":to>2?`🚀 Natijangiz ösyapti: oxirgi urinişlarda örtaça +${to.toFixed(0)}%. Şu tempni uşlang!`:to<-2?`⚠️ Natijangiz pasaymoqda (${to.toFixed(0)}%). Quyidagi kriteriyalar va takroriy xatolarga e'tibor bering.`:"→ Natijangiz barqaror. Keyingi bosqiçga çiqiş uçun eng past kriteriyani kuçaytiring."}</div>
`;
    const R=Object.entries(M.rules||{}).filter(([,c])=>c>=2).sort((a,b)=>b[1]-a[1]).slice(0,10);
    if(R.length) h+=`<div class="me-l">🔁 Ko'p takrorlanayotgan xatolar</div><ol class="rep-tips">${R.map(([r,c])=>`<li><b>${esc(r)}</b> — ${c} marta</li>`).join("")}</ol>`;
    h+=`<div class="me-l">🗂 Topşirişlar tarixi</div><table class="rep-tb"><tr><th>Sana</th><th>Rejim</th><th>Ball</th></tr>${H.slice().reverse().slice(0,30).map(e=>`<tr><td>${dt(e.at)}</td><td>${esc(MODES[e.m]||"")} <small>${esc(e.t||"")}</small>${e.late?" ⏰":""}</td><td><b>${fmt(e.tot)} / ${e.max}</b>${e.s75!=null?` · ${e.s75}/75`:""}</td></tr>`).join("")}</table>`;
  }
  if((M.days||[]).length) h+=`<div class="me-l">📋 Darsdagi baholar (oxirgi 4 hafta)</div><table class="rep-tb"><tr><th>Sana</th><th>Belgi</th><th>Baholar</th></tr>${M.days.map(x=>`<tr><td>${esc(x.d.slice(8,10)+"."+x.d.slice(5,7))}</td><td>${esc(x.m)}</td><td>${Object.entries(x.it).map(([k,v])=>`${esc(k)}: ${esc(v)}`).join(" · ")}</td></tr>`).join("")}</table>`;
  box.innerHTML=h;
  if(H.length){const per=box.querySelector(".me-per"),ind=per.querySelector(".ind");
    const draw=d=>{const Hs=d?H.filter(e=>e.at>=Date.now()-d*864e5):H;const L=Hs.map(e=>dt(e.at).slice(0,5));const nm=[...new Set(Hs.flatMap(e=>Object.keys(e.cr||{})))];
      $("#meCharts").innerHTML=Hs.length?`<div class="me-l">Umumiy natija (%)</div>`+lineSVG([{name:"Umumiy %",data:Hs.map(e=>Math.round(e.tot/(e.max||5)*1000)/10),color:"#2C6BED"}],L,100,"")+`<div class="me-l">Har bir kriteriya böyiça (0–5)</div>`+lineSVG(nm.map((n,i)=>({name:n,data:Hs.map(e=>e.cr&&e.cr[n]!=null?e.cr[n]:null),color:COLORS[i%5]})),L,5):`<div class="ck-msg">Bu davrda natija yöq.</div>`;wireCharts(box)};
    const mv=()=>{const o=per.querySelector("button.on");ind.style.left=o.offsetLeft+"px";ind.style.width=o.offsetWidth+"px"};
    per.querySelectorAll("button").forEach(b=>b.onclick=()=>{per.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));mv();draw(+b.dataset.p)});draw(0);requestAnimationFrame(mv);
    box.querySelectorAll(".crb-it").forEach(x=>x.onclick=()=>x.classList.toggle("open"));
    requestAnimationFrame(()=>requestAnimationFrame(()=>box.querySelectorAll(".crb").forEach(c=>c.classList.add("go"))))}
}

/* ================= BOSHLASH ================= */
let RUN=null;
async function startRun(mode,btn){if(PAGE==="speaking")ttsPrime(); // bosish paytida ovoz qulfini ochamiz

  msg("");
  if(PAGE==="speaking"&&!ME){const n=$("#ck_name").value.trim();if(!n) return msg("Ism familiyangizni yozing.",true);ls.set("aok_name",n)}
  let data;
  try{
    if(mode==="hw") data={title:HOME.homework.title,items:HOME.homework.items};
    else if(mode==="baza"){const secs=$$("#pBaza .sec-pick input:checked").map(x=>x.value);if(!secs.length) return msg("Kamida bitta bölimni tanlang.",true);
      loading(true,btn,"Savollar tayyorlanmoqda…");data=await post("/start",{code:ls.get("aok_code"),kind:PAGE,mode:"baza",sections:secs,topic:$("#bTopic").value})}
    else {const r=$('input[name="exam"]:checked');if(!r) return msg("Imtihonni tanlang.",true);
      const saved=PAGE==="writing"?JSON.parse(ls.get("aok_wexam")||"null"):null;
      if(saved&&saved.exam===r.value&&saved.code===ls.get("aok_code")&&saved.deadline>Date.now()-3600e3) data=saved.data;  // sahifa yangilansa ham o'sha savollar va o'sha vaqt
      else{loading(true,btn,"Imtihon tuzilmoqda…");data=await post("/start",{code:ls.get("aok_code"),kind:PAGE,mode:"exam",exam:r.value});data.exam=r.value}}
  }catch(e){loading(false,btn);return msg("❌ "+e.message,true)}
  loading(false,btn);RUN={mode,title:data.title,items:data.items,exam:data.exam};LOG.add("start",{page:PAGE,mode,title:data.title||"",n:(data.items||[]).length});LOG.flush();
  PAGE==="writing"?writingRun():speakingRun();
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-start]");if(b)startRun(b.dataset.start,b)});

/* ================= WRITING ================= */
const IM=[];let wTimer=null;
function writingRun(){
  $("#wPaper").innerHTML=`<div class="hw-t">${esc(MODES[RUN.mode])} · ${esc(RUN.title||"")}</div>`+RUN.items.map(itemHTML).join("");
  IM.length=0;th();step(3);clearInterval(wTimer);const T=$("#wTimer");
  if(RUN.mode==="exam"){
    let sv=JSON.parse(ls.get("aok_wexam")||"null");
    if(!sv||sv.exam!==RUN.exam||sv.code!==ls.get("aok_code")){sv={exam:RUN.exam,code:ls.get("aok_code"),deadline:Date.now()+60*60e3,data:{title:RUN.title,items:RUN.items,exam:RUN.exam}};ls.set("aok_wexam",JSON.stringify(sv))}
    RUN.deadline=sv.deadline;T.hidden=false;let fired=false;
    const upd=()=>{const s=Math.max(0,Math.round((RUN.deadline-Date.now())/1000));T.innerHTML=s?`⏱ <b>${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}</b> qoldi`:"⏱ <b>Vaqt tugadi!</b>";T.classList.toggle("low",s<300);
      if(!s&&!fired){fired=true;beep(660,600);if(IM.length){msg("⏱ Vaqt tugadi — javobingiz avtomatik yuborilmoqda.");$("#goWriting").click()}else msg("⏱ Vaqt tugadi! Rasmlarni darhol yuklang va «Tekşiriş»ni bosing.",true)}};
    upd();wTimer=setInterval(upd,1000)}
  else T.hidden=true;
}
const th=()=>{const b=$("#thumbs");if(!b)return;b.innerHTML="";IM.forEach((im,i)=>{const f=document.createElement("figure");
  f.innerHTML=`<img src="${im.thumb}" alt="rasm ${i+1}"><button type="button" aria-label="O'chirish">×</button>`;f.querySelector("button").onclick=()=>{IM.splice(i,1);th()};b.appendChild(f)});
  $("#goWriting").disabled=!IM.length};
if(PAGE==="writing"){
  $("#goLogin").onclick=e=>studentLogin(e.currentTarget);
  $("#files").addEventListener("change",async e=>{LOG.add("photo",{n:e.target.files.length});for(const f of [...e.target.files].slice(0,8-IM.length)){try{IM.push(await compress(f))}catch(err){msg(err.message,true)}}e.target.value="";th()});
  $("#wBack").onclick=()=>{clearInterval(wTimer);step(2)};
  $("#goWriting").onclick=async e=>{const btn=e.currentTarget;msg("");if(!IM.length) return msg("Rasm yuklang.",true);if(btn.disabled&&btn._busy)return;btn._busy=true;
    const body={code:ls.get("aok_code"),mode:RUN.mode,title:RUN.title,ids:RUN.items.map(x=>x.id),images:IM.map(({mime,data})=>({mime,data}))};
    try{await idb.set("wpend:"+ls.get("aok_code"),{at:Date.now(),body})}catch(_){} // AI band bo'lib sahifa yopilsa — keyin o'zi qayta yuboriladi
    await wSubmit(body,btn)};
}
let W_FLY=false;
async function wSubmit(body,btn){
    if(W_FLY)return;W_FLY=true;try{await wSubmit0(body,btn)}finally{W_FLY=false}}
async function wSubmit0(body,btn){
    const lab="AI xatingizni öqiyapti, ismingiz va Task'larni aniqlayapti, ideal javobni tekşiryapti… (30–90 soniya)";loading(true,btn,lab);LOG.add("submit",{page:"writing",photos:body.images.length});LOG.flush();
    try{const d=await postRetry("/writing",body,lab);try{await idb.del("wpend:"+body.code)}catch(_){}
      if(d.queued){clearInterval(wTimer);step(4);$("#ckResult").innerHTML=`<div class="ck-msg ok" style="font-size:1.05rem;line-height:1.5">${esc(d.msg)}</div><button data-act="again">🏠 Bosh oyna</button>`;$("#ckResult").hidden=false;msg("");
        $('[data-act="again"]').onclick=()=>{$("#ckResult").hidden=true;msg("");refreshHome();step(2)};if(btn)btn._busy=false;loading(false,btn);return}
      clearInterval(wTimer);if(body.mode==="exam")ls.del("aok_wexam");step(4);if(!d._items)d._items=RUN.items;showReport($("#ckResult"),d,null,`<button data-act="again">🏠 Bosh oyna</button>`);
      if(d.saved) msg("✅ Natija saqlandi"+(d.can_send?". «📤 Jönat» tugmasi bilan Telegram topic'ingizga yuboring.":"."));
      $('[data-act="again"]').onclick=()=>{$("#ckResult").hidden=true;msg("");refreshHome();step(2)}}
    catch(err){LOG.add("error",{msg:err.message});msg("❌ "+err.message+(err.busy||err.net?" — işingiz saqlangan, saytni keyinroq oçsangiz özi qayta yuboriladi.":""),true)}
    if(btn)btn._busy=false;loading(false,btn)
}
async function wResume(){if(PAGE!=="writing")return;const c=ls.get("aok_code");if(!c)return;let p=null;try{p=await idb.get("wpend:"+c)}catch(_){}
  if(!p||!p.body||Date.now()-p.at>48*3600e3){if(p)idb.del("wpend:"+c);return}
  LOG.add("auto_resubmit",{page:"writing"});msg("🔄 Tekşirilmay qolgan writinğingiz bor — AI'ga avtomatik qayta yuborilmoqda…");RUN={mode:p.body.mode,title:p.body.title,items:(p.body.ids||[]).map(id=>({id}))};
  setTimeout(()=>{step(3);wSubmit(p.body,null)},1500)}
/* ---- 📶 Daraja o'lchagichi: A0 → C1. Noldan boshlanadi, har natija bilan haqiqiy darajaga qarab ko'tariladi yoki tushadi ---- */
const LVN=["A0","A1","A2","B1","B2","C1"];
function lvMeter(H){const box=$("#lvMeter");if(!box)return;if(!ME||!Array.isArray(H)){box.hidden=true;return}box.hidden=false;
  const A=.45;let v=0,prev=0;const tr=[0];for(const e of H){prev=v;v=v+A*(Math.max(0,Math.min(6,e.L))-v);tr.push(v)}
  const cur=Math.min(5.99,v),d=H.length?v-prev:0,idx=Math.min(5,Math.floor(cur)),frac=cur-idx,pct=Math.min(100,cur/6*100);
  const nm=LVN[idx]+(frac>=.67?"+":frac<.34&&idx>0?"−":""),next=idx<5?LVN[idx+1]:null,need=next?Math.max(0,(idx+1)-cur):0;
  const sk=PAGE==="speaking"?"🎤 Speaking":"✍️ Writing";
  const pts=tr.slice(-12),W=120,Hh=30,mx=6;const poly=pts.map((y,i)=>`${(i/(Math.max(1,pts.length-1))*W).toFixed(1)},${(Hh-y/mx*Hh).toFixed(1)}`).join(" ");
  box.innerHTML=`<div class="lvm-top"><span class="lvm-sk">${sk} · daraja</span><span class="lvm-d ${d>0.005?"up":d<-0.005?"dn":""}">${H.length?(d>0.005?"▲ +":d<-0.005?"▼ ":"● ")+Math.abs(d).toFixed(2):"● start"}</span></div>
  <div class="lvm-row"><div class="lvm-badge"><b>${nm}</b><small class="lvm-num">${(window._lvP||0).toFixed(1)}</small></div>
   <div class="lvm-bar"><div class="lvm-fill" style="--p:${((window._lvP||0)/6*100).toFixed(1)}%"><i class="lvm-spark"></i></div>${LVN.map((n,i)=>`<span class="lvm-c${i<=idx?" on":""}" style="left:${(i/6*100).toFixed(2)}%">${n}</span>`).join("")}<span class="lvm-c lvm-end" style="left:100%">C2</span></div></div>
  <div class="lvm-bot"><svg viewBox="0 0 ${W} ${Hh}" class="lvm-sp"><polyline pathLength="1" points="${poly}"/></svg><span>${H.length?(next?`${next} gacha <b>${need.toFixed(1)}</b> qoldi · ${H.length} ta natija asosida`:"Eng yuqori daraja — barakalla!"):"Birinçi vazifangizdan keyin darajangiz şu yerda paydo böladi."}</span></div>`;
  // jonli: avvalgi qiymatdan yangisiga silliq ötadi
  const f=box.querySelector(".lvm-fill"),nu=box.querySelector(".lvm-num");requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.setProperty("--p",pct.toFixed(1)+"%");if(window.AOK_FX)AOK_FX.count(nu,cur,1,1200);else nu.textContent=cur.toFixed(1)}));window._lvP=cur}
async function refreshHome(){try{HOME=await post("/home",{code:ls.get("aok_code"),kind:PAGE});ME=HOME.me;renderHome()}catch(e){}}

/* ================= SPEAKING (imtihon kabi + video + davom ettirish) ================= */
function buildSteps(items){
  const S=[];const by=p=>items.filter(x=>x.part===p);
  const p11=by("1.1");p11.forEach((it,i)=>S.push({it,part:"1.1",q:it.q[0],prep:5,ans:30,lab:`Part 1.1 · Savol ${i+1}/${p11.length}`}));
  by("1.2").forEach(it=>it.q.forEach((q,i)=>S.push({it,part:"1.2",q,prep:i?5:10,ans:i?30:45,lab:`Part 1.2 · Savol ${i+1}/${it.q.length}`,img:true})));
  by("2").forEach(it=>S.push({it,part:"2",q:it.q.join(" "),qs:it.q,prep:60,ans:120,lab:"Part 2",img:true}));
  by("3").forEach(it=>S.push({it,part:"3",q:`${it.q[0]} FOR: ${(it.for||[]).join("; ")}. AGAINST: ${(it.against||[]).join("; ")}.`,p3:true,prep:60,ans:120,lab:"Part 3"}));
  return S;
}
let STREAM=null,CLIPS=[],VREC=null,VCH=[],VSEG=[],CUR=null,AWAY={n:0,s:0,t0:0},HIDDEN_DURING=false;
const R=2*Math.PI*54;
function ring(sec,total,phase){const el=$("#ring");el.querySelector(".fg").style.strokeDashoffset=String(R*(1-sec/total));
  el.querySelector(".t").textContent=sec>=60?`${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`:String(sec);el.className="ring "+phase}
/* vaqt soat bo'yicha hisoblanadi — boshqa joyga chiqib ketsa ham sanoq to'xtamaydi */
function countdown(total,phase){return new Promise(res=>{const end=Date.now()+total*1000;let done=false;
  const fin=r=>{if(done)return;done=true;clearInterval(id);CUR=null;res(r)};
  const tick=()=>{const l=Math.max(0,Math.ceil((end-Date.now())/1000));ring(l,total,phase);if(l<=0)fin("time")};
  const id=setInterval(tick,250);tick();CUR={fin,phase}})}
const vis=()=>new Promise(r=>{if(!document.hidden)return r();const f=()=>{if(!document.hidden){document.removeEventListener("visibilitychange",f);r()}};document.addEventListener("visibilitychange",f)});
document.addEventListener("visibilitychange",()=>{if(!RUN||PAGE!=="speaking"||!RUN.live)return;
  if(document.hidden){AWAY.n++;AWAY.t0=Date.now();if(RUN.mode!=="exam"&&CUR)CUR.fin("away")}
  else if(AWAY.t0){const sec=Math.round((Date.now()-AWAY.t0)/1000);AWAY.s+=sec;AWAY.t0=0;saveRun();LOG.add("away",{sec,mode:RUN.mode})}});
async function getStream(video){
  try{return await navigator.mediaDevices.getUserMedia(video?{audio:{echoCancellation:true,noiseSuppression:true},video:{facingMode:"user",width:{ideal:320},height:{ideal:240},frameRate:{ideal:15,max:20}}}:{audio:true})}
  catch(e){if(video){msg("⚠️ Kamera ochilmadi — faqat ovoz yoziladi.",true);return navigator.mediaDevices.getUserMedia({audio:true})}throw e}
}
function startVideo(){
  if(!STREAM.getVideoTracks().length)return;const cam=$("#rCam");if(cam){cam.srcObject=STREAM;cam.hidden=false;cam.play().catch(()=>{})}
  const mt=["video/mp4;codecs=avc1,mp4a","video/mp4","video/webm;codecs=vp8,opus","video/webm"].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
  try{VREC=new MediaRecorder(STREAM,{...(mt?{mimeType:mt}:{}),videoBitsPerSecond:160000,audioBitsPerSecond:32000});VCH=[];
    VREC.ondataavailable=e=>e.data.size&&VCH.push(e.data);VREC.onstop=()=>{if(VCH.length){VSEG.push(new Blob(VCH,{type:VREC.mimeType||"video/webm"}));try{saveRun()}catch(e){}}VCH=[]};VREC.start(1000)}catch(e){VREC=null}
}
const stopVideo=()=>new Promise(r=>{if(!VREC||VREC.state==="inactive")return r();const o=VREC.onstop;VREC.onstop=()=>{o&&o();r()};VREC.stop()});
const runKey=()=>"sp:"+ls.get("aok_code");
function saveRun(){if(!RUN)return;idb.set(runKey(),{at:Date.now(),mode:RUN.mode,title:RUN.title,items:RUN.items,i:RUN.i||0,away:AWAY,
  clips:CLIPS.map(c=>({part:c.part,question:c.question,blob:c.blob,empty:!!c.empty})),vseg:VSEG.slice()})} // video ham saqlanadi — sahifa yopilsa yo'qolmaydi
async function checkResume(){
  if(PAGE!=="speaking")return;const s=await idb.get(runKey());const box=$("#resumeBox");if(!box)return;
  if(!s||Date.now()-s.at>48*3600e3){box.hidden=true;if(s)idb.del(runKey());return}
  const total=buildSteps(s.items).length;
  if(s.clips.length>=total&&total){box.hidden=false;box.innerHTML=`🔄 <b>Tekshirilmay qolgan speaking:</b> ${esc(s.title||"")} — javoblar yozilgan, AI'ga avtomatik qayta yuborilmoqda…`;LOG.add("auto_resubmit",{page:"speaking"});
    RUN={mode:s.mode,title:s.title,items:s.items};CLIPS=s.clips;VSEG=s.vseg||[];AWAY=s.away||{n:0,s:0};setTimeout(()=>{box.hidden=true;step(4);submitSpeaking()},1500);return}
  box.hidden=false;box.innerHTML=`🔄 <b>Tugallanmagan topshiriq:</b> ${esc(MODES[s.mode]||"")} · ${esc(s.title||"")} — ${s.clips.length}/${total} savol bajarilgan.
    <div class="rep-acts"><button type="button" class="ck-go" id="rsGo">▶ Davom ettirish</button><button type="button" class="ck-go alt" id="rsDel">🗑 Bekor qiliş</button></div>`;
  $("#rsGo").onclick=()=>{box.hidden=true;LOG.add("resume",{done:s.clips.length,of:total});RUN={mode:s.mode,title:s.title,items:s.items};CLIPS=s.clips;VSEG=s.vseg||[];AWAY=s.away||{n:0,s:0};
    if(s.mode==="exam"&&s.clips.length<total){CLIPS.push({part:buildSteps(s.items)[s.clips.length].part,question:buildSteps(s.items)[s.clips.length].q,blob:new Blob([],{type:"audio/webm"}),empty:true});AWAY.n++}
    speakingRun(true)};
  $("#rsDel").onclick=()=>{idb.del(runKey());box.hidden=true}
}
async function speakingRun(resume){
  const steps=buildSteps(RUN.items);if(!steps.length) return msg("Savol topilmadi.",true);
  const withVideo=!!(ME&&ME.linked&&RUN.mode!=="baza");ttsPrime();
  try{STREAM=await getStream(withVideo)}catch(e){return msg("Mikrofonga ruxsat bering: "+e.message,true)}
  if(!resume){CLIPS=[];AWAY={n:0,s:0,t0:0};VSEG=[]}
  RUN.live=true;step(3);if(withVideo)startVideo();
  $("#rNote").innerHTML=RUN.mode==="exam"?"📝 <b>Imtihon rejimi:</b> boşqa joyga çiqsangiz ham vaqt töxtamaydi va bu öqituvçiga körinadi.":"⏸ Boşqa joyga çiqib ketsangiz, savol qaytadan boşlanadi.";
  for(let i=CLIPS.length;i<steps.length;i++){const s=steps[i];RUN.i=i;
    $("#rLab").textContent=s.lab;$("#rProg").textContent=`${i+1} / ${steps.length}`;
    const im=s.img?(s.it.images||[]).map(x=>`<img src="${esc(imgSrc(x))}" alt="">`).join(""):"";
    $("#rQ").innerHTML=(im?`<div class="ex-imgs n${(s.it.images||[]).length}">${im}</div>`:"")+
      (s.p3?`<p class="ex-big">${esc(s.it.q[0])}</p>${p3table(s.it)}`:s.qs?`<ol>${s.qs.map(q=>`<li>${esc(q)}</li>`).join("")}</ol>`:`<p class="ex-big">${esc(s.q)}</p>`);
    // 1) savol ovoz chiqarib o'qiladi → 2) signal → 3) tayyorlanish taymeri → signal → 4) javob taymeri
    {const rt=s.p3?String(s.it.q[0]||"").replace(/[.!?]*$/,".")+P3TAIL:s.qs?s.qs.join(" "):s.q;
     $("#rPhase").textContent="🔊 Savolni tinglang";$("#rSkip").textContent="⏭ Ötkazib yuboriş";ring(s.prep,s.prep,"read");
     const rr=await readAloud(rt);if(rr==="away"){await vis()}beep(740,260);}
    $("#rPhase").textContent="Tayyorlaning";$("#rSkip").textContent="⏭ Tayyorman";
    let r=await countdown(s.prep,"prep");
    if(r==="away"){await vis();msg("⏸ Siz çiqib ketdingiz — bu savol qaytadan boşlanadi.",true);i--;continue}
    if(STREAM.getAudioTracks().every(t=>t.readyState==="ended")){try{STREAM=await getStream(withVideo);if(withVideo)startVideo()}catch(e){}}
    const AUD=new MediaStream(STREAM.getAudioTracks());
    const mt=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
    const rec=new MediaRecorder(AUD,mt?{mimeType:mt}:{});const ch=[];rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
    const done=new Promise(rr=>rec.onstop=rr);beep(880);rec.start();
    $("#rPhase").textContent="🔴 Gapiring";$("#rSkip").textContent="⏹ Tugatdim";
    r=await countdown(s.ans,"ans");try{rec.stop()}catch(e){}await done;
    if(r==="away"){await vis();msg("⏸ Siz çiqib ketdingiz — bu savolga qaytadan javob bering.",true);i--;continue}
    beep(520,160);msg("");
    {const bl=new Blob(ch,{type:rec.mimeType||"audio/webm"});CLIPS.push({part:s.part,question:s.q,blob:bl,empty:bl.size<2500});LOG.add("answer",{q:i+1,of:steps.length,part:s.part,empty:bl.size<2500?1:0,how:r})}
    RUN.i=i+1;saveRun();
  }
  RUN.live=false;await stopVideo();STREAM.getTracks().forEach(t=>t.stop());const cam=$("#rCam");if(cam){cam.srcObject=null;cam.hidden=true}
  step(4);await submitSpeaking();
}
async function submitSpeaking(){
  const lab="AI javoblaringizni tinglab baholayapti va ideal javoblarni tekşiryapti… (30–120 soniya)";loading(true,null,lab);LOG.add("submit",{page:"speaking",n:CLIPS.length});LOG.flush();
  try{const clips=[];for(const c of CLIPS) clips.push({part:c.part,question:c.question,audio:await b64(c.blob),mime:c.blob.type||"audio/webm",empty:!!c.empty||c.blob.size<2500});
    const d=await postRetry("/speaking",{code:ls.get("aok_code"),name:ls.get("aok_name"),mode:RUN.mode,title:RUN.title,ids:(RUN.items||[]).map(x=>x.id).filter(Boolean),clips,away:RUN.mode==="exam"?{n:AWAY.n,s:AWAY.s}:null},lab);
    idb.del(runKey());
    if(d.queued){ // kechasi tekshiriladi — video hozir topic'ga
      if(VSEG.length&&d.can_send&&!d.dup){await outboxPut({key:"gj:"+d.id,code:ls.get("aok_code"),caption:`🎥 ${ls.get("aok_name")||""} — ${RUN.title||"Speaking"}\n✅ Qabul qilindi — natija va feedback keçasi şu yerga tushadi`,pages:[],videos:VSEG.slice(),at:Date.now()});VSEG=[];outboxFlush()}
      $("#ckResult").innerHTML=`<div class="ck-msg ok" style="font-size:1.05rem;line-height:1.5">${esc(d.msg)}</div><button data-act="again">🏠 Bosh oyna</button>`;$("#ckResult").hidden=false;msg("");
      $('[data-act="again"]').onclick=()=>{$("#ckResult").hidden=true;msg("");refreshHome();step(2)};loading(false);return}
    if(!d._items)d._items=RUN.items;showReport($("#ckResult"),d,CLIPS,`<button data-act="again">🏠 Bosh oyna</button>`);
    if(d.saved) msg("✅ Natija saqlandi"+(d.can_send?". «📤 Jönat» bilan video va feedbackni Telegram topic'ingizga yuboring.":"."));
    $('[data-act="again"]').onclick=()=>{if(VSEG.length&&d.can_send&&!d._sent&&!confirm("Video hali yuborilmadi. Çiqsangiz video öçadi. Çiqasizmi?"))return;VSEG=[];$("#ckResult").hidden=true;msg("");refreshHome();step(2)}}
  catch(err){LOG.add("error",{msg:err.message});msg("❌ "+err.message+" — javoblaringiz saqlangan, qayta yuboriş uçun tugmani bosing.",true);$("#ckResult").innerHTML=`<button class="ck-go" id="retry">🔁 Qayta yuboriş</button>`;$("#ckResult").hidden=false;
    $("#retry").onclick=()=>{$("#ckResult").hidden=true;msg("");submitSpeaking()}}
  loading(false);
}
if(PAGE==="speaking"){
  $("#goLogin").onclick=e=>studentLogin(e.currentTarget);$("#ck_name").value=ls.get("aok_name");
  $("#rSkip").onclick=()=>CUR&&CUR.fin("skip");
  window.addEventListener("beforeunload",e=>{if(RUN&&RUN.live){e.preventDefault();e.returnValue=""}});
}

/* ================= O'QITUVCHI ================= */
if(PAGE==="teacher"){
  const T=()=>ls.get("aok_tcode");const tIn=$("#t_code");tIn.value=T();
  let KIND="writing",BANK={},HW=null,HWS={},EXAMS=[],GROUPS=[],CGR=null,SEL=new Set(),EDIT=null,HIST={};
  const partsOf=k=>k==="writing"?["T1","T2"]:["1.1","1.2","2","3"];
  const keyOf=it=>it.kind==="writing"?(it.wtype==="T1"?it.email:it.essay):(it.q||[]).join(" ");
  async function load(){const j=await post("/teacher/bank",{tcode:T(),kind:KIND});BANK=j.bank;HWS=j.homeworks||{};EXAMS=j.exams;GROUPS=j.groups||[];CGR=j.cg||null;HIST=j.hist||{};
    const v=$("#hwView");const cur=v.value;v.innerHTML=GROUPS.map(g=>`<option value="${esc(g.id)}">${esc(g.title)}</option>`).join("")||`<option value="">Barça öquvçilar</option>`;if(GROUPS.some(g=>g.id===cur))v.value=cur;
    HW=GROUPS.length?(HWS[v.value]||null):(j.homework||null);if(j.me)$("#tWho").textContent=`👋 ${j.me.admin?"Bosh admin":j.me.name} · Baza umumiy · Guruhlar: ${GROUPS.map(g=>g.title).join(", ")||"—"}`;render()}
  const kMode=()=>{const k=$("#kMode");if(!k)return;const o=KIND==="writing"?"speaking":"writing";k.innerHTML=`<span>${KIND==="writing"?"✍️ Writing":"🎤 Speaking"} rejimi</span><button type="button" id="kSwitch">↔ ${o==="writing"?"✍️ Writing":"🎤 Speaking"}'ga ötiş</button>`;
    $("#kSwitch").onclick=async e=>{const b=e.currentTarget;KIND=o;ls.set("aok_tkind",KIND);$$(".ktabs button").forEach(x=>x.classList.toggle("on",x.dataset.k===KIND));SEL.clear();EDIT=null;exReset();loading(true,b,"Yuklanmoqda…");try{await load()}catch(err){msg("❌ "+err.message,true)}loading(false,b);kMode()}};
  const tLogin=async e=>{const btn=e.currentTarget;msg("");const c=tIn.value.trim();if(!c) return msg("Öqituvçi kodini kiriting.",true);
    KIND=btn.dataset.k==="speaking"?"speaking":"writing";ls.set("aok_tkind",KIND);$$(".ktabs button").forEach(x=>x.classList.toggle("on",x.dataset.k===KIND));
    loading(true,btn,"Kirilmoqda…");try{const j=await post("/teacher/login",{tcode:c});ls.set("aok_tcode",c);await seedCheck(j);await load();kMode();step(2)}catch(err){msg("❌ "+err.message,true)}loading(false,btn)};
  $("#goLogin").onclick=tLogin;if($("#goLoginS"))$("#goLoginS").onclick=tLogin;
  let SEED=null;
  async function seedCheck(j){try{SEED=await (await fetch("seed.json",{cache:"no-store"})).json()}catch(e){SEED=null}
    const box=$("#seedBox");if(!SEED||(j.seedv||0)>=(SEED.version||1)){box.hidden=true;return}
    box.hidden=false;box.innerHTML=j.seeded?`🆕 <b>Bazaning yangi versiyasi tayyor</b> (v${SEED.version}): yangi savollar mavzu va turlar böyiça. Bazada bor savollar takror qöşilmaydi, faqat turi belgilanadi.<br><button type="button" class="ck-go" id="seedBtn" style="margin-top:10px">📥 Yangi savollarni yuklash</button>`
      :`📦 Baza hali böş. Barça savollarni (${SEED.items.length} ta, mavzu va turlarga ajratilgan) yuklang:<br><button type="button" class="ck-go" id="seedBtn" style="margin-top:10px">📥 Bazani yuklash</button>`;
    $("#seedBtn").onclick=async e=>{const btn=e.currentTarget;loading(true,btn,"Baza yuklanmoqda…");
      try{const r=await post("/teacher/import",{tcode:T(),items:SEED.items,version:SEED.version});msg(`✅ Bazaga ${r.added} ta yangi savol qöşildi${r.updated?`, ${r.updated} tasiga tur belgilandi`:""} (${r.skipped} tasi bor edi).`);box.hidden=true;await load()}catch(err){msg("❌ "+err.message,true)}loading(false,btn)}}
  tIn.addEventListener("keydown",e=>{if(e.key==="Enter")(ls.get("aok_tkind")==="speaking"&&$("#goLoginS")?$("#goLoginS"):$("#goLogin")).click()});
  $$(".ktabs button").forEach(b=>b.onclick=async()=>{KIND=b.dataset.k;$$(".ktabs button").forEach(x=>x.classList.toggle("on",x===b));SEL.clear();EDIT=null;exReset();await load()});
  $$(".ttabs button").forEach(b=>b.onclick=()=>{$$(".ttabs button").forEach(x=>x.classList.toggle("on",x===b));$$(".ttp").forEach(p=>p.hidden=p.dataset.t!==b.dataset.t);if(b.dataset.t==="res")loadResults();if(b.dataset.t==="stu")loadStudents();if(b.dataset.t==="cand"){if(!$("#cdName").value&&!$("#cdId").value)cdForm();loadCands()}if(b.dataset.t==="log")loadLog();if(b.dataset.t==="ai")loadAI()});
  const allItems=()=>partsOf(KIND).flatMap(p=>BANK[p]||[]);
  const topics=()=>[...new Set(allItems().map(x=>x.topic))].sort();
  function render(){
    const fp=$("#fPart"),ft=$("#fTopic");const pv=fp.value,tv=ft.value;
    fp.innerHTML=`<option value="">Barça bölimlar</option>`+partsOf(KIND).map(p=>`<option value="${p}">${PNAME[p]} (${(BANK[p]||[]).length})</option>`).join("");fp.value=partsOf(KIND).includes(pv)?pv:"";
    ft.innerHTML=`<option value="">Barça mavzular</option>`+topics().map(t=>`<option>${esc(t)}</option>`).join("");ft.value=topics().includes(tv)?tv:"";
    $("#topicList").innerHTML=topics().map(t=>`<option value="${esc(t)}">`).join("");
    typeOpts();list();form();hwView();examView();
  }
  function typeOpts(){const p=$("#fPart").value,ft=$("#fType"),v=ft.value;const T=p?QTYPES[p]||{}:{};
    ft.innerHTML=`<option value="">${p?"Barça turlar":"Avval bölim tanlang"}</option>`+Object.entries(T).map(([k,n])=>`<option value="${k}">${esc(n)} (${allItems().filter(x=>(x.part||x.wtype)===p&&x.qtype===k).length})</option>`).join("");ft.disabled=!p;ft.value=T[v]?v:""}
  function list(){const p=$("#fPart").value,t=$("#fTopic").value,ty=$("#fType").value,q=$("#fSearch").value.toLowerCase().trim();
    let L=allItems().filter(x=>(!p||(x.part||x.wtype)===p)&&(!t||x.topic===t)&&(!ty||x.qtype===ty)&&(!q||keyOf(x).toLowerCase().includes(q)));
    $("#bankCount").textContent=`${L.length} ta savol · ${SEL.size} ta belgilangan`;
    const row=x=>`<div class="bi">
      <input type="checkbox" data-sel="${x.id}" ${SEL.has(x.id)?"checked":""}><span class="pp">${(x.part||x.wtype).replace("T","Task ")}</span>
      ${qtName(x)?`<span class="qt">${esc(qtName(x))}</span>`:""}<span class="bt">${esc(keyOf(x).slice(0,140))}${(x.part==="1.2"||x.part==="2")?((x.images||[]).length?" 🖼":` <em class='noimg'>rasm yöq${x.pics?": "+esc(x.pics.join(" ↔ ")):""}</em>`):""}</span>
      ${Object.values(HWS).some(h=>h&&h.ids.includes(x.id))||(HW&&HW.ids.includes(x.id))?'<span class="tag">📌</span>':""}${EXAMS.some(e=>e.ids.includes(x.id))?'<span class="tag">📝</span>':""}
      <button type="button" data-ed="${x.id}">✏️</button><button type="button" data-del="${x.id}">🗑</button></div>`;
    // 1-daraja: bo'lim (Part / Task) → 2-daraja: mavzu → savollar. Hammasi yig'ilgan turadi.
    const auto=!!(q||t);
    $("#bankList").innerHTML=partsOf(KIND).filter(pp=>L.some(x=>(x.part||x.wtype)===pp)).map(pp=>{
      const LP=L.filter(x=>(x.part||x.wtype)===pp);const groups={};LP.forEach(x=>(groups[x.topic]=groups[x.topic]||[]).push(x));
      const pk="p:"+pp,pOpen=auto||!!p||OPEN.has(pk);
      return `<details class="pg" data-g="${esc(pk)}" ${pOpen?"open":""}><summary>${esc(PNAME[pp])} <small>${LP.length} ta savol · ${Object.keys(groups).length} mavzu</small></summary>`+
        Object.keys(groups).sort().map(g=>{const tk="t:"+pp+"|"+g;return `<details class="tg" data-g="${esc(tk)}" ${auto||OPEN.has(tk)?"open":""}><summary>${esc(g)} <small>${groups[g].length}</small></summary>${groups[g].map(row).join("")}</details>`}).join("")+`</details>`;
    }).join("")||`<div class="ck-msg">Savol topilmadi.</div>`;
  }
  const OPEN=new Set(); // mavzular yopiq turadi — faqat siz ochganlari ochiq qoladi
  $("#bankList").addEventListener("toggle",e=>{const d=e.target;if(!d.matches||!d.matches("details.tg,details.pg")||$("#fSearch").value.trim()||$("#fTopic").value)return;d.open?OPEN.add(d.dataset.g):OPEN.delete(d.dataset.g)},true);
  $("#fPart").onchange=()=>{typeOpts();list()};["#fTopic","#fType"].forEach(s=>$(s).onchange=list);$("#fSearch").oninput=list;
  $("#bankList").addEventListener("change",e=>{const c=e.target.closest("[data-sel]");if(!c)return;c.checked?SEL.add(c.dataset.sel):SEL.delete(c.dataset.sel);$("#bankCount").textContent=$("#bankCount").textContent.replace(/· \d+ ta/,`· ${SEL.size} ta`)});
  $("#bankList").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.ed){EDIT=allItems().find(x=>x.id===b.dataset.ed);$("#ttBank").click();form();$("#itemForm").scrollIntoView({behavior:"smooth"})}
    if(b.dataset.del){if(!confirm("Savol bazadan öçirilsinmi?"))return;await post("/teacher/item/delete",{tcode:T(),kind:KIND,id:b.dataset.del});SEL.delete(b.dataset.del);await load()}});
  $("#selAll").onclick=()=>{$$("#bankList [data-sel]").forEach(c=>{c.checked=true;SEL.add(c.dataset.sel)});list()};
  $("#selNone").onclick=()=>{SEL.clear();list()};
  /* --- savol formasi --- */
  let FIMG=[];
  function form(){const it=EDIT||{};const part=it.part||it.wtype||$("#iPart").value||partsOf(KIND)[0];
    $("#iPart").innerHTML=partsOf(KIND).map(p=>`<option value="${p}">${PNAME[p]}</option>`).join("");$("#iPart").value=partsOf(KIND).includes(part)?part:partsOf(KIND)[0];$("#iPart").disabled=!!EDIT;
    $("#iType").innerHTML=`<option value="">— tur —</option>`+Object.entries(QTYPES[$("#iPart").value]||{}).map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join("");$("#iType").value=it.qtype||"";
    $("#iTopic").value=it.topic||"";FIMG=(it.images||[]).map(x=>typeof x==="string"?{url:x,thumb:x}:({...x,thumb:imgSrc(x)}));fields(it);$("#iSave").textContent=EDIT?"💾 Özgarişni saqlaş":"➕ Bazaga qöşiş";$("#iCancel").hidden=!EDIT}
  function fields(it){const p=$("#iPart").value;const q=it.q||[];let h="";
    const ta=(id,lab,v,ph,r=3)=>`<label>${lab}<textarea id="${id}" rows="${r}" placeholder="${esc(ph||"")}">${esc(v||"")}</textarea></label>`;
    const tx=(id,lab,v,ph)=>`<label>${lab}<input type="text" id="${id}" value="${esc(v||"")}" placeholder="${esc(ph||"")}"></label>`;
    if(p==="T1") h=tx("fSender","Kimdan",it.sender,"The City Council sent you an email.")+ta("fEmail","Email matni",it.email,"Dear Resident, …",6)+ta("fT11","Task 1.1",it.t11,"Write a letter to your friend… Write about 50 words.",2)+ta("fT12","Task 1.2",it.t12,"Write a letter to the manager… Write 120–150 words.",2);
    else if(p==="T2") h=ta("fEssay","Essay savoli",it.essay,"Some people believe that … Discuss both views and give your own opinion. Write about 180 words.",4);
    else if(p==="1.1") h=tx("fQ1","Savol",q[0],"Do you often …?");
    else if(p==="3") h=tx("fQ1","Bayonot",q[0],"Homework should be banned at school.")+`<div class="ck-row"><div>${[0,1,2].map(i=>tx("fF"+i,"FOR "+(i+1),(it.for||[])[i])).join("")}</div><div>${[0,1,2].map(i=>tx("fA"+i,"AGAINST "+(i+1),(it.against||[])[i])).join("")}</div></div>`;
    else { h=tx("fQ1","1-savol",q[0]||(p==="1.2"?"Tell me what you can see in these pictures.":""),p==="2"?"Tell me about a time when …":"")+tx("fQ2","2-savol",q[1],p==="1.2"?"What are the advantages of … over …?":"How did …?")+tx("fQ3","3-savol",q[2],p==="1.2"?"Do you prefer … or …?":"Do you agree that …?");
      h+=`<div class="ck-task"><b>🖼 Rasm${p==="1.2"?"lar (2 ta)":" (1 ta)"}</b><label class="ck-file" style="margin-top:8px">📷 Yuklash<input type="file" id="fImg" accept="image/*" ${p==="1.2"?"multiple":""}></label><div class="ck-thumbs" id="fThumbs"></div></div>`}
    $("#iFields").innerHTML=h;const fi=$("#fImg");if(fi){fi.onchange=async e=>{const max=p==="1.2"?2:1;for(const f of [...e.target.files]){if(FIMG.length>=max)FIMG.shift();FIMG.push(await compress(f,900,.8))}e.target.value="";thumbs()};thumbs()}}
  function thumbs(){const b=$("#fThumbs");if(!b)return;b.innerHTML="";FIMG.forEach((im,i)=>{const f=document.createElement("figure");f.innerHTML=`<img src="${esc(im.thumb)}" alt=""><button type="button">×</button>`;f.querySelector("button").onclick=()=>{FIMG.splice(i,1);thumbs()};b.appendChild(f)})}
  $("#iPart").onchange=()=>{FIMG=[];fields({});$("#iType").innerHTML=`<option value="">— tur —</option>`+Object.entries(QTYPES[$("#iPart").value]||{}).map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join("")};
  $("#iCancel").onclick=()=>{EDIT=null;form()};
  function collect(){const p=$("#iPart").value,v=id=>($("#"+id)||{}).value?.trim()||"";
    const it={id:EDIT?EDIT.id:undefined,created:EDIT?EDIT.created:undefined,kind:KIND,topic:$("#iTopic").value.trim(),qtype:$("#iType").value,struct:EDIT&&EDIT.struct,pics:EDIT&&EDIT.pics};
    if(KIND==="writing"){it.wtype=p;if(p==="T1")Object.assign(it,{sender:v("fSender"),email:v("fEmail"),t11:v("fT11"),t12:v("fT12")});else it.essay=v("fEssay")}
    else{it.part=p;it.q=[v("fQ1"),v("fQ2"),v("fQ3")].filter(Boolean);if(p==="3"){it.for=[0,1,2].map(i=>v("fF"+i)).filter(Boolean);it.against=[0,1,2].map(i=>v("fA"+i)).filter(Boolean)}
      if(p==="1.2"||p==="2") it.images=FIMG.map(x=>x.url?{url:x.url}:x.k?{k:x.k}:{data:x.data})}
    return it}
  const dueVal=()=>{const v=$("#hwDue").value;return v?new Date(v).getTime():null};
  const grpVal=()=>$$("#hwGroups input:checked").map(x=>x.value);
  async function saveItem(btn,homework){msg("");const it=collect();if(!it.topic) return msg("Mavzuni yozing yoki tanlang.",true);
    loading(true,btn,"Saqlanmoqda…");try{await post("/teacher/item/save",{tcode:T(),item:it,homework:homework||"",due:dueVal(),groups:grpVal()});msg(homework?"✅ Yangi savol bazaga qöşildi va UYGA VAZIFA qilib berildi.":"✅ Saqlandi.");EDIT=null;await load()}
    catch(err){msg("❌ "+err.message,true)}loading(false,btn)}
  $("#iSave").onclick=e=>saveItem(e.currentTarget,"");
  $("#iHw").onclick=e=>{const t=$("#hwTitle").value.trim()||$("#iTopic").value.trim();if(EDIT) return msg("Vazifa uçun yangi savol kiriting (tahrirlaş rejimidan çiqing).",true);saveItem(e.currentTarget,t)};
  /* --- vazifa: muddat va guruh --- */
  const toLocalInput=t=>{const d=new Date(t);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
  function hwView(){const it=HW?HW.ids.map(id=>allItems().find(x=>x.id===id)).filter(Boolean):[];
    $("#hwGroups").innerHTML=GROUPS.length?GROUPS.map(g=>`<label class="chk"><input type="checkbox" value="${esc(g.id)}" ${g.id===$("#hwView").value?"checked":""}> ${esc(g.title)}</label>`).join("")+`<small class="hint">Belgilangan guruhlarga beriladi. Heç biri belgilanmasa — sizning hamma guruhlaringizga.</small>`:`<small class="hint">Bot guruhga ulangaç, guruhlar şu yerda çiqadi.</small>`;
    $("#hwDue").value=HW&&HW.due?toLocalInput(HW.due):"";
    $("#hwNow").innerHTML=HW?`<div class="hw-t">📌 ${esc(HW.title)} <small>${dt(HW.at)}</small></div>
      <div class="hw-due">${HW.due?`⏰ Muddat: <b>${dt(HW.due)}</b>`:"⏰ Muddat qöyilmagan — #Homework postidagi muddat işlatiladi"} · 👥 ${HW.groups&&HW.groups.length?HW.groups.map(id=>esc((GROUPS.find(g=>g.id===id)||{}).title||id)).join(", "):"hamma guruh"}</div>${it.map(itemHTML).join("")}`:`<div class="ck-msg">Bu guruhda hozirça vazifa yöq.</div>`}
  $("#hwView").onchange=()=>{HW=HWS[$("#hwView").value]||null;hwView();list()};
  $("#hwDueSave").onclick=async e=>{if(!HW) return msg("Avval vazifa bering.",true);const btn=e.currentTarget;loading(true,btn,"…");
    try{await post("/teacher/homework",{tcode:T(),kind:KIND,onlyDue:true,due:dueVal(),groups:grpVal()});msg("✅ Muddat va guruh saqlandi. Bot muddatga 12, 3 va 1 soat qolganda eslatadi. Muddat böş qolsa — keyingi dars boşlanişi.");await load()}catch(err){msg("❌ "+err.message,true)}loading(false,btn)};
  $("#hwAppend").onclick=async e=>{if(!SEL.size) return msg("Avval Baza bölimida savollarni belgilang.",true);const btn=e.currentTarget;loading(true,btn,"…");
    try{const j=await post("/teacher/homework",{tcode:T(),kind:KIND,ids:[...SEL],title:$("#hwTitle").value.trim(),append:true,due:dueVal(),groups:grpVal()});msg(`✅ Joriy vazifaga qöşildi (jami ${j.count} ta savol).`);await load()}catch(err){msg("❌ "+err.message,true)}loading(false,btn)};
  $("#hwFromSel").onclick=async e=>{if(!SEL.size) return msg("Avval Baza bölimida savollarni belgilang.",true);const btn=e.currentTarget;loading(true,btn,"…");
    try{await post("/teacher/homework",{tcode:T(),kind:KIND,ids:[...SEL],title:$("#hwTitle").value.trim()||"Uyga vazifa",due:dueVal(),groups:grpVal()});msg("✅ Belgilangan savollar uyga vazifa qilindi.");await load()}catch(err){msg("❌ "+err.message,true)}loading(false,btn)};
  /* --- exam: guruh, muddat, savol tanlash --- */
  let XSEL=new Set(),XEDIT=null,XSRC="hw";const XOPEN=new Set();
  const ptag=x=>(x.part||x.wtype).replace("T","Task ");
  const byId=()=>{const m={};allItems().forEach(x=>m[x.id]=x);return m};
  function exReset(){XSEL=new Set();XEDIT=null;if($("#exName")){$("#exName").value="";$("#exFrom").value="";$("#exDue").value="";$("#exOpenNow").checked=false;$("#exFormT").textContent="📝 Yangi imtihon";$("#exCancel").hidden=true;$("#exSave").textContent="💾 Imtihonni saqlaş"}}
  const XGR=()=>[...GROUPS,...(CGR?[CGR]:[])];
  function exGroupsView(sel){$("#exGroups").innerHTML=XGR().length?XGR().map(g=>`<label class="chk"><input type="checkbox" value="${esc(g.id)}" ${sel.includes(g.id)?"checked":""}> ${esc(g.title)}</label>`).join(""):`<small class="hint">Guruhlar yöq — imtihon hammaga körinadi.</small>`}
  const exGids=()=>$$("#exGroups input:checked").map(x=>x.value);
  function exCount(){const M=byId();const c={};[...XSEL].forEach(id=>{const x=M[id];if(x){const k=PNAME[x.part||x.wtype]||ptag(x);c[k]=(c[k]||0)+1}});
    const miss=partsOf(KIND).filter(p=>![...XSEL].some(id=>M[id]&&(M[id].part||M[id].wtype)===p)).map(p=>PNAME[p]);
    $("#exCount").innerHTML=`<b>${XSEL.size} ta tanlangan</b>${Object.keys(c).length?" · "+Object.entries(c).map(([k,v])=>`${esc(k)}: ${v}`).join(" · "):""}${XSEL.size&&miss.length?` <span style="color:#a33">· ⚠️ yöq: ${miss.map(esc).join(", ")}</span>`:""}`}
  const xrow=(x,used)=>`<label class="xi ${used?"used":""}"><input type="checkbox" data-x="${x.id}" ${XSEL.has(x.id)?"checked":""}><span class="pp">${esc(ptag(x))}</span><span>${esc(keyOf(x).slice(0,150))}${(x.part==="1.2"||x.part==="2")&&!(x.images||[]).length?" <em class='noimg'>rasm yöq</em>":""}</span></label>`;
  const grpBox=(ids,key)=>{const on=ids.filter(id=>XSEL.has(id)).length;return `<input type="checkbox" data-xg="${esc(key)}" data-ids="${esc(ids.join(","))}" ${ids.length&&on===ids.length?"checked":""} ${on&&on<ids.length?"data-part=\"1\"":""}>`};
  function exPick(){const M=byId();const q=($("#exQ").value||"").toLowerCase().trim(),pf=$("#exPart").value;let h="";const VIS=[];
    if(XSRC==="hw"){
      const gs=GROUPS.filter(g=>(HIST[g.id]||[]).length);
      h=gs.map(g=>`<div class="gh">👥 ${esc(g.title)}</div>`+(HIST[g.id]||[]).map((w,k)=>{const its=w.ids.map(id=>M[id]).filter(Boolean);if(!its.length)return"";its.forEach(x=>VIS.push(x.id));
        const key="h:"+g.id+":"+w.at;return `<details data-o="${esc(key)}" ${XOPEN.has(key)?"open":""}><summary>${grpBox(its.map(x=>x.id),key)} 📌 ${esc(w.title)} <small>${dt(w.at)} · ${its.length} ta savol · ${[...new Set(its.map(ptag))].join(", ")}</small></summary>${its.map(x=>xrow(x)).join("")}</details>`}).join("")).join("")
        ||`<div class="ck-msg">Bu bölimda (${KIND==="writing"?"Writing":"Speaking"}) guruhlarga berilgan vazifalar hali yöq. «📚 Töliq baza»dan tanlang.</div><p class="hint">Vazifalar röyxati şu yangilanişdan boşlab yiğiladi (avvalgilaridan faqat hozirgi joriy vazifa körinadi). Eski vazifalar mavzu nomi bilan bazada turibdi — «Töliq baza»da mavzu böyiça topasiz.</p>`;
    } else {
      const L=allItems().filter(x=>(!pf||(x.part||x.wtype)===pf)&&(!q||keyOf(x).toLowerCase().includes(q)||String(x.topic||"").toLowerCase().includes(q)));L.forEach(x=>VIS.push(x.id));
      const usedIds=new Set(Object.values(HIST).flat().flatMap(w=>w.ids));
      h=partsOf(KIND).filter(pp=>L.some(x=>(x.part||x.wtype)===pp)).map(pp=>{const LP=L.filter(x=>(x.part||x.wtype)===pp);const G={};LP.forEach(x=>(G[x.topic]=G[x.topic]||[]).push(x));const pk="p:"+pp;
        return `<details data-o="${esc(pk)}" ${q||pf||XOPEN.has(pk)?"open":""}><summary>${grpBox(LP.map(x=>x.id),pk)} ${esc(PNAME[pp])} <small>${LP.length} ta · ${Object.keys(G).length} mavzu</small></summary>`+
          Object.keys(G).sort().map(t=>{const tk="t:"+pp+"|"+t;return `<details data-o="${esc(tk)}" style="margin-left:18px" ${q||XOPEN.has(tk)?"open":""}><summary>${grpBox(G[t].map(x=>x.id),tk)} ${esc(t)} <small>${G[t].length}</small></summary>${G[t].map(x=>xrow(x,usedIds.has(x.id))).join("")}</details>`}).join("")+`</details>`}).join("")||`<div class="ck-msg">Savol topilmadi.</div>`;
    }
    $("#exPick").innerHTML=h;$("#exPick").dataset.vis=[...new Set(VIS)].join(",");
    $$("#exPick [data-part]").forEach(c=>c.indeterminate=true);exCount()}
  function examView(){if(!$("#exPick"))return;
    if(!XEDIT&&!$("#exGroups").children.length) exGroupsView(GROUPS.length===1?[GROUPS[0].id]:[]);
    $("#exPart").innerHTML=`<option value="">Barça bölimlar</option>`+partsOf(KIND).map(p=>`<option value="${p}">${PNAME[p]} (${(BANK[p]||[]).length})</option>`).join("");
    exPick();
    const now=Date.now(),gn=ids=>ids&&ids.length?ids.map(id=>esc((XGR().find(g=>g.id===id)||{}).title||(String(id).startsWith("cand:")?"talabgorlar":"boshqa guruh"))).join(", "):"hamma guruh";
    const st=e=>!e.active?`<span class="exst off">⚪ yopiq — öquvçilar körmaydi</span>`:e.from&&now<e.from?`<span class="exst wait">⏳ ${dt(e.from)} da ochiladi</span>`:e.due&&now>e.due?`<span class="exst end">⌛ muddati tugagan</span>`:`<span class="exst on">🟢 ochiq</span>`;
    $("#exList").innerHTML=EXAMS.length?EXAMS.slice().sort((a,b)=>b.at-a.at).map(e=>`<div class="ck-asg t"><div><b>${esc(e.name)}</b>${st(e)}<span class="exmeta">👥 ${gn(e.gids)} · ${e.ids.length} ta savol${e.from?` · 🟢 ${dt(e.from)}`:""}${e.due?` · ⏰ ${dt(e.due)} gacha`:""}</span></div>
     <div class="t-acts"><button data-xed="${e.id}">✏️ Tahrirlash</button><button data-xtog="${e.id}">${e.active?"Yopiş":"Oçiş"}</button><button data-xdel="${e.id}">🗑</button></div></div>`).join(""):`<div class="ck-msg">Hali imtihon yöq.</div>`}
  $$(".exsrc button").forEach(b=>b.onclick=()=>{XSRC=b.dataset.src;$$(".exsrc button").forEach(x=>x.classList.toggle("on",x===b));$("#exBankF").hidden=XSRC!=="bank";exPick()});
  $("#exQ").oninput=exPick;$("#exPart").onchange=exPick;
  $("#exGAll").onclick=()=>{const cs=$$("#exGroups input");const all=cs.every(c=>c.checked);cs.forEach(c=>c.checked=!all)};
  $("#exPick").addEventListener("toggle",e=>{const d=e.target;if(d.matches&&d.matches("details[data-o]"))d.open?XOPEN.add(d.dataset.o):XOPEN.delete(d.dataset.o)},true);
  $("#exPick").addEventListener("click",e=>{if(e.target.matches("summary input"))e.stopPropagation()},true);
  $("#exPick").addEventListener("change",e=>{const c=e.target;if(c.dataset.x){c.checked?XSEL.add(c.dataset.x):XSEL.delete(c.dataset.x)}
    else if(c.dataset.ids!==undefined){c.dataset.ids.split(",").filter(Boolean).forEach(id=>c.checked?XSEL.add(id):XSEL.delete(id))} exPick()});
  $("#exSelAll").onclick=()=>{($("#exPick").dataset.vis||"").split(",").filter(Boolean).forEach(id=>XSEL.add(id));exPick()};
  $("#exSelNone").onclick=()=>{XSEL.clear();exPick()};
  $("#exCancel").onclick=()=>{exReset();exGroupsView(GROUPS.length===1?[GROUPS[0].id]:[]);exPick()};
  const tsOf=id=>{const v=$(id).value;return v?new Date(v).getTime():null};
  $("#exSave").onclick=async e=>{const name=$("#exName").value.trim();if(!name) return msg("Imtihon nomini yozing (masalan: Dekabr mock).",true);if(!XSEL.size) return msg("Kamida bitta savol tanlang.",true);
    const from=tsOf("#exFrom"),due=tsOf("#exDue");if(from&&due&&due<=from) return msg("Tugaş vaqti oçiliş vaqtidan keyin bölişi kerak.",true);
    const btn=e.currentTarget;loading(true,btn,"Saqlanmoqda…");
    try{const body={tcode:T(),kind:KIND,name,ids:[...XSEL],gids:exGids(),from,due};if(XEDIT)body.id=XEDIT.id;const auto=!!(from||due);if($("#exOpenNow").checked||auto)body.active=true; // vaqt qo'yilgan bo'lsa — o'sha vaqtda o'zi ochiladi
      await post("/teacher/exam/save",body);msg(`✅ "${name}" saqlandi${from&&from>Date.now()?` — ${dt(from)} da özi oçiladi${due?`, ${dt(due)} da yopiladi`:""}`:$("#exOpenNow").checked||auto?` va oçildi${due?` (${dt(due)} gacha)`:""}`:" (yopiq — röyxatdan «Oçiş» bilan oçing)"}.`);exReset();exGroupsView(GROUPS.length===1?[GROUPS[0].id]:[]);await load()}catch(err){msg("❌ "+err.message,true)}loading(false,btn)};
  $("#exList").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;
    const ex=EXAMS.find(x=>x.id===(b.dataset.xed||b.dataset.xtog||b.dataset.xdel));if(!ex)return;
    if(b.dataset.xed){XEDIT=ex;XSEL=new Set(ex.ids);$("#exName").value=ex.name;$("#exFrom").value=ex.from?toLocalInput(ex.from):"";$("#exDue").value=ex.due?toLocalInput(ex.due):"";$("#exOpenNow").checked=!!ex.active;
      exGroupsView(ex.gids||[]);$("#exFormT").textContent="✏️ Tahrirlash: "+ex.name;$("#exCancel").hidden=false;$("#exSave").textContent="💾 Özgarişni saqlaş";exPick();$("#exForm").scrollIntoView({behavior:"smooth"});return}
    if(b.dataset.xtog){if(!ex.active&&ex.due&&Date.now()>ex.due&&!confirm("Muddati tugagan — oçilsa ham öquvçilar körmaydi. Avval ✏️ Tahrirlaş orqali muddatni özgartiring. Baribir oçilsinmi?"))return;
      await post("/teacher/exam/save",{tcode:T(),kind:KIND,id:ex.id,name:ex.name,ids:ex.ids,active:!ex.active})}
    if(b.dataset.xdel){if(!confirm("Imtihon öçirilsinmi?"))return;await post("/teacher/exam/delete",{tcode:T(),id:ex.id});if(XEDIT&&XEDIT.id===ex.id)exReset()}
    await load()});
  /* --- o'quvchilar --- */
  async function loadStudents(){const j=await post("/teacher/groups",{tcode:T()});const S=j.students||[];
    $("#stuList").innerHTML=(j.groups||[]).length?j.groups.map(g=>{const L=S.filter(s=>s.gid===g.id),LL=S.filter(s=>s.gid==="left:"+g.id);return `<details class="tg" open><summary>📚 ${esc(g.title)} <small>${L.length}</small></summary>
      <table class="rep-tb"><tr><th>#</th><th>Öquvçi</th><th>PIN</th><th>Topic</th><th>Holat</th><th></th></tr>${L.map((s,i)=>`<tr${s.frozen?' style="opacity:.6"':""}><td>${i+1}</td><td>${esc(s.name)}</td><td><b>${esc(s.pin)}</b></td><td>${s.thread?"✅":"⚠️ ulanmagan"}</td><td><button data-fz="${esc(s.id)}" data-v="${s.frozen?0:1}">${s.frozen?"❄️ Muzlatilgan · oçiş":"🟢 Faol · muzlatish"}</button></td><td><button data-lv="${esc(s.id)}" data-n="${esc(s.name)}" title="Guruhdan çiqariş">🚪 Çiqariş</button></td></tr>`).join("")}</table>
      ${LL.length?`<details class="tg-left"><summary>♻️ Çiqarilganlar <small>${LL.length}</small></summary><table class="rep-tb">${LL.map(s=>`<tr style="opacity:.7"><td>${esc(s.name)}</td><td>${esc(s.pin)}</td><td>🚪 ${s.left?new Date(s.left).toLocaleDateString("uz"):""} · saytda muzlatilgan</td><td><button data-lvb="${esc(s.id)}">↩️ Qaytarish</button></td></tr>`).join("")}</table></details>`:""}</details>`}).join("")
      :`<div class="ck-msg">Hali guruh yöq. Telegram'da <b>Support Teacher</b> botni guruhga qöşib admin qiling — öquvçilar va PIN'lar şu yerda çiqadi.</div>`}
  $("#stuList").addEventListener("click",async e=>{const lb=e.target.closest("button[data-lv],button[data-lvb]");
    if(lb){if(lb.dataset.lv&&!confirm(`«${lb.dataset.n}» guruhdan çiqarilsinmi?\nRöyxatdan olinadi va saytda avtomatik muzlatiladi. Keyin «♻️ Çiqarilganlar»dan qaytariş mumkin.`))return;lb.disabled=true;
      try{await post("/teacher/stu/leave",{tcode:T(),id:lb.dataset.lv||lb.dataset.lvb,back:!!lb.dataset.lvb});await loadStudents()}catch(err){alert(err.message);lb.disabled=false}return}
    const b=e.target.closest("button[data-fz]");if(!b)return;b.disabled=true;
    try{await post("/teacher/stu/freeze",{tcode:T(),id:b.dataset.fz,frozen:b.dataset.v==="1"});await loadStudents()}catch(err){alert(err.message);b.disabled=false}});
  /* --- 👤 talabgorlar --- */
  let CANDS=[],CGROUPS=[];
  async function loadCands(){try{const j=await post("/teacher/cands",{tcode:T()});CANDS=j.cands||[];CGROUPS=j.groups||[];candView()}catch(err){$("#cdList").innerHTML=`<div class="ck-msg err">❌ ${esc(err.message)}</div>`}}
  function candView(){const now=Date.now();
    $("#cdList").innerHTML=CANDS.length?`<table class="rep-tb"><tr><th>Talabgor</th><th>Kod</th><th>Ruxsat · limit</th><th>Muddat</th><th></th></tr>${CANDS.map(c=>`<tr${c.frozen?' style="opacity:.6"':""}>
      <td><b>${esc(c.name)}</b>${c.phone?`<small style="display:block">📞 ${esc(c.phone)}</small>`:""}</td><td><b style="font-size:17px;letter-spacing:1px">${esc(c.code)}</b></td>
      <td>${c.perms.exam?"📝 Exam ":""}${c.perms.baza?"📚 Baza":""}${!c.perms.exam&&!c.perms.baza?"—":""}<small style="display:block">✍️ ${c.uw||0}/${c.lw} · 🎤 ${c.us||0}/${c.ls}</small></td>
      <td>${c.frozen?"❄️ muzlatilgan":now>c.until?"⌛ tugagan":dt(c.until)+" gacha"}</td>
      <td class="cd-acts"><button data-ce="${esc(c.id)}">✏️</button> <button data-cf="${esc(c.id)}">${c.frozen?"▶️":"❄️"}</button> <button data-cmv="${esc(c.id)}" title="Guruhga ötkaziş">➡️</button> <button data-cx="${esc(c.id)}">🗑</button></td></tr>`).join("")}</table>`
      :`<div class="ck-msg">Hali talabgor yöq. Yuqoridagi forma orqali qöşing.</div>`}
  const cdForm=c=>{c=c||{perms:{exam:true,baza:false},lw:2,ls:2};$("#cdId").value=c.id||"";$("#cdName").value=c.name||"";$("#cdPhone").value=c.phone||"";$("#cdDays").value=c.id?"":"7";
    $("#cdLw").value=c.lw;$("#cdLs").value=c.ls;$("#cdExam").checked=!!c.perms.exam;$("#cdBaza").checked=!!c.perms.baza;$("#cdReset").checked=false;$("#cdFormT").textContent=c.id?"✏️ "+c.name+" — tahrirlash":"➕ Yangi talabgor";$("#cdCancel").hidden=!c.id;$("#cdDaysL").textContent=c.id?"Muddatni uzaytiriş (kun, böş — özgarmaydi)":"Muddat (kun)";$("#cdResetL").hidden=!c.id};
  $("#cdSave").onclick=async()=>{const id=$("#cdId").value;const body={tcode:T(),name:$("#cdName").value.trim(),phone:$("#cdPhone").value.trim(),lw:+$("#cdLw").value||0,ls:+$("#cdLs").value||0,exam:$("#cdExam").checked,baza:$("#cdBaza").checked};
    if($("#cdDays").value)body.days=+$("#cdDays").value;if(id){body.id=id;if($("#cdReset").checked)body.reset=true}
    if(!body.name)return alert("Ismini yozing.");if(!body.exam&&!body.baza)return alert("Kamida bitta ruxsat (Exam yoki Baza) belgilang.");
    try{const j=await post("/teacher/cand/save",body);cdForm();await loadCands();if(!id)alert(`✅ ${j.cand.name} — kod: ${j.cand.code}`)}catch(err){alert(err.message)}};
  $("#cdCancel").onclick=()=>cdForm();
  $("#cdList").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const id=b.dataset.ce||b.dataset.cf||b.dataset.cmv||b.dataset.cx;const c=CANDS.find(x=>x.id===id);if(!c)return;
    try{if(b.dataset.ce){cdForm(c);$("#cdForm").scrollIntoView({behavior:"smooth"});return}
      if(b.dataset.cf)await post("/teacher/cand/save",{tcode:T(),id,frozen:!c.frozen});
      if(b.dataset.cmv){if(!CGROUPS.length)return alert("Guruhingiz yöq.");const n=prompt(`${c.name} qaysi guruhga ötkazilsin? Raqamini yozing:\n`+CGROUPS.map((g,i)=>`${i+1}. ${g.title}`).join("\n"),"1");const g=CGROUPS[(+n||0)-1];if(!g)return;
        const j=await post("/teacher/cand/move",{tcode:T(),id,gid:g.id});alert(`✅ ${c.name} → ${g.title}. Yangi PIN: ${j.student.pin}`)}
      if(b.dataset.cx){if(!confirm(`${c.name} öçirilsinmi? Kodi işlamay qoladi (natijalari qoladi).`))return;await post("/teacher/cand/del",{tcode:T(),id})}
      await loadCands()}catch(err){alert(err.message)}});
  /* --- 🕓 faoliyat --- */
  const EV={login:["🔑","Saytga kirdi"],start:["▶️","Boshladi"],answer:["🎙","Savolga javob"],away:["🚪","Sahifadan çiqib ketdi"],resume:["🔄","Davom ettirdi"],photo:["📷","Rasm yukladi"],
    submit:["📨","Topshirdi"],graded:["🤖","AI baholadi"],sent:["📤","Telegram'ga tuşdi"],sent_ok:["✅","Jo'natish tasdiqlandi"],send_dup:["♻️","Qayta jönatişga urindi (takrorlanmadi)"],send_fail:["⚠️","Jo'natish xatosi"],
    outbox_sent:["📤","Navbatdagi natija keyinroq yuborildi"],pron_try:["🎤","Talaffuz mashqi"],pron_sent:["🗣","Talaffuz natijasini yubordi"],pron_missed:["⏰","Talaffuz maşqini qilmadi (bot eslatdi)"],error:["❌","Xato"],leave:["👋","Sahifani yopdi"]};
  const tm=t=>{const d=new Date(t);return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`};
  const evText=e=>{const x=[];if(e.mode)x.push(MODES[e.mode]||e.mode);if(e.title)x.push(e.title);if(e.page)x.push(e.page==="speaking"?"Speaking":"Writing");if(e.kind)x.push(e.kind==="speaking"?"Speaking":"Writing");
    if(e.q)x.push(`${e.q}/${e.of} savol${e.part?" (Part "+e.part+")":""}${e.empty?" — ❌ jim":""}${e.how==="skip"?" · erta tugatdi":""}`);if(e.n&&!e.q)x.push(e.n+" ta");if(e.score!=null)x.push(`ball: ${fmt(e.score)}/${e.max}`);
    if(e.word)x.push(`${e.word} — ${e.score}%`);if(e.sec)x.push(e.sec+" s");if(e.videos!=null)x.push(`🎥${e.videos} · 📄${e.pages}${e.auto?" · avtomatik":""}`);if(e.avg)x.push("örtaça "+e.avg+"%");if(e.msg)x.push(e.msg);if(e.done!=null)x.push(`${e.done}/${e.of} bajarilgan`);
    return x.map(esc).join(" · ")};
  async function loadAI(){const box=$("#aiBox");box.innerHTML=`<div class="ck-load"><div class="ck-spin"></div><span>Yuklanmoqda…</span></div>`;
    try{const j=await post("/teacher/ai",{tcode:T()});const t=j.days[0];
      const kRows=Object.entries(t.keys).sort().map(([k,o])=>`<tr><td>Kalit ${esc(k)}</td><td>✅ ${o.ok}</td><td>${o.limit?"⛔ "+o.limit:"—"}</td><td>${o.err?"⚠️ "+o.err:"—"}</td><td>${Object.entries(o.m).map(([m,n])=>esc(m.replace("gemini-",""))+": "+n).join(", ")||"—"}</td></tr>`).join("");
      const c=j.cap,bar=(u,m)=>{const p=m?Math.min(100,Math.round(u/m*100)):0;return `<div style="display:flex;border-radius:7px;overflow:hidden;height:22px;margin:4px 0 2px;font:600 12px/22px system-ui;color:#fff"><div style="width:${p}%;background:#c62828;text-align:center;white-space:nowrap">${p>=12?p+"%":""}</div><div style="flex:1;background:#1e63c4;text-align:center;white-space:nowrap">${100-p>=12?(100-p)+"%":""}</div></div><div class="hint" style="margin:0 0 8px">🔴 ishlatildi ${p}% · 🔵 qoldi ${100-p}%</div>`};
      box.innerHTML=`<h3 style="margin:8px 0">🧮 Taxminiy kunlik imkoniyat — ${c.n} ta kalit</h3>
      <div><b>Asosiy model</b> (writing, speaking, shadowing): qoldi <b>~${c.rf} / ${c.cf}</b> <span class="hint">(ishlatildi ${c.uf})</span></div>${bar(c.uf,c.cf)}
      <div><b>Yengil model</b> (talaffuz, feedback, Speaking kuni): qoldi <b>~${c.rl} / ${c.cl}</b> <span class="hint">(ishlatildi ${c.ul})</span></div>${bar(c.ul,c.cl)}
      <p class="hint">Taxminiy: Google'ning bepul limiti (1 kalit ≈ 250 asosiy + 1000 yengil sörov/kun). Asosiy tugasa bot özi yengil modelga ötadi.</p>
      <h3 style="margin:8px 0">Bugun: ${t.total} ta sörov · ${j.keys} ta kalit ulangan</h3>
      <table class="ck-tab"><tr><th>Bölim</th><th>So'rov</th></tr>${t.feat.map(([k,n])=>`<tr><td>${esc(k)}</td><td><b>${n}</b></td></tr>`).join("")||`<tr><td colspan=2>Hali yöq</td></tr>`}</table>
      <h3 style="margin:12px 0 6px">Kalitlar böyiça (bugun)</h3><table class="ck-tab"><tr><th>Kalit</th><th>Muvaffaqiyatli</th><th>Limit tugagan</th><th>Xato</th><th>Modellar</th></tr>${kRows||`<tr><td colspan=5>Hali yöq</td></tr>`}</table>
      <h3 style="margin:12px 0 6px">Oxirgi 7 kun</h3><table class="ck-tab"><tr><th>Sana</th><th>Jami</th><th>Eng ko'p</th></tr>${j.days.map(d=>`<tr><td>${esc(d.d.slice(8,10)+"."+d.d.slice(5,7))}</td><td><b>${d.total}</b></td><td>${d.feat.slice(0,3).map(([k,n])=>esc(k)+" "+n).join(", ")||"—"}</td></tr>`).join("")}</table>`}
    catch(e){box.innerHTML=`<div class="ck-msg bad">❌ ${esc(e.message)}</div>`}}
  $("#aiRef").onclick=loadAI;
  async function loadLog(){const day=$("#lgDate").value,q=$("#lgQ").value.trim();$("#lgList").innerHTML=`<div class="ck-load"><div class="ck-spin"></div><span>Yuklanmoqda…</span></div>`;
    try{const j=await post("/teacher/log",{tcode:T(),date:day,q});
      $("#lgList").innerHTML=j.students.length?j.students.map(st=>{const evs=st.events.slice().sort((a,b)=>a.at-b.at).filter(e=>e.t!=="pron_try"||$("#lgPron").checked);
        return `<details class="tg" ${q||j.students.length<4?"open":""}><summary>${esc(st.name)} <small>${esc(st.grp)} · ${st.events.length} ta harakat${st.events.length?` · ${tm(st.events[0].at)}–${tm(st.events[st.events.length-1].at)}`:""}</small></summary>
        ${evs.length?`<table class="rep-tb lg"><tr><th>Vaqt</th><th>Harakat</th><th>Tafsilot</th></tr>${evs.map(e=>`<tr class="ev-${esc(e.t)}"><td>${tm(e.at)}</td><td>${(EV[e.t]||["•",e.t]).join(" ")}</td><td>${evText(e)}</td></tr>`).join("")}</table>`:`<p class="hint">Bu sanada harakat yöq.</p>`}</details>`}).join("")
        :`<div class="ck-msg">Bu sanada heç kim saytda işlamagan${q?" (qidiruv: "+esc(q)+")":""}.</div>`}
    catch(err){$("#lgList").innerHTML=`<div class="ck-msg err">❌ ${esc(err.message)}</div>`}}
  {const d=new Date();$("#lgDate").value=`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`}
  $("#lgDate").onchange=loadLog;$("#lgPron").onchange=loadLog;let lgT;$("#lgQ").oninput=()=>{clearTimeout(lgT);lgT=setTimeout(loadLog,400)};
  $("#lgPrev").onclick=()=>{const d=new Date($("#lgDate").value);d.setDate(d.getDate()-1);$("#lgDate").value=d.toISOString().slice(0,10);loadLog()};
  $("#lgNext").onclick=()=>{const d=new Date($("#lgDate").value);d.setDate(d.getDate()+1);$("#lgDate").value=d.toISOString().slice(0,10);loadLog()};
  /* --- natijalar --- */
  // 📊 guruh diagrammasi: har o'quvchining oxirgi natijasi (75 lik shkala yoki %), bosganda shaxsiy grafigi
  function tDiag(R){const box=$("#rDiag");if(!box)return;if(!R.length){box.innerHTML="";return}
    const nv=r=>r.s75!=null?r.s75/75*100:(r.total||0)/(r.max||5)*100,lab=r=>r.s75!=null?`${r.s75}<small>/75 ${esc(cefrOf(r.s75))}</small>`:`${fmt(r.total)}<small>/${r.max||5}</small>`;
    const by={};R.forEach(r=>{const k=r.sid||r.name;(by[k]=by[k]||[]).push(r)});
    const grs=[...new Set(R.map(r=>r.grp).filter(Boolean))];let G=box.dataset.g||"";if(G&&!grs.includes(G))G="";
    const rows=Object.values(by).map(a=>a.sort((x,y)=>(x.at||0)-(y.at||0))).filter(a=>!G||a[a.length-1].grp===G).map(a=>({a,last:a[a.length-1]})).sort((x,y)=>nv(y.last)-nv(x.last));
    const col=v=>v>=68?"linear-gradient(90deg,#3ad1a0,#1E7A46)":v>=50?"linear-gradient(90deg,#6EA8FF,#2C4FB8)":"linear-gradient(90deg,#FFB36B,#E0601C)";
    const avg=rows.length?rows.reduce((t,x)=>t+nv(x.last),0)/rows.length:0;
    box.innerHTML=`<div class="tdg-h"><b>📊 Guruh diagrammasi</b><span>${rows.length} öquvçi · örtaça <b>${Math.round(avg)}%</b></span></div>
     ${grs.length>1?`<div class="tdg-g">${["",...grs].map(g=>`<button type="button" data-g="${esc(g)}"${g===G?' class="on"':""}>${g?esc(g):"Hammasi"}</button>`).join("")}</div>`:""}
     <div class="tdg-l">${rows.map((x,i)=>{const v=nv(x.last);const sp=x.a.slice(-10).map(nv);const lo=Math.min(...sp)-4,hi=Math.max(...sp)+4;
       const pts=sp.map((y,k)=>`${(6+k*(308/Math.max(1,sp.length-1))).toFixed(1)},${(60-(y-lo)/Math.max(8,hi-lo)*52).toFixed(1)}`).join(" ");
       return `<div class="tdg-it" tabindex="0"><span class="tdg-n">${esc(x.last.name||"—")}</span><div class="tdg-bar"><i style="--w:${v.toFixed(1)}%;--bg:${col(v)};--d:${(i*.06).toFixed(2)}s"></i></div><span class="tdg-v">${lab(x.last)}</span>
        <div class="tdg-x">${sp.length>1?`<svg viewBox="0 0 320 66"><polyline pathLength="1" points="${pts}"/><circle cx="${pts.split(" ").pop().split(",")[0]}" cy="${pts.split(" ").pop().split(",")[1]}" r="4.5"/></svg>`:""}<small>${x.a.length} ta natija · oxirgisi ${dt(x.last.at)}${x.last.grp?" · "+esc(x.last.grp):""}</small></div></div>`}).join("")}</div>`;
    box.querySelectorAll(".tdg-it").forEach(x=>x.onclick=()=>x.classList.toggle("open"));
    box.querySelectorAll(".tdg-g button").forEach(b=>b.onclick=()=>{box.dataset.g=b.dataset.g;tDiag(R)});
    requestAnimationFrame(()=>requestAnimationFrame(()=>box.querySelector(".tdg-l")&&box.querySelector(".tdg-l").classList.add("go")))}
  async function loadResults(){const j=await post("/teacher/results",{tcode:T(),kind:KIND});const R=j.results||[];
    if(!$("#rDiag")){const d=document.createElement("div");d.id="rDiag";d.className="tdg";$("#rTable").before(d)}try{tDiag(R)}catch(e){}
    $("#rTable").innerHTML=R.length?`<table class="rep-tb"><tr><th>Öquvçi</th><th>Rejim</th><th>Ball</th><th>Vaqt</th><th></th></tr>`+R.map(r=>`<tr><td>${esc(r.name)}${r.grp?`<small style="display:block;opacity:.7">${esc(r.grp)}</small>`:""}</td>
      <td>${esc(MODES[r.mode]||"")}<small style="display:block;opacity:.7">${esc(r.title||"")}</small></td>
      <td><b>${fmt(r.total)} / ${r.max||5}</b>${r.s75!=null?` · <b>${r.s75}</b>/75 <small>${esc(cefrOf(r.s75))}</small>`:""}${brk(r)}${r.off?' ⚠️':""}${r.miss?' <span title="Javob berilmagan savol bor">❌</span>':""}${r.late?' <span title="Kech topshirilgan">⏰</span>':""}${r.away&&r.away.n?` <span title="Imtihondan chiqib ketgan">🚪${r.away.n}× (${Math.round(r.away.s)} s)</span>`:""}${r.sent?' <span title="Telegramga yuborilgan">📤</span>':""}${r.parts?`<small style="display:block;opacity:.7">Part ${esc(r.parts)}</small>`:""}</td><td>${dt(r.at)}</td>
      <td><button data-k="${esc(r.key)}">👁</button> <button data-x="${esc(r.key)}">🗑</button></td></tr>`).join("")+`</table>`:`<div class="ck-msg">Hali natija yöq.</div>`;$("#ckResult").hidden=true}
  $("#rTable").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.k){const d=await post("/teacher/result",{tcode:T(),key:b.dataset.k});let clips=null;
      if(d.audio_key&&Date.now()<(d.audio_until||0)){try{const a=await post("/teacher/audio",{tcode:T(),key:d.audio_key});
        clips=a.clips.map(c=>{const bin=atob(c.audio);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return {blob:new Blob([u],{type:(c.mime||"audio/webm").split(";")[0]})}})}catch(_){}}
      d.can_send=false;showReport($("#ckResult"),d,clips)}
    if(b.dataset.x){if(!confirm("Natija öçirilsinmi?"))return;await post("/teacher/delresult",{tcode:T(),key:b.dataset.x});b.closest("tr").remove()}});
}
window.__AOK={showReport,a4Pages,tgCaption}; // kechki render (GitHub Actions) uchun
})();
