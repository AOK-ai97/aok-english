/* Speaking Run — AOK English. Arradan qochib, savollarga ovoz bilan to'liq javob berish. */
(function(){
"use strict";
const API=(window.AOK_API||"").replace(/\/$/,"");
const $=id=>document.getElementById(id);
const N=15, BASE=15, CAP=18;
let AUTH={}, ME=null, QS=[], SPARE=[], idx=0, lives=3, gap=BASE, state="intro", t0=0, last=0, raf=0, best=null;
let stream=null, rec=null, chunks=[], actx=null, an=null, vad=null, recT0=0;

/* ---- Telegram Mini App (SDK'siz) ---- */
function tgEv(t,d){try{if(window.TelegramWebviewProxy)window.TelegramWebviewProxy.postEvent(t,JSON.stringify(d||{}));else if(window.parent!==window)window.parent.postMessage(JSON.stringify({eventType:t,eventData:d||{}}),"*");}catch(e){}}
function haptic(type){try{if(navigator.vibrate)navigator.vibrate(type==="error"?[60,40,60]:type==="heavy"?120:30);}catch(e){}tgEv("web_app_trigger_haptic_feedback",type==="error"||type==="success"?{type:"notification",notification_type:type}:{type:"impact",impact_style:type==="heavy"?"heavy":"light"});}
tgEv("web_app_ready");tgEv("web_app_expand");tgEv("web_app_setup_swipe_behavior",{allow_vertical_swipe:false});

/* ---- kirish ---- */
(function(){const sp=new URLSearchParams(location.search);const h=new URLSearchParams(location.hash.slice(1));
  if(sp.get("rt"))AUTH.rt=sp.get("rt");else if(h.get("tgWebAppData"))AUTH.tg=h.get("tgWebAppData");
  if(!AUTH.rt&&!AUTH.tg){try{const r=localStorage.getItem("aok_run_rt");if(r)AUTH.rt=r;}catch(e){}}})();
async function api(p,body){const r=await fetch(API+p,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({lang:(window.AOK_I18N&&AOK_I18N.lang)||"uz",...AUTH,...body})});let j={};try{j=await r.json();}catch(e){}if(!r.ok&&!j.error)j.error="Tarmoq xatosi ("+r.status+")";j._st=r.status;return j;}

/* ---- ovoz effektlari ---- */
let ac=null;function beep(f,d,type,v){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type=type||"sine";o.frequency.value=f;g.gain.value=v||.12;o.connect(g);g.connect(ac.destination);const t=ac.currentTime;g.gain.setValueAtTime(v||.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d);}catch(e){}}
const sGood=()=>{beep(660,.12,"triangle");setTimeout(()=>beep(990,.18,"triangle"),110);};
const sBad=()=>beep(170,.3,"sawtooth",.09);
const sHit=()=>{beep(120,.45,"sawtooth",.16);setTimeout(()=>beep(80,.4,"square",.1),120);};
const sWin=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.22,"triangle"),i*140));

/* ---- arra tishlari ---- */
(function(){let d="";const n=16;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+.5)/n*Math.PI*2,c=(i+1)/n*Math.PI*2;const p=(r,x)=>(r*Math.cos(x)).toFixed(1)+" "+(r*Math.sin(x)).toFixed(1);d+=(i?"L":"M")+p(40,a)+"L"+p(56,a+.12)+"L"+p(44,b)+"L"+p(40,c);}$("teeth").setAttribute("d",d+"Z");})();

/* ---- UI ---- */
function hearts(){$("lives").textContent="❤️".repeat(lives)+"🖤".repeat(3-lives);}
function prog(){const p=idx/N*100;$("pbar").style.width=p+"%";$("pman").style.left=p+"%";$("qn").textContent=idx+"/"+N;
  $("runner").style.left=(56+idx/N*10)+"%";$("finish").style.right=idx>=N-2?(idx>=N?"14%":"-10px"):"-80px";}
