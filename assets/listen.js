/* 🎧 Listening xona — öquvçi ekrani: kod → ism → audio oldindan yuklanadi → ovoz tekşiruvi → Tayyorman → öqituvçi bilan bir vaqtda eşitiş */
(function(){
"use strict";
const API = (window.LR_API || window.AOK_API || "").replace(/\/$/, ""), WS = API.replace(/^http/, "ws");
const LS = (window.AOK_LS || "") + "lr:";
const $ = id => document.getElementById(id);
const lsg = k => { try { return localStorage.getItem(LS + k) || ""; } catch (e) { return ""; } };
const lss = (k, v) => { try { localStorage.setItem(LS + k, v); } catch (e) {} };
const show = id => ["sJoin", "sPrep", "sPlay", "sEnd"].forEach(x => $(x).hidden = x !== id);
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const au = $("au");
let code = "", info = null, me = {id: "", n: "", g: ""}, ws = null, off = 0, rtt = 1e9, play = {on: false, pos: 0, at: 0}, audioV = 0, ld = 0, snd = 0, rdy = 0, timer = 0, closed = false, wake = null, retry = 0;

function err(t){ const e = $("eJoin"); e.textContent = t; e.hidden = !t; }
async function getInfo(c){
  const r = await fetch(API + "/lr/" + c + "/info"); const j = await r.json(); if (!r.ok || !j.ok) throw new Error(j.error || "Xona topilmadi."); return j; }
function fillNames(j){
  const sel = $("iName"); sel.innerHTML = ""; const add = (v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); };
  add("", "— Ismingizni tanlang —"); const gr = {};
  (j.roster || []).forEach(s => { (gr[s.g] = gr[s.g] || []).push(s); });
  Object.keys(gr).forEach(g => { const og = document.createElement("optgroup"); og.label = g || "Guruh"; gr[g].forEach(s => { const o = document.createElement("option"); o.value = s.n + "|" + s.g; o.textContent = s.n; og.appendChild(o); }); sel.appendChild(og); });
  add("*", "✏️ Ismim röyxatda yöq");
  const last = lsg("name"); if (last && [...sel.options].some(o => o.value === last)) sel.value = last;
  $("iName2").hidden = !(j.roster || []).length ? false : sel.value !== "*"; if (!(j.roster || []).length) { sel.hidden = true; $("iName2").hidden = false; $("iName2").value = lsg("free"); }
}
$("iName").addEventListener("change", () => { $("iName2").hidden = $("iName").value !== "*"; });
$("iCode").addEventListener("input", async e => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); e.target.value = v; err(""); $("whoBox").hidden = true; info = null;
  if (v.length === 6) { try { info = await getInfo(v); code = v; $("roomTitle").textContent = "🎧 " + info.title + (info.by ? " · " + info.by : ""); fillNames(info); $("whoBox").hidden = false; } catch (x) { err("❌ " + x.message); } } });
$("bJoin").addEventListener("click", async () => {
  if (!info) { const v = $("iCode").value.trim(); if (v.length !== 6) return err("6 xonali kodni yozing."); try { info = await getInfo(v); code = v; $("roomTitle").textContent = "🎧 " + info.title; fillNames(info); $("whoBox").hidden = false; } catch (x) { return err("❌ " + x.message); } return; }
  let n = "", g = ""; const sv = $("iName").value;
  if (!$("iName").hidden && sv && sv !== "*") { [n, g] = sv.split("|"); lss("name", sv); }
  else { n = $("iName2").value.trim(); lss("free", n); }
  if (n.length < 2) return err("Ismingizni tanlang yoki yozing.");
  me = {id: lsg("id:" + code) || (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)), n, g}; lss("id:" + code, me.id); lss("last", code);
  $("pTitle").textContent = "🎧 " + info.title; $("pWho").textContent = "👤 " + n + (g ? " · " + g : "");
  show("sPrep"); connect(); if (info.audio) loadAudio(info.audio);
});

