/* 🎧 Listening xona — öquvçi ekrani: kod → ism → audiolar oldindan yuklanadi → ovoz tekşiruvi → Tayyorman → öqituvçi bilan bir vaqtda eşitiş.
   Zaxiralar: WebSocket ötmasa — oddiy so'rovlar (har 2 s); brauzer bölaklab yuklay olmasa — butunlay yuklash yoki to'g'ridan eşitiş; xatolar öqituvçiga körinadi. */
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
let code = "", info = null, me = {id: "", n: "", g: ""}, ws = null, wsOk = false, wsFails = 0, polling = 0, off = 0, rtt = 1e9;
let play = {on: false, pos: 0, at: 0, tr: 0}, tracks = [], cur = 0, T = {}, ld = 0, snd = 0, rdy = 0, timer = 0, closed = false, wake = null, srcTr = 0, logged = 0, loading = false;

function err(t){ const e = $("eJoin"); e.textContent = t; e.hidden = !t; }
function report(e){ if (!code || logged >= 6) return; logged++; try { fetch(API + "/lr/" + code + "/log", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({n: me.n || "?", e: String(e).slice(0, 200), ua: navigator.userAgent})}).catch(() => {}); } catch (x) {} }
window.addEventListener("error", e => report("JS: " + (e.message || e)));
window.addEventListener("unhandledrejection", e => report("JS: " + ((e.reason && e.reason.message) || e.reason)));
/* Telegram/Instagram ichidagi brauzer — ba'zan ishlamaydi */
if (/Telegram|Instagram|FBAN|FBAV|Line\/|; wv\)/i.test(navigator.userAgent)) { const b = $("inApp"); b.hidden = false; b.textContent = "ℹ️ Agar ulanmasa yoki ovoz çiqmasa: yuqoridagi ⋮ (yoki ⋯) → «Brauzerda oçiş» (Chrome / Safari) ni bosing."; }

async function getInfo(c){ const r = await fetch(API + "/lr/" + c + "/info", {cache: "no-store"}); const j = await r.json(); if (!r.ok || !j.ok) throw new Error(j.error || "Xona topilmadi."); return j; }
function fillNames(j){
  const sel = $("iName"); sel.innerHTML = ""; const add = (v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); };
  add("", "— Ismingizni tanlang —"); const gr = {};
  (j.roster || []).forEach(s => { (gr[s.g] = gr[s.g] || []).push(s); });
  Object.keys(gr).forEach(g => { const og = document.createElement("optgroup"); og.label = g || "Guruh"; gr[g].forEach(s => { const o = document.createElement("option"); o.value = s.n + "|" + s.g; o.textContent = s.n; og.appendChild(o); }); sel.appendChild(og); });
  add("*", "✏️ Ismim röyxatda yöq");
  const last = lsg("name"); if (last && [...sel.options].some(o => o.value === last)) sel.value = last;
  $("iName2").hidden = sel.value !== "*"; if (!(j.roster || []).length) { sel.hidden = true; $("iName2").hidden = false; $("iName2").value = lsg("free"); }
}
$("iName").addEventListener("change", () => { $("iName2").hidden = $("iName").value !== "*"; });
async function openCode(v){ try { info = await getInfo(v); code = v; $("roomTitle").textContent = "🎧 " + info.title + (info.by ? " · " + info.by : ""); fillNames(info); $("whoBox").hidden = false; } catch (x) { err("❌ " + x.message + " Kodni tekşiring yoki internetni yoqing."); } }
$("iCode").addEventListener("input", e => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); e.target.value = v; err(""); $("whoBox").hidden = true; info = null; if (v.length === 6) openCode(v); });
$("bJoin").addEventListener("click", async () => {
  if (!info) { const v = $("iCode").value.trim(); if (v.length !== 6) return err("6 xonali kodni yozing."); return openCode(v); }
  let n = "", g = ""; const sv = $("iName").value;
  if (!$("iName").hidden && sv && sv !== "*") { [n, g] = sv.split("|"); lss("name", sv); }
  else { n = $("iName2").value.trim(); lss("free", n); }
  if (n.length < 2) return err("Ismingizni tanlang yoki yozing.");
  me = {id: lsg("id:" + code) || ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()), n, g}; lss("id:" + code, me.id); lss("last", code);
  $("pTitle").textContent = "🎧 " + info.title; $("pWho").textContent = "👤 " + n + (g ? " · " + g : "");
  show("sPrep"); setTracks(info); connect(); setTimeout(() => { if (!wsOk) startPoll(1); }, 2500); // WebSocket 2,5 s da ulanmasa — so'rov bilan ro'yxatga tuşadi
});

