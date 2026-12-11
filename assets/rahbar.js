{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let AC;const snd=k=>{try{AC=AC||new AudioContext();const t=AC.currentTime;const F={ok:[523,659,784],bad:[220,150],tick:[880],end:[392,523,659,784,1046]}[k];F.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=k==='bad'?'sawtooth':'triangle';o.frequency.value=f;g.gain.setValueAtTime(k==='tick'?.06:.18,t+i*.09);g.gain.exponentialRampToValueAtTime(.001,t+i*.09+.25);o.connect(g).connect(AC.destination);o.start(t+i*.09);o.stop(t+i*.09+.3)})}catch(e){}};
const shake=el=>{el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')};
const cv=$('#cf'),cx=cv.getContext('2d');let PP=[];const boom=()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;cv.width=innerWidth;cv.height=innerHeight;PP=Array.from({length:150},()=>({x:innerWidth/2,y:innerHeight/3,vx:(Math.random()-.5)*16,vy:-Math.random()*14-4,c:['#e63b2e','#1f5fbf','#f2c200','#1f8a4c'][Math.random()*4|0],l:90}));const f=()=>{cx.clearRect(0,0,cv.width,cv.height);PP.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.l--;cx.fillStyle=p.c;cx.fillRect(p.x,p.y,9,14)});PP=PP.filter(p=>p.l>0);if(PP.length)requestAnimationFrame(f);else cx.clearRect(0,0,cv.width,cv.height)};f()};

/* ───────── MA'LUMOTLAR ───────── */
const NAMES=["Bunyod Yo'ldoshev","A'zam Mahmudov","Durdona Adilova","Samandar Normuratov","Aziza Shovqiyeva","Suxrob Ismatullayev","Sarvinoz Ibragimova","Alisher Nematullayev","Xabibullo Ne'matov","Sirojiddin Turg'unboyev","Sarvinoz Yunusova","Nilufar Djamoliddinova","Nilufar To'lqinjonova","Durdona Qodirova"];
const FUN=["Muharrirlar","Reporterlar","Agentlar","Detektivlar","Burgutlar","Yölbarslar","Çaqmoqlar","Raketalar","Börilar","Qaldirğoçlar"];
const EM={A:"<b>Sirdaryo Youth Centre:</b> We are opening a film club for teenagers. <b>What films should we show? Which day is best for you?</b>",
          B:"<b>City Library:</b> We are opening a podcast studio for young people. <b>What podcasts would you like to listen to? What time should it be open?</b>"};