function pop(t,c){const e=$("pop");e.textContent=t;e.style.color=c||"#fff";e.classList.remove("show");void e.offsetWidth;e.classList.add("show");}
function fb(html){$("fb").innerHTML=html;}
const esc=s=>String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function showQ(){const q=QS[idx];if(!q)return;$("q").textContent=q.q;const n=$("need");n.textContent=q.need===2?"🔥 2 ta to'liq gap":"1 ta to'liq gap";n.className="need"+(q.need===2?" two":"");}
function hint(t){$("hint").textContent=t;}
function drawGap(){const g=Math.max(0,gap);$("gapfill").style.width=Math.min(100,g/CAP*100)+"%";$("gapt").textContent=g.toFixed(1)+" s";
  const rl=parseFloat($("runner").style.left)||62;$("saw").style.left=Math.max(-12,rl-8-g/CAP*(rl-6))+"%";
  const near=g<5&&state!=="intro"&&state!=="end";$("saw").classList.toggle("near",near);$("danger").classList.toggle("on",near);}
function speed(){return 1+idx*.05;} // keyingi savollarda arra tezlashadi

/* ---- o'yin sikli ---- */
function loop(t){raf=requestAnimationFrame(loop);const dt=Math.min(.1,(t-(last||t))/1000);last=t;
  if(state==="play"||state==="rec"){gap-=dt*speed();if(gap<=0)caught();}
  drawGap();}
function caught(){lives--;hearts();$("lives").classList.remove("hit");void $("lives").offsetWidth;$("lives").classList.add("hit");
  $("runner").classList.remove("hurt");void $("runner").offsetWidth;$("runner").classList.add("hurt");sHit();haptic("heavy");
  if(lives<=0){gap=0;if(state==="rec")stopRec(true);end(false);return;}
  pop("🪚 Arra yetdi! −❤️","#ff8a80");gap=10;}

/* ---- mikrofon ---- */
async function getMic(){if(stream)return stream;stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
  try{actx=new (window.AudioContext||window.webkitAudioContext)();const src=actx.createMediaStreamSource(stream);an=actx.createAnalyser();an.fftSize=512;src.connect(an);}catch(e){an=null;}return stream;}
function level(){if(!an)return 0;const a=new Uint8Array(an.fftSize);an.getByteTimeDomainData(a);let s=0;for(const v of a){const x=(v-128)/128;s+=x*x;}return Math.sqrt(s/a.length);}
async function startRec(){if(state!=="play")return;
  try{await getMic();}catch(e){fb('<span class="no">🎤 Mikrofonga ruxsat berilmadi.</span> Ruxsat bering yoki ⌨️ orqali yozing.');openTxt();return;}
  if(actx&&actx.state==="suspended")try{await actx.resume();}catch(e){}
  const mt=["audio/webm;codecs=opus","audio/mp4","audio/webm","audio/ogg;codecs=opus"].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
  try{rec=new MediaRecorder(stream,mt?{mimeType:mt,audioBitsPerSecond:32000}:{});}catch(e){fb('<span class="no">Yozib bo\'lmadi.</span> ⌨️ orqali yozing.');openTxt();return;}
  chunks=[];rec.ondataavailable=e=>e.data&&e.data.size&&chunks.push(e.data);rec.onstop=onStop;rec.start(250);recT0=Date.now();
  state="rec";$("mic").className="mic rec";$("micIco").textContent="⏹";hint("🎙 Gapiring… tugatganda bosing");fb("");
  let spoke=0,quiet=0;clearInterval(vad);vad=setInterval(()=>{const l=level();$("mic").style.setProperty("--lv",(1+Math.min(.35,l*3)).toFixed(2));
    if(l>.035){spoke+=.1;quiet=0;}else if(spoke>.6)quiet+=.1;
    const el=(Date.now()-recT0)/1000;if((spoke>.8&&quiet>=1.6&&el>2)||el>30)stopRec();},100);}
function stopRec(discard){clearInterval(vad);$("mic").style.setProperty("--lv",1);if(rec&&rec.state!=="inactive"){rec._discard=!!discard;try{rec.stop();}catch(e){}}}
async function onStop(){const r=rec;rec=null;if(r._discard||state==="end")return;const blob=new Blob(chunks,{type:r.mimeType||"audio/webm"});
  if(blob.size<1500){state="play";resetMic();fb('<span class="no">Hech narsa eshitilmadi — yana bosib gapiring.</span>');return;}
  const b64=await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(",")[1]);fr.readAsDataURL(blob);});
  check({audio:b64,mime:(r.mimeType||"audio/webm").split(";")[0]});}