/* --- Ulaniş: WebSocket, ötmasa — so'rovlar --- */
function send(o){ try { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } } catch (e) {} return false; }
function connect(){
  if (closed) return; let opened = false;
  try { ws = new WebSocket(WS + "/lr/" + code + "/ws?" + new URLSearchParams({id: me.id, n: me.n, g: me.g})); } catch (e) { wsFails++; report("WS: " + e.message); return startPoll(); }
  const to = setTimeout(() => { if (!opened) { wsFails++; startPoll(); } }, 6000);
  ws.onopen = () => { opened = true; wsOk = true; wsFails = 0; clearTimeout(to); stopPoll(); $("plNet").textContent = ""; rtt = 1e9; for (let i = 0; i < 5; i++) setTimeout(() => send({t: "ping", c: Date.now()}), i * 250); send({ld, snd, rdy}); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } handle(m); };
  ws.onclose = () => { clearTimeout(to); wsOk = false; if (closed) return; if (!opened) wsFails++; if (wsFails >= 2) { startPoll(); if (wsFails === 2) report("WebSocket ulanmadi — zaxira yöl"); } else $("plNet").textContent = "📶 Aloqa uzildi — qayta ulanmoqda…";
    setTimeout(connect, wsFails >= 2 ? 20000 : Math.min(8000, 800 * (wsFails + 1))); };
}
function handle(m){
  if (m.t === "pong") { const now = Date.now(), r = now - m.c; if (r < rtt) { rtt = r; off = m.s + r / 2 - now; } return; }
  if (m.t === "hello" || m.t === "tracks") { setTracks(m); if (m.play) setPlay(m.play); return; }
  if (m.t === "play") { setPlay(m.play); return; }
  if (m.t === "close" || m.t === "kick") { closed = true; stopPoll(); stop(); $("endT").textContent = m.t === "kick" ? "Siz xonadan çiqarildingiz" : "Xona yopildi"; show("sEnd"); try { ws.close(); } catch (x) {} }
}
async function pollOnce(){
  const t0 = Date.now(); try { const r = await fetch(API + "/lr/" + code + "/poll?" + new URLSearchParams({id: me.id, n: me.n, g: me.g, ld, snd, rdy}), {cache: "no-store"}); const j = await r.json(); const t1 = Date.now();
    if (j.t === "kick") return handle({t: "kick"}); if (r.status === 404) return handle({t: "close"}); if (!j.ok) return;
    const rr = t1 - t0; if (rr <= rtt) { rtt = rr; off = j.now + rr / 2 - t1; } else if (rr > rtt * 4 && rtt < 1e9) rtt = rr; /* eng tez javob — eng aniq soat */ setTracks(j); setPlay(j.play); if (!wsOk) $("plNet").textContent = "📶 Zaxira ulaniş (sekinroq internet) — işlayapti";
  } catch (e) { $("plNet").textContent = "📶 Internet yöq — qayta urinmoqda…"; } }
function startPoll(once){ if (closed) return; if (once) return pollOnce(); if (polling) return; (async () => { for (let i = 0; i < 4 && !wsOk; i++) await pollOnce(); })(); polling = setInterval(() => { if (!wsOk) pollOnce(); }, 2000); } // boşida 4 marta — soat farqini aniq ölçaş uçun
function stopPoll(){ if (polling) { clearInterval(polling); polling = 0; } }
setInterval(() => send({t: "ping", c: Date.now()}), 15000);
function status(o){ if (!send(o) && code && me.id) pollOnce(); }

