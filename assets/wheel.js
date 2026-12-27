/* 🎡 Baraban: kartoçkalar abzats/qator/raqam bilan ajratiladi, aylantirilganda tasodifiy biri katta ekranda töliq çiqadi */
(function(){
"use strict";
const $ = id => document.getElementById(id), LS = (window.AOK_LS || "") + "wheel:";
const lsg = (k, d) => { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lss = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} };
const COLORS = ["#E53935", "#FB8C00", "#FDD835", "#43A047", "#00ACC1", "#1E88E5", "#5E35B1", "#D81B60", "#7CB342", "#F4511E", "#3949AB", "#00897B"];
const cv = $("cv"), cx = cv.getContext("2d");
let items = [], out = new Set(), rot = 0, spinning = false, last = -1, actx = null, mode = "wheel";

/* --- Matnni kartoçkalarga bölish --- */
function parse(t){
  t = String(t || "").replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").trim(); if (!t) return [];
  let parts;
  if (/\n[ \t]*\n/.test(t)) parts = t.split(/\n[ \t]*\n+/); // abzatslar
  else if ((t.match(/^\s*\d{1,3}\s*[.)]\s+/gm) || []).length >= 2) parts = t.split(/\n(?=\s*\d{1,3}\s*[.)]\s+)/); // 1. 2) …
  else parts = t.split("\n"); // har bir qator
  return parts.map(p => p.replace(/^\s*\d{1,3}\s*[.)]\s+/, "").replace(/[ \t]+\n/g, "\n").trim()).filter(Boolean).slice(0, 150);
}
const live = () => items.map((t, i) => i).filter(i => !out.has(i));

/* --- Barabanni çiziş --- */
function label(t, n){ const one = t.replace(/\s+/g, " "); const max = n > 24 ? 0 : n > 14 ? 16 : n > 8 ? 22 : 30; return max ? (one.length > max ? one.slice(0, max - 1) + "…" : one) : ""; }
function draw(){
  const L = live(), n = L.length, S = cv.width, R = S / 2 - 12, c = S / 2; cx.clearRect(0, 0, S, S);
  cx.save(); cx.translate(c, c);
  cx.beginPath(); cx.arc(0, 0, R + 8, 0, Math.PI * 2); cx.fillStyle = "#fff"; cx.fill();
  if (!n) { cx.beginPath(); cx.arc(0, 0, R, 0, Math.PI * 2); cx.fillStyle = "#24365f"; cx.fill(); cx.fillStyle = "#9fb0d0"; cx.font = "600 34px Lexend, sans-serif"; cx.textAlign = "center"; cx.fillText(items.length ? "Hammasi çiqdi ✓" : "Kartoçka yöq", 0, R * 0.62); cx.restore(); return; }
  const a = Math.PI * 2 / n; cx.rotate(rot);
  for (let k = 0; k < n; k++) { const i = L[k]; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, R, k * a - Math.PI / 2, (k + 1) * a - Math.PI / 2); cx.closePath();
    cx.fillStyle = COLORS[i % COLORS.length]; if (n > 1 && k === n - 1 && i % COLORS.length === L[0] % COLORS.length) cx.fillStyle = COLORS[(i + 3) % COLORS.length]; cx.fill();
    cx.strokeStyle = "rgba(255,255,255,.85)"; cx.lineWidth = 3; cx.stroke();
    cx.save(); cx.rotate(k * a + a / 2 - Math.PI / 2); cx.textAlign = "right"; cx.textBaseline = "middle"; cx.fillStyle = "#fff"; cx.shadowColor = "rgba(0,0,0,.45)"; cx.shadowBlur = 4;
    const fs = Math.max(14, Math.min(40, (R * a) * 0.42, 520 / Math.max(6, n))); const lb = label(items[i], n);
    cx.font = `800 ${Math.round(fs * 1.05)}px Lexend, sans-serif`; cx.fillText(String(i + 1), R - 18, 0);
    if (lb) { cx.font = `600 ${Math.round(fs * 0.72)}px Lexend, sans-serif`; const nw = cx.measureText(String(i + 1)).width; cx.fillText(lb, R - 30 - nw - fs * 0.6, 0); }
    cx.restore(); }
  cx.restore();
  for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2; cx.beginPath(); cx.arc(c + Math.cos(t) * (R + 2), c + Math.sin(t) * (R + 2), 6, 0, Math.PI * 2); cx.fillStyle = k % 2 ? "#ffcf3f" : "#fff"; cx.fill(); }
}
function boxes(){
  const B = $("boxes"), n = items.length; if (mode !== "box") return;
  if (!n) { B.innerHTML = '<div class="empty">Öng tomonga savol yoki şartlarni joylang</div>'; return; }
  const W = B.clientWidth || 800, H = Math.max(260, window.innerHeight - (document.body.classList.contains("full") ? 120 : 190)), g = 20; let best = 60;
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min((W - 20 - g * (c - 1)) / c, (H - g * (r - 1)) / r); if (s > best) best = s; }
  B.style.setProperty("--bs", Math.min(170, Math.floor(best)) + "px");
  B.innerHTML = items.map((t, i) => `<button class="bx${out.has(i) ? " op" : ""}" data-i="${i}" aria-label="Kartoçka ${i + 1}">${i + 1}</button>`).join("");
}
function openBox(i){ if (spinning) return; const el = $("boxes").querySelector(`[data-i="${i}"]`); last = i; beep(880, .08, .2);
  if (el && !out.has(i)) { spinning = true; el.classList.add("flip"); setTimeout(() => { spinning = false; win(); show(i); }, 430); } else show(i); }