const ROUNDS=[
 {id:"r1",nav:"⚖️ 1. Döst yoki rahbar",title:"1-raund · Döstga yoki rahbarga?",lead:"Ibora — döstga xatdami (Task 1.1) yoki rahbargami (Task 1.2)? Öquvçi aytadi, öqituvçi tugmani bosadi.",type:"phr",
  A:[["Dear Sir or Madam,",2],["Hi Alex!",1],["I'm so excited!",1],["I am writing in response to your email about…",2],["Write back soon!",1],["Yours faithfully,",2],["Guess what?",1],["Thank you for considering my opinion.",2],["It's gonna be awesome!",1],["I would like to suggest that…",2]],
  B:[["Take care!",1],["Regarding your first question, …",2],["How's it going?",1],["I would be grateful if you could…",2],["Hey, you won't believe this!",1],["I look forward to your reply.",2],["Miss you lots!",1],["I am writing to express my opinion on…",2],["Cheers,",1],["Kind regards,",2]]},
 {id:"r21",nav:"🧩 2.1 Task 1.1",title:"2.1-raund · Döstga xatni yiğ (Task 1.1)",lead:"Har öquvçi xatning KEYINGI bölagini tanlaydi. Töğri — xatga qöşiladi.",type:"build",
  mA:EM.A,mB:EM.B,
  A:[["Salom","Hi Jack,"],["Kirish","How are you? I just got the email about the new film club."],["His + sabab","Honestly, I feel quite excited about it because I love watching films with friends."],["1-savol","As for your first question, I think they should show comedies and adventure films."],["2-savol","As for the second one, Friday evening is the best day for me."],["Yakun","Anyway, what do you think? Write back soon!"],["Xayr","Take care, Ali"]],
  B:[["Salom","Hi Emma,"],["Kirish","How are you? I just got the email about the new podcast studio."],["His + sabab","Honestly, I feel quite happy about it because I want to record my own podcast."],["1-savol","As for your first question, I would like to listen to podcasts about music and travel."],["2-savol","As for the second one, it should be open after school, from 3 to 7 pm."],["Yakun","Anyway, what do you think? Write back soon!"],["Xayr","Take care, Malika"]]},
 {id:"r22",nav:"🧩 2.2 Task 1.2",title:"2.2-raund · Rahbarga xatni yiğ (Task 1.2)",lead:"Endi öşa emailga — rahbarga rasmiy xat. Javob → sabab → misol!",type:"build",mA:EM.A,mB:EM.B,
  A:[["Salom","Dear Sir or Madam,"],["Kirish","I am writing in response to your email about the new film club."],["His + sabab","I feel quite enthusiastic about this, as teenagers in our town have few places to meet."],["1-savol: javob → sabab → misol","Regarding your first question, I believe the club should show films about real heroes. This is mainly because such films inspire young people. For example, my classmates still talk about a film on a young inventor."],["2-savol: javob → sabab → misol","As for your second question, Friday evening would be the best day. The reason for this is that students have no homework for Saturday. For instance, the sports hall is always full on Friday evenings."],["Rahmat","Thank you for considering my opinion."],["Xayr","Yours faithfully,"],["Töliq ism","Ali Valiyev"]],
  B:[["Salom","Dear Sir or Madam,"],["Kirish","I am writing in response to your email about the new podcast studio."],["His + sabab","I feel quite excited about this, as many young people want to share their ideas."],["1-savol: javob → sabab → misol","Regarding your first question, I think podcasts about study tips would be the most popular. This is mainly because students always look for useful advice. For example, my friends listen to exam podcasts on the bus."],["2-savol: javob → sabab → misol","As for your second question, the studio should be open after school. The reason for this is that most students are busy until 3 pm. For instance, our school library is empty in the morning but full in the afternoon."],["Rahmat","Thank you for considering my opinion."],["Xayr","Yours faithfully,"],["Töliq ism","Malika Karimova"]]},
 {id:"r23",nav:"🧩 2.3 Task 2 esse",title:"2.3-raund · Agree / Disagree esse (Task 2)",lead:"Esse ham xat kabi skeletga ega: kiriş → 2 sabab → qarşi fikr → javob → xulosa.",type:"build",
  mA:"<b>Task 2:</b> Some people think that teenagers should not use social media. <b>Do you agree or disagree?</b>",
  mB:"<b>Task 2:</b> Some people believe that every student should learn to cook at school. <b>Do you agree or disagree?</b>",
  A:[["Kirish + fikr","Nowadays, social media is a big part of teenagers' lives. Some people believe that young people should not use it at all. I partly disagree with this view."],["1-sabab + misol","Firstly, social media helps students to learn. For example, many teachers share useful videos and lessons online."],["2-sabab + misol","Secondly, it helps teenagers stay in touch with family. My cousin who studies abroad talks to us every day."],["Qarshi fikr","On the other hand, some people argue that social media wastes time and harms sleep."],["Javob (rad)","However, this problem can be solved if parents and teenagers agree on clear time limits."],["Xulosa","In conclusion, I believe teenagers should use social media, but wisely and for a limited time."]],
  B:[["Kirish + fikr","These days, many young people eat fast food every day. Some people believe that cooking should be a school subject. I completely agree with this idea."],["1-sabab + misol","Firstly, cooking teaches students to eat healthily. For example, a student who can make a simple salad will buy less fast food."],["2-sabab + misol","Secondly, it prepares young people for adult life. My older brother lives alone in Tashkent, and he says cooking saves him a lot of money."],["Qarshi fikr","On the other hand, some people say that schools already have too many subjects."],["Javob (rad)","However, one short lesson a week would not be a heavy load for students."],["Xulosa","In conclusion, I strongly believe that cooking lessons would make students healthier and more independent."]]},
 {id:"r3",nav:"🕵️ 3. Xatoni top",title:"3-raund · Xatoni top",lead:"Har öquvçi BITTA xatoni topadi: sözni bosing. 2 ta xato yaşirin — öquvçi töğri aytsa, «yaşirin» tugmasini bosing.",type:"bad",
  mA:"<b>Sirdaryo Sports Centre:</b> We are opening a new swimming pool. <b>What classes should we offer? What is the best time for young people?</b>",
  mB:"<b>Gulistan Library:</b> We plan to open on Sundays. <b>What events should we organise? How can young people help?</b>",
  A:{t:[["Hi!","Dear Sir or Madam,"],"\n",["I'm","I am"]," writing about your email about the swimming pool. ",["It's gonna be super cool!","It is going to be very useful."],"\n",["What classes should you offer?","savolni köçirmang!"]," You should offer classes for children.","\n",["See you soon, Ali","Yours faithfully, Ali Valiyev"]],h:["1-savolga sabab va misol yöq","2-savolga (best time) javob yöq"]},
  B:{t:[["Hey there!","Dear Sir or Madam,"],"\n","I got your email about the library on Sundays. ",["Can't wait!!!","I am very pleased to hear this."],"\n",["How can young people help?","savolni köçirmang!"]," Young people can help.","\n",["Bye bye!","Yours faithfully,"]," ",["Sardor","töliq ism: Sardor Karimov"]],h:["1-savolga (events) javob yöq","2-savolga sabab va misol yöq"]}},
 {id:"r4",nav:"⏱ 4. Speaking duel",title:"4-raund · Speaking duel"}];