/* --- WebSocket --- */
function send(o){ try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} }
function connect(){
  if (closed) return; const q = new URLSearchParams({id: me.id, n: me.n, g: me.g});
  ws = new WebSocket(WS + "/lr/" + code + "/ws?" + q);
  ws.onopen = () => { retry = 0; $("plNet").textContent = ""; rtt = 1e9; for (let i = 0; i < 5; i++) setTimeout(() => send({t: "ping", c: Date.now()}), i * 250); send({ld, snd, rdy}); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === "pong") { const now = Date.now(), r = now - m.c; if (r < rtt) { rtt = r; off = m.s + r / 2 - now; } return; }
    if (m.t === "hello") { if (m.audio && m.audio.v !== audioV) loadAudio(m.audio); setPlay(m.play); return; }
    if (m.t === "audio") { loadAudio(m.audio); return; }
    if (m.t === "play") { setPlay(m.play); return; }
    if (m.t === "close" || m.t === "kick") { closed = true; stop(); $("endT").textContent = m.t === "kick" ? "Siz xonadan çiqarildingiz" : "Xona yopildi"; show("sEnd"); try { ws.close(); } catch (x) {} }
  };
  ws.onclose = () => { if (closed) return; $("plNet").textContent = "📶 Aloqa uzildi — qayta ulanmoqda…"; setTimeout(connect, Math.min(8000, 800 * (++retry))); };
}
setInterval(() => send({t: "ping", c: Date.now()}), 15000);

/* --- Audio oldindan yuklash (internet sekinlaşsa ham uzilmasin) --- */
async function loadAudio(a){
  if (!a || a.v === audioV) return; audioV = a.v; ld = 0; $("st1").classList.remove("done"); $("ldTxt").textContent = "Yuklanmoqda…";
  try { const r = await fetch(API + "/lr/" + code + "/audio"); if (!r.ok) throw new Error("Audio topilmadi");
    const total = +r.headers.get("content-length") || a.size || 0, rd = r.body.getReader(), parts = []; let got = 0, lastSent = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; const p = total ? Math.floor(got / total * 100) : 0;
      $("ldBar").style.width = p + "%"; $("ldTxt").textContent = p + "% · " + (got / 1048576).toFixed(1) + " MB"; if (p - lastSent >= 10) { lastSent = p; send({ld: p}); } }
    const url = URL.createObjectURL(new Blob(parts, {type: r.headers.get("content-type") || "audio/mpeg"})); au.src = url; au.load();
    ld = 100; send({ld}); $("ldBar").style.width = "100%"; $("ldTxt").textContent = "✅ Yuklab olindi (" + (got / 1048576).toFixed(1) + " MB)"; $("st1").classList.add("done"); $("st1").classList.remove("cur"); if (!snd) $("st2").classList.add("cur");
    au.addEventListener("loadedmetadata", () => { $("tDur").textContent = fmt(au.duration); }, {once: true});
  } catch (x) { audioV = 0; $("ldTxt").textContent = "❌ " + x.message + " — 5 soniyadan keyin qayta urinadi"; setTimeout(() => loadAudio(a), 5000); }
  refreshReady(); if (rdy && play.on) setPlay(play);
}

/* --- Ovoz tekşiruvi (quloqçin) --- */
let actx = null;
$("bSnd").addEventListener("click", () => {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t0 = actx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + i * .28); g.gain.linearRampToValueAtTime(.35, t0 + i * .28 + .03); g.gain.exponentialRampToValueAtTime(.001, t0 + i * .28 + .5); o.connect(g).connect(actx.destination); o.start(t0 + i * .28); o.stop(t0 + i * .28 + .55); });
  } catch (e) {}
  unlock(); $("sndAsk").hidden = false; $("sndHint").hidden = true; });