function setMode(m){ mode = m === "box" ? "box" : "wheel"; document.body.classList.toggle("mbox", mode === "box"); $("mWheel").classList.toggle("on", mode === "wheel"); $("mBox").classList.toggle("on", mode === "box"); $("rAgain").textContent = mode === "box" ? "🎲 Tasodifiy quti" : "🎡 Yana aylantir"; save(); sync(); }
function randBox(){ const L = live(); if (L.length) openBox(L[Math.floor(Math.random() * L.length)]); }
function sync(){
  const L = live(); $("count").textContent = items.length ? (mode === "box" ? `${L.length} ta yopiq quti${out.size ? ` · ${out.size} tasi oçildi` : ""} · Qutini bosing yoki Probel — tasodifiy` : `${L.length} ta kartoçka barabanda${out.size ? ` · ${out.size} tasi çiqdi` : ""} · Probel — aylantiriş`) : "Öng tomonga savol yoki şartlarni joylang";
  $("bSpin").disabled = spinning || !L.length;
  $("list").innerHTML = items.length ? items.map((t, i) => `<div class="it${out.has(i) ? " out" : ""}"><b>${i + 1}</b><span>${esc(t)}</span></div>`).join("") : '<div class="empty">Röyxat bo\'ş</div>';
  draw(); boxes();
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

/* --- Ovoz --- */
function beep(f, d, v){ if (!$("cSnd").checked) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} }
const win = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .35, .25), i * 110));