function resetMic(){$("mic").className="mic";$("micIco").textContent="🎤";hint("Bosing va gapiring");}

/* ---- tekshiruv ---- */
async function check(ans){state="wait";$("scene").classList.add("paused");$("mic").className="mic wait";$("micIco").textContent="⏳";hint("Tekshirilmoqda… (arra to'xtab turibdi)");
  const q=QS[idx];let r;try{r=await api("/run/check",{q:q.q,need:q.need,...ans});}catch(e){r={error:"Internet yo'q"};}
  $("scene").classList.remove("paused");if(state==="end")return;
  if(r.ok){good(r);return;}
  state="play";resetMic();
  if(r.error){if(r.busy){gap=Math.min(CAP,gap+3);fb('<span class="no">🤖 AI band edi — javobingiz hisoblanmadi, qayta ayting (+3 s).</span>');}else fb('<span class="no">⚠️ '+esc(r.error)+'</span>');if(r.login)end(false,true);return;}
  sBad();haptic("error");$("card").classList.remove("shake");void $("card").offsetWidth;$("card").classList.add("shake");
  fb((r.heard?'<span class="heard">“'+esc(r.heard)+'”</span>':"")+'<span class="no">❌ '+esc(r.tip||(q.need===2?"2 ta to'liq gap bilan ayting.":"To'liq gap bilan ayting: I … because …"))+'</span>');}
function good(r){sGood();haptic("success");$("card").classList.remove("good");void $("card").offsetWidth;$("card").classList.add("good");
  fb((r.heard?'<span class="heard">“'+esc(r.heard)+'”</span>':"")+'<span class="ok">✅ '+esc(r.tip||"Zo'r!")+'</span>');
  idx++;prog();pop(["Zo'r! 🔥","Ajoyib! ⚡","Davom et! 💨","Super! ⭐"][idx%4],"#b9f6ca");
  $("scene").classList.add("fast");setTimeout(()=>$("scene").classList.remove("fast"),900);
  if(idx>=N){end(true);return;}
  const nq=QS[idx];gap=Math.min(CAP,Math.max(gap,0)*.3+BASE+(nq.need===2?6:0));
  if(nq.need===2&&QS[idx-1].need===1)setTimeout(()=>pop("🔥 Final: 2 gap!","#ffcc80"),700);
  showQ();state="play";resetMic();}

/* ---- yozib javob ---- */
function openTxt(){$("txt").hidden=false;$("tin").focus();}
$("kbd").onclick=()=>{if($("txt").hidden)openTxt();else $("txt").hidden=true;};
$("txt").onsubmit=e=>{e.preventDefault();const v=$("tin").value.trim();if(!v||state!=="play")return;$("tin").value="";check({text:v});};
$("mic").onclick=()=>{if(state==="play")startRec();else if(state==="rec"){if(Date.now()-recT0<700)return;stopRec();}};
$("skip").onclick=()=>{if(state!=="play"||!SPARE.length)return;const q=QS[idx];QS[idx]={q:SPARE.shift(),need:q.need};SPARE.push(q.q);gap-=3;showQ();fb('<span class="no">🔄 Savol almashtirildi (−3 s)</span>');haptic("light");};