$("bSndOk").addEventListener("click", () => { snd = 1; send({snd}); $("sndAsk").hidden = true; $("st2").classList.add("done"); $("st2").classList.remove("cur"); $("st3").classList.add("cur"); refreshReady(); });
$("bSndNo").addEventListener("click", () => { $("sndHint").hidden = false; $("sndAsk").hidden = true; });
function refreshReady(){ $("bReady").disabled = !(ld >= 100 && snd); }
function unlock(){ if (!au.src || au._unl) return; const v = au.volume; au.muted = true; const p = au.play(); if (p && p.then) p.then(() => { au.pause(); au.muted = false; au.volume = v; au._unl = 1; }).catch(() => { au.muted = false; }); }
$("bReady").addEventListener("click", async () => { unlock(); rdy = 1; send({rdy}); $("st3").classList.add("done"); show("sPlay"); try { wake = await navigator.wakeLock.request("screen"); } catch (e) {} setPlay(play); });
document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && rdy) { try { wake = await navigator.wakeLock.request("screen"); } catch (e) {} send({t: "ping", c: Date.now()}); } });

/* --- Sinxron eşitiş --- */
const srvNow = () => Date.now() + off;
const want = () => play.on ? play.pos + Math.max(0, srvNow() - play.at) / 1000 : play.pos;
function stop(){ clearTimeout(timer); timer = 0; try { au.pause(); } catch (e) {} $("wave").classList.add("off"); }
function setPlay(p){
  play = p || play; if (!rdy) return; clearTimeout(timer);
  if (!play.on) { stop(); if (au.src && isFinite(play.pos)) try { au.currentTime = play.pos; } catch (e) {} ui(); return; }
  if (!au.src || ld < 100) { ui(); return; }
  const wait = play.at - srvNow();
  const go = () => { timer = 0; try { au.currentTime = Math.max(0, want()); } catch (e) {} const pr = au.play(); if (pr && pr.catch) pr.catch(() => { $("plSub").textContent = "▶ Ekranga bir marta teging — ovoz yoqiladi"; document.addEventListener("click", () => { au.play().catch(() => {}); $("plSub").textContent = ""; }, {once: true}); }); $("wave").classList.remove("off"); ui(); };
  if (wait > 30) { try { au.currentTime = play.pos; } catch (e) {} timer = setTimeout(go, wait); ui(true); } else go();
}
function ui(soon){
  const on = play.on && !au.paused;
  $("plIco").textContent = soon ? "⏱" : on ? "🎧" : play.pos > 0.5 ? "⏸" : "⏳";
  $("plIco").classList.toggle("pulse", !!on);
  $("plTitle").textContent = soon ? "Hozir boşlanadi…" : on ? "Diqqat bilan eşiting" : play.pos > 0.5 ? "Pauza" : "Öqituvçi boşlaşini kuting";
}
setInterval(() => { // kuzatuv: hammaga bir xil joy (0.25 s dan oşsa tuzatiladi)
  if (!au.src) return; const d = au.duration || 0; const c = au.currentTime || 0;
  $("tCur").textContent = fmt(c); if (d) { $("tDur").textContent = fmt(d); $("plBar").style.width = Math.min(100, c / d * 100) + "%"; }
  if (rdy && play.on && !timer && !au.paused) { const w = want(); if (d && w > d) return; if (Math.abs(c - w) > 0.25) try { au.currentTime = w; } catch (e) {} }
  if (rdy && play.on && au.paused && !timer && want() < (d || 1e9) && ld >= 100) setPlay(play);
}, 1000);
au.addEventListener("ended", () => { $("wave").classList.add("off"); $("plIco").textContent = "✅"; $("plTitle").textContent = "Audio tugadi"; });
au.addEventListener("play", () => ui()); au.addEventListener("pause", () => ui());

/* QR orqali kelgan bölsa — kod tayyor */
const q = new URLSearchParams(location.search).get("r"); const pre = (q || "").replace(/\D/g, "").slice(0, 6);
if (pre.length === 6) { $("iCode").value = pre; $("iCode").dispatchEvent(new Event("input")); }
})();
