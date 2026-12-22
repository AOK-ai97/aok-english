/* 🎧 Listening xona — öqituvçi ekrani: xona oçiş, audio yuklaş, QR, öquvçilar holati, hammaga bir vaqtda Play/Pauza */
(function(){
"use strict";
const API = (window.LR_API || window.AOK_API || "").replace(/\/$/, ""), WS = API.replace(/^http/, "ws");
const LSP = window.AOK_LS || "", $ = id => document.getElementById(id);
const lsg = k => { try { return localStorage.getItem(LSP + k) || ""; } catch (e) { return ""; } };
const lss = (k, v) => { try { v == null ? localStorage.removeItem(LSP + k) : localStorage.setItem(LSP + k, v); } catch (e) {} };
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const esc = t => String(t || "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const show = id => ["sLogin", "sNew", "sRoom"].forEach(x => $(x).hidden = x !== id);
const TC = lsg("aok_tcode"); let R = null, ws = null, off = 0, rtt = 1e9, play = {on: false, pos: 0, at: 0, tr: 0}, dur = 0, stu = {}, logs = [], tracks = [], cur = 0, srcV = "", closed = false, retry = 0, dragging = false;
const au = $("au");

async function post(path, body){ const r = await fetch(API + path, {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({tcode: TC, ...body})}); const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || "Xatolik " + r.status); return j; }
function upload(file, onp){ return new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open("PUT", API + "/lr/" + R.code + "/audio?name=" + encodeURIComponent(file.name)); x.setRequestHeader("x-k", R.tkey); x.setRequestHeader("content-type", file.type || "audio/mpeg");
  x.upload.onprogress = e => e.lengthComputable && onp(e.loaded / e.total); x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch (e) {} x.status === 200 && j.ok ? res(j) : rej(new Error(j.error || "Yuklab bölmadi (" + x.status + ")")); }; x.onerror = () => rej(new Error("Internet xatosi")); x.send(file); }); }
async function upMany(files, say){ const L = [...files]; for (let i = 0; i < L.length; i++) { const f = L[i]; if (f.size > 60e6) { say(`⚠️ ${f.name} — 60 MB dan katta, o'tkazib yuborildi`); continue; }
    await upload(f, p => say(`📤 ${L.length > 1 ? (i + 1) + "/" + L.length + " · " : ""}${f.name}: ${Math.round(p * 100)}%`, p)); } }
function curSrc(){ const t = tracks.find(x => x.id === cur); if (!t) return; const v = t.id + ":" + t.v; if (srcV === v) return; srcV = v; dur = 0; $("tDur").textContent = "…";
  au.src = API + "/lr/" + R.code + "/audio?t=" + t.id + "&v=" + t.v; au.load(); au.addEventListener("loadedmetadata", () => { dur = au.duration || 0; $("tDur").textContent = fmt(dur); $("seek").max = dur || 100; }, {once: true}); }
function drawTracks(){ const b = $("trk"); if (!b) return; b.innerHTML = tracks.length ? tracks.map((t, i) => `<div class="t${t.id === cur ? " cur" : ""}" data-id="${t.id}"><span>${t.id === cur ? "▶" : i + 1 + "."}</span><span class="nm">${esc(t.name)}</span><small>${(t.size / 1048576).toFixed(1)} MB</small><button class="x" data-del="${t.id}" title="O'chirish">✕</button></div>`).join("") : '<p class="hint">Audio yöq — «➕ Audio qo\'şiş» ni bosing.</p>';
  const m = tracks.find(x => x.id === cur); $("rTitle").textContent = "🎧 " + (R.title || "Listening") + (m && tracks.length > 1 ? " · " + m.name : ""); }
function setTracks(m){ if (!m || !m.tracks) return; tracks = m.tracks; cur = m.cur || 0; drawTracks(); curSrc(); }

/* --- Yangi xona --- */
async function initNew(){
  show("sNew"); try { const j = await post("/teacher/groups", {}); const box = $("grList"); box.innerHTML = "";
    (j.groups || []).forEach(g => { const n = (j.students || []).filter(s => s.gid === g.id && !s.frozen && !s.left).length; const l = document.createElement("label"); l.className = "chk"; l.innerHTML = `<input type="checkbox" value="${esc(g.id)}"> <span>${esc(g.title)} <small style="color:var(--mut)">· ${n} ta</small></span>`; box.appendChild(l); });
    if (!(j.groups || []).length) box.innerHTML = '<p class="hint">Guruh yöq — öquvçilar ismini özlari yozadi.</p>';
  } catch (e) { $("grList").innerHTML = `<p class="hint">⚠️ ${esc(e.message)}</p>`; }
}
$("bOpen").addEventListener("click", async () => {
  const e = $("eNew"); e.hidden = true; const fs = $("iFile").files, f = fs[0]; if (!f) { e.textContent = "🎵 Audio faylni tanlang."; e.hidden = false; return; }
  if ([...fs].every(x => x.size > 60e6)) { e.textContent = "Audio 60 MB dan oşmasin."; e.hidden = false; return; }
  $("bOpen").disabled = true; try {
    const gids = [...document.querySelectorAll("#grList input:checked")].map(x => x.value);
    const j = await post("/lr/new", {title: $("iTitle").value.trim() || f.name.replace(/\.[^.]+$/, ""), gids}); R = {code: j.code, tkey: j.tkey, title: $("iTitle").value.trim() || f.name.replace(/\.[^.]+$/, "")};
    lss("lr_room", JSON.stringify(R)); $("upBarW").hidden = false; await upMany(fs, (t, p) => { $("upTxt").textContent = t; if (p != null) $("upBar").style.width = Math.round(p * 100) + "%"; });
    openRoom();
  } catch (x) { e.textContent = "❌ " + x.message; e.hidden = false; } finally { $("bOpen").disabled = false; }
});
$("iFile2").addEventListener("change", async ev => { const fs = ev.target.files; if (!fs.length || !R) return;
  try { await upMany(fs, t => { $("rNet").textContent = t; }); $("rNet").textContent = "✅ Qo'şildi — öquvçilar telefoniga özi yuklanadi."; } catch (x) { $("rNet").textContent = "❌ " + x.message; } ev.target.value = ""; });