/* ---- boshlash / tugash ---- */
async function load(){const go=$("go");go.disabled=true;go.textContent="⏳ Yuklanmoqda…";$("lerr").textContent="";
  if(!AUTH.rt&&!AUTH.tg&&!AUTH.code){$("login").hidden=false;go.disabled=false;go.textContent="➡️ Kirish";go.onclick=()=>{AUTH.code=$("pin").value.trim();if(AUTH.code)load();};return;}
  const r=await api("/run/start",{}).catch(()=>({error:"Internet yo'q"}));
  if(r.error){if(r.login||r._st===401){delete AUTH.rt;delete AUTH.tg;delete AUTH.code;try{localStorage.removeItem("aok_run_rt");}catch(e){}}$("login").hidden=!!(AUTH.rt||AUTH.tg);$("lerr").textContent=r.error;go.disabled=false;go.textContent=$("login").hidden?"🔄 Qayta urinish":"➡️ Kirish";go.onclick=()=>{if(!$("login").hidden)AUTH.code=$("pin").value.trim();load();};return;}
  ME=r;best=r.best;if(r.rt){AUTH={rt:r.rt};try{localStorage.setItem("aok_run_rt",r.rt);}catch(e){}}
  QS=r.qs;SPARE=r.spare||[];$("login").hidden=true;$("hello").textContent="Salom, "+r.name+"! Arradan qoching — gapirib!";
  $("best").textContent=best?(best.won?"🏆 Rekordingiz: 🏁 "+fmt(best.secs):"🏆 Rekordingiz: "+best.got+"/15"):"";
  go.disabled=false;go.textContent="▶️ Boshlash";go.onclick=start;}
function fmt(s){s=Math.round(s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
async function start(){try{await getMic();}catch(e){}
  idx=0;lives=3;gap=BASE;hearts();prog();showQ();fb("");resetMic();$("txt").hidden=true;$("ov").hidden=true;$("runner").classList.remove("win");
  for(let i=3;i>0;i--){pop(String(i),"#fff");beep(440,.1,"square",.06);await new Promise(r=>setTimeout(r,700));}
  pop("GO! 🏃","#b9f6ca");beep(880,.2,"square",.08);t0=Date.now();state="play";}
async function end(won,quiet){state="end";clearInterval(vad);$("danger").classList.remove("on");resetMic();
  const secs=(Date.now()-t0)/1000;let res=null;
  if(!quiet&&idx>0)res=await api("/run/end",{got:idx,won,secs:Math.round(secs),lives}).catch(()=>null);
  if(won){sWin();$("runner").classList.add("win");confetti();}
  setTimeout(()=>{const b=$("box");const nb=res&&res.better;
    b.innerHTML=won?'<div class="logo">🏁</div><h1>Finish!</h1><div class="big">'+fmt(secs)+'</div><div class="stats"><span>✅ '+idx+'/'+N+'</span><span>'+"❤️".repeat(lives)+'</span></div>'+(nb?'<p class="sub">🏆 Yangi rekord!</p>':"")+'<button type="button" class="go" id="again">🔁 Yana o\'ynash</button>'
      :'<div class="logo">😵<span>🪚</span></div><h1>Arra yetib oldi!</h1><div class="big">'+idx+'/'+N+'</div><p class="sub">'+(idx>=10?"Juda oz qoldi — yana bir urinish! 💪":idx>=5?"Yaxshi! Tezroq va to'liq gap bilan javob bering.":"Qisqa, lekin to'liq gap: I like … because …")+'</p><button type="button" class="go" id="again">🔁 Qayta boshlash</button>';
    $("ov").hidden=false;$("again").onclick=async()=>{const bx=$("box");bx.innerHTML='<div class="logo">🏃</div><h1>Speaking Run</h1><p class="sub">Yangi savollar…</p><button type="button" class="go" id="go" disabled>⏳</button><div class="login" id="login" hidden><input id="pin"><div class="err" id="lerr"></div></div><p class="sub" id="hello" hidden></p><div class="best" id="best"></div>';await load();};},won?1400:700);}
function confetti(){const C=["#ffd54f","#66bb6a","#42a5f5","#ef5350","#ab47bc"];for(let i=0;i<70;i++){const c=document.createElement("i");c.className="conf";c.style.left=Math.random()*100+"vw";c.style.background=C[i%5];c.style.animationDuration=(1.6+Math.random()*1.8)+"s";c.style.animationDelay=Math.random()*.5+"s";document.body.appendChild(c);setTimeout(()=>c.remove(),4200);}}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&(state==="play"||state==="rec")){if(state==="rec")stopRec(true);state="play";resetMic();}});
hearts();prog();drawGap();raf=requestAnimationFrame(loop);load();
})();