const SPQ=["What is your favourite way to get the news?","Do you often read the news? Why / why not?","Do you prefer getting news from TV or from the internet?","How has social media changed the way people get news?","Should teenagers watch the news every day?","Tell me about a piece of news that surprised you.","Do you trust everything you read online? Why?","What are the advantages of printed newspapers over online news?","Would you like to work as a journalist? Why?","Do you prefer watching films at home or at the cinema?","What kind of podcasts do you like?","Should cooking be taught at school?"];

/* ───────── HOLAT ───────── */
const S={teams:[{n:"Jamoa A",c:"var(--A)",m:[],s:0,turn:0},{n:"Jamoa B",c:"var(--B)",m:[],s:0,turn:0}],ans:30,pau:15,jar:15,dur:60};
try{const v=JSON.parse(localStorage.getItem('rk-setup')||'null');if(v){S.teams.forEach((t,i)=>{if(v.t&&v.t[i]){t.n=v.t[i].n||t.n;t.m=v.t[i].m||[]}});['ans','pau','jar','dur'].forEach(k=>{if(v[k]!=null)S[k]=v[k]});if(S.dur===120)S.dur=60}}catch(e){}
const saveSet=()=>{try{localStorage.setItem('rk-setup',JSON.stringify({t:S.teams.map(t=>({n:t.n,m:t.m})),ans:S.ans,pau:S.pau,jar:S.jar,dur:S.dur}))}catch(e){}};
const drawSc=()=>{$('#sc').innerHTML=S.teams.map((t,i)=>`<div style="background:${t.c}">${esc(t.n)} <b>${t.s}</b><button data-i="${i}" data-d="-1" aria-label="ayirish">−</button><button data-i="${i}" data-d="1" aria-label="qöşiş">+</button></div>`).join('')};
$('#sc').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=S.teams[b.dataset.i];t.s=Math.max(0,t.s+ +b.dataset.d);drawSc()};
const NAV=[["setup","⚙️ Boşlaş"],...ROUNDS.map(r=>[r.id,r.nav])];
$('#nav').innerHTML=NAV.map(([id,t])=>`<button data-s="${id}">${esc(t)}</button>`).join('');
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.s)};
const main=$('#main');let onMain=null;main.addEventListener('click',e=>{if(onMain)onMain(e)});

/* ───────── SOZLASH ───────── */
function setup(){
 main.innerHTML=`<h2 style="font-size:clamp(30px,4vw,48px)">Öyinni boshlash</h2><p class="lead">Jamoa nomlari va a'zolarini <b>avtomatik</b> (🎲) yoki <b>qölda</b> belgilang: ismni bosing — u «belgilanmagan → A → B» tartibida almaşadi.</p>
 <div class="setup">
  <div class="box"><b>Öquvçilar röyxati</b> <span class="lead">(har qatorda bitta ism)</span><textarea id="nm" rows="9" style="width:100%;margin-top:8px"></textarea>
   <div class="row"><button id="auto">🎲 Avtomatik böliş</button><button class="ghost" id="clr">Tozalash</button></div>
   <div class="row" style="font-weight:600">Javob <input id="sa" type="number" min="5" max="120" style="width:4.5em"> s · Jarima <input id="sj" type="number" min="0" max="60" style="width:4.5em"> s · Duel <input id="sdu" type="number" min="30" max="600" step="30" style="width:5em"> s</div>
   <p class="lead" style="margin-top:10px">Belgilanmagan:</p><div class="chips" id="un"></div></div>
  ${S.teams.map((t,i)=>`<div class="box tm" style="--c:${t.c}"><h3>${i?'B':'A'} jamoa</h3><div class="row"><input id="tn${i}" value="${esc(t.n)}" style="flex:1" aria-label="Jamoa nomi"><button class="ghost" data-fn="${i}">🎲 Nom</button></div><div class="chips" id="ch${i}"></div></div>`).join('')}
 </div><div class="row" style="justify-content:center;margin-top:20px"><button class="go" id="start">▶ ÖYINNI BOŞLAŞ</button></div>`;
 const known=[...S.teams[0].m,...S.teams[1].m];$('#nm').value=[...new Set([...NAMES,...known])].join('\n');
 $('#sa').value=S.ans;$('#sj').value=S.jar;$("#sdu").value=S.dur;
 const list=()=>$('#nm').value.split('\n').map(s=>s.trim()).filter(Boolean);
 const draw=()=>{const L=list();S.teams.forEach(t=>t.m=t.m.filter(n=>L.includes(n)));S.teams.forEach((t,i)=>$('#ch'+i).innerHTML=t.m.map(n=>`<button class="chip" style="background:${t.c}" data-n="${esc(n)}">${esc(n)}</button>`).join('')||'<span class="lead">— hali heç kim —</span>');
  const un=L.filter(n=>!S.teams.some(t=>t.m.includes(n)));$('#un').innerHTML=un.map(n=>`<button class="chip" style="background:#777" data-n="${esc(n)}">${esc(n)}</button>`).join('')||'<span class="lead">hammasi taqsimlandi ✔</span>';saveSet()};
 onMain=e=>{const c=e.target.closest('.chip');if(c){const n=c.dataset.n;const a=S.teams[0].m.includes(n),b=S.teams[1].m.includes(n);S.teams.forEach(t=>t.m=t.m.filter(x=>x!==n));if(!a&&!b)S.teams[0].m.push(n);else if(a)S.teams[1].m.push(n);S.teams.forEach(t=>t.turn=0);draw();return}
  const f=e.target.closest('[data-fn]');if(f){const i=+f.dataset.fn;const opts=FUN.filter(x=>x!==S.teams[1-i].n);S.teams[i].n=opts[Math.random()*opts.length|0];$('#tn'+i).value=S.teams[i].n;drawSc();saveSet()}};
 $('#auto').onclick=()=>{const L=mix(list());S.teams[0].m=L.filter((_,i)=>i%2===0);S.teams[1].m=L.filter((_,i)=>i%2===1);S.teams.forEach((t,i)=>{if(/^Jamoa [AB]$/.test(t.n)){const opts=FUN.filter(x=>x!==S.teams[1-i].n);t.n=opts[Math.random()*opts.length|0];$('#tn'+i).value=t.n}});S.teams.forEach(t=>t.turn=0);snd('ok');draw();drawSc()};
 $('#clr').onclick=()=>{S.teams.forEach(t=>t.m=[]);draw()};
 $('#nm').oninput=draw;S.teams.forEach((t,i)=>$('#tn'+i).oninput=e=>{t.n=e.target.value||(i?'Jamoa B':'Jamoa A');drawSc();saveSet()});
 [['sa','ans'],['sj','jar'],['sdu','dur']].forEach(([id,k])=>$('#'+id).onchange=e=>{let v=Math.max(0,Math.round(+e.target.value||0));if(k==='ans'&&v<5)v=30;if(k==='dur'&&v<30)v=60;S[k]=v;e.target.value=v;saveSet()});
 $('#start').onclick=()=>{if(!S.teams[0].m.length||!S.teams[1].m.length)$('#auto').click();go('r1')};
 draw()}