/* --- Aylantiriş --- */
function spin(){
  const L = live(); if (spinning || !L.length) return; spinning = true; sync();
  if (actx && actx.resume) actx.resume();
  const n = L.length, a = Math.PI * 2 / n, pick = Math.floor(Math.random() * n), dur = (+$("sDur").value || 5) * 1000;
  const inside = (0.15 + Math.random() * 0.7) * a; // segment içida tasodifiy joy
  let target = -(pick * a + inside); const turns = Math.PI * 2 * (4 + Math.floor(dur / 1500));
  target = rot - ((rot - target) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) + turns; // har doim oldinga
  const from = rot, t0 = performance.now(); let lastSeg = Math.floor(((-rot) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2) / a);
  const ease = x => 1 - Math.pow(1 - x, 4);
  const step = now => { const x = Math.min(1, (now - t0) / dur); rot = from + (target - from) * ease(x); draw();
    const seg = Math.floor(((-rot) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2) / a); if (seg !== lastSeg) { lastSeg = seg; beep(1400, .03, .12); }
    if (x < 1) return requestAnimationFrame(step);
    rot = ((rot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); spinning = false; last = L[pick]; win(); show(last); };
  requestAnimationFrame(step);
}
function show(i){ $("rNo").textContent = "№ " + (i + 1); $("rTx").textContent = items[i]; $("ov").hidden = false; $("rAgain").focus(); }
function closeRes(keep){ $("ov").hidden = true; if (!keep && $("cElim").checked && last >= 0) out.add(last); last = -1; save(); sync(); }

/* --- Saqlaş --- */
function save(){ lss("cur", {t: $("tx").value, out: [...out], elim: $("cElim").checked, snd: $("cSnd").checked, dur: $("sDur").value, mode}); }
function sets(){ const S = lsg("sets", {}); const sel = $("sSets"); sel.innerHTML = '<option value="">— Tanlang —</option>' + Object.keys(S).sort().map(k => `<option>${esc(k)}</option>`).join(""); }
function setText(t, keepOut){ $("tx").value = t; items = parse(t); if (!keepOut) out = new Set(); out = new Set([...out].filter(i => i < items.length)); sync(); save(); }

$("tx").addEventListener("input", () => { const old = items.join("\u0001"); items = parse($("tx").value); if (items.join("\u0001") !== old) out = new Set(); sync(); save(); });
$("bSpin").addEventListener("click", spin);
document.addEventListener("keydown", e => { if (e.target.closest && e.target.closest("textarea,input,select")) return; if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); const go = mode === "box" ? randBox : spin; if (!$("ov").hidden) { closeRes(false); setTimeout(go, 150); } else go(); } if (e.key === "Escape" && !$("ov").hidden) closeRes(false); });
$("rAgain").addEventListener("click", () => { closeRes(false); setTimeout(mode === "box" ? randBox : spin, 150); });
$("boxes").addEventListener("click", e => { const b = e.target.closest(".bx"); if (b) openBox(+b.dataset.i); });
$("mWheel").addEventListener("click", () => setMode("wheel")); $("mBox").addEventListener("click", () => setMode("box"));
let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(boxes, 150); });
$("rKeep").addEventListener("click", () => closeRes(true));
$("rClose").addEventListener("click", () => closeRes(false));
$("ov").addEventListener("click", e => { if (e.target === $("ov")) closeRes(false); });
$("bShuf").addEventListener("click", () => { const L = items.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } setText(L.join("\n\n")); });
$("bReset").addEventListener("click", () => { out = new Set(); sync(); save(); });
$("bClear").addEventListener("click", () => { if (items.length && !confirm("Röyxat tozalansinmi?")) return; setText(""); });
["cElim", "cSnd", "sDur"].forEach(id => $(id).addEventListener("change", save));
$("bSave").addEventListener("click", () => { const n = $("iName").value.trim(); if (!n) return $("iName").focus(); if (!items.length) return alert("Avval kartoçkalarni joylang."); const S = lsg("sets", {}); S[n] = $("tx").value; lss("sets", S); sets(); $("sSets").value = n; $("iName").value = ""; });
$("bLoad").addEventListener("click", () => { const n = $("sSets").value; if (!n) return; const S = lsg("sets", {}); if (S[n] != null) setText(S[n]); });
$("bDel").addEventListener("click", () => { const n = $("sSets").value; if (!n || !confirm(`«${n}» öçirilsinmi?`)) return; const S = lsg("sets", {}); delete S[n]; lss("sets", S); sets(); });
$("bFull").addEventListener("click", () => { document.body.classList.toggle("full"); try { if (document.body.classList.contains("full")) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.fullscreenElement && document.exitFullscreen(); } catch (e) {} draw(); setTimeout(boxes, 300); });
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) document.body.classList.remove("full"); });

const st = lsg("cur", null); if (st) { $("cElim").checked = st.elim !== false; $("cSnd").checked = st.snd !== false; if (st.dur) $("sDur").value = st.dur; $("tx").value = st.t || ""; items = parse(st.t); out = new Set((st.out || []).filter(i => i < items.length)); if (st.mode === "box") mode = "box"; }
sets(); setMode(mode);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