$("trk").addEventListener("click", async ev => { const d = ev.target.closest("[data-del]"); if (d) { ev.stopPropagation(); const t = tracks.find(x => x.id === +d.dataset.del); if (!t || !confirm(`«${t.name}» öçirilsinmi?`)) return;
    try { await fetch(API + "/lr/" + R.code + "/audio?t=" + t.id, {method: "DELETE", headers: {"x-k": R.tkey}}); } catch (e) {} return; }
  const r = ev.target.closest("[data-id]"); if (!r) return; const id = +r.dataset.id; if (id === cur) return; if (play.on && !confirm("Hozir audio eşitilyapti. Boşqa audioga ötilsinmi?")) return; send({t: "track", id}); });

/* --- Xona ekrani --- */
function qrSvg(text, cell){ const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({cellSize: cell || 8, margin: 2, scalable: true}); }
function openRoom(){
  show("sRoom"); const link = new URL("listen.html?r=" + R.code, location.href).href; R.link = link;
  $("rTitle").textContent = "🎧 " + (R.title || "Listening"); $("rCode").textContent = R.code; $("rLink").textContent = link; $("qr").innerHTML = qrSvg(link, 8);
  drawTracks(); connect();
}
$("bCopy").addEventListener("click", () => { try { navigator.clipboard.writeText(R.link); $("bCopy").textContent = "✅ Nusxalandi"; setTimeout(() => $("bCopy").textContent = "📋 Havolani nusxalaş", 1500); } catch (e) {} });
const full = () => { $("qrBig").innerHTML = qrSvg(R.link, 12); $("codeBig").textContent = R.code; $("full").hidden = false; };
$("bFull").addEventListener("click", full); $("qr").addEventListener("click", full); $("full").addEventListener("click", () => $("full").hidden = true);
$("bClose").addEventListener("click", async () => { if (!confirm("Xona yopilsinmi? Öquvçilar ekranida «Xona yopildi» çiqadi.")) return; closed = true;
  try { await fetch(API + "/lr/" + R.code + "/close", {method: "POST", headers: {"x-k": R.tkey}}); } catch (e) {} try { ws.close(); } catch (e) {} lss("lr_room", null); R = null; dur = 0; au.removeAttribute("src"); location.reload(); });