/* ───────── RAUND DVIGATELI (chap — A, o'ng — B) ───────── */
let G=null,tk=null;
const who=t=>t.m.length?t.m[t.turn%t.m.length]:"—";
const nexts=t=>{const n=t.m.length;return n<2?'—':[1,2].filter(k=>k<n).map(k=>t.m[(t.turn+k)%n]).join(', ')};
function drawQ(i){const t=S.teams[i],n=t.m.length,el=$('#qu'+i);if(!el||!n)return;const c=t.turn%n,lap=Math.floor(t.turn/n)+1;
 el.innerHTML=`<span class="lap">${lap}-aylana</span>`+t.m.map((m,k)=>`<span class="${k===c?'cur':k<c?'dn':''}">${k<c?'✓ ':''}${k+1}. ${esc(m.split(' ')[0])}</span>`).join('')}
function race(R){
 const items=[R.A,R.B];const len=i=>R.type==='bad'?items[i].t.filter(x=>Array.isArray(x)).length+items[i].h.length:items[i].length;
 G={R,done:false,paused:false,len:[len(0),len(1)],sides:[0,1].map(i=>({ph:'idle',idx:0,ok:0,end:0,tot:1,ord:R.type==='build'?mix(items[i].map((_,k)=>k)):null,found:[],hid:[]}))};
 main.innerHTML=`<div class="banner" id="ban"></div><div class="row" style="justify-content:space-between;margin:0 0 8px"><div style="flex:1 1 420px"><h2 style="font-size:clamp(26px,3.4vw,42px)">${esc(R.title)}</h2><p class="lead" style="margin:2px 0 0">${esc(R.lead)} Har javobga <b>${S.ans} s</b>. Töğri bölsa — keyingi öquvçi kelib <b>ekranga bosadi</b>; xato yoki vaqt tugasa — <b>${S.jar} s</b> jarima. Bir jamoa tugatişi bilan raund töxtaydi.</p></div>
  <div class="row" style="margin:0"><button class="go" id="gogo">▶ START</button><button class="ghost" id="hold">⏸ Pauza</button></div></div>
  <div class="split">${[0,1].map(i=>{const t=S.teams[i],m=R['m'+(i?'B':'A')];return `<div class="side" id="sd${i}" style="--c:${t.c}">
   <div class="sh"><div><div class="nm">${esc(t.n)}</div><div class="who">🎤 <span id="wh${i}">${esc(who(t))}</span></div></div><div class="clk" id="ck${i}">${S.ans}</div></div>
   <div class="bar"><i id="br${i}" style="width:100%"></i></div><div class="qu" id="qu${i}"></div><div class="prog"><span id="pg${i}">0 / ${G.len[i]}</span><span>✔ <span id="ok${i}">0</span></span></div>
   ${m?`<div class="mail">${m}</div>`:''}
   <div id="bd${i}" style="flex:1;display:flex;flex-direction:column;gap:10px"></div>
   <div class="veil on" id="vl${i}"><div><p>Birinçi çiqadi:</p><p style="font-size:clamp(28px,3.6vw,48px)">${esc(who(t))}</p><b>▶</b><p class="lead">keyin: ${esc(nexts(t))} · START tugmasini bosing</p></div></div></div>`}).join('')}</div>`;
 [0,1].forEach(i=>{body(i);drawQ(i)});
 onMain=e=>{const sd=e.target.closest('.side');if(sd&&G)click(+sd.id.slice(2),e)};
 $('#gogo').onclick=()=>{if(G.done||G.started)return;G.started=true;$('#gogo').disabled=true;let n=3;[0,1].forEach(i=>veil(i,`<b>${n}</b>`));snd('tick');const c=setInterval(()=>{n--;snd('tick');if(n>0)[0,1].forEach(i=>veil(i,`<b>${n}</b>`));else{clearInterval(c);[0,1].forEach(i=>ask(i))}},800)};
 $('#hold').onclick=()=>{G.paused=!G.paused;$('#hold').textContent=G.paused?'▶ Davom':'⏸ Pauza';const now=Date.now();G.sides.forEach(s=>{if(G.paused)s.left=s.end-now;else if(s.left!=null){s.end=now+s.left;s.left=null}})};
 clearInterval(tk);tk=setInterval(loop,200)}