/* --- Audiolar: hammasi oldindan yuklanadi (internet sekinlaşsa ham uzilmaydi) --- */
function setTracks(j){ if (!j || !j.tracks) return; tracks = j.tracks; if (j.cur) cur = j.cur;
  for (const t of tracks) if (!T[t.id] || T[t.id].v !== t.v) { if (T[t.id] && T[t.id].url && T[t.id].blob) try { URL.revokeObjectURL(T[t.id].url); } catch (e) {} T[t.id] = {v: t.v, size: t.size, got: 0, ok: false}; }
  for (const k of Object.keys(T)) if (!tracks.some(t => String(t.id) === k)) delete T[k];
  loadAll(); }
function prog(){ const tot = tracks.reduce((a, t) => a + (t.size || 0), 0) || 1, got = tracks.reduce((a, t) => a + (T[t.id] ? (T[t.id].ok ? t.size : T[t.id].got) : 0), 0);
  const all = tracks.length && tracks.every(t => T[t.id] && T[t.id].ok); const p = all ? 100 : Math.min(99, Math.floor(got / tot * 100));
  $("ldBar").style.width = p + "%"; $("ldTxt").textContent = !tracks.length ? "Öqituvçi audio yuklashini kuting…" : all ? `✅ Yuklab olindi (${tracks.length} ta audio, ${(tot / 1048576).toFixed(1)} MB)` : `${p}% · ${(got / 1048576).toFixed(1)} / ${(tot / 1048576).toFixed(1)} MB${tracks.length > 1 ? " · " + tracks.length + " ta audio" : ""}`;
  if (Math.floor(p / 10) !== Math.floor(ld / 10) || p === 100) { ld = p; status({ld}); } ld = p;
  if (all) { $("st1").classList.add("done"); $("st1").classList.remove("cur"); if (!snd) $("st2").classList.add("cur"); } refreshReady(); }
async function loadOne(t){
  const x = T[t.id]; const url = API + "/lr/" + code + "/audio?t=" + t.id + "&v=" + t.v;
  for (let tries = 0; tries < 3; tries++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error("Audio topilmadi (" + r.status + ")"); const type = r.headers.get("content-type") || "audio/mpeg"; let blob;
      if (r.body && r.body.getReader) { const rd = r.body.getReader(), parts = []; x.got = 0; for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); x.got += value.length; prog(); } blob = new Blob(parts, {type}); }
      else { blob = await r.blob(); x.got = blob.size; }
      if (T[t.id] !== x) return; x.url = URL.createObjectURL(blob); x.blob = 1; x.ok = true; prog(); return;
    } catch (e) { if (tries === 2) { report("Audio yuklanmadi: " + e.message); x.url = url; x.ok = true; x.direct = 1; prog(); return; } $("ldTxt").textContent = "⚠️ " + e.message + " — qayta urinmoqda…"; await new Promise(z => setTimeout(z, 3000)); } } }
async function loadAll(){ if (loading) return; loading = true; try { for (;;) { const order = [...tracks].sort((a, b) => (b.id === cur) - (a.id === cur)); const t = order.find(t => T[t.id] && !T[t.id].ok); if (!t) break; await loadOne(t); } } finally { loading = false; prog(); } if (rdy && play.on) setPlay(); }

/* --- Ovoz tekşiruvi (quloqçin) --- */
let actx = null;
$("bSnd").addEventListener("click", () => {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.resume) actx.resume(); const t0 = actx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + i * .28); g.gain.linearRampToValueAtTime(.35, t0 + i * .28 + .03); g.gain.exponentialRampToValueAtTime(.001, t0 + i * .28 + .5); o.connect(g); g.connect(actx.destination); o.start(t0 + i * .28); o.stop(t0 + i * .28 + .55); });
  } catch (e) { report("Ovoz tekşiruvi: " + e.message); }
  unlock(); $("sndAsk").hidden = false; $("sndHint").hidden = true; });