function send(o){ try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} }
function connect(){
  if (closed || !R) return; ws = new WebSocket(WS + "/lr/" + R.code + "/ws?k=" + R.tkey);
  ws.onopen = () => { retry = 0; $("rNet").textContent = ""; rtt = 1e9; for (let i = 0; i < 4; i++) setTimeout(() => send({t: "ping", c: Date.now()}), i * 250); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === "pong") { const now = Date.now(), r = now - m.c; if (r < rtt) { rtt = r; off = m.s + r / 2 - now; } return; }
    if (m.t === "hello") { setTracks(m); if (m.stu) { stu = m.stu; logs = m.logs || []; drawStu(); } play = m.play || play; syncMine(); return; }
    if (m.t === "tracks") { setTracks(m); if (m.play) { play = m.play; syncMine(); } return; }
    if (m.t === "stu") { stu = m.stu || {}; logs = m.logs || []; drawStu(); return; }
    if (m.t === "play") { play = m.play; syncMine(); return; }
    if (m.t === "close") { closed = true; lss("lr_room", null); location.reload(); } };
  ws.onclose = () => { if (closed) return; $("rNet").textContent = "📶 Aloqa uzildi — qayta ulanmoqda…"; setTimeout(connect, Math.min(8000, 800 * (++retry))); };
}
function drawStu(){
  const L = Object.entries(stu).map(([id, x]) => ({id, ...x})).filter(x => !x.kick).sort((a, b) => (b.on - a.on) || (b.rdy || 0) - (a.rdy || 0) || a.n.localeCompare(b.n));
  const on = L.filter(x => x.on); $("nIn").textContent = on.length; $("nLd").textContent = on.filter(x => (x.ld || 0) >= 100).length; $("nSnd").textContent = on.filter(x => x.snd).length; $("nRdy").textContent = on.filter(x => x.rdy).length;
  $("ppl").innerHTML = L.length ? L.map(x => { const tag = !x.on ? '<span class="tg">📴 çiqdi</span>' : x.rdy ? '<span class="tg r">✅ tayyor</span>' : (x.ld || 0) < 100 ? `<span class="tg w">📥 ${x.ld || 0}%</span>` : !x.snd ? '<span class="tg w">🎧 ovoz?</span>' : '<span class="tg">…</span>';
    return `<div class="p${x.on ? " on" : ""}${x.rdy ? " ready" : ""}"><span class="dot"></span><span class="nm">${esc(x.n)}${x.g ? `<small>${esc(x.g)}</small>` : ""}${x.on && x.via === "poll" ? '<span class="via" title="WebSocket ötmadi — zaxira yöl bilan ulangan (işlaydi)">🔁</span>' : ""}</span>${tag}<button class="x" data-k="${esc(x.id)}" title="Röyxatdan olib taşlaş">✕</button></div>`; }).join("") : '<p class="hint">Hali hech kim kirmadi. QR kodni körsating.</p>';
  const lg = $("logs"); lg.hidden = !logs.length; if (logs.length) lg.innerHTML = "<b>⚠️ Telefonida muammo bölganlar:</b><br>" + logs.slice(0, 6).map(l => `• ${esc(l.n)} — ${esc(l.e)} <small style="opacity:.7">(${esc((l.ua.match(/(Android [\d.]+|iPhone OS [\d_]+|Windows|Mac OS X)/) || [""])[0].replace(/_/g, "."))}${/Telegram|Instagram/i.test(l.ua) ? ", ilova içidagi brauzer" : ""})</small>`).join("<br>");
  stateText();
}
$("ppl").addEventListener("click", e => { const b = e.target.closest("button.x"); if (b && confirm("Bu öquvçi xonadan çiqarilsinmi?")) send({t: "kick", id: b.dataset.k}); });
const srvNow = () => Date.now() + off;
const posNow = () => play.on ? play.pos + Math.max(0, srvNow() - play.at) / 1000 : play.pos;
function stateText(){ const on = Object.values(stu).filter(x => x.on), r = on.filter(x => x.rdy).length;
  $("pState").textContent = play.on ? (srvNow() < play.at ? "⏱ Boşlanmoqda…" : "🎧 Eşitilyapti") : play.pos > 0.5 ? "⏸ Pauza" : on.length ? `⏳ Tayyor: ${r}/${on.length}` : "⏳ Öquvçilar tayyorlanmoqda";
  $("bPlay").textContent = play.on ? "⏸ Pauza" : play.pos > 0.5 ? "▶ Davom ettiriş" : "▶ Hammaga boşlaş"; $("bPlay").className = "btn big " + (play.on ? "bad" : "ok"); }
function syncMine(){ if (play.tr && play.tr !== cur) { cur = play.tr; drawTracks(); curSrc(); } stateText(); if (!$("cMine").checked || !au.src) { try { au.pause(); } catch (e) {} return; }
  if (!play.on) { au.pause(); try { au.currentTime = play.pos; } catch (e) {} return; }
  const w = play.at - srvNow(); const go = () => { try { au.currentTime = posNow(); } catch (e) {} au.play().catch(() => {}); }; w > 30 ? setTimeout(go, w) : go(); }
$("cMine").addEventListener("change", syncMine);
$("bPlay").addEventListener("click", () => {
  if (play.on) return send({t: "pause"});
  const on = Object.values(stu).filter(x => x.on), nr = on.filter(x => !x.rdy).length;
  if (nr && !confirm(`${nr} ta öquvçi hali tayyor emas. Baribir boşlansinmi?`)) return;
  send({t: "play", pos: dur && play.pos >= dur - 0.5 ? 0 : play.pos}); });
$("bBack").addEventListener("click", () => send({t: "seek", d: -10})); $("bFwd").addEventListener("click", () => send({t: "seek", d: 10})); $("bStart").addEventListener("click", () => send({t: "seek", abs: 0}));
$("seek").addEventListener("input", () => { dragging = true; $("tCur").textContent = fmt(+$("seek").value); });
$("seek").addEventListener("change", () => { dragging = false; send({t: "seek", abs: +$("seek").value}); });
setInterval(() => { if (!R) return; let c = posNow(); if (dur && c >= dur) { c = dur; if (play.on) send({t: "pause"}); } if (!dragging) { $("seek").value = c; $("tCur").textContent = fmt(c); } stateText(); }, 500);
setInterval(() => send({t: "ping", c: Date.now()}), 20000);

/* --- Boşlaş --- */
if (!TC) show("sLogin");
else { try { R = JSON.parse(lsg("lr_room") || "null"); } catch (e) { R = null; }
  if (R) fetch(API + "/lr/" + R.code + "/info").then(r => r.json()).then(j => { if (j.ok) { R.title = j.title; openRoom(); } else { lss("lr_room", null); R = null; initNew(); } }).catch(() => openRoom());
  else initNew(); }
})();