const veil=(i,h)=>{const v=$('#vl'+i);if(!v)return;if(h==null){v.classList.remove('on');return}v.innerHTML=`<div>${h}</div>`;v.classList.add('on')};
function ask(i){const s=G.sides[i];if(G.done)return;drawQ(i);s.ph='ans';s.end=Date.now()+S.ans*1000;s.tot=S.ans;s.lt=0;veil(i,null);$('#wh'+i).textContent=who(S.teams[i]);body(i)}
function ready(i,ok){const s=G.sides[i];s.ph='rdy';$('#ck'+i).textContent='👆';$('#br'+i).style.width='100%';
 veil(i,`<p>${ok?'✅ To\'g\'ri!':'⏱ Jarima tugadi'}</p><p>Keyingi öquvçi:</p><p style="font-size:clamp(26px,3.4vw,44px)">${esc(who(S.teams[i]))}</p><b>👆</b><p>Ekranga bosing — savol çiqadi</p>`)}
function wait(i,ok){const s=G.sides[i],t=S.teams[i];t.turn++;body(i);drawQ(i);if(ok||!S.jar){ready(i,ok);return}s.ph='pau';s.end=Date.now()+S.jar*1000;s.tot=S.jar;
 veil(i,`<p>❌ Xato yoki vaqt tugadi</p><p>Keyingi öquvçi:</p><p style="font-size:clamp(24px,3vw,38px)">${esc(who(t))}</p><b id="pv${i}">${S.jar}</b><p class="lead">jarima — kuting!</p>`)}
function loop(){if(!G||G.paused||G.done)return;const now=Date.now();G.sides.forEach((s,i)=>{if(s.ph!=='ans'&&s.ph!=='pau')return;const left=Math.max(0,Math.ceil((s.end-now)/1000));$('#ck'+i).textContent=left;
 $('#br'+i).style.width=Math.max(0,100*(s.end-now)/(s.tot*1000))+'%';
 if(s.ph==='ans'){if(left<=5&&left>0&&left!==s.lt){snd('tick');s.lt=left}if(left<=0)answer(i,false)}
 else{const p=$('#pv'+i);if(p)p.textContent=left;if(left<=0)ready(i,false)}})}
function answer(i,ok){const s=G.sides[i];if(s.ph!=='ans'||G.done)return;snd(ok?'ok':'bad');if(!ok)shake($('#sd'+i));
 if(ok){S.teams[i].s++;s.ok++;drawSc()}
 if(ok||G.R.type==='phr')s.idx++;
 $('#pg'+i).textContent=s.idx+' / '+G.len[i];$('#ok'+i).textContent=s.ok;
 if(s.idx>=G.len[i]){finish(i);return}
 wait(i,ok)}
function finish(w){G.done=true;G.sides.forEach(s=>s.ph='done');[0,1].forEach(i=>body(i));snd('end');boom();const T=S.teams;
 [0,1].forEach(k=>veil(k,k===w?`<p>🏁 Birinchi tugatdi!</p><b>🏆</b><p>${esc(T[w].n)}</p><p class="lead">bu raundda ✔ ${G.sides[k].ok}</p>`:`<p>⛔ Raund tugadi</p><b>⏹</b><p>${esc(T[w].n)} birinchi tugatdi</p><p class="lead">bu raundda ✔ ${G.sides[k].ok}</p>`));
 const b=$('#ban');b.textContent=`🏁 ${T[w].n} birinchi tugatdi!   Umumiy hisob — ${T[0].n} ${T[0].s} : ${T[1].s} ${T[1].n}`;b.classList.add('on')}