$("bSndOk").addEventListener("click", () => { snd = 1; status({snd}); $("sndAsk").hidden = true; $("st2").classList.add("done"); $("st2").classList.remove("cur"); $("st3").classList.add("cur"); refreshReady(); });
$("bSndNo").addEventListener("click", () => { $("sndHint").hidden = false; $("sndAsk").hidden = true; });
function refreshReady(){ $("bReady").disabled = !(ld >= 100 && snd); }
function unlock(){ const t = T[cur]; if (t && t.ok && !au.src) useTrack(cur); if (!au.src || au._unl) return; const v = au.volume; au.muted = true; const p = au.play(); if (p && p.then) p.then(() => { au.pause(); au.muted = false; au.volume = v; au._unl = 1; }).catch(() => { au.muted = false; }); }
$("bReady").addEventListener("click", async () => { unlock(); rdy = 1; status({rdy}); $("st3").classList.add("done"); show("sPlay"); try { wake = await navigator.wakeLock.request("screen"); } catch (e) {} setPlay(); });
document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && rdy) { try { wake = await navigator.wakeLock.request("screen"); } catch (e) {} if (!send({t: "ping", c: Date.now()})) pollOnce(); } });

/* --- Sinxron eşitiş --- */
const srvNow = () => Date.now() + off;
const want = () => play.on ? play.pos + Math.max(0, srvNow() - play.at) / 1000 : play.pos;
function stop(){ clearTimeout(timer); timer = 0; try { au.pause(); } catch (e) {} $("wave").classList.add("off"); }
function useTrack(id){ const t = T[id]; if (!t || !t.ok) return false; if (srcTr !== id || !au.src) { srcTr = id; au.src = t.url; au.load(); au.addEventListener("loadedmetadata", () => { $("tDur").textContent = fmt(au.duration); }, {once: true}); } const m = tracks.find(x => x.id === id); $("plTrack").textContent = m && tracks.length > 1 ? "🎵 " + m.name : ""; return true; }
function setPlay(p){
  if (p) { if (p.tr && p.tr !== cur) cur = p.tr; const same = play && p.on === play.on && p.pos === play.pos && p.at === play.at && p.tr === play.tr; play = p; if (same && (au.paused === !play.on || timer)) return ui(); }
  if (!rdy) return; clearTimeout(timer); timer = 0; const tr = play.tr || cur;
  if (!play.on) { stop(); if (useTrack(tr) && isFinite(play.pos)) try { au.currentTime = play.pos; } catch (e) {} ui(); return; }
  if (!useTrack(tr)) { ui(); return; }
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
  if (rdy && play.on && !timer && !au.paused) { const w = want(); if (d && w > d) return; if (Math.abs(c - w) > 0.15) try { au.currentTime = w; } catch (e) {} }
  if (rdy && play.on && au.paused && !timer && want() < (d || 1e9) && T[play.tr || cur] && T[play.tr || cur].ok) setPlay();
}, 1000);
au.addEventListener("ended", () => { $("wave").classList.add("off"); $("plIco").textContent = "✅"; $("plTitle").textContent = "Audio tugadi"; });
au.addEventListener("play", () => ui()); au.addEventListener("pause", () => ui());
au.addEventListener("error", () => { const t = T[srcTr]; report("Audio öqilmadi" + (t && t.direct ? " (to'g'ridan)" : "") + ": " + ((au.error && au.error.code) || "")); });

window.__lr = () => ({play, rdy, wsOk, polling: !!polling, off: Math.round(off), rtt, cur, srcTr, timer: !!timer, paused: au.paused}); // tekşiruv uçun
/* QR orqali kelgan bölsa — kod tayyor */
const q = new URLSearchParams(location.search).get("r"); const pre = (q || "").replace(/\D/g, "").slice(0, 6);
if (pre.length === 6) { $("iCode").value = pre; openCode(pre); }
})();