function body(i){const R=G.R,s=G.sides[i],it=R[i?'B':'A'],el=$('#bd'+i),live=s.ph==='ans';
 if(R.type==='phr'){const q=it[Math.min(s.idx,it.length-1)];el.innerHTML=`<div class="phr">${s.idx>=it.length?'🏁':esc(q[0])}</div><div class="two"><button data-a="1" ${live?'':'disabled'}>🤝 Döstga (1.1)</button><button data-a="2" ${live?'':'disabled'}>🎩 Rahbarga (1.2)</button></div>`}
 else if(R.type==='build'){el.innerHTML=`<div class="built">${s.idx?it.slice(0,s.idx).map(p=>`<p><span class="tag">${esc(p[0])}</span>${esc(p[1])}</p>`).join(''):'<span class="lead">Birinçi bo\'lak qaysi?</span>'}</div>
   <div class="pcs">${s.ord.filter(k=>k>=s.idx).map(k=>`<button class="pc" data-k="${k}" ${live?'':'disabled'}>${esc(it[k][1])}</button>`).join('')}</div>`}
 else{let h='',e=0;it.t.forEach(x=>{if(x==="\n")h+='<br>';else if(typeof x==='string')h+=x.split(/(\s+)/).map(w=>/\S/.test(w)?`<span class="w" data-x="-1">${esc(w)}</span>`:w).join('');else{const k=e++,f=s.found.includes(k);h+=`<span class="w ${f?'hit':''}" data-x="${k}">${esc(x[0])}</span>${f?`<span class="fix">✔ ${esc(x[1])}</span>`:''}`}});
  el.innerHTML=`<div class="bad">${h}</div><div class="row" style="margin:0">${it.h.map((t,k)=>{const f=s.hid.includes(k);return `<button class="ghost miss ${f?'hit':''}" data-h="${k}" ${live&&!f?'':'disabled'}>${f?'✔ '+esc(t):'❓ Yashirin xato '+(k+1)}</button>`}).join('')}<button class="ghost" data-no="1" ${live?'':'disabled'}>✘ Notöğri aytdi</button></div>`}}
function click(i,e){const s=G.sides[i];if(G.done)return;if(s.ph==='rdy'){if(!G.paused)ask(i);return}if(s.ph!=='ans')return;const R=G.R,it=R[i?'B':'A'];
 if(R.type==='phr'){const b=e.target.closest('[data-a]');if(b)answer(i,+b.dataset.a===it[s.idx][1])}
 else if(R.type==='build'){const b=e.target.closest('.pc');if(b)answer(i,+b.dataset.k===s.idx)}
 else{const w=e.target.closest('.w'),hb=e.target.closest('[data-h]'),no=e.target.closest('[data-no]');
  if(w){const k=+w.dataset.x;if(k<0||s.found.includes(k)){answer(i,false);return}s.found.push(k);answer(i,true)}
  else if(hb){const k=+hb.dataset.h;if(!s.hid.includes(k)){s.hid.push(k);answer(i,true)}}else if(no)answer(i,false)}}

/* ───────── 4-RAUND: SPEAKING DUEL (shaxmat soati) ───────── */
const used=[[],[]];
const QP=[["What is your favourite food?","What is your favourite drink?"],["What did you eat for breakfast today?","What did you have for dinner yesterday?"],["Where do you live?","Who do you live with?"],["What is your favourite colour? Why?","What is your favourite season? Why?"],["What do you usually do on Sundays?","What do you usually do after school?"],["Do you have any pets?","Would you like to have a pet?"],["What time do you get up?","What time do you go to bed?"],["What is your favourite film?","What is your favourite song?"],["Who is your best friend?","Who is your favourite teacher?"],["What sport do you like?","What game do you like?"],
["How do you come to the centre?","How long does it take you to get here?"],["What is your favourite place in your town?","Where do you like to go with friends?"],["What did you do last weekend?","What did you do last summer?"],["What are you going to do tonight?","What are you going to do this weekend?"],["What is your dream job?","What job would you never do?"],["Which country would you like to visit?","Which city would you like to live in?"],["What is your favourite app?","How many hours a day do you use your phone?"],["Do you like cooking?","What can you cook?"],["What is your favourite holiday?","How do you celebrate New Year?"],["Do you prefer tea or coffee?","Do you prefer rice or bread?"],
["Do you like rainy days?","Do you like snowy days?"],["What makes you happy?","What makes you angry?"],["What is your favourite subject?","Which subject is the most difficult for you?"],["Do you read books?","What was the last book you read?"],["Do you like shopping?","What did you buy last?"],["What is your favourite fruit?","What is your favourite vegetable?"],["Do you prefer the city or the countryside?","Do you prefer the sea or the mountains?"],["How many people are there in your family?","Who is the oldest person in your family?"],["What do you do to relax?","What do you do when you are bored?"],["Do you like music? What kind?","Can you play a musical instrument?"],
["What is your favourite TV show?","Do you watch YouTube? What channels?"],["What did you want to be as a child?","What was your favourite toy as a child?"],["Do you like walking?","Do you like riding a bike?"],["What is your favourite day of the week?","What is the worst day of the week for you?"],["What languages can you speak?","Which language would you like to learn?"],["What do you usually wear at weekends?","What is your favourite piece of clothing?"],["Where did you go on your last holiday?","Where would you like to go next holiday?"],["Who is your favourite famous person?","Which famous person would you like to meet?"],["Do you like birthdays?","How did you spend your last birthday?"],["What is the best gift you have ever received?","What is the best gift you have ever given?"],
["Are you a morning person or a night person?","When do you study best?"],["What do you usually eat at school?","What snacks do you like?"],["Do you help your parents at home?","What housework do you do?"],["Do you like sweets?","What is your favourite dessert?"],["Have you ever been to Tashkent?","Have you ever been to Samarkand?"],["What is your favourite animal?","Which animal are you afraid of?"],["Do you like taking photos?","Do you like taking selfies?"],["What would you do with a million dollars?","What would you do if you had a free day tomorrow?"],["How do you usually spend your evenings?","How do you usually spend your mornings?"],["Why are you learning English?","How will English help you in the future?"]];
function duel(){
 const D={ms:[S.dur*1000,S.dur*1000],st:'idle',run:-1,asker:-1,prepEnd:0,last:0,n:0,ord:mix(QP.map((_,k)=>k)),paused:false};
 const T=S.teams,mm=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 main.innerHTML=`<style>
 .dz{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr);gap:16px;align-items:center}@media(max-width:820px){.dz{grid-template-columns:1fr}}
 .pl{text-align:center}.pl .ant{font-size:clamp(24px,3vw,40px);color:var(--c)}.pl select{font:15px Inter;padding:6px;border-radius:10px;min-height:40px;margin-top:6px}
 .rb{width:min(30vw,300px);aspect-ratio:1;border-radius:50%;background:var(--c);color:#fff;margin:12px auto;display:grid;place-items:center;border:10px solid color-mix(in srgb,var(--c) 40%,#fff);box-shadow:0 10px 0 color-mix(in srgb,var(--c) 55%,#000);transition:transform .08s,box-shadow .08s,filter .2s;padding:0}
 .rb:active{transform:translateY(8px);box-shadow:0 2px 0 color-mix(in srgb,var(--c) 55%,#000)}.rb:disabled{filter:grayscale(.75);opacity:.55}
 .rb .c{font:400 clamp(46px,7vw,92px) Anton;line-height:1}.rb small{display:block;font:700 clamp(12px,1.3vw,15px) Inter;opacity:.9}
 .rb.on{animation:pulse 1s infinite}@keyframes pulse{50%{box-shadow:0 10px 0 color-mix(in srgb,var(--c) 55%,#000),0 0 0 18px color-mix(in srgb,var(--c) 25%,transparent)}}
 .rb.low .c{color:#fff200}
 .mid{background:var(--card);border:4px solid var(--ink);border-radius:20px;padding:18px;text-align:center;min-height:300px;display:flex;flex-direction:column;justify-content:center;gap:10px}
 .mid .cd{font:400 clamp(70px,11vw,140px) Anton;line-height:1}.mid .q{font:400 clamp(24px,3vw,40px)/1.15 Anton}.mid .who2{font-weight:800;color:var(--mut)}
 </style>
 <div class="row" style="justify-content:space-between;margin:0 0 10px"><div style="flex:1 1 420px"><h2 style="font-size:clamp(26px,3.4vw,42px)">4-raund · Speaking duel ⏱</h2>
 <p class="lead" style="margin:2px 0 0">Har öquvçiga <b>${mm(S.dur*1000)}</b>. Kim birinçi bossa — öşa savol beradi. Savol beruvçining soati turadi, javob beruvçiniki ketadi. Javob tugadi → <b>öz tugmangizni bosing</b> → 5 soniya tayyorgarlik → endi siz savol berasiz. Soati birinçi tugagan — <b>0</b>, raqib — <b>+1</b>.</p></div>
 <div class="row" style="margin:0"><button class="go" id="spin">🎲 Tanlaş</button><button class="ghost" id="dp">⏸</button><button class="ghost" id="dr">↺ Yangi duel</button></div></div>
 <div class="dz">${[0,1].map(i=>{const t=T[i];return `${i?'<div class="mid" id="mid"></div>':''}<div class="pl" style="--c:${t.c}"><div class="lead" style="margin:0">${esc(t.n)}</div><div class="ant" id="dn${i}">—</div>
  <select id="ds${i}" aria-label="Qölda tanlaş"><option value="">✋ qölda tanlaş…</option>${t.m.map(n=>`<option>${esc(n)}</option>`).join('')}</select>
  <button class="rb" id="rb${i}" aria-label="${esc(t.n)} tugmasi"><span><span class="c" id="cl${i}">${mm(D.ms[i])}</span><small id="lb${i}">BOSING</small></span></button></div>`}).join('')}</div>`;
 const mid=h=>{$('#mid').innerHTML=h};
 const paint=()=>{[0,1].forEach(i=>{const b=$('#rb'+i);$('#cl'+i).textContent=mm(D.ms[i]);b.classList.toggle('on',D.st==='run'&&D.run===i);b.classList.toggle('low',D.ms[i]<=10000);
  b.disabled=D.st==='prep'||D.st==='end'||(D.st==='run'&&D.run!==i);$('#lb'+i).textContent=D.st==='idle'?'BOSING':D.st==='run'?(D.run===i?'JAVOB BERYAPTI → bosing':'savol beryapti'):D.st==='prep'?(D.asker===i?'savolni öqing':'tayyorlaning'):''})};
 mid(`<div class="q">Kim birinçi bossa —<br>öşa savol beradi!</div><div class="who2">👈 tugmani bosing 👉</div>`);paint();
 const press=i=>{if(D.paused)return;if(D.st==='idle'||(D.st==='run'&&D.run===i)){snd('ok');D.asker=i;D.st='prep';D.prepEnd=Date.now()+5000;const p=QP[D.ord[Math.floor(D.n/2)%QP.length]],q=p[D.n%2];D.n++;
  mid(`<div class="who2" style="color:${T[i].c}">❓ ${esc($('#dn'+i).textContent!=='—'?$('#dn'+i).textContent:T[i].n)} söraydi:</div><div class="q">${esc(q)}</div><div class="cd" id="cd">5</div>`);paint()}};
 [0,1].forEach(i=>{$('#rb'+i).onclick=()=>press(i);$('#ds'+i).onchange=e=>{if(e.target.value){$('#dn'+i).textContent=e.target.value;used[i].push(e.target.value)}}});
 onKey=e=>{if(e.code==='KeyA'||e.code==='ShiftLeft')press(0);if(e.code==='KeyL'||e.code==='ShiftRight'||e.code==='Enter')press(1)};
 const pool=i=>{const m=T[i].m;let p=m.filter(n=>!used[i].includes(n));if(!p.length){used[i].length=0;p=m.slice()}return p};
 $('#spin').onclick=()=>{let c=0;const t=setInterval(()=>{[0,1].forEach(i=>{const p=pool(i);$('#dn'+i).textContent=p.length?p[Math.random()*p.length|0]:'—'});snd('tick');
  if(++c>16){clearInterval(t);[0,1].forEach(i=>{const p=pool(i);if(p.length){const n=p[Math.random()*p.length|0];used[i].push(n);$('#dn'+i).textContent=n}});snd('ok')}},80)};
 $('#dp').onclick=()=>{D.paused=!D.paused;$('#dp').textContent=D.paused?'▶':'⏸';if(!D.paused){D.last=Date.now();if(D.st==='prep')D.prepEnd=Date.now()+D.prepLeft}else if(D.st==='prep')D.prepLeft=D.prepEnd-Date.now()};
 $('#dr').onclick=()=>go('r4');
 D.last=Date.now();clearInterval(tk);tk=setInterval(()=>{const now=Date.now(),dt=now-D.last;D.last=now;if(D.paused)return;
  if(D.st==='prep'){const l=Math.ceil((D.prepEnd-now)/1000);const c=$('#cd');if(c&&c.textContent!==String(Math.max(0,l))){c.textContent=Math.max(0,l);snd('tick')}if(now>=D.prepEnd){D.st='run';D.run=1-D.asker;const c2=$('#cd');if(c2)c2.textContent='🎤';paint()}}
  else if(D.st==='run'){const r=D.run,before=D.ms[r];D.ms[r]=Math.max(0,D.ms[r]-dt);if(D.ms[r]<=10000&&Math.ceil(before/1000)!==Math.ceil(D.ms[r]/1000))snd('tick');$('#cl'+r).textContent=mm(D.ms[r]);$('#rb'+r).classList.toggle('low',D.ms[r]<=10000);
   if(D.ms[r]<=0){D.st='end';const w=1-r;T[w].s++;drawSc();snd('end');boom();paint();mid(`<div class="cd" style="color:${T[w].c}">+1</div><div class="q">${esc(T[w].n)}</div><div class="who2">${esc(T[r].n)} soati tugadi — 0 ball</div><button class="go" id="again">↺ Keyingi duel</button>`);$('#again').onclick=()=>go('r4')}}},100);
}

let onKey=null;addEventListener('keydown',e=>{if(onKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))onKey(e)});
function go(id){clearInterval(tk);G=null;onMain=null;onKey=null;$$('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.s===id));
 if(id==='setup')setup();else if(id==='r4')duel();else race(ROUNDS.find(r=>r.id===id));scrollTo(0,0)}
drawSc();go('setup');
}
