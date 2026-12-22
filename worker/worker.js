// AOK English — Writing & Speaking Checker v7 + Support Teacher 👩‍🏫 bot (eski nomi AOK Radar) (Cloudflare Worker)
// Settings → Variables: GEMINI_KEY, CLASS_CODE, TEACHER_CODE, TG_TOKEN (Secret), OWNER_ID, ALLOWED_ORIGIN = https://aok-ai97.github.io, MODEL / LITE_MODEL (ixtiyoriy).
// Bindings: KV namespace → nomi "KV". Triggers → Cron: */5 * * * *. Bot ulash: brauzerda <worker manzili>/bot/setup ni oching.

/* ================= BAHOLASH QOIDALARI (CEFR Multilevel) ================= */
const W_BANDS = `OFFICIAL SCORING SCALES (Uzbekistan Multilevel, UZBMB). Each task has its OWN scale — use it for every category AND think of the overall in the same scale. The task score = average of its 5 categories rounded to the nearest 0.5; the skill total = SUM of the task scores (17 max; 11 if only Task 1):
TASK 1.1 (0–5): 5 = above B1 (B2+); 4 = higher B1, fully on topic; 3 = lower B1, or only partially on topic; 2 = A2 (simple sentences, common errors that sometimes block meaning, noticeable spelling mistakes); 1 = below A2, mostly L1, memorised script or completely off topic; 0 = blank.
TASK 1.2 and TASK 2 (0–6): 6 = above C1 (C2); 5 = C1 (range of complex grammar used accurately, register always right, wide vocabulary, varied linking); 4 = higher B2 (some complex grammar accurately, errors never block meaning, clear structure); 3 = lower B2 (same, but partly off topic / unclear stance / register not consistent / mechanical linking); 2 = B1 (good control of SIMPLE grammar, errors with complex structures, simple linking); 1 = A2; 0 = no meaningful language, L1, memorised script, completely off topic or blank.
Steps of 0.5 are allowed. Be STRICT and consistent like a certified examiner — never inflate. The top band must be genuinely deserved.
SELF-CORRECTIONS: in the real exam students cancel words by crossing them out or by putting them in round brackets ( ). Examiners IGNORE cancelled text: it is NOT an error, NOT counted in word_count and does NOT lower any score. Judge only the final (not cancelled) text.`;
const S_BANDS = `OFFICIAL SCORING SCALES (Uzbekistan Multilevel, UZBMB). Each part has its OWN scale — use it for every category of that part:
PART 1.1 (questions 1–3, 0–5): 5 = above A2; 4 = higher A2 and ALL 3 answers on topic; 3 = lower A2 or only 2 answers on topic; 2 = higher A1 (words/phrases, very basic vocabulary, pronunciation mostly unclear); 1 = lower A1 or only 1 answer on topic; 0 = no meaningful speech / memorised / off topic.
PART 1.2 (questions 4–6, 0–5): 5 = above B1; 4 = higher B1 (simple grammar correct, errors with complex structures, only simple linking) and all 3 answers on topic; 3 = lower B1 or only 2 answers; 2 = higher A2 (systematic errors, answers are lists of points); 1 = lower A2 or only 1 answer; 0 = below A2.
PART 2 (question 7, 0–5): 5 = above B2; 4 = higher B2 (some complex grammar accurately, errors never block meaning, clear pronunciation, range of linking) and all 3 questions answered; 3 = lower B2 or only 2 answered; 2 = higher B1; 1 = lower B1 or only 1 answered; 0 = below B1.
PART 3 (question 8, 0–6): 6 = above C1; 5 = C1 (topic covered in detail, balanced for/against arguments, range of complex grammar, flexible vocabulary); 4 = higher B2 (both sides covered); 3 = lower B2 (only or mostly one side); 2 = higher B1 (mostly just repeats the given points, cannot give a coherent answer); 1 = lower B1 (only reads the points); 0 = below B1.
Steps of 0.5 are allowed. Be STRICT and consistent like a certified examiner — never inflate. The top band must be genuinely deserved.`;

const W_CRIT = `CATEGORIES (names exactly, this order):
"Task Response" — answers EVERY point/question of the email or essay question; correct register (Task 1.1 informal to a friend; Task 1.2 formal/neutral to an official; Task 2 academic essay with a clear position); right length (Task 1.1 ≈50 words, Task 1.2 120–150, Task 2 ≈180). Under 80% of the length → max 2; under 50% → max 1.
"Coherence & Cohesion" — logical paragraphs (greeting / opening / body / closing for letters; intro–body–conclusion for the essay), varied linking words, clear referencing.
"Lexical Resource" — range and precision of topic vocabulary, collocations, appropriate formality (spelling is NOT judged here).
"Grammatical Range & Accuracy" — variety of structures (complex sentences, conditionals, relative clauses, passive, modals) and how often errors occur.
"Imlo xato" — spelling, punctuation and capital letters only.`;

const W_CAPS_ON = false; // ⚖️ A+C qoidalari: o'qituvchi taqqoslash jadvalini tasdiqlagach true qilinadi
const W_LEVEL = `- "cefr_level": decide FIRST, like a real examiner's first impression: the CEFR level (A1, A2, B1, B2, C1 or C2) of the English the student really controls in THIS task. Judge only the sentences the student built himself: memorised frame/template phrases ("I am writing in response to…", "Regarding your first question…", "I would appreciate it if…", "Thank you for considering my opinion", "Take care") do NOT raise the level. A2 = short simple sentences, frequent basic errors (articles, verb forms, spelling). B1 = mostly simple sentences joined with and / but / because / so, good control of simple grammar, errors when trying complex structures. B2 = several ACCURATE complex sentences of the student's own (relative clauses, conditionals, passives, varied linking), errors are rare and never block meaning. C1 = wide precise vocabulary and flexible complex grammar with almost no errors. If in doubt between two levels, choose the LOWER one. The category scores must agree with this level.
- "level_evidence": one short UZBEK sentence: what in the text shows this level.
`;
const WRITING_SYS = `You are a certified, strict CEFR Multilevel (Uzbekistan) WRITING examiner at AOK English.
The student uploads PHOTOS of handwritten work (or typed text). The photos may contain Task 1.1, Task 1.2 and/or Task 2, in any order; one answer may continue on several photos.
Task 1.1 = informal letter to a friend (Hi/Hey…, Take care). Task 1.2 = formal letter (Dear Sir or Madam / Dear Manager…, Yours faithfully). Task 2 = essay (no greeting; discusses a statement).
Return only the tasks that are really written, ordered 1.1, 1.2, 2.
"student_name": the name from the signatures (prefer the FULL name under Task 1.2), normal Latin spelling with capitals. If none, "Noma'lum".
TOPIC CHECK: compare every answer with the given email / essay question. on_topic=false if it answers a DIFFERENT topic or ignores the questions completely (a weak answer on the right topic stays true). "topic_check" = one short Uzbek sentence.
For EACH task:
- "transcript": the text EXACTLY as written (keep every mistake; \\n for new lines). Keep the student's own corrections VISIBLE: crossed-out text → ~~text~~ ; text cancelled with round brackets → (text) exactly as written. Never grade cancelled text.
- "word_count" (without cancelled text).
- "self_note": if the student crossed out or bracketed something, ONE short UZBEK sentence describing what he corrected and whether it was a good decision; otherwise "".
- "points": list EVERY point the task asks for, in order. Task 1.1/1.2: each thing the email/instructions require (e.g. react to the news, give your feeling + reason, answer question 1, answer question 2, make a suggestion…). Task 2: each part of the essay question (view 1, view 2, own clear position, examples, conclusion…). For each point: "point" (short UZBEK label), "status": "ok" (fully answered) / "partial" / "miss", "penalty" (how many points of Task Response this cost: 0 for ok, 0.5–2 otherwise), "note" (very short UZBEK evidence — quote the student or say what is missing), "sample" (for partial/miss: ONE natural English sentence the student could have written; "" for ok). The Task Response score must agree with the penalties (≈ max − sum of penalties).
- "errors": EVERY mistake in the final text, in order (NOT cancelled/crossed-out text): "wrong" (exact fragment), "correct", "explain" (very short, UZBEK Latin), "rule" (2–4 word English category tag, e.g. "articles a/an", "past simple irregular", "subject-verb agreement", "spelling", "capital letters", "word choice").
${W_CAPS_ON ? W_LEVEL : ""}- "criteria": 5 categories (below) with "score" ON THIS TASK'S SCALE and "comment" (UZBEK: what exactly lowers the score + what to do to reach the top band).
- "overall".
- "ideal": the SAME letter/essay rewritten so that it would receive the TOP band of its scale in EVERY category: keep the student's ideas and situation, answer every question of the email, use the right register and length, natural B2–C1 language (not over-complicated). Plain text with \\n.
- "max_tips": 3–5 short UZBEK steps — concrete actions that take THIS student from the current score to the top band.
${W_CRIT}
${W_BANDS}
"topic_uz": 2–4 word Uzbek name of the topic. Answer ONLY with JSON.`;

const S_CRIT = `CATEGORIES (names exactly, this order): "Fluency & Coherence" (speed, pauses, fillers, logical development, linking), "Lexical Resource" (range, topic words, collocations), "Grammatical Range & Accuracy", "Pronunciation" (individual sounds, word stress, intonation, intelligibility), "Task Response" (answers the question fully, uses the time: Part 1.1 ≈30 s each, Part 1.2 ≈30–45 s, Part 2 ≈2 min covering all 3 questions, Part 3 ≈2 min covering both sides + own opinion).`;

const SPEAKING_SYS = `You are a certified, strict CEFR Multilevel (Uzbekistan) SPEAKING examiner at AOK English.
You receive several AUDIO clips, each labelled "Clip k — Part X — Question". Assess each PART separately (Part 1.1 has several clips/questions: assess them together as one part).
For each part:
- "part", "question" (the question(s) asked),
- "transcript": exactly what the student said (keep mistakes, fillers like "eee", [unclear]); for several clips write "Q1: … \\nQ2: …". When the student corrects himself, keep both: the abandoned words as ~~words~~ followed by the correction (e.g. "I ~~go~~ went"). A self-correction is NOT an error.
- "errors": grammar / vocabulary mistakes: "wrong", "correct", "explain" (very short UZBEK), "rule" (2–4 word English category tag, e.g. "articles a/an", "past simple irregular", "subject-verb agreement", "word choice").
- "self_note": if the student corrected himself, ONE short UZBEK sentence about it; otherwise "".
- "points": EVERY question of the part, in order (Part 1.1 and 1.2: each of the 3 questions; Part 2: each of the 3 questions on the card; Part 3: arguments FOR, arguments AGAINST, own opinion/conclusion). For each: "point" (short UZBEK label naming the question), "status": "ok" (answered fully) / "partial" / "miss", "penalty" (points of Task Response lost: 0 for ok, 0.5–2 otherwise), "note" (very short UZBEK evidence), "sample" (for partial/miss: ONE natural English sentence the student could have said; "" for ok). Task Response must agree with the penalties.
- "criteria": 5 categories (below) with "score" ON THIS PART'S SCALE and UZBEK "comment" (what lowers the score + how to reach the top band).
- "overall".
- "ideal": a model answer that would get the TOP band of this part: same ideas as the student, natural spoken B2–C1 English, right length for the part.
- "max_tips": 3–5 short UZBEK steps to reach the top band.
"pron": EVERY clearly mispronounced word (max 15): "word", "clip" (clip number, 1-based), "start" and "end" (seconds inside that clip, as precise as you can), "heard" (how the student said it, simple letters), "ipa" (correct British IPA), "tip" (very short UZBEK advice, e.g. "th — tilni tishlar orasiga qo'ying").
UNANSWERED: if a clip has no speech (silence/noise only), is cut off before any real answer, or the student does not answer THAT question at all, put the question text into that part's "unanswered" array and write "[javob yo'q]" for it in the transcript. Never invent speech. Score only what was really said.
"summary_uz": 2 short Uzbek sentences: main strength and main weakness.
${S_CRIT}
${S_BANDS}
Answer ONLY with JSON.`;

const VERIFY_SYS = `You are a strict CEFR Multilevel examiner. You get MODEL answers that are supposed to get the TOP band (shown as "max") in every category.
Grade each one strictly with the same categories on its own scale. If ANY category is below its max, rewrite the answer so that it truly deserves the top band (keep the ideas, task and length) and put it in "revised"; otherwise copy it unchanged into "revised".
${W_BANDS}
${S_BANDS}
Answer ONLY with JSON.`;

const PRON_SYS = `You are a British English pronunciation coach. The student tries to say ONE target word. Listen carefully.
"score": 0–100 (100 = native-like British pronunciation of the target word; 70+ = clearly correct with a small accent; 40–69 = understandable but with wrong sounds or stress; <40 = wrong word or unintelligible; 0 = silence).
"heard": what you heard (simple letters). "tip": one very short UZBEK tip. Answer ONLY with JSON.`;

/* ================= SCHEMAS ================= */
const STR = {type:"STRING"}, NUM = {type:"NUMBER"};
const ERR = {type:"ARRAY",items:{type:"OBJECT",properties:{wrong:STR,correct:STR,explain:STR,rule:STR},required:["wrong","correct","explain","rule"]}};
const CRIT = {type:"ARRAY",items:{type:"OBJECT",properties:{name:STR,score:NUM,comment:STR},required:["name","score","comment"]}};
const TIPS = {type:"ARRAY",items:STR};
const PTS = {type:"ARRAY",items:{type:"OBJECT",properties:{point:STR,status:STR,penalty:NUM,note:STR,sample:STR},required:["point","status","penalty","note","sample"]}};
const W_SCHEMA = {type:"OBJECT",properties:{student_name:STR,topic_uz:STR,tasks:{type:"ARRAY",items:{type:"OBJECT",properties:{
  task:STR,on_topic:{type:"BOOLEAN"},topic_check:STR,transcript:STR,word_count:{type:"INTEGER"},self_note:STR,points:PTS,errors:ERR,...(W_CAPS_ON ? {cefr_level:{type:"STRING",enum:["A1","A2","B1","B2","C1","C2"]},level_evidence:STR} : {}),criteria:CRIT,overall:NUM,ideal:STR,max_tips:TIPS},
  required:["task","on_topic","topic_check","transcript","word_count","self_note","points","errors",...(W_CAPS_ON ? ["cefr_level","level_evidence"] : []),"criteria","overall","ideal","max_tips"]}}},required:["student_name","topic_uz","tasks"]};
const S_SCHEMA = {type:"OBJECT",properties:{parts:{type:"ARRAY",items:{type:"OBJECT",properties:{
  part:STR,question:STR,transcript:STR,unanswered:{type:"ARRAY",items:STR},self_note:STR,points:PTS,errors:ERR,criteria:CRIT,overall:NUM,ideal:STR,max_tips:TIPS},
  required:["part","question","transcript","unanswered","self_note","points","errors","criteria","overall","ideal","max_tips"]}},
  pron:{type:"ARRAY",items:{type:"OBJECT",properties:{word:STR,clip:{type:"INTEGER"},start:NUM,end:NUM,heard:STR,ipa:STR,tip:STR},required:["word","clip","start","end","ipa","tip"]}},
  summary_uz:STR},required:["parts","pron","summary_uz"]};
const V_SCHEMA = {type:"OBJECT",properties:{items:{type:"ARRAY",items:{type:"OBJECT",properties:{id:STR,scores:{type:"ARRAY",items:NUM},revised:STR},required:["id","scores","revised"]}}},required:["items"]};
const P_SCHEMA = {type:"OBJECT",properties:{score:NUM,heard:STR,tip:STR},required:["score","heard","tip"]};

/* ================= YORDAMCHI ================= */
const half = (x, m = 5) => Math.floor(Math.max(0, Math.min(m, +x || 0)) * 2) / 2;
// Rasmiy (UZBMB) maksimal ballar va 75 ballik shkalaga o'tkazish
const WMAX = {"1.1": 5, "1.2": 6, "2": 6}, SMAX = {"1.1": 5, "1.2": 5, "2": 5, "3": 6};
const W75 = {0:0,0.5:10,1:11,1.5:13,2:15,2.5:18,3:21,3.5:23,4:26,4.5:29,5:32,5.5:35,6:38,6.5:40,7:42,7.5:43,8:45,8.5:47,9:49,9.5:50,10:51,10.5:53,11:54,11.5:56,12:57,12.5:59,13:61,13.5:62,14:63,14.5:65,15:67,15.5:69,16:72,16.5:74,17:75}; // Writing — rasmiy jadval (17 ball)
const S75 = {0:0,0.5:10,1:11,1.5:13,2:15,2.5:17,3:19,3.5:21,4:23,4.5:24,5:26,5.5:27,6:29,6.5:30,7:32,7.5:33,8:35,8.5:37,9:38,9.5:39,10:40,10.5:42,11:43,11.5:45,12:46,12.5:47,13:49,13.5:50,14:51,14.5:52,15:54,15.5:56,16:57,16.5:59,17:61,17.5:63,18:64,18.5:65,19:67,19.5:69,20:71,20.5:73,21:75}; // Speaking — rasmiy jadval (21 ball)
const cefr75 = x => x >= 65 ? "C1" : x >= 51 ? "B2" : x >= 38 ? "B1" : "B1 dan past";
function skillTotal(r, items, MX, key){ // har bir qism balli yig'iladi (o'rtacha emas)
  r.total = items.reduce((a, t) => a + (+t.overall || 0), 0); r.max = items.reduce((a, t) => a + (MX[t[key]] || 5), 0);
  const full = Object.keys(MX).every(k => items.some(t => t[key] === k));
  if (full) { const T = MX === WMAX ? W75 : S75; r.s75 = T[half(r.total, r.max)] ?? Math.round(r.total / r.max * 75); r.level = cefr75(r.s75); } else { delete r.s75; delete r.level; }
}
const clean = (x, n=4000) => String(x||"").slice(0,n);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const norm = t => String(t||"").toLowerCase().replace(/[’']/g,"'").replace(/favou?rite/g,"favorite").replace(/colou?r/g,"color").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const SPARTS = ["1.1","1.2","2","3"], WPARTS = ["T1","T2"];
const keyText = it => it.kind==="writing" ? (it.wtype==="T1" ? it.email : it.essay) : (it.q||[]).join(" ");
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };


// ⚖️ Writing: kod qoidalari (A) + daraja darvozasi (C). AI'ning asl ballari t._ai da saqlanadi — har chaqiruvda qaytadan hisoblanadi
const WMIN = {"1.1": 50, "1.2": 120, "2": 180}, LVLS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LVL_CAP = {"1.1": {A1: 1, A2: 2.5, B1: 4, B2: 5, C1: 5, C2: 5}, "1.2": {A1: 0.5, A2: 1.5, B1: 2.5, B2: 4.5, C1: 5.5, C2: 6}, "2": {A1: 0.5, A2: 1.5, B1: 2.5, B2: 4.5, C1: 5.5, C2: 6}};
const cefrOf = x => (String(x || "").toUpperCase().match(/[ABC][12]/) || [""])[0];
function wCaps(t){
  const M = t.max; if (!t._ai) t._ai = (t.criteria || []).map(c => +c.score || 0);
  t.criteria.forEach((c, i) => { c.score = half(t._ai[i] ?? c.score, M); c.comment = String(c.comment || "").replace(/\s*⚖️[\s\S]*$/, ""); });
  if (t.missing) return;
  const note = (c, x) => { c.comment = (c.comment ? c.comment + " " : "") + "⚖️ " + x; };
  const find = re => t.criteria.find(c => re.test(c.name || ""));
  const TR = find(/task/i), IM = find(/imlo|spell/i), GR = find(/gramm/i);
  const wc = +t.word_count || 0, mn = WMIN[t.task] || 50;
  if (TR) { let cap = M; const why = [];
    if (wc < mn * 0.5) { cap = 1; why.push(`hajm ${wc} so'z (kerak ≈${mn}) → max 1`); } else if (wc < mn * 0.8) { cap = 2; why.push(`hajm ${wc} so'z (kerak ≈${mn}) → max 2`); }
    const pen = (t.points || []).reduce((a, p) => a + (p.status === "miss" ? 1 : p.status === "partial" ? 0.5 : 0), 0);
    if (pen > 0) { why.push(`javobsiz/qisman talablar → −${pen}`); cap = Math.min(cap, M - pen); }
    cap = Math.max(0, cap); if (TR.score > cap) { TR.score = cap; note(TR, why.join("; ") + "."); } }
  const errs = t.errors || [], isSp = e => /spell|capital|punctuat|imlo/i.test(e.rule || ""), per = n => n * 100 / Math.max(wc, 20);
  const sp = per(errs.filter(isSp).length), gr = per(errs.filter(e => !isSp(e)).length);
  const capBy = (x, tab) => { for (const [th, c6, c5] of tab) if (x >= th) return M === 6 ? c6 : c5; return M; };
  if (IM) { const c = capBy(sp, [[10, 1, 1], [6, 2, 2], [3, 3, 3.5]]); if (IM.score > c) { IM.score = c; note(IM, `har 100 so'zda ~${Math.round(sp)} ta imlo xato → max ${c}.`); } }
  if (GR) { const c = capBy(gr, [[12, 1.5, 1.5], [8, 2, 2.5], [5, 3, 3.5]]); if (GR.score > c) { GR.score = c; note(GR, `har 100 so'zda ~${Math.round(gr)} ta grammatik xato → max ${c}.`); } }
  const L = cefrOf(t.cefr_level), lc = L ? (LVL_CAP[t.task] || {})[L] : null;
  if (lc != null) { let hit = false; t.criteria.forEach(c => { if (c.score > lc) { c.score = lc; hit = true; } });
    if (hit && TR) note(TR, `Umumiy daraja: ${L}${t.level_evidence ? " — " + t.level_evidence : ""} → bu Task'da max ${lc}.`); }
}
function fixTask(t, kind){
  { const m = String(t.task || "").match(/1\s*[.,]\s*([12])|\b2\b/); t.task = m ? (m[1] ? "1." + m[1] : "2") : String(t.task || "").replace(/task/ig, "").trim(); } // "Task 1.1" → "1.1"
  const id = kind === "speaking" ? "part" : "task", M = t.max = (kind === "speaking" ? SMAX : WMAX)[t[id]] || 5;
  t.criteria = (t.criteria||[]).map(c => ({...c, score: half(c.score, M)}));
  if (kind !== "speaking" && W_CAPS_ON) wCaps(t);
  t.overall = Math.min(M, Math.round(t.criteria.reduce((a,c)=>a+c.score,0) / (t.criteria.length||1) * 2) / 2); // kategoriyalar o'rtachasi, eng yaqin 0.5 ga (3.3 → 3.5)
  if (t.on_topic === false) { // rasmiy mezon: mavzudan butunlay tashqari — Task 1.1 da 1 ball, Task 1.2 va 2 da 0 ball
    const cap = kind !== "speaking" && t.task === "1.1" ? 1 : 0;
    const tr = t.criteria.find(c=>/task/i.test(c.name));
    if (tr) { tr.score = 0; tr.comment = "Mavzuga mos emas: " + (t.topic_check||"") + " Email/savoldagi har bir savolga javob bering."; }
    t.overall = Math.min(t.overall, cap);
  }
  return t;
}

// ⚖️ Ikki mustaqil imtihonchi (rasmiy imtihondagidek): bir xil ish 2 marta alohida baholanadi; farq > 1 ball bo'lsa — 3-baholash. Ball sun'iy cheklanmaydi.
const uKey = (x, id) => { const t = String(x[id] || ""); const m = t.match(/1\s*[.,]\s*([12])|\b([23])\b/); return m ? (m[1] ? "1." + m[1] : m[2]) : t; };
const cAvg = u => { const c = (u.criteria || []).map(z => +z.score || 0); return c.length ? c.reduce((a, b) => a + b, 0) / c.length : 0; };
const ecoMode = env => { if (env.ECO === "1") return true; const ks = gKeys(env); if (!ks.length) return false; const m = GOOD.m || env.MODEL || "gemini-2.5-flash"; const now = Date.now();
  if (env.GEMINI_PAID_KEY && PAID.off < now && !((EXH[String(env.GEMINI_PAID_KEY).slice(-6) + "|" + m] || 0) > now)) return false; // pullik kalit ishlayapti — tejash shart emas
  return ks.filter(k => (EXH[k.slice(-6) + "|" + m] || 0) > now).length / ks.length >= 0.5; };
async function gemMulti(env, sys, parts, schema, key){
  const id = key === "tasks" ? "task" : "part", t0 = Date.now(); const ok = r => r && Array.isArray(r[key]) && r[key].length;
  const rs = await Promise.allSettled(ecoMode(env) ? [gemini(env, sys, parts, schema)] : [gemini(env, sys, parts, schema), gemini(env, sys, parts, schema)]); // limit tanqis — bitta imtihonchi
  const R = rs.filter(x => x.status === "fulfilled" && ok(x.value)).map(x => x.value);
  if (!R.length) { const e = rs.find(x => x.status === "rejected"); if (e) throw e.reason; return rs[0].value; }
  const A = R[0]; A._mk = {n: R.length, d: 0};
  if (R.length < 2) return A;
  const gap = () => Math.max(0, ...A[key].map(u => { const o = R[1][key].find(v => uKey(v, id) === uKey(u, id)); return o ? Math.abs(cAvg(u) - cAvg(o)) : 0; }));
  let d = gap(); A._mk.d = Math.round(d * 100) / 100;
  if (d > 1 && Date.now() - t0 < 60e3) { try { const r3 = await gemini(env, sys, parts, schema); if (ok(r3)) R.push(r3); } catch (e) {} }
  A._mk.n = R.length;
  for (const u of A[key]) { const others = R.slice(1).map(r => r[key].find(v => uKey(v, id) === uKey(u, id))).filter(Boolean); if (!others.length) continue;
    const all = [u, ...others];
    { const lv = all.map(x => cefrOf(x.cefr_level)).filter(Boolean).sort((a, b) => LVLS.indexOf(a) - LVLS.indexOf(b)); if (lv.length) { const lo = all.find(x => cefrOf(x.cefr_level) === lv[0]); u.cefr_level = lv[0]; u.level_evidence = lo.level_evidence || u.level_evidence; } } // daraja: imtihonchilarning eng pasti
    const nf = all.filter(x => x.on_topic === false).length; if (nf * 2 > all.length) u.on_topic = false; else if ((all.length - nf) * 2 > all.length) u.on_topic = true; // ko'pchilik qarori (teng bo'lsa — 1-imtihonchi)
    const cs = (u.criteria || []).map((c, i) => { const v = all.map(x => { const cc = (x.criteria || []).find(z => z.name === c.name) || (x.criteria || [])[i]; return cc ? +cc.score : null; }).filter(z => z != null && !isNaN(z));
      if (v.length < 2) return {c, m: +c.score}; v.sort((a, b) => a - b); return {c, m: v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2}; }); // mediana (2 ta bo'lsa — o'rtacha)
    let need = Math.round(cs.reduce((a, x) => a + x.m, 0) * 2) - cs.reduce((a, x) => a + Math.floor(x.m * 2), 0); // jami aniq saqlansin: .25/.75 lar yuqoriga ham, pastga ham og'maydi
    cs.map((x, i) => ({x, i, f: x.m * 2 - Math.floor(x.m * 2)})).sort((p, q) => q.f - p.f || p.i - q.i).forEach(o => { o.x.c.score = Math.floor(o.x.m * 2) / 2 + (need > 0 && o.f > 0 ? (need--, 0.5) : 0); }); }
  return A; }
// Model eskirsa ("no longer available" / 404) — keyingi modelga o'tadi; ishlagan model eslab qolinadi
const GOOD = {};
const EXH = {}, OVL = {}; // key|model → qachongacha band (limit tugagan)
const PAID = {off: 0}; // pullik kalit balansi tugasa — vaqtincha o'tkazib yuboriladi (tekin kalitlar ishlayveradi)
const gKeys = env => [...new Set([...(env.GEMINI_PAID_KEY && PAID.off < Date.now() ? [env.GEMINI_PAID_KEY] : []), env.GEMINI_KEY, ...Array.from({length: 11}, (_, i) => env["GEMINI_KEY" + (i + 2)])].filter(Boolean).flatMap(k => String(k).split(/[,\s]+/)).filter(Boolean))];
const USE = {c: {}, n: 0, t: Date.now()};
function aiTag(sys){ const m = [["You read a homework post","homework o'qish"],["AOK support teacher review","uy vazifa tekshiruvi"],["NOTEBOOK homework","daftar tekshiruvi"],["translate a Telegram bot message","tarjima"],["translate short feedback","tarjima"],["answers to English book exercises","kitob mashqi (rasm)"],["AOK teacher insights","o'qituvchiga tavsiya"],["Support Teacher\", the Telegram","eslatma/maqtov"],["end-of-lesson feedback","dars feedback"],["SHADOWING","shadowing"],["speaking examiner chatting","speaking suhbat"],["FINAL result of a speaking","speaking suhbat xulosa"],["extract CEFR","vazifa kiritish"],["homework post","homework o'qish"],["Target word","talaffuz"],["model answers","namuna tekshiruvi"],["pronunciation coach","talaffuz mashqi"],["AOK support teacher review","uy vazifa tekshiruvi"],["AOK support teacher exercise","mashq tekshiruvi"],["AOK support teacher chat","suhbat (support)"],["AOK skill challenge maker","kunlik challenge"],["notebook/worksheet photo for an English homework check","kitob mashqi (rasm)"],["PROVE their (correct) answer","isbot tekshiruvi"],["AOK speaking run check","Speaking Run"],["AOK speaking run","Speaking Run savollari"],["AOK skill challenge check","challenge tekshiruvi"]];
  const low = sys.toLowerCase(); for (const [k, v] of m) if (low.includes(k.toLowerCase())) return v; return /writing/i.test(sys.slice(0, 400)) ? "writing tekshiruv" : /speaking/i.test(sys.slice(0, 400)) ? "speaking tekshiruv" : /pronunc/i.test(sys.slice(0, 400)) ? "talaffuz" : "boshqa"; }
async function aiCount(env, tag, model, force, ki, status){
  if (tag) { const k = tag + (model && /lite/.test(model) ? " (lite)" : ""); const inc = x => USE.c[x] = (USE.c[x] || 0) + 1;
    if (!status || status === 200) inc(k); inc(`#k${ki || 0}|${model}|${status === 200 ? "ok" : status === 429 ? "limit" : "err"}`); USE.n++;
    if (/writing|speaking tekshiruv|shadowing|vazifa kiritish|homework/.test(tag)) USE.h = 1; }
  // /limit real bo'lsin: asosiy tekshiruvlar (writing, speaking, shadowing) darhol yoziladi; mayda so'rovlar (talaffuz, suhbat) — 8 tadan yoki 3 daqiqada
  if (!USE.n || (!force && !USE.h && USE.n < 8 && Date.now() - USE.t < 3 * 60e3)) return;
  if (env.__kvfull) return;
  const dk = "aiu:" + qDay(); const o = await J(env, dk, {}); for (const [k, v] of Object.entries(USE.c)) o[k] = (o[k] || 0) + v;
  USE.c = {}; USE.n = 0; USE.h = 0; USE.t = Date.now(); await PUT(env, dk, o, {expirationTtl: 30 * 86400});
}
// Taxminiy bepul limit (1 kalit = 1 Google loyiha, kuniga). Google o'zgartirsa — Cloudflare'da AI_LIMITS='{"flash":250,"lite":1000}' bilan yangilanadi
function aiLimits(env){ let o = {flash: 250, lite: 1000}; try { if (env.AI_LIMITS) o = {...o, ...JSON.parse(env.AI_LIMITS)}; } catch (e) {} return o; }
function aiCapacity(env, v){
  const L = aiLimits(env), n = gKeys(env).length; let uf = 0, ul = 0;
  for (const o of Object.values(v.keys)) for (const [m, c] of Object.entries(o.m)) /lite/.test(m) ? ul += c : uf += c;
  const cf = n * L.flash, cl = n * L.lite;
  return {n, cf, cl, uf, ul, rf: Math.max(0, cf - uf), rl: Math.max(0, cl - ul)};
}
const qDay = (t = Date.now()) => dayKey(t - 13 * 3600e3); // Google bepul limiti ~13:00 (Toshkent) da yangilanadi — "limit kuni" shu paytdan boshlanadi
function limBar(u, m){ const p = m ? Math.min(100, Math.round(u / m * 100)) : 0; let r = Math.round(p / 10); if (u > 0 && r === 0) r = 1; if (p < 100 && r === 10) r = 9;
  return `${"🟥".repeat(r)}${"🟦".repeat(10 - r)}\n🔴 Ishlatildi <b>${p}%</b> (${u}) · 🔵 Qoldi <b>${100 - p}%</b> (~${Math.max(0, m - u)})`; }
async function limText(env){ await aiCount(env, null, null, true); const c = aiCapacity(env, aiUsageView(await J(env, "aiu:" + qDay(), {})));
  const now = Date.now(); let nr = atLocal(dayKey(now), 13 * 60); if (nr <= now) nr = atLocal(addDays(dayKey(now), 1), 13 * 60);
  return `🤖 <b>AI LIMIT</b> · ${c.n} ta kalit\n\n✍️ <b>Asosiy</b> — writing, speaking, shadowing · kuniga ${c.cf}\n${limBar(c.uf, c.cf)}\n\n💬 <b>Yengil</b> — talaffuz, feedback, suhbat · kuniga ${c.cl}\n${limBar(c.ul, c.cl)}\n\n♻️ Yangi limit: 13:00 (${fmtLeft(nr - now)} qoldi)\n🕒 Yangilandi: ${hhmm(now)}`; }
async function limRefresh(env){ const L0 = await J(env, "limpin", []); if (!L0.length) return; const t = await limText(env);
  for (const x of L0) try { await tg(env, "editMessageText", {chat_id: x.chat, message_id: x.mid, text: t, parse_mode: "HTML"}); } catch (e) {} }
function aiCapText(c){ return `🧮 <b>Taxminiy imkoniyat (${c.n} kalit, kuniga):</b>\n • Asosiy model (writing, speaking, shadowing): qoldi <b>~${c.rf} / ${c.cf}</b> (ishlatildi ${c.uf})\n • Yengil model (talaffuz, feedback, suhbat): qoldi <b>~${c.rl} / ${c.cl}</b> (ishlatildi ${c.ul})\n <i>1 writing/speaking/shadowing tekshiruvi ≈ 1 ta asosiy so'rov; asosiy tugasa yengilga o'tadi.</i>`; }
function aiUsageView(u){ // {feature: n, "#k1|model|ok": n}
  const feat = Object.entries(u).filter(([k]) => !k.startsWith("#")).sort((a, b) => b[1] - a[1]);
  const keys = {}; for (const [k, v] of Object.entries(u)) if (k.startsWith("#")) { const [ki, model, st] = k.slice(2).split("|"); const o = keys[ki] = keys[ki] || {ok: 0, limit: 0, err: 0, m: {}}; o[st] += v; if (st === "ok") o.m[model] = (o.m[model] || 0) + v; }
  return {total: feat.reduce((a, b) => a + b[1], 0), feat, keys};
}
/* 🧸 Kids rejimi (guruh sozlamasi): bolajon ohang — AI promptlariga qo'shimcha; Classic guruhlarda hech narsa o'zgarmaydi */
const isKids = g => !!(g && g.kind === "kids");
const KIDS_TONE = `

KIDS MODE — VERY IMPORTANT: the student is a CHILD (about 6–12 years old) in a kids English group (books like Round-Up, Family and Friends, Smart Junior; grammar, words, reading aloud, poems, songs). Every Uzbek (and English) text you write for the student must sound like a kind, playful primary-school teacher talking to a little child:
- very short, simple sentences (max 8–10 words); simple everyday Uzbek words a child knows;
- no exam talk (no CEFR, bands, Task/Part, "ball tushadi"); no difficult grammar terms — if a rule is needed, explain it in a child's words with a tiny example about toys, animals, family, school or food (e.g. "bitta olma — an apple, ko'p olma — apples");
- lots of warm, specific praise and 1–3 fun emoji (⭐🌟🎉🐣🚀🦁); never scold, shame or compare with other children; a mistake is a "keling, birga qaraymiz" moment;
- one small tip at a time; exercises must be tiny and easy (1 short sentence each).
All other instructions above (never give away answers, JSON format, fields, limits) still apply.`;
const KIDS_HW = `

KIDS GROUP: this is a children's group. Teachers write tasks in many free styles, e.g. "Workbook 23-bet 2-mashq", "Round-Up unit 5 ex 3", "Family and Friends AB p.40", "so'zlarni daftarga 3 martadan yozing", "she'rni yodlang", "kitobdan ovoz chiqarib o'qing va audio tashlang", "rasm chizib bo'yang", "qo'shiqni o'rganing", "so'zlarni yodlang". Map them: written work in a notebook/workbook/worksheet, copying words, drawing/colouring → photo; reading aloud / poem / song / dialogue that must be SENT → voice; learn by heart / will be asked in class (no sending) → in_class; a video they must send → video. Kids books (Round-Up, Family and Friends, Smart Junior, etc.) are NOT "foundation": leave "book" empty for them. Keep the teacher's own words (page/unit/exercise numbers) in "title".`;
const GLV = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"]; // guruh darajasi: o'qituvchi tanlaydi; tanlanmagan bo'lsa — nomidan taxmin
const grpLvl = g => g && g.lvl ? g.lvl : isKids(g) ? "A0" : /grammar|beginner|kids|elementary|starter/i.test((g && g.title) || "") ? "A1" : "B1";
const LVL_DESC = {A0: "absolute beginner (knows almost no English): single words, very short phrases, pictures/emoji, Uzbek instructions", A1: "beginner: very simple short sentences, present simple, everyday words, Uzbek hints", A2: "elementary: simple sentences, basic tenses, common topics", B1: "intermediate: CEFR exam preparation, everyday and familiar topics", B2: "upper-intermediate: CEFR exam preparation, more complex language", C1: "advanced: complex, precise academic and natural language", C2: "proficiency: near-native, nuanced and idiomatic language"};
const stuLvl = (sk, g) => (sk && GLV.includes(sk.lvl) ? sk.lvl : grpLvl(g)); // o'quvchining shaxsiy darajasi (bo'lmasa — guruhniki)
async function lvlWeek(env, g){ // 📈 haftalik: natijasi barqaror yuqori o'quvchi darajasi +1 (C2 gacha); ko'pchilik ko'tarilsa — guruh ham. AI ishlatilmaydi
  const studs = (await getStudents(env)).filter(s => s.gid === g.id && !s.frozen); if (!studs.length) return []; const now = Date.now(), D = 864e5, ups = [];
  const data = await growData(env, g, studs);
  for (const x of data) { const sk = x.sk; const cur = stuLvl(sk, g); const vals = []; SKL.forEach(k => x.ser[k].forEach(p => { if (p[0] > now - 7 * D && p[1] != null) vals.push(p[1]); }));
    const hwOk = !x.hwT || x.hwD / x.hwT >= 0.7, good = vals.length >= 5 && avg(vals) >= 80 && hwOk;
    sk.lvlW = good ? (sk.lvlW || 0) + 1 : 0; if (!sk.lvl) sk.lvl = cur;
    if (sk.lvlW >= 2 && GLV.indexOf(cur) < GLV.length - 1) { const nx = GLV[GLV.indexOf(cur) + 1]; sk.lvl = nx; sk.lvlW = 0; (sk.lvlH = sk.lvlH || []).push({at: now, from: cur, to: nx}); ups.push({s: x.s, from: cur, to: nx, avg: Math.round(avg(vals))});
      if (x.s.thread) await toTopic(env, g.id, x.s.thread, `🎉 <b>Tabriklayman, ${H(first(x.s.name))}!</b>\nIkki hafta ketma-ket natijalaringiz a'lo bo'ldi (o'rtacha ${Math.round(avg(vals))}%) — darajangiz <b>${cur} → ${nx}</b> ga ko'tarildi 🚀\nEndi mashq va challenge'lar biroz qiyinroq bo'ladi. Oldinga! 💪`).catch(() => {}); }
    await skPut(env, x.s.id, sk); }
  const gl = grpLvl(g), gi = GLV.indexOf(gl); let gUp = null;
  if (gi < GLV.length - 1 && data.length >= 3) { const above = data.filter(x => GLV.indexOf(stuLvl(x.sk, g)) > gi).length; if (above / data.length >= 0.6) { const gs = await J(env, "groups", []); const gg = gs.find(z => z.id === g.id); if (gg) { gg.lvl = GLV[gi + 1]; g.lvl = gg.lvl; await PUT(env, "groups", gs); gUp = {from: gl, to: gg.lvl, above, n: data.length}; } } }
  if (ups.length || gUp) { const M = [`📈 <b>${H(g.title)} — darajalar yangilandi</b>`]; if (gUp) M.push(`🏫 Guruh: <b>${gUp.from} → ${gUp.to}</b> (${gUp.above}/${gUp.n} o'quvchi yuqori darajada)`);
    ups.forEach(u => M.push(`• ${H(u.s.name)}: ${u.from} → <b>${u.to}</b> (2 hafta a'lo, o'rtacha ${u.avg}%)`)); M.push("", "<i>Bot darajani faqat oshiradi. Pasaytirish yoki aniq qo'yish — ⚙️ Sozlamalar.</i>");
    await staffNote(env, g, M.join("\n").slice(0, 4000), "lvl"); }
  return ups; }
const kSys = (sys, g) => isKids(g) ? sys + KIDS_TONE : sys;
const kStars = p => { const n = Math.max(0, Math.min(5, Math.round((+p || 0) * 5))); return "⭐".repeat(n) + "☆".repeat(5 - n); }; // Kids: ball + yulduzcha
async function paidLow(env, why){ const k = "paidlow:" + dayKey(); if (await env.KV.get(k)) return; await env.KV.put(k, "1", {expirationTtl: 2 * 86400});
  await inboxAdd(env, [env.OWNER_ID], {kind: "pay", g: "", text: "💳 <b>Pullik Gemini kaliti to'xtadi</b> — bot tekin kalitlarga o'tdi."}).catch(() => {});
  await tg(env, "sendMessage", {chat_id: env.OWNER_ID, parse_mode: "HTML", text: `💳 <b>Pullik Gemini kaliti to'xtadi</b> (balans tugagan yoki chegara).\nBot <b>tekin kalitlarga o'tdi</b> — ishlashda davom etadi, faqat limit kamroq.\nBalansni to'ldirsangiz, 1 soat ichida o'zi qaytadi.\n<i>${H(String(why).slice(0, 160))}</i>`}).catch(() => {}); }
async function gemini(env, sys, parts, schema, temp=0.2, lite=false){
  const TAG = aiTag(sys);
  const main = [env.MODEL, "gemini-2.5-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"], light = [env.LITE_MODEL, "gemini-3.5-flash-lite", env.MODEL, "gemini-2.5-flash", "gemini-3.5-flash"];
  const models = [...new Set([GOOD[lite ? "l" : "m"], ...(lite ? light : main)].filter(Boolean))]; const keys = gKeys(env);
  let last = "", busy = false; const t0 = Date.now(); const CAP = env.__aiTO || 22e3; // sayt tekshiruvi (vaqt chegarasi yo'q) — 110 s; Telegram (30 s) — 22 s
  MODELS: for (const model of models) { if ((OVL[model] || 0) > Date.now() && model !== models[models.length - 1]) { busy = true; continue; } // model Google tomonda band — boshqasiga
  for (const key of keys) {
    const ek = key.slice(-6) + "|" + model; if ((EXH[ek] || 0) > Date.now()) { busy = true; continue; }
    for (let i = 0; i < 2; i++) {
      if (Date.now() - t0 > CAP) { const e = new Error("BUSY: AI hozir band. " + last); e.busy = true; await aiErr(env, last); throw e; }
      let r; try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { signal: AbortSignal.timeout(Math.max(3e3, CAP + 1e3 - (Date.now() - t0))),
        method:"POST", headers:{"content-type":"application/json","x-goog-api-key":key},
        body: JSON.stringify({ systemInstruction:{parts:[{text:sys}]}, contents:[{role:"user",parts}],
          generationConfig:{ temperature:temp, responseMimeType:"application/json", responseSchema:schema } }) }); }
      catch (e) { busy = true; last = `${model}: javob kelmadi (${e.name})`; OVL[model] = Date.now() + 45e3; continue MODELS; } // osilib qolgan so'rov — kutmaymiz
      const j = await r.json().catch(()=>({})); await aiCount(env, TAG, model, false, keys.indexOf(key) + 1, r.status);
      if (r.ok) { const tx = j.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || ""; let o = null; try { o = tx ? JSON.parse(tx) : null; } catch (e) {}
        if (o) { GOOD[lite ? "l" : "m"] = model; return o; }
        busy = true; last = `${model}: bo'sh/buzuq javob (${j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || "?"})`; continue MODELS; } // keyingi model
      last = `${model}: ` + ((j.error && j.error.message) || ("Gemini " + r.status));
      if (r.status === 404 || /no longer available|not found|is not supported|deprecated/i.test(last)) { EXH[ek] = Date.now() + 864e5; break; }
      if (env.GEMINI_PAID_KEY && key === env.GEMINI_PAID_KEY && (r.status === 402 || r.status === 403 || r.status === 429) && /credit|billing|prepay|balance|insufficient|payment|spend cap|spending/i.test(last)) { PAID.off = Date.now() + 3600e3; busy = true; await paidLow(env, last).catch(() => {}); break; } // pullik balans tugadi — tekin kalitlarga
      if (r.status === 429) { busy = true; const daily = /per.?day|PerDay|daily/i.test(last); EXH[ek] = Date.now() + (daily ? 3 * 3600e3 : 60e3); break; } // limit — darhol keyingi kalit/model
      if (r.status === 500 || r.status === 503) { busy = true; if (i === 0 && r.status === 500) { await new Promise(res => setTimeout(res, 1500)); continue; } OVL[model] = Date.now() + 45e3; continue MODELS; } // 503 "high demand" — model darajasida: boshqa kalit yordam bermaydi, keyingi modelga
      if (r.status === 400 && /API key/i.test(last)) { EXH[ek] = Date.now() + 864e5; break; }
      throw new Error(last);
    }
  } }
  await aiErr(env, last);
  if (busy) { const e = new Error("BUSY: AI hozir band. " + last); e.busy = true; throw e; }
  throw new Error(last);
}
async function aiErr(env, m){ try { const o = await J(env, "aierr", null); if (!o || Date.now() - o.t > 120e3) await PUT(env, "aierr", {t: Date.now(), m: String(m).slice(0, 300), n: ((o && Date.now() - o.t < 864e5) ? o.n : 0) + 1}, {expirationTtl: 3 * 86400}); } catch (e) {} }

// Ideal javobni tekshirish: maksimal ball bo'lmasa tuzatiladi (2 martagacha)
async function verifyIdeals(env, list, crit){ if (!env.VERIFY_IDEALS) return list; // limitni tejash: alohida tekshiruv o'chirilgan
  for (let round=0; round<2; round++){
    const todo = list.filter(x => !x.verified && x.text);
    if (!todo.length) break;
    const v = await gemini(env, VERIFY_SYS + "\n" + crit,
      [{text: todo.map(x => `=== ID ${x.id} — ${x.label} (max ${x.max || 5}) ===\nTask/question: ${x.context}\nModel answer:\n${x.text}`).join("\n\n")}], V_SCHEMA, 0.1, true);
    for (const it of (v.items||[])) {
      const x = todo.find(y => y.id === it.id); if (!x) continue;
      const ok = (it.scores||[]).length && it.scores.every(s => +s >= (x.max || 5));
      if (ok) { x.verified = true; x.scores = it.scores; }
      else if (it.revised) { x.text = it.revised; x.scores = it.scores; }
    }
  }
  return list;
}

/* ================= KV: BAZA ================= */
async function getBank(env, kind, part){ const v = await env.KV.get(`b:${kind}:${part}`); return v ? JSON.parse(v) : []; }
async function putBank(env, kind, part, arr){ await env.KV.put(`b:${kind}:${part}`, JSON.stringify(arr)); if (kind === "speaking") await ttsKick(env); }
/* ---- Savollarni tabiiy ovozda o'qish: matn → xesh → assets/tts/<h>.mp3 (GitHub Actions edge-tts yasaydi) ---- */
const ttsNorm = t => String(t || "").replace(/\s+/g, " ").trim();
function ttsHash(t){ t = ttsNorm(t); let a = 0x811c9dc5, b = 0x01000193 ^ t.length; for (let i = 0; i < t.length; i++){ const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; b = (b ^ (b >>> 13)) >>> 0; } return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0"); }
const P3TAIL = " You have one minute to prepare. Then speak for two minutes about both sides.";
function ttsTexts(it){ const q = it.q || []; if (it.part === "1.1") return q.slice(0, 1); if (it.part === "1.2") return q; if (it.part === "2") return [q.join(" ")]; if (it.part === "3") return [(q[0] || "").replace(/[.!?]*$/, ".") + P3TAIL]; return []; }
let TTSK = 0; async function ttsKick(env){ if (!env.GH_PAT || Date.now() - TTSK < 60e3) return; TTSK = Date.now();
  try { await fetch(`https://api.github.com/repos/${env.GH_REPO || "AOK-ai97/aok-english"}/dispatches`, {method: "POST", headers: {Authorization: "Bearer " + env.GH_PAT, Accept: "application/vnd.github+json", "User-Agent": "aok-radar", "content-type": "application/json"}, body: JSON.stringify({event_type: "tts"})}); } catch (e) {} }
async function allBank(env, kind){ const ps = kind==="writing" ? WPARTS : SPARTS; const o = {}; for (const p of ps) o[p] = await getBank(env, kind, p); return o; }
async function withImages(env, items){
  return Promise.all(items.map(async it => {
    if (!it.images || !it.images.length) return it;
    const imgs = await Promise.all(it.images.map(async im => typeof im === "string" ? {url: im} : im.k ? (async () => { const v = await env.KV.get(im.k) || ""; return v.startsWith("data:") ? {url: v} : {data: v}; })() : im)); // import yo'li to'liq data-URI saqlaydi, panel — faqat base64
    return {...it, images: imgs};
  }));
}
async function qItems(env, r){ try { return (r.ids || []).length ? await withImages(env, await findItems(env, r.kind, r.ids)) : []; } catch (e) { return []; } } // natijadagi berilgan savollar (rasmlari bilan)
async function findItems(env, kind, ids){
  const bank = await allBank(env, kind); const all = Object.values(bank).flat();
  return ids.map(id => all.find(x => x.id === id)).filter(Boolean);
}
function compose(kind, bank, sections, pool, topic){
  const pick = (part, n) => {
    let c = bank[part] || [];
    if (pool) c = c.filter(x => pool.includes(x.id));
    if (topic) { const t = c.filter(x => x.topic === topic); if (t.length) c = t; }
    if ((part==="1.2"||part==="2") && c.some(x => (x.images||[]).length)) c = c.filter(x => (x.images||[]).length);
    return shuffle(c).slice(0, n);
  };
  const out = [];
  for (const s of sections) out.push(...pick(s, kind==="speaking" && s==="1.1" ? 3 : 1));
  return out;
}

/* =====================================================================
   SUPPORT TEACHER (eski AOK Radar) — o'quvchilar, PIN, guruhlar, Telegram bot, davomat, eslatmalar
   ===================================================================== */
const TZ = 5 * 3600e3;                                   // O'zbekiston vaqti (UTC+5)
const L = (t = Date.now()) => new Date(t + TZ);           // getUTC* = mahalliy vaqt
const dayKey = (t = Date.now()) => L(t).toISOString().slice(0, 10);
const isQuiet = (t = Date.now()) => L(t).getUTCHours() < 6; // 00:00–06:00 jim
const ddmm = t => { const d = L(t); return `${String(d.getUTCDate()).padStart(2,"0")}.${String(d.getUTCMonth()+1).padStart(2,"0")}`; };
const ddmmyyyy = t => ddmm(t) + "." + L(t).getUTCFullYear();
const hhmm = t => { const d = L(t); return `${String(d.getUTCHours()).padStart(2,"0")}:${String(d.getUTCMinutes()).padStart(2,"0")}`; };
const J = async (env, k, def) => { const v = await env.KV.get(k); return v ? JSON.parse(v) : def; };
const shjMeta = v => ({s: v.sid, g: v.gid, st: v.st, d: (v.msg && v.msg.date) || 0, c: v.c || 0, n: v.n || 0, am: v.am !== undefined ? 1 : 0});
const PUT = (env, k, v, o) => env.KV.put(k, JSON.stringify(v), String(k).startsWith("shj:") && v && typeof v === "object" ? {...(o || {}), metadata: shjMeta(v)} : o);
const SHJ_DONE = new Map(); // tugagan joblar o'zgarmaydi — qayta o'qimaymiz
let SHJ_C = null; // bitta umumiy "shj:" ro'yxati 60 s keshlanadi (bepul tarifda list ham kuniga 1000 ta)
async function shjList(env, prefix){ // shadowing joblari ro'yxati: metadata'dan (har birini o'qimasdan)
  if (!SHJ_C || Date.now() - SHJ_C.at > 60e3) SHJ_C = {at: Date.now(), p: shjListRaw(env)};
  let all; try { all = await SHJ_C.p; } catch (e) { SHJ_C = null; throw e; }
  return all.filter(j => j.name.startsWith(prefix)); }
async function shjListRaw(env){ const prefix = "shj:";
  const out = []; let cur;
  do { const L = await env.KV.list({prefix, cursor: cur}); cur = L.list_complete ? null : L.cursor;
    for (const k of L.keys) { let m = k.metadata && k.metadata.st ? k.metadata : SHJ_DONE.get(k.name);
      if (!m) { const j = await J(env, k.name, null); if (!j) continue; m = shjMeta(j); if (m.st === "done") SHJ_DONE.set(k.name, m); }
      out.push({name: k.name, ...m}); } } while (cur);
  if (SHJ_DONE.size > 2000) SHJ_DONE.clear(); return out; }
const H = s => String(s ?? "").replace(/[&<>]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const nn = s => String(s || "").toLowerCase().replace(/[ʻʼ’‘`´']/g, "").replace(/[^a-zа-яёўқғҳ0-9 ]/gi, " ").replace(/\s+/g, " ").trim();
const first = n => String(n || "").trim().split(/\s+/)[0] || "";
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const r1 = x => Math.round(x * 10) / 10;
const KINDS = ["writing", "speaking"];
const KIND_UZ = {writing: "✍️ Writing", speaking: "🎤 Speaking"};

const getGroups = env => J(env, "groups", []);
const getStudents = env => J(env, "students", []);
const getProfile = (env, sid) => J(env, "p:" + sid, {h: []});
function stuLeave(st){ st.lgid = st.gid; st.gid = "left:" + st.gid; st.frozen = true; st.left = Date.now(); }
async function mvCarry(env, from, to, ids){ // ko'chirilgan o'quvchining eski guruhdagi kunlik baholari, challenge va natijalar tarixi yangi guruhga qo'shiladi
  const D = 864e5, now = Date.now(), pick = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.has(k)));
  for (let i = 0; i < 60; i++) { const dk = dayKey(now - i * D), a = await J(env, `gr:${from}:${dk}`, null); if (!a) continue; const p = pick(a); if (!Object.keys(p).length) continue;
    const t = await J(env, `gr:${to}:${dk}`, {}); for (const [k, v] of Object.entries(p)) if (!t[k]) t[k] = v; await PUT(env, `gr:${to}:${dk}`, t); }
  for (let i = 0; i < 10; i++) { const dk = chDay(now - i * D), a = await J(env, `chg:${from}:${dk}`, null); if (!a || !a.items) continue; const p = pick(a.items); if (!Object.keys(p).length) continue;
    const t = await J(env, `chg:${to}:${dk}`, null); if (t && t.items) { for (const [k, v] of Object.entries(p)) if (!t.items[k]) t.items[k] = v; await PUT(env, `chg:${to}:${dk}`, t); } else await PUT(env, `chg:${to}:${dk}`, {...a, items: p}); }
  const h = await J(env, "rh:" + from, []), add = h.map(e => ({...e, sc: pick(e.sc), v: pick(e.v), mv: from})).filter(e => Object.keys(e.sc).length);
  if (add.length) { const t = await J(env, "rh:" + to, []); for (const e of add) { const j = t.findIndex(x => x.mid === e.mid && x.mv === from); if (j >= 0) t[j] = e; else t.push(e); } t.sort((a, b) => a.at - b.at); await PUT(env, "rh:" + to, t.slice(-80)); }
}
function stuBack(st){ if (st.lgid) st.gid = st.lgid; delete st.lgid; delete st.left; delete st.frozen; }
// ulanmagan o'quvchilarga guruhda o'z ismi bilan topic ochib ulaydi (botda «Manage topics» huquqi kerak)
async function autoTopics(env, g, list){
  let made = 0, err = ""; const topics = await J(env, "topics:" + g.id, {});
  for (const s of list) { if (s.thread || made >= 40) continue;
    const x = await tg(env, "createForumTopic", {chat_id: g.id, name: s.name.slice(0, 120)});
    if (x && x.ok && x.result && x.result.message_thread_id) { s.thread = x.result.message_thread_id; topics[s.thread] = s.name; made++; await sleep(350); }
    else { err = (x && x.description) || "noma'lum xato"; break; } }
  if (made) await PUT(env, "topics:" + g.id, topics);
  return {made, err};
}
const topicErr = e => /not enough rights|CHAT_ADMIN_REQUIRED|rights/i.test(e) ? "botda «Mavzularni boshqarish» (Manage topics) admin huquqi yo'q. Guruh sozlamalari → Adminlar → bot → shu huquqni yoqing." : /not a forum|TOPICS_DISABLED|forum/i.test(e) ? "guruhda Topics (mavzular) yoqilmagan." : e;
function newPin(studs){ let p; do { p = String(1000 + Math.floor(Math.random() * 9000)); } while (studs.some(s => s.pin === p)); return p; }
function parseLink(s){ const m = String(s || "").match(/t\.me\/c\/(\d+)\/(\d+)/); return m ? {chat: "-100" + m[1], thread: +m[2]} : null; }
async function studentByPin(env, pin){
  pin = String(pin || "").trim();
  if (/^\d{5}$/.test(pin)) { const c = (await getCands(env)).find(x => x.code === pin); return c ? candStu(c) : null; } // talabgor
  if (!/^\d{4}$/.test(pin)) return null;
  return (await getStudents(env)).find(s => s.pin === pin) || null;
}
/* ---------------- Talabgorlar (guruhda bo'lmagan, 5 xonali kod) ---------------- */
const getCands = env => J(env, "cands", []);
const candStu = c => ({id: c.id, name: c.name, gid: "cand:" + c.by, pin: c.code, cand: c, thread: null, frozen: !!c.frozen});
const candGid = r => "cand:" + (r.admin ? "admin" : r.t.id);
function newCCode(cs){ let c; do { c = String(10000 + Math.floor(Math.random() * 90000)); } while (cs.some(x => x.code === c)); return c; }
const CAND_DEF = {days: 7, lw: 2, ls: 2, exam: true, baza: false};
function candMake(cs, by, name, o = {}){ const d = {...CAND_DEF, ...o};
  return {id: "c" + uid(), name: String(name || "").trim().slice(0, 60) || "Talabgor", phone: String(o.phone || "").trim().slice(0, 30), code: newCCode(cs), by, at: Date.now(),
    until: Date.now() + Math.max(1, Math.min(90, +d.days || 7)) * 864e5, perms: {exam: !!d.exam, baza: !!d.baza}, lw: Math.max(0, Math.min(50, +d.lw || 0)), ls: Math.max(0, Math.min(50, +d.ls || 0)), uw: 0, us: 0}; }
function candBlock(c, kind){ // null = ruxsat bor, aks holda sabab
  if (c.frozen) return "❄️ Kodingiz vaqtincha to'xtatilgan. O'qituvchingizga murojaat qiling.";
  if (Date.now() > c.until) return "⌛ Kodingiz muddati tugagan. Yangi kod uchun o'qituvchingizga murojaat qiling.";
  if (kind && (kind === "writing" ? (c.uw || 0) >= (c.lw || 0) : (c.us || 0) >= (c.ls || 0))) return `🔒 ${kind === "writing" ? "Writing" : "Speaking"} tekshiruvlari limiti tugagan (${kind === "writing" ? c.lw : c.ls} ta).`;
  return null; }
async function candUse(env, id, kind){ const cs = await getCands(env); const c = cs.find(x => x.id === id); if (!c) return; c[kind === "writing" ? "uw" : "us"] = (c[kind === "writing" ? "uw" : "us"] || 0) + 1; await PUT(env, "cands", cs); }
async function candTg(env, c){ if (c.by === "admin") return String(env.OWNER_ID); const t = (await getTeachers(env)).find(x => x.id === c.by); return t && t.tg ? String(t.tg) : String(env.OWNER_ID); }
const candLine = c => `${c.frozen ? "❄️ " : ""}<b>${H(c.name)}</b>${c.phone ? " · " + H(c.phone) : ""} — <code>${c.code}</code>\n   ⏳ ${Date.now() > c.until ? "muddati tugagan" : ddmm(c.until) + " gacha"} · ✍️ ${c.uw || 0}/${c.lw} · 🎤 ${c.us || 0}/${c.ls} · ${[c.perms.exam && "Exam", c.perms.baza && "Baza"].filter(Boolean).join(" + ") || "—"}`;

/* ---------------- Telegram ---------------- */
const sleep = ms => new Promise(z => setTimeout(z, ms));
/* ---- 🔤 Yangi o'zbek alifbosi (O'RQ-1184): oʻ→ö, gʻ→ğ, sh→ş, ch→ç. Bot va sayt javoblarida o'zbekcha matn yangi harflarda; inglizcha so'zlar tegmaydi ---- */
const UZ_GUARD = new Set("'shark'|aachen|aakash|aashto|aberdeenshire|abhishek|abimelech|abolish|abolished|abolishes|abolishing|abolishment|abramovich|accomplish|accomplished|accomplishes|accomplishing|accomplishment|accomplishments|acetylcholine|acetylcholinesterase|ach|achaeans|achaemenid|acharya|ache|achebe|ached|acheive|acheron|aches|acheson|achievable|achieve|achieved|achievement|achievements|achiever|achievers|achieves|achieving|achill|achille|achilles|achim|aching|achingly|achmed|acho|achromatic|achtung|achy|adarsh|adichie|admonished|admonishes|admonishing|admonishment|aeschylus|afresh|afshar|afterschool|aftershave|aftershock|aftershocks|ag's|agrochemicals|aguero's|airbrush|airbrushed|airbrushing|airship|airships|airshow|aisha|aishwarya|aitchison|akash|akasha|akashi|akashic|akhilesh|akshay|aktiengesellschaft|alachua|albrecht|alchemical|alchemist|alchemists|alchemy|aldershot|aldo's|aldrich|aldwych|aleichem|alesha|alexandrovich|alisha|almshouse|almshouses|alonso's|alshon|altrincham|alyosha|amash|amateurish|ambassadorship|ambush|ambushed|ambushes|ambushing|amersham|amidships|amish|anachronism|anachronisms|anachronistic|anarchic|anarchism|anarchist|anarchistic|anarchists|anarcho|anarchy|anche|ancho|anchor|anchorage|anchorages|anchored|anchoring|anchorman|anchors|anchorwoman|anchovies|anchovy|anderlecht|andromache|anechoic|angelo's|anguish|anguished|anschluss|anschutz|antechamber|anticholinergic|antichrist|antioch|antiochus|antipsychotic|antipsychotics|antonio's|anushka|anything's|apache|apaches|apalachicola|apeshit|apollo's|appalachia|appalachian|appalachians|apprenticeship|apprenticeships|approach|approachable|approached|approaches|approaching|apush|aquino's|arachidonic|arachne|arachnid|arachnids|arachnoid|arachnophobia|arash|arashi|arch|archaea|archaeal|archaeological|archaeologically|archaeologist|archaeologists|archaeology|archaeopteryx|archaic|archambault|archana|archangel|archangels|archbishop|archbishop's|archbishopric|archbishops|archbold|archdeacon|archdeaconry|archdiocesan|archdiocese|archduke|arche|archean|arched|archenemy|archeological|archeologist|archeologists|archeology|archer|archer's|archers|archery|arches|archetypal|archetype|archetypes|archetypical|archibald|archie|archie's|archimedean|archimedes|arching|archipelago|archipelagos|architect|architect's|architectonic|architects|architectural|architecturally|architecture|architectures|architrave|archiv|archival|archive|archive's|archived|archives|archiving|archivist|archivists|archivo|archmage|archon|archons|archos|archrival|archuleta|archway|archways|archy|aristarchus|armchair|armchairs|armstrong's|arshad|arshavin|artichoke|artichokes|arunachal|arusha|asch|ascher|ash|ash's|asha|ashamed|ashanti|ashbery|ashbourne|ashbrook|ashburn|ashburnham|ashburton|ashbury|ashby|ashcroft|ashdod|ashdown|ashe|asheboro|ashen|asher|asher's|ashes|asheville|ashfaq|ashfield|ashford|ashgabat|ashgate|ashgrove|ashi|ashington|ashish|ashita|ashkelon|ashkenazi|ashland|ashlee|ashleigh|ashley|ashley's|ashly|ashlyn|ashman|ashmead|ashmolean|ashmore|ashok|ashoka|ashore|ashrae|ashraf|ashram|ashtabula|ashton|ashton's|ashtray|ashtrays|ashur|ashura|ashurst|ashutosh|ashville|ashwell|ashwin|ashwood|ashworth|ashy|asshat|asshats|asshole|asshole's|assholes|assistantship|astonished|astonishes|astonishing|astonishingly|astonishment|asynchronous|asynchronously|atchafalaya|atchison|atsushi|attach|attachable|attache|attached|attaches|attaching|attachment|attachments|auch|auchinleck|auerbach|auschwitz|authorship|autochthonous|avalanche|avalanches|avinash|awash|ayacucho|ayesha|ayrshire|aysha|ayush|babushka|bacchae|bacchanal|bacchus|bach|bach's|bachao|bacharach|bachata|bachchan|bache|bachelet|bachelor|bachelor's|bachelorette|bachelorettes|bachelors|bacher|bachman|bachmann|backache|backbench|backbencher|backbenchers|backbenches|backlash|backslash|backsplash|backstretch|backwash|badakhshan|badenoch|badshah|bag's|bagshaw|bagshot|bakshi|balakrishnan|balanchine|balanchine's|balch|balderdash|baloch|balochistan|baluch|baluchistan|banach|bancshares|bang's|bangladesh|bangladesh's|bangladeshi|bangladeshis|banish|banished|banishes|banishing|banishment|banshee|banshees|barbershop|barbershops|bariloche|barrichello|bartsch|baruch|baryshnikov|basch|bash|basha|basham|bashan|bashar|bashed|basheer|basher|bashers|bashes|bashful|bashi|bashing|bashir|bashir's|basho|batch|batchelder|batchelor|batches|batching|bathsheba|batshit|battleship|battleships|battletech|baumbach|bausch|bayerische|bayshore|baywatch|bch|beach|beach's|beacham|beachbody|beachcomber|beached|beaches|beachfront|beachgoers|beachhead|beaching|beachside|beachwear|beachwood|beachy|bearish|beauchamp|beaumarchais|bech|bechamel|bechdel|becher|bechet|bechtel|bechuanaland|bedchamber|bedfordshire|bedsheet|bedsheets|beech|beecham|beechcraft|beecher|beeches|beeching|beechwood|beersheba|begich|beijing's|being's|belch|belched|belcher|belches|belching|belichick|belushi|bench|benched|bencher|benchers|benches|benching|benchley|benchmark|benchmarked|benchmarking|benchmarks|berchtesgaden|berchtold|berdych|berg's|berisha|berkshire|berkshires|berwickshire|beseech|beseeching|besh|beshear|besmirch|besmirched|betcha|bewitch|bewitched|bewitching|bg's|bharuch|bhattacharjee|bhattacharya|bhattacharyya|bhishma|bhushan|bianchi|biatch|bich|bichon|big's|bikeshare|bilbo's|bildirishnoma|bing's|binoche|biochar|biochem|biochemical|biochemically|biochemist|biochemistry|biochemists|biogeochemical|biogeochemistry|biomechanical|biomechanics|bioshock|biotech|biotechnological|biotechnologies|biotechnology|bipartisanship|birch|birchall|birchbox|birches|birchwood|birdshot|birdwatchers|birdwatching|bischof|bischoff|bish|bishan|bishkek|bishop|bishop's|bishopric|bishoprics|bishops|bishopsgate|bitch|bitch's|bitched|bitches|bitchin|bitchiness|bitching|bitchy|blackfish|blackish|blackshear|blackshirts|blagojevich|blanch|blanchard|blanche|blanched|blanchet|blanchett|blanching|blankenship|blasio's|blatch|blatchford|bleach|bleached|bleacher|bleachers|bleaches|bleaching|blech|blemish|blemished|blemishes|bletchley|bloch|blockchain|blockchains|blog's|bloodshed|bloodshot|bloomberg's|blotch|blotched|blotches|blotchy|blowtorch|blucher|bluish|blush|blushed|blusher|blushes|blushing|bo'ness|bo's|bobo's|boch|boche|bochum|bochy|boeing's|boettcher|bogdanovich|bolshevik|bolsheviks|bolshevism|bolshoi|bolshoy|bombshell|bombshells|bono's|boo'd|boo's|bookchin|bookish|bookshelf|bookshelves|bookshop|bookshops|boosh|borch|borscht|bosch|bosch's|botch|botched|botches|botching|bouchard|bouche|boucher|bouchet|bowditch|boxing's|boychuk|boyish|brach|brachial|brachiopods|brachytherapy|brackish|bradshaw|bradshaw's|bragg's|brainchild|brainwash|brainwashed|brainwashing|branch|branch's|branched|branches|branching|branchlets|brandished|brandishes|brandishing|brando's|brash|brashear|brasher|braunschweig|bravo's|brayshaw|breach|breached|breaches|breaching|brechin|brecht|breech|breeches|brideshead|brinkmanship|brioche|britches|british|britishers|britishness|bro's|broach|broached|broaching|broadbeach|broadchurch|broadsheet|broadsheets|broch|brochure|brochures|brockovich|bromwich|bronchial|bronchiolitis|bronchitis|broncho|bronchoscopy|brooch|brooches|browning's|brownish|bruch|brunch|brunches|bruno's|bruschetta|brush|brushed|brushes|brushing|brushless|brushstrokes|brushwood|brushwork|brushy|brutish|bsh|btech|buccleuch|buch|buchan|buchanan|buchanan's|bucharest|buchenwald|bucher|buchholz|buchman|buchner|buchwald|buckinghamshire|buckshot|buescher|buffalo's|bug's|building's|bullish|bulloch|bullsh|bullshit|bullshitted|bullshitter|bullshitting|bumbershoot|bunch|bunche|bunched|bunches|bunching|bundchen|burch|burchard|burchell|burchill|burnished|burnishing|busch|busch's|bush|bush's|bushcraft|bushehr|bushel|bushell|bushels|bushes|bushey|bushfire|bushfires|bushi|bushido|bushing|bushings|bushland|bushman|bushmaster|bushmeat|bushmen|bushmills|bushnell|bushra|bushranger|bushrangers|bushveld|bushwick|bushy|butch|butcher|butcher's|butchered|butchering|butchers|butchery|butterscotch|bycatch|bysshe|cabochon|cache|cached|caches|cachet|cachexia|caching|caddyshack|cairo's|calabash|callimachus|caltech|camacho|cambridgeshire|campeche|camshaft|camshafts|cao's|capshaw|captchas|capuchin|capuchins|carlo's|carmarthenshire|carmichael|carshalton|cartoonish|cartouche|carwash|cash|cash's|cashback|cashed|cashel|cashes|cashew|cashews|cashflow|cashier|cashier's|cashiers|cashin|cashing|cashless|cashman|cashmere|cashout|casino's|castro's|catch|catchall|catched|catcher|catcher's|catchers|catches|catchiest|catchin|catching|catchment|catchments|catchphrase|catchphrases|catchpole|catchup|catchy|catechesis|catechetical|catechism|catechist|catechists|catechol|catecholamines|catfish|catfished|catfishes|catfishing|cauchy|cavendish|caversham|cch|cech|censorship|ceo's|cernovich|ceviche|ch|cha|chaat|chabad|chabert|chablis|chabon|chabot|chace|chaco|chacon|chad|chad's|chadd|chadha|chadian|chadli|chadron|chads|chadwell|chadwick|chadwick's|chae|chaebol|chael|chafe|chafed|chafee|chafes|chaff|chaffee|chaffetz|chaffey|chaffin|chaffinch|chaffing|chafing|chagall|chagas|chagrin|chagrined|chah|chahal|chai|chaim|chain|chain's|chained|chaining|chainlink|chainmail|chains|chainsaw|chainsaws|chainsmokers|chainz|chair|chair's|chaired|chairing|chairlift|chairman|chairman's|chairmanship|chairmen|chairperson|chairpersons|chairs|chairwoman|chaise|chait|chaitanya|chak|chaka|chakotay|chakra|chakrabarti|chakrabarty|chakraborty|chakras|chakravarty|chal|chala|chalabi|chalcedon|chalcedony|chalcolithic|chaldea|chaldean|chaldeans|chale|chalet|chalets|chalfont|chalice|chalices|chalk|chalkboard|chalkboards|chalke|chalked|chalking|chalks|chalky|chall|challah|challange|challenge|challenged|challenger|challengers|challenges|challenging|challis|chalmers|chalo|chalupa|cham|chama|chamakh|chamba|chamber|chamber's|chambered|chamberlain|chamberlain's|chamberlains|chamberlin|chambermaid|chambers|chambersburg|chamblee|chambliss|chambord|chambray|chambre|chameleon|chameleons|chamfer|chamfered|chaminade|chamois|chamomile|chamonix|chamorro|champ|champ's|champa|champagne|champagnes|champaign|champing|champion|champion's|championed|championing|champions|championship|championship's|championships|champlain|champlin|champollion|champs|chan|chan's|chanakya|chance|chance's|chanced|chancel|chancellery|chancellor|chancellor's|chancellors|chancellorship|chancellorsville|chancer|chancery|chances|chancey|chancing|chancy|chand|chandelier|chandeliers|chander|chandi|chandigarh|chandler|chandler's|chandlers|chandon|chandos|chandra|chandra's|chandrababu|chandragupta|chandran|chandrasekhar|chandrashekhar|chandrika|chandu|chane|chanel|chanel's|chanelle|chaney|chang'an|chang'e|chang's|changchun|change|changeable|changed|changeling|changelings|changelog|changeover|changer|changers|changes|changeup|changi|changin|changing|chango|changsha|chania|channa|channel|channel's|channeled|channeling|channelled|channelling|channels|channing|channon|chano|chans|chansey|chanson|chansons|chant|chantal|chante|chanted|chantel|chantelle|chanter|chanteuse|chanticleer|chantilly|chanting|chantix|chantry|chants|chanukah|chanute|chanyeol|chao|chaos|chaotic|chaotically|chaoyang|chaparral|chapati|chapbook|chapbooks|chapeau|chapel|chapel's|chapelle|chapels|chaperon|chaperone|chaperoned|chaperones|chapin|chaplain|chaplaincy|chaplains|chaplet|chaplin|chaplin's|chapman|chapman's|chapo|chappaqua|chapped|chappel|chappell|chappelle|chappelle's|chappie|chapple|chappy|chaps|chapstick|chapter|chapter's|chapters|chapultepec|chaput|char|chara|character|character's|characterful|characterisation|characterise|characterised|characterises|characterising|characteristic|characteristically|characteristics|characterization|characterizations|characterize|characterized|characterizes|characterizing|characterless|characters|charade|charades|charan|charas|charbonneau|charcoal|charcot|charcuterie|chard|chardin|chardon|chardonnay|charente|charest|charge|chargeable|chargeback|chargebacks|charged|charger|chargers|charges|charging|chari|charing|chariot|charioteer|chariots|charis|charisma|charismatic|charisse|charitable|charitably|charities|chariton|charity|charity's|charizard|charl|charla|charlatan|charlatans|charle|charlee|charlemagne|charlene|charleroi|charles|charles's|charleston|charleston's|charlestown|charlesworth|charleton|charleville|charlevoix|charley|charley's|charli|charlie|charlie's|charlies|charlize|charlo|charlotte|charlotte's|charlottenburg|charlottesville|charlottetown|charlton|charlton's|charly|charm|charmaine|charmander|charme|charmed|charmer|charmers|charmian|charmin|charming|charmingly|charms|charnel|charney|charnley|charnock|charnwood|charo|charon|charpentier|charr|charred|charring|charro|charron|chars|chart|chart's|charted|charter|charter's|chartered|charterhouse|chartering|charteris|charters|chartier|charting|chartist|chartists|chartres|chartreuse|charts|chartwell|charu|charvak|charybdis|chas|chase|chase's|chased|chasen|chaser|chasers|chases|chasin|chasing|chaska|chasm|chasms|chasse|chassis|chastain|chaste|chastened|chastise|chastised|chastisement|chastises|chastising|chastity|chasuble|chat|chata|chatbot|chatbots|chateau|chateaubriand|chateaux|chatelaine|chater|chatfield|chatgpt|chatham|chatillon|chatman|chato|chatroom|chatrooms|chatroulette|chats|chatswood|chatsworth|chattahoochee|chattanooga|chatted|chattel|chattels|chatter|chatterbox|chattering|chatterjee|chatterley|chatters|chatterton|chatting|chatto|chatty|chaturbate|chaturthi|chaturvedi|chatwin|chau|chaucer|chaucer's|chaud|chaudhary|chaudhry|chaudhuri|chauffeur|chauffeured|chauffeurs|chauhan|chaumont|chauncey|chauncy|chautauqua|chauvet|chauvin|chauvinism|chauvinist|chauvinistic|chauvinists|chav|chava|chavan|chaves|chavez|chavez's|chavis|chavo|chavs|chaw|chawla|chay|chaya|chaz|chazelle|chazz|chb|chc|chch|chd|che|chea|cheadle|cheam|cheap|cheapen|cheapened|cheapens|cheaper|cheapest|cheaply|cheapness|cheapo|cheapside|cheapskate|cheat|cheated|cheater|cheaters|cheatham|cheatin|cheating|cheats|chebyshev|chechen|chechens|chechnya|check|checkbook|checkbox|checkboxes|checked|checker|checkerboard|checkered|checkers|checkin|checking|checklist|checklists|checkmark|checkmate|checkout|checkouts|checkpoint|checkpoints|checks|checksum|checkup|checkups|ched|cheddar|chee|cheech|cheek|cheekbone|cheekbones|cheeked|cheekily|cheeks|cheeky|cheema|cheep|cheer|cheered|cheerful|cheerfully|cheerfulness|cheerily|cheering|cheerio|cheerios|cheerleader|cheerleaders|cheerleading|cheers|cheery|cheese|cheese's|cheeseburger|cheeseburgers|cheesecake|cheesecakes|cheesecloth|cheesed|cheesemakers|cheeseman|cheeses|cheesesteak|cheesesteaks|cheesiest|cheesing|cheesman|cheesy|cheetah|cheetahs|cheetham|cheeto|cheetos|cheever|cheez|chef|chef's|chefs|chegara|chegg|cheh|chehalis|cheick|cheif|cheikh|cheka|chekhov|chekhov's|chekov|chel|chela|chelan|chelate|chelating|chelation|chelios|chell|chella|chelle|chelmsford|chels|chelsea|chelsea's|chelsey|cheltenham|chelyabinsk|chem|chemical|chemically|chemicals|chemie|chemin|chemise|chemist|chemist's|chemistries|chemistry|chemists|chemnitz|chemo|chemokine|chemokines|chemotaxis|chemotherapeutic|chemotherapy|chems|chemtrails|chemung|chen|chen's|chenab|chenango|chenault|chenery|cheney|cheney's|cheng|cheng's|chengdu|chenille|chenin|chennai|chenopodium|chenoweth|cheo|cheol|cheon|cheong|cheongsam|cheops|chepstow|cheque|chequebook|chequered|chequers|cheques|cher|cher's|cherbourg|cherche|chere|cherenkov|cheri|cherie|cherish|cherished|cherishes|cherishing|chern|chernin|cherno|chernobyl|chernov|cherokee|cherokees|cherrie|cherries|cherry|cherry's|chert|chertoff|chertsey|cherub|cherubim|cherubs|chervil|cherwell|chery|cheryl|cheryl's|ches|chesapeake|chesham|cheshire|cheshunt|chesley|chesney|chesnut|chess|chessboard|chessie|chessington|chest|chested|chester|chester's|chesterfield|chesters|chesterton|chestnut|chestnuts|chests|chesty|chetan|chetty|cheuk|cheung|chev|cheval|chevalier|chevaliers|chevelle|cheviot|chevrolet|chevrolet's|chevron|chevrons|chevy|chevy's|chevys|chew|chewable|chewbacca|chewed|chewie|chewing|chews|chewy|chex|chey|cheyenne|cheyne|cheyney|chez|chf|chg|chh|chhatrapati|chhattisgarh|chi|chi's|chia|chiaki|chian|chiang|chiangmai|chianti|chiao|chiapas|chiara|chiarelli|chiari|chiaroscuro|chiasson|chiba|chibi|chibnall|chibok|chic|chica|chicago|chicago's|chicagoan|chicagoans|chicagoland|chicana|chicane|chicanery|chicano|chicanos|chicas|chicharito|chichen|chichester|chick|chick's|chicka|chickadee|chickadees|chickasaw|chickasha|chicken|chicken's|chickened|chickenpox|chickens|chickenshit|chickering|chickpea|chickpeas|chicks|chicky|chico|chico's|chicopee|chicory|chidambaram|chide|chided|chides|chidi|chiding|chidori|chie|chief|chief's|chiefdom|chiefdoms|chiefly|chiefs|chieftain|chieftains|chieh|chieko|chien|chiesa|chievo|chiffon|chifley|chih|chihiro|chihuahua|chihuahuas|chik|chika|chikara|chikungunya|chil|chilcot|chilcott|child|child's|childbearing|childbirth|childcare|childe|childers|childfree|childhood|childhood's|childhoods|childish|childishly|childishness|childless|childlessness|childlike|childline|childrearing|children|children's|childrens|childress|childs|chile|chile's|chilean|chileans|chiles|chili|chili's|chilies|chilis|chill|chillax|chilled|chiller|chillers|chillest|chilli|chillicothe|chillier|chillies|chillin|chilling|chillingly|chillis|chilliwack|chillout|chills|chilly|chiltern|chilterns|chilton|chilwell|chim|chima|chime|chimed|chimera|chimeras|chimeric|chimes|chimie|chiming|chimney|chimneys|chimp|chimpanzee|chimpanzees|chimps|chin's|china|china's|chinaman|chinamen|chinas|chinatown|chinatowns|chinchilla|chinchillas|chincoteague|chine|chinensis|chines|chinese|ching|chingford|chink|chinks|chinn|chinna|chinned|chino|chinoiserie|chinon|chinook|chinooks|chinos|chins|chinstrap|chintz|chinua|chio|chios|chip|chip's|chipboard|chipman|chipmunk|chipmunks|chipotle|chipotle's|chipped|chippendale|chippenham|chipper|chipperfield|chippewa|chippewas|chipping|chippy|chips|chipset|chipsets|chiptune|chiquita|chirac|chirag|chiral|chirality|chiranjeevi|chiricahua|chirico|chirk|chiro|chiron|chiropractic|chiropractor|chiropractors|chirp|chirped|chirping|chirps|chirpy|chis|chisel|chiseled|chiseling|chiselled|chisels|chisholm|chisinau|chislehurst|chisnall|chisolm|chisora|chiswick|chit|chita|chitauri|chitchat|chitin|chiton|chitosan|chitose|chitra|chitral|chits|chittagong|chittenden|chitti|chitty|chitwan|chitwood|chiu|chivalric|chivalrous|chivalry|chivas|chive|chivers|chives|chiwetel|chiyo|chizuru|chk|chl|chlamydia|chlo|chloe|chloe's|chloral|chloramine|chloramphenicol|chlorate|chlorella|chlorhexidine|chloride|chlorides|chlorinated|chlorination|chlorine|chlorite|chloro|chloroform|chlorophyll|chloroplast|chloroplasts|chloroquine|chlorpromazine|chlorpyrifos|chm|chmerkovskiy|chn|cho|cho's|choa|choate|chobe|choc|chock|chocked|chocking|chocks|choco|chocobo|chocolat|chocolate|chocolates|chocolatey|chocolatier|chocolaty|choctaw|choctaws|chode|choe|choi|choi's|choice|choices|choicest|choir|choir's|choirboy|choirmaster|choirs|choise|choiseul|chok|choke|choked|chokehold|choker|chokers|chokes|chokeslam|choking|chola|cholangitis|chole|cholecystectomy|cholera|cholerae|cholesterol|choline|cholinergic|cholinesterase|cholla|cholmondeley|cholo|cholula|chome|chomp|chomped|chompers|chomping|chomps|chomsky|chomsky's|chon|chonburi|chondrites|chondrocytes|chondroitin|chong|chongqing|choo|chook|chooks|choon|choong|choos|choose|choosen|chooser|choosers|chooses|choosing|choosy|chopard|chopin|chopin's|choppa|chopped|chopper|choppers|chopping|choppy|chopra|chopra's|chops|chopstick|chopsticks|chor|chora|choral|chorale|chord|chordal|chords|chore|chorea|choreo|choreograph|choreographed|choreographer|choreographers|choreographic|choreographies|choreographing|choreography|chores|chorionic|chorister|choristers|chorizo|chorley|chorlton|choro|choroid|chortle|chortled|chortling|chorus|choruses|chos|chose|chosen|choses|chosing|chosun|chota|choti|chou|choudary|choudhary|choudhury|chouinard|chouteau|choux|chow|chow's|chowder|chowdhury|chowing|chowk|chown|chows|chp|chr|chretien|chri|chris|chris's|chrisman|chrissie|chrissy|christ|christ's|christa|christabel|christchurch|christen|christendom|christened|christening|christenings|christensen|christensen's|christenson|christer|christi|christiaan|christian|christian's|christiana|christiane|christiania|christianity|christianity's|christianization|christianized|christiano|christians|christiansen|christianson|christie|christie's|christies|christin|christina|christina's|christine|christine's|christlike|christman|christmas|christmases|christmassy|christmastime|christo|christof|christoffer|christological|christology|christoph|christophe|christopher|christopher's|christopherson|christos|christs|christus|christy|christy's|chro|chrom|chroma|chromate|chromatic|chromatin|chromatograph|chromatographic|chromatography|chrome|chrome's|chromebook|chromebooks|chromecast|chromed|chromeo|chromic|chromite|chromium|chromophore|chromosomal|chromosome|chromosomes|chron|chronic|chronica|chronically|chronicle|chronicled|chronicler|chroniclers|chronicles|chronicling|chrono|chronograph|chronological|chronologically|chronologies|chronology|chronometer|chronometers|chronos|chrysalis|chrysanthemum|chrysanthemums|chrysler|chrysler's|chrysostom|chrystal|chs|cht|chu|chu's|chua|chuan|chuang|chub|chubb|chubbs|chubby|chubs|chucho|chuck|chuck's|chucked|chuckie|chucking|chuckle|chuckled|chuckles|chuckling|chucks|chucky|chud|chuen|chuffed|chug|chugged|chugging|chugs|chui|chuka|chukka|chukwu|chul|chula|chulalongkorn|chum|chumash|chummy|chump|chumps|chums|chun|chunder|chung|chung's|chungking|chunk|chunkier|chunking|chunks|chunky|chuo|chup|chupa|chupacabra|chur|church|church's|churches|churchgoer|churchgoers|churchgoing|churchill|churchill's|churchman|churchmen|churchwarden|churchwardens|churchy|churchyard|churchyards|churkin|churn|churned|churning|churns|churro|churros|chut|chute|chutes|chutney|chutneys|chutzpah|chuy|chvrches|chyna|cichlid|cichlids|cinch|cinched|cinchona|cio's|cisco's|cishet|citizenship|citizenships|clackmannanshire|clamshell|clash|clashed|clashes|clashing|cleantech|clegg's|clench|clenched|clenches|clenching|clerkship|clerkships|cliche|cliched|cliches|clichy|clinch|clinched|clincher|clinches|clinching|cloche|clutch|clutched|clutches|clutching|co's|coach|coach's|coachable|coached|coachella|coaches|coaching|coachman|coachmen|coch|cochabamba|cochin|cochineal|cochise|cochlea|cochlear|cochran|cochran's|cochrane|cockroach|cockroaches|coco's|codeshare|coffeeshop|coggeshall|colchester|colchicine|colchis|coleshill|colorado's|comanche|comanches|companionship|comradeship|conch|conchas|conchita|concho|conchords|congo's|connacht|conservatorship|conshohocken|consulship|cooch|coochie|corniche|cornish|cornstarch|cosh|coshocton|costco's|costello's|couch|couched|couches|couching|couchsurfing|counterpunch|courchevel|courtship|coutinho's|cowichan|cowshed|craftsmanship|craig's|crankshaft|crankshafts|crapshoot|crash|crashed|crasher|crashers|crashes|crashing|crawfish|crayfish|creche|creech|crenshaw|crichton|crichton's|crimewatch|critchley|crochet|crocheted|crocheting|cronenberg's|crossbench|crosscheck|crosshair|crosshairs|crotch|crotches|crotchety|crotchless|crouch|crouched|croucher|crouches|crouching|cruickshank|cruikshank|crunch|crunched|cruncher|crunchers|crunches|crunching|crunchy|crunchyroll|crush|crushed|crusher|crushers|crushes|crushing|crushingly|crutch|crutcher|crutches|crutchfield|crutchlow|csh|cuckoo's|cumberbatch|cumshot|cumshots|cuomo's|cush|cushing|cushing's|cushion|cushioned|cushions|cushman|cushy|custodianship|cutch|cuttlefish|cycling's|cytochrome|czech|czechia|czechoslovak|czechoslovakia|czechoslovakian|czechs|dach|dachau|dachshund|dachshunds|daesh|daksha|danish|darling's|darshan|daschle|dash|dash's|dasha|dashboard|dashboards|dashcam|dashed|dasher|dashes|dashi|dashiell|dashing|dashwood|datasheet|deadshot|dealership|dealerships|deathmatch|deathwatch|debauched|debauchery|debuchy|deitch|demo's|demolish|demolished|demolishes|demolishing|denbighshire|dench|deng's|depeche|derbyshire|derecho|derechos|dershowitz|dervishes|deschamps|deschanel|deschutes|desh|desharnais|deshaun|deshawn|deshmukh|deshpande|despatch|despatched|despatches|detach|detachable|detached|detaches|detaching|detachment|detachments|deutch|deutsch|deutsche|deutschen|deutscher|deutsches|deutschland|devilish|devilishly|devonshire|dhanush|dharamshala|diachronic|dicaprio's|dich|dichloride|dichotomies|dichotomous|dichotomy|dichroic|dichter|dictatorship|dictatorships|diedrich|diego's|dietrich|dikshit|dillashaw|dilshan|dimanche|diminish|diminished|diminishes|diminishing|diminishment|dinesh|dino's|dipshit|dipshits|diptych|directorship|directorships|dirichlet|discharge|discharged|discharges|discharging|discipleship|disenchanted|disenchantment|disenfranchise|disenfranchised|disenfranchisement|disenfranchising|disestablishment|dish|disha|disharmony|disheartened|disheartening|dished|disher|dishes|disheveled|dishevelled|dishing|dishonest|dishonestly|dishonesty|dishonor|dishonorable|dishonorably|dishonored|dishonoring|dishonour|dishonourable|dishonoured|dishwasher|dishwashers|dishwashing|dishwater|dispatch|dispatched|dispatcher|dispatchers|dispatches|dispatching|distinguish|distinguishable|distinguished|distinguishes|distinguishing|distributorship|ditch|ditched|ditches|ditching|do's|doch|docherty|dog's|dogg's|dogshit|domenech|domino's|dong's|doofenshmirtz|doordarshan|doordash|dorchester|dordrecht|dornoch|dorsetshire|dosh|doshi|douche|douchebag|douchebags|douches|douchey|doug's|doujinshi|downshift|drachma|drachmas|draco's|dreamcatcher|drench|drenched|drenching|drescher|driveshaft|droitwich|dropship|dropshipping|drug's|dsh|dualshock|duch|duchamp|duchene|duchenne|duchesne|duchess|duchess's|duchesse|duchesses|duchies|duchovny|duchy|dulwich|dumbshit|dumfriesshire|dunbartonshire|dunwich|duo's|durch|durocher|dushanbe|dutch|dutcher|dutchess|dutchman|dutchman's|dutchmen|dutchy|dyche|dzogchen|each|eachother|eachothers|earache|earnshaw|earshot|ech|echelon|echelons|echidna|echinacea|echinoderms|echl|echo|echo's|echocardiogram|echocardiography|echoed|echoes|echoing|echolocation|echols|echos|echostar|echr|echt|echuca|editorship|edtech|egg's|eggshell|eggshells|ego's|ehrenreich|ehrlich|ehrlichman|eich|eichel|eichelberger|eicher|eichhorn|eichler|eichmann|eichner|eintracht|elche|eldritch|electrochemical|electrochemistry|electromechanical|electroshock|electrotechnical|elisha|elmo's|embellish|embellished|embellishing|embellishment|embellishments|embouchure|emmerich|enchant|enchanted|enchanter|enchanting|enchantment|enchantments|enchantress|enchants|enchiladas|encroach|encroached|encroaches|encroaching|encroachment|encroachments|endotracheal|enfranchised|enfranchisement|engelbrecht|engineering's|englisch|english|english's|englishman|englishman's|englishmen|englishness|englishwoman|enmeshed|eno's|enoch|enochian|enrich|enriched|enriches|enriching|enrichment|enschede|enshrine|enshrined|enshrinement|enshrines|entrench|entrenched|entrenching|entrenchment|entrenchments|entrepreneurship|epoch|epochal|epochs|erich|erlich|esch|eschatological|eschatology|eschenbach|escher|escherichia|eschew|eschewed|eschewing|eschews|escutcheon|esh|esha|esher|eshop|establish|established|establishes|establishing|establishment|establishment's|establishments|etch|etched|etcher|etches|etching|etchings|eto'o|euch|eucharist|eucharistic|euchre|eunuch|eunuchs|euro's|eustache|eustachian|evening's|everything's|evesham|ewing's|exarch|exchange|exchange's|exchangeable|exchanged|exchanger|exchangers|exchanges|exchanging|exchequer|exo's|extinguish|extinguished|extinguisher|extinguishers|extinguishes|extinguishing|extinguishment|eyelash|eyelashes|eyepatch|eyeshadow|eyeshadows|factsheet|fairchild|falchion|famished|fancher|fanshawe|farfetched|fargo's|fash|fashion|fashion's|fashionable|fashionably|fashioned|fashionista|fashionistas|fashions|fastpitch|faversham|fechner|feeling's|fellowship|fellowships|fenchurch|fenech|feng's|fernando's|festschrift|fetch|fetched|fetches|fetching|fetish|fetishes|fetishism|fetishist|fetishistic|fetishists|fetishization|fetishize|fetishized|fetishizing|feuerbach|feverish|feverishly|fichte|fielding's|fiendishly|filch|finch|finch's|fincham|fincher|fincher's|finches|finchley|finish|finished|finisher|finishers|finishes|finishing|finnish|fintech|firtash|fisch|fischbach|fischer|fischer's|fish|fish's|fishbein|fishbone|fishbowl|fishburne|fished|fishel|fisher|fisher's|fisheries|fisherman|fisherman's|fishermans|fishermen|fishermen's|fishers|fishery|fishes|fisheye|fishguard|fishhook|fishies|fishin|fishing|fishkill|fishman|fishmeal|fishmonger|fishmongers|fishnet|fishnets|fishpond|fishtail|fishy|fitch|fitch's|fitchburg|flag's|flagship|flagships|flash|flash's|flashback|flashbacks|flashbulb|flashcard|flashcards|flashdance|flashed|flasher|flashers|flashes|flashier|flashiest|flashing|flashlight|flashlights|flashman|flashmob|flashover|flashpoint|flashpoints|flashy|flatbush|fleischer|fleischman|fleischmann|fleisher|fleishman|fleming's|flemish|flesch|flesh|fleshed|fleshing|fleshlight|fleshly|fleshy|fletch|fletcher|fletcher's|flinch|flinched|flinches|flinching|flintshire|flourish|flourished|flourishes|flourishing|flowchart|flowcharts|flush|flushed|flushes|flushing|fluttershy|flycatcher|flycatchers|foch|foolish|foolishly|foolishness|forasmuch|foreach|foreshadow|foreshadowed|foreshadowing|foreshadows|foreshore|forschung|forshaw|foshan|fourche|fraiche|franch|franche|franchise|franchise's|franchised|franchisee|franchisees|franchises|franchising|franchisor|franchitti|francisco's|franco's|frankish|freakish|freakishly|freakshow|french|french's|frenchie|frenchies|frenchman|frenchman's|frenchmen|frenchwoman|frenchy|fresh|freshen|freshened|freshener|fresheners|fresher|freshers|freshest|freshly|freshman|freshmen|freshness|freshwater|freundlich|friedrich|friendship|friendships|frisch|fritsch|frobisher|froch|frodo's|frog's|frontbench|frosh|fsh|fuchs|fuchsia|fukushima|fulcher|funchal|furnish|furnished|furnishes|furnishing|furnishings|fuschia|g'day|g's|gaeltacht|galashiels|galchenyuk|galileo's|gallacher|galoshes|gamechanger|gameshow|gamesmanship|gaming's|ganache|ganesh|ganesha|gang's|gao's|garish|garmisch|garnish|garnished|garnishes|garnishing|garnishment|gash|gashed|gashes|gateshead|gauche|gaucher|gaucho|gauchos|gavroche|gazpacho|gchq|gearshift|geelong's|gehrig's|geisha|gelsenkirchen|genentech|generalship|geocaching|geochemical|geochemistry|geochronology|geosynchronous|geotechnical|gerlach|gershom|gershon|gershwin|geschichte|gesellschaft|gg's|ghomeshi|ghosh|ghoshal|gibberish|gilchrist|gilgamesh|gingrich|gingrich's|gino's|givenchy|gladbach|glasshouse|glasshouses|glenfiddich|glitch|glitched|glitches|glitching|glitchy|gloucestershire|gmo's|gnash|gnasher|gnashing|gnocchi|go's|gobshite|goch|gochujang|godchild|goderich|goldberg's|goldfinch|goldfish|goldrush|goldschmidt|gooch|goochland|goodchild|goodrich|gopalakrishnan|gopro's|gorbachev|gorbachev's|gorsuch|gosh|gosha|goshawk|goshen|gosling's|gotch|gotcha|gotchu|gottschalk|gouache|goucher|goulash|governorship|governorships|gracchus|grandchild|grandchildren|grandchildren's|grapeshot|grasshopper|grasshoppers|grayish|grech|greenberg's|greenbush|greenish|greenwich|greg's|gregg's|grenache|gresham|gretchen|gretsch|greyish|grimshaw|grinch|grisha|grisham|grouch|groucho|grouchy|gsh|guardianship|guerrero's|gulch|gulshan|gumshoe|gundlach|gunship|gunships|gunshot|gunshots|gush|gushed|gusher|gushes|gushing|gushy|guttmacher|haberdasher|haberdashery|habersham|hachette|hachiman|hailsham|hairbrush|hakusho|halbach|hamburg's|hamish|hammerschmidt|hampshire|hampshire's|handbuch|handkerchief|handkerchiefs|handshake|handshakes|handshaking|handwashing|harding's|hardship|hardships|harlech|harpsichord|harsh|harsha|harsher|harshest|harshly|harshness|hartshorn|hartshorne|harwich|hasbro's|hash|hashanah|hashbrowns|hashed|hashem|hashemite|hashes|hashi|hashim|hashimoto|hashimoto's|hashing|hashish|hashtag|hashtags|hatch|hatchback|hatchbacks|hatched|hatcher|hatcheries|hatchery|hatches|hatchet|hatchets|hatchett|hatching|hatchling|hatchlings|hatshepsut|haunch|haunches|hauschka|havisham|hawking's|hayashi|haymitch|hbo's|headache|headaches|headship|headshot|headshots|headteacher|headteachers|heartache|heartaches|hecho|hecht|heckscher|heimlich|heinrich|heisenberg's|helfrich|hellish|hemochromatosis|hench|henchman|henchmen|henrich|henshaw|herefordshire|hero's|hersch|herschel|hersh|hershel|hershey|hershey's|hertfordshire|herzog's|heschel|hesh|hetch|hetchy|heterochromatin|heydrich|heysham|hideyoshi|hierarch|hierarchical|hierarchically|hierarchies|hierarchy|higashi|highschool|higurashi|hildesheim|himachal|himanshu|hinch|hinchcliffe|hinchliffe|hindmarsh|hinrich|hinrichs|hinshaw|hiroshi|hiroshima|hirsch|hirschberg|hirschfeld|hirschman|hirsh|hirshhorn|hisashi|hisham|hitachi|hitch|hitchcock|hitchcock's|hitched|hitchens|hitches|hitchhike|hitchhiked|hitchhiker|hitchhiker's|hitchhikers|hitchhiking|hitchin|hitching|hitech|hitoshi|ho's|hoch|hochberg|hochman|hochschild|hochschule|hoechst|hog's|hogg's|hogshead|hogwash|hollingshead|homebush|homeownership|homeschool|homeschooled|homeschoolers|homeschooling|homestretch|honcho|honchos|hong's|honshu|hooch|hoochie|hopscotch|horchata|horikoshi|hornchurch|horsemanship|horseradish|horseshit|horseshoe|horseshoes|horsham|horwich|hoshi|hoshino|hotch|hotchkiss|hotchner|hotshot|hotshots|hsh|hsinchu|huachuca|huang's|huarache|hugo's|hunch|hunchback|hunched|hunches|hunching|huntingdonshire|hush|hushed|hutch|hutchence|hutcheon|hutcherson|hutcheson|hutchings|hutchins|hutchinson|hutchison|hydrochloric|hydrochloride|hydrochlorothiazide|hydroxychloroquine|hypercholesterolemia|hypochlorite|hypochondria|hypochondriac|ibushi|ichabod|ichi|ichiban|ichigo|ichikawa|ichiro|ichthyology|ichthyosis|idaho's|ig's|igarashi|ilitch|ilyich|ilyushin|immunohistochemical|immunohistochemistry|impeach|impeachable|impeached|impeaching|impeachment|imperishable|impoverished|impoverishment|inasmuch|inch|incharge|inched|incheon|inches|inching|inchoate|inchon|indistinguishable|indochina|indochinese|infotech|ingushetia|inrush|inshallah|inshore|insomuch|interchange|interchangeability|interchangeable|interchangeably|interchanged|interchanges|interchanging|internship|internships|interrelationship|interrelationships|interscholastic|intouch|inuyasha|ipswich|irish|irishman|irishmen|irreproachable|irving's|ischaemic|ischemia|ischemic|ischia|isha|ishaan|ishak|isham|ishant|ishaq|ishares|isherwood|ishida|ishiguro|ishihara|ishii|ishikawa|ishita|ishmael|ishtar|ishwar|issachar|itch|itchan|itched|itches|itchiness|itching|itchy|ivanovich|iwatch|jahrbuch|jamshed|jamshedpur|jamshid|jamshid's|jang's|jarmusch|jehoshaphat|jellyfish|jericho|jericho's|jewish|jewishness|jinping's|jo's|joachim|jochen|jojo's|josh|josh's|joshi|joshing|joshua|joshua's|joshy|jovovich|juche|judgeship|julio's|jumpshot|jung's|junichiro|kachin|kachina|kadesh|kagoshima|kailash|kaisha|kakashi|kalash|kalashnikov|kalmbach|kamchatka|kampuchea|kanchipuram|kang's|karachi|karachi's|karcher|kardashian|kardashian's|kardashians|karishma|karsh|kash|kasha|kashgar|kashi|kashif|kashima|kashin|kashmir|kashmir's|kashmiri|kashmiris|kashyap|kasich|kaushal|kaushik|kawashima|keach|keating's|kechiksangiz|keisha|kellogg's|kenosha|kenshi|kenshin|kenshiro|kentish|kerch|kercher|kerchief|kersh|kershaw|kershaw's|kershner|kesha|kesha's|keshav|keshi|ketch|ketcham|ketchikan|ketchum|ketchup|keuchel|keychain|keychains|keyshawn|keyshia|khashoggi|khayelitsha|khrushchev|khrushchev's|khurshid|khushi|kibosh|kiddush|killswitch|kimchi|kimmich|kinch|kincheloe|king's|kingfisher|kingfishers|kingship|kinloch|kinoshita|kinshasa|kinship|kipling's|kirch|kirche|kircher|kirchhoff|kirchner|kirishima|kirsch|kirschner|kirshner|kisha|kishan|kishimoto|kishore|kitch|kitchen|kitchen's|kitchenaid|kitchener|kitchenette|kitchens|kitchenware|kitchin|kitching|kitsch|kitschy|kiyoshi|klipsch|klitschko|klobuchar|knecht|ko's|kobach|kobayashi|kobayashi's|koch|koch's|kocher|kochi|kochs|kodachrome|kodansha|kohlschreiber|koichi|kolchak|kong's|konnichiwa|koresh|kosh|kosher|kosovo's|kovach|kovalchuk|kravchuk|krishan|krishna|krishna's|krishnamurthy|krishnamurti|krishnan|kristallnacht|krush|ksh|kshatriya|kuchar|kucherov|kuching|kuchma|kucinich|kuechly|kupchak|kurdish|kurukshetra|kush|kushal|kushan|kushner|kushner's|kutch|kutcher|kyoshi|kyushu|lach|lachance|lachapelle|lachey|lachie|lachine|lachlan|lachman|ladyship|lafourche|lakeshore|lakshman|lakshmi|lampshade|lampshades|lanarkshire|lancashire|lanchester|lang's|languish|languished|languishes|languishing|larch|larchmont|laroche|larouche|lash|lashed|lasher|lashes|lashing|lashings|lashkar|lashley|latch|latched|latches|latching|latchkey|launch|launched|launcher|launchers|launches|launching|launchpad|lavish|lavished|lavishing|lavishly|lch|leach|leachate|leached|leaches|leaching|leadership|leadership's|leaderships|leash|leashed|leashes|lech|leche|lecherous|lectureship|leech|leeches|leeching|leftwich|leg's|lego's|lehrbuch|leicestershire|leichhardt|leishman|leishmania|leishmaniasis|leitch|lelouch|leno's|lenovo's|leo's|leonardo's|leprechaun|leprechauns|lesh|lesher|letcher|letchworth|leto's|leuchars|lewisham|lg's|librarianship|lich|lichen|lichens|lichfield|licht|lichtenberg|lichtenstein|lichtman|liechtenstein|lifshitz|lightning's|lightship|linchpin|lincolnshire|ling's|lipopolysaccharide|lipschitz|litchfield|living's|lo's|loach|loch|lochaber|lochhead|lochner|lochs|lochte|loesch|logitech|logo's|lokesh|lomachenko|long's|longchamp|longreach|longshore|longshoreman|longshoremen|longshot|lorch|lordship|lordships|lorenzo's|lovato's|lovechild|lsh|lubitsch|lucchese|lucchesi|luch|lucha|luchador|lucho|ludwig's|lukashenko|lunch|lunchables|lunchbox|lunchboxes|lunched|luncheon|luncheons|lunches|lunching|lunchroom|lunchtime|lurch|lurched|lurcher|lurches|lurching|lush|lushly|luxembourg's|lychee|lynch|lynch's|lynchburg|lynched|lynching|lynchings|lynchpin|maastricht|macchiato|macchio|mach|machado|machakos|machan|machar|mache|machel|machen|machete|machetes|machi|machias|machiavelli|machiavellian|machin|machina|machinations|machine|machine's|machined|machinegun|machineguns|machineries|machinery|machines|machinima|machining|machinist|machinists|machismo|macho|macht|machu|machynlleth|macintosh|mackintosh|maclachlan|maduro's|mag's|magneto's|maharashtra|maharshi|mahesh|maheshwari|mailchimp|makeshift|makhachkala|malachi|malachite|malachy|malevich|malkovich|malloch|malnourished|malnourishment|manch|manche|manchego|manchester|manchester's|manchild|manchin|manchu|manchukuo|manchuria|manchurian|manchus|manichaean|manish|manisha|manning's|mao's|mapuche|maraschino|march|march's|marchal|marchand|marchant|marche|marched|marcher|marchers|marches|marchesa|marchese|marchetti|marching|marchioness|marchisio|marco's|marechal|mariachi|marino's|mario's|marischal|marketshare|marketwatch|marksmanship|marrakech|marrakesh|marsh|marsh's|marsha|marshak|marshal|marshal's|marshaled|marshaling|marshall|marshall's|marshalled|marshalling|marshalls|marshalltown|marshals|marshawn|marshes|marshfield|marshland|marshlands|marshmallow|marshmallows|marshmello|marshy|masashi|masayoshi|mascherano|maschine|mash|masha|mashable|mashallah|masham|mashed|masher|mashes|mashhad|mashing|mashiro|mashonaland|mashup|mashups|masochism|masochist|masochistic|masochists|massachusetts|masterchef|mastership|match|match's|matcha|matchbook|matchbox|matchday|matched|matches|matching|matchless|matchmaker|matchmakers|matchmaking|matchplay|matchstick|matchsticks|matchup|matchups|matchy|matriarch|matriarchal|matriarchs|matriarchy|matryoshka|matsushima|matsushita|mauch|maybach|mayo's|mcchesney|mcchicken|mcchord|mcchrystal|mcclatchy|mcculloch|mccutchen|mccutcheon|mceachern|mcglashan|mcglinchey|mch|mchale|mchale's|mchenry|mchugh|mcintosh|mckechnie|mclachlan|mcmichael|mcshane|meacham|mech|mecha|mechanic|mechanic's|mechanical|mechanically|mechanicals|mechanics|mechanicsburg|mechanicsville|mechanisation|mechanised|mechanism|mechanisms|mechanistic|mechanization|mechanized|mechatronics|mechelen|mechs|mediumship|medtech|meech|meenakshi|meeting's|meg's|megachurch|melancholia|melancholic|melancholy|melanchthon|melcher|melchett|melchior|melchizedek|melksham|membership|memberships|menachem|menarche|menasha|mensch|menschen|mensheviks|mentorship|merch|merchandise|merchandiser|merchandisers|merchandising|merchant|merchant's|merchantability|merchantman|merchantmen|merchants|mersch|mesenchymal|mesh|meshach|meshed|meshes|meshing|meshuggah|messerschmitt|metro's|metternich|metuchen|mexico's|mg's|mich|michael|michael's|michaela|michaelangelo|michaelis|michaelmas|michaels|michaelson|michail|michal|michalak|michalek|michalski|michaud|michaux|micheal|michel|michel's|michela|michelangelo|michelangelo's|michele|michele's|michelet|michelin|micheline|michell|michelle|michelle's|michelob|michels|michelson|michener|michie|michiel|michigan|michigan's|michiko|michio|michoacan|michonne|michu|microchip|microchipped|microchips|microfiche|middlemarch|midrash|midship|midshipman|midshipmen|mikhailovich|milch|milkshake|milkshakes|milo's|minch|minchin|mindshare|mineshaft|ming's|ministership|mischa|mischaracterized|mischief|mischievous|mischievously|mish|misha|mishandled|mishandling|mishap|mishaps|mishawaka|misheard|mishima|mishka|mishkin|mishmash|mishna|mishnah|mishra|mismatch|mismatched|mismatches|misshapen|mitch|mitch's|mitcham|mitchel|mitchell|mitchell's|mitchells|mitchum|mitochondria|mitochondrial|mitochondrion|mitsubishi|miyoshi|mizushima|mnuchin|mo's|moch|mocha|moche|mochizuki|mogadishu|moishe|moksha|moloch|momo's|monaco's|monarch|monarch's|monarchical|monarchies|monarchist|monarchists|monarchs|monarchy|monash|monmouthshire|monochromatic|monochrome|monosaccharides|monsanto's|montgomeryshire|mooch|moocher|mooching|moonchild|moonshine|moonshot|moorish|mordechai|moreno's|morning's|morocco's|moschino|moshe|mosher|moshi|moshing|moshpit|mothership|mourinho's|moustache|moustaches|mouthwash|msh|msha|much|muchas|mucho|muchos|mugshot|mugshots|mukesh|mulch|mulched|mulching|multichannel|munch|munch's|munchausen|munched|munchen|muncher|munches|munchie|munchies|munching|munchkin|munchkins|munich|munich's|munro's|munshi|murch|murchison|murdoch|murdoch's|musashi|muschamp|mush|musharraf|mushed|musher|mushi|mushroom|mushroomed|mushrooming|mushrooms|mushtaq|mushu|mushy|musicianship|mustache|mustached|mustaches|mustachioed|mustang's|mutch|mychal|nach|nachman|nacho|nachos|nachrichten|nacht|nacogdoches|naivasha|nakashima|nanchang|nando's|nanotech|nanotechnologies|nanotechnology|nantwich|naresh|naruto's|nash|nash's|nashe|nasheed|nashi|nashik|nashua|nashville|nashville's|natasha|natasha's|natch|natchez|natchitoches|nato's|nch|nearshore|nebuchadnezzar|neches|neckerchief|nemo's|neo's|neosho|nero's|neurochemical|neurochemistry|neuropsychiatric|neuropsychiatry|neuropsychological|neuropsychologist|neuropsychology|neuschwanstein|newsflash|newshour|newswatch|ngo's|niche|nichelle|niches|nichiren|nichol|nichola|nicholas|nichole|nicholl|nicholls|nichols|nicholson|nicholson's|nicht|nichts|nico's|nietzsche|nietzsche's|nietzschean|nightmarish|nightshade|nightshift|nightshirt|nightwatch|nightwatchman|nikolaevich|nikolayevich|nintendo's|niosh|niro's|nisha|nishikawa|nishikori|nishimura|nishon|nitschke|no's|noch|noche|noches|nonchalance|nonchalant|nonchalantly|nonesuch|northamptonshire|northshore|northwich|norwich|nosh|notch|notched|notches|notching|nothing's|nottinghamshire|nouakchott|nourish|nourished|nourishes|nourishing|nourishment|nuchal|nunchucks|nuthatch|nutshell|nyong'o|o'bannon|o'boyle|o'brian|o'brien|o'brien's|o'bryan|o'byrne|o'callaghan|o'carroll|o'casey|o'clock|o'connell|o'connell's|o'conner|o'connor|o'connor's|o'conor|o'daniel|o'day|o'dea|o'dell|o'doherty|o'donnell|o'donnell's|o'donoghue|o'donovan|o'dowd|o'driscoll|o'dwyer|o'fallon|o'farrell|o'flaherty|o'flynn|o'gara|o'gorman|o'grady|o'kane|o'keefe|o'keefe's|o'keeffe|o'kelly|o'leary|o'leary's|o'loughlin|o'mahony|o'malley|o'malley's|o'mara|o'meara|o'neal|o'neil|o'neill|o'neill's|o'quinn|o'reilly|o'reilly's|o'riley|o'rourke|o's|o'shaughnessy|o'shea|o'sullivan|o'toole|oakeshott|ocher|ocho|ochoa|ochre|ochreous|ochs|ochsner|odebrecht|odisha|offenbach|offshoot|offshoots|offshore|offshoring|offspring's|og's|ohashi|ohio's|oireachtas|okeechobee|oldschool|oligarch|oligarchic|oligarchs|oligarchy|oligosaccharide|oligosaccharides|omnichannel|oncorhynchus|oneshot|onitsha|ono's|onshore|ontario's|openshaw|orbach|orch|orchard|orchards|orchestra|orchestra's|orchestral|orchestras|orchestrate|orchestrated|orchestrates|orchestrating|orchestration|orchestrations|orchestrator|orchestre|orchid|orchids|orlando's|orochimaru|osha|oshawa|osher|oshi|oshie|oshima|oshkosh|osho|ostrich|ostriches|otto's|ouachita|ouch|outlandish|outmatched|outreach|outshine|outshines|outshone|outshot|outstretched|ovechkin|overachiever|overachievers|overachieving|overarching|overcharge|overcharged|overcharges|overcharging|overfishing|overmatched|overreach|overreached|overreaching|overshadow|overshadowed|overshadowing|overshadows|overshare|oversharing|overshoot|overshooting|overshot|overstretched|overwatch|ownership|ownerships|oxfordshire|pablo's|pacheco|pachinko|pachuca|pacquiao's|paintbrush|paintbrushes|painting's|panache|panch|panchayat|panchayati|panchayats|pancho|parachute|parachuted|parachutes|parachuting|parachutist|parachutists|parapsychology|parched|parchment|parchments|parenchyma|paresh|parish|parish's|parishad|parishes|parishioner|parishioners|parochial|parochialism|parrish|partisanship|partnership|partnership's|partnerships|paschal|pash|pasha|pashmina|pashto|pashtun|pashtuns|passchendaele|pastiche|patch|patched|patcher|patches|patchett|patching|patchogue|patchouli|patchwork|patchy|patriarch|patriarchal|patriarchate|patriarchs|patriarchy|paulo's|paunch|pavlovich|pawnshop|paycheck|paychecks|paycheque|pch|peach|peaches|peachey|peachtree|peachy|pedro's|pembrokeshire|penchant|penmanship|pentateuch|perch|perchance|perched|perches|perching|perchlorate|perish|perishable|perishables|perished|perishes|perishing|pershing|pershore|perthshire|pesach|peshawar|peshmerga|peshwa|petch|petersburg's|petersham|petrarch|petrochemical|petrochemicals|petrovich|petruchio|pheochromocytoma|phish|phishing|photo's|photochemical|photochemistry|photoshoot|photoshoots|photoshop|photoshopped|photoshopping|photoshops|physicochemical|phytochemicals|piano's|picasso's|picchu|pichai|pichon|pichu|pietsch|pig's|pikachu|pilchard|pilcher|pinch|pinchas|pinche|pinched|pincher|pinches|pinching|pinchot|pincushion|pinkish|pinocchio|pinochet|pinochet's|pinscher|pistachio|pistachios|pitch|pitched|pitcher|pitcher's|pitchers|pitches|pitchford|pitchfork|pitchforks|pitching|pitchy|pitlochry|piyush|planche|plato's|playtech|pletcher|ploughshares|plowshares|plush|plushie|plushies|plutarch|pluto's|po's|poach|poached|poacher|poachers|poaching|poch|poche|pochettino|polish|polished|polisher|polishes|polishing|polo's|polychlorinated|polychromatic|polychrome|polysaccharide|polysaccharides|polytechnic|polytechnics|polytechnique|poncho|ponchos|pondicherry|pontchartrain|pooch|pooches|poochie|poonch|popovich|porch|porches|porkchop|poroshenko|porsche|porsche's|porsches|porsha|portishead|porto's|portrush|posh|poshmark|potash|potchefstroom|potlatch|potshots|pouch|pouches|povich|powershell|powershot|pradesh|prakash|prakashan|prashant|pratchett|pratchett's|preach|preached|preacher|preacher's|preachers|preaches|preaching|preachy|precheck|premiership|premierships|preschool|preschooler|preschoolers|preschools|preshow|prestashop|prestwich|prichard|pritchard|pritchett|pro's|professorship|professorships|proprietorship|psg's|psh|pshh|pssh|psych|psyche|psyched|psychedelia|psychedelic|psychedelics|psyches|psychiatric|psychiatrist|psychiatrist's|psychiatrists|psychiatry|psychic|psychical|psychically|psychics|psyching|psycho|psychoactive|psychoanalysis|psychoanalyst|psychoanalysts|psychoanalytic|psychoanalytical|psychodrama|psychodynamic|psychogenic|psycholinguistics|psychological|psychologically|psychologie|psychologist|psychologists|psychology|psychometric|psychometrics|psychomotor|psychopath|psychopathic|psychopathology|psychopaths|psychopathy|psychopharmacology|psychophysical|psychos|psychoses|psychosexual|psychosis|psychosocial|psychosomatic|psychotherapeutic|psychotherapist|psychotherapists|psychotherapy|psychotic|psychotics|psychotropic|publish|publishable|published|publisher|publisher's|publishers|publishes|publishing|publishing's|puch|puducherry|punch|punchbowl|punched|puncheon|puncher|punchers|punches|punchestown|punching|punchline|punchlines|punchy|punish|punishable|punished|punisher|punishes|punishing|punishment|punishments|purch|purchas|purchasable|purchase|purchased|purchaser|purchasers|purchases|purchasing|purplish|push|pusha|pushback|pushbutton|pushcart|pushchair|pushed|pusher|pushers|pushes|pushin|pushing|pushkar|pushkin|pushover|pushovers|pushpa|pushup|pushups|pushy|putsch|pyeongchang|pynchon|pyongyang's|pyrotechnic|pyrotechnics|qashqai|quackenbush|quash|quashed|quashing|quechua|quench|quenched|quenches|quenching|quiche|quiches|quidditch|quraysh|qureshi|rach|rachael|rachel|rachel's|rachelle|rachid|rachis|rachman|rachmaninoff|rachmaninov|racing's|radhakrishnan|radicchio|radio's|radioshack|radish|radishes|raichu|rajesh|rajshahi|rakesh|raksha|ramachandra|ramachandran|ramakrishna|ramakrishnan|ramesh|ramshackle|ranch|rancher|rancheria|ranchero|rancheros|ranchers|ranches|ranching|rancho|ranchos|rannoch|rao's|rapprochement|rasch|rash|rasha|rashad|rashard|rashed|rasheed|rashes|rashford|rashi|rashid|rashly|rashness|rashomon|rashtrapati|rashtriya|ratchet|ratcheted|ratcheting|ratchets|rauch|raunchy|rausch|rauschenberg|ravichandran|ravished|ravishing|ravitch|rch|reach|reachability|reachable|reached|reacher|reaches|reaching|readership|reading's|reattach|reattached|receivership|recharge|rechargeable|recharged|recharges|recharging|recheck|rechecked|recherche|recherches|rechristened|recht|reddish|redditch|redlich|redshift|redshifts|redshirt|reestablish|reestablished|reestablishing|reestablishment|refashioned|refinished|refinishing|refresh|refreshed|refresher|refreshes|refreshing|refreshingly|refreshment|refreshments|refurbish|refurbished|refurbishing|refurbishment|refurbishments|rehash|rehashed|rehashing|reich|reich's|reichardt|reiche|reichel|reichenbach|reichert|reichs|reichstag|reinach|rejalashtiruvchisi|relationship|relationship's|relationships|relaunch|relaunched|relaunching|relinquish|relinquished|relinquishes|relinquishing|relinquishment|relish|relished|relishes|relishing|rematch|renfrewshire|reno's|renshaw|replenish|replenished|replenishes|replenishing|replenishment|reproach|reproached|reproaches|republished|republishing|repurchase|repurchased|repurchases|repurchasing|reschedule|rescheduled|rescheduling|research|research's|researched|researcher|researcher's|researchers|researches|researchgate|researching|resh|reshape|reshaped|reshapes|reshaping|reshma|reshoot|reshoots|reshuffle|reshuffled|reshuffling|retch|retching|retouch|retouched|retouching|retrench|retrenched|retrenchment|rewatch|rewatched|rewatching|rhino's|rich|rich's|richard|richard's|richards|richardson|richardson's|riche|richelieu|richelle|richemont|richer|riches|richest|richey|richfield|richie|richie's|richland|richly|richman|richmond|richmond's|richness|richt|richter|richter's|richthofen|richy|rickshaw|rickshaws|rico's|ricochet|ricocheted|ricocheting|ricochets|ridership|rideshare|ridesharing|rimshot|ring's|ringo's|rinpoche|rio's|risch|rishabh|rishi|rishikesh|rishis|rishon|rishta|rishtan|ritch|ritchey|ritchie|ritchie's|ritesh|rizzo's|roach|roach's|roache|roaches|roadshow|roberto's|robotech|rocco's|roch|rocha|rochambeau|rochas|rochdale|roche|rochefort|rochefoucauld|rochelle|rocher|roches|rochester|rochester's|rochford|rochon|rocketship|rohrabacher|romeo's|romero's|romesh|romo's|ronaldo's|rorschach|rosenberg's|rosh|roshan|roshe|roshi|rothschild|rothschild's|rothschilds|roughshod|roush|rowling's|rubbish|rubio's|ruch|ruched|rudisha|rulership|rundschau|ruprecht|rusch|rush|rush's|rushdie|rushed|rusher|rushers|rushes|rushing|rushmore|rushton|rushville|rushworth|russo's|saakashvili|saanich|saatchi|saccharin|saccharine|saccharomyces|sach|sacha|sachem|sacher|sachet|sachets|sachiko|sachin|sachs|sachse|sachsen|sachsenhausen|sacramento's|sadomasochism|sadomasochistic|sagebrush|sakshi|salesmanship|saltash|saltmarsh|sammich|samsung's|sanches|sanchez|sanchez's|sancho|sandbach|sandwhich|sandwich|sandwiched|sandwiches|sandwiching|santiago's|santosh|sarpanch|sash|sasha|sasha's|sashay|sashes|sashi|sashimi|saskatchewan|saskatchewan's|sasquatch|satchel|satchels|satoshi|satoshis|saurashtra|savchenko|scattershot|sch|schaaf|schacht|schachter|schade|schadenfreude|schaefer|schaeffer|schafer|schaff|schaffer|schaffhausen|schaffner|schalk|schalke|schall|schaller|schama|schapiro|scharf|scharnhorst|schatz|schaub|schauer|schaumburg|schechter|scheck|schecter|sched|schedule|scheduled|scheduler|schedulers|schedules|scheduling|scheele|scheer|scheff|scheffer|scheffler|schefter|scheherazade|scheibe|scheifele|schein|scheldt|schell|schellenberg|schelling|schema|schemas|schemata|schematic|schematically|schematics|scheme|scheme's|schemed|schemer|schemers|schemes|scheming|schenck|schenectady|schengen|schenk|schenker|schenley|schenn|scher|scherer|schering|schermerhorn|scherrer|scherzer|scherzinger|scherzo|scheuer|schiano|schiaparelli|schiavo|schiavone|schick|schieffer|schiele|schiff|schiffer|schild|schiller|schilling|schillinger|schillings|schimmel|schindler|schindler's|schip|schiphol|schirmer|schism|schismatic|schisms|schist|schistosomiasis|schizo|schizoaffective|schizoid|schizophrenia|schizophrenic|schizophrenics|schlafly|schlager|schleck|schlegel|schleicher|schleiermacher|schlemmer|schlep|schlepping|schlesinger|schleswig|schley|schlick|schliemann|schlitz|schlock|schlong|schloss|schlossberg|schlosser|schlumberger|schmaltz|schmeichel|schmeling|schmid|schmidt|schmidt's|schmitt|schmitz|schmooze|schmoozing|schmuck|schmucks|schnabel|schnapps|schnauzer|schnee|schneider|schneider's|schneiderlin|schneiderman|schneier|schnell|schnitzel|schnitzer|schnitzler|scho|schock|schocken|schoen|schoenberg|schoenfeld|schofield|schoharie|schola|scholar|scholar's|scholarly|scholars|scholarship|scholarships|scholastic|scholasticism|scholastics|scholem|scholes|scholia|scholl|scholtz|scholz|schomberg|schomburg|schon|schoo|school|school's|schoolbag|schoolbooks|schoolboy|schoolboys|schoolchildren|schoolcraft|schooldays|schooled|schooler|schoolers|schoolgirl|schoolgirls|schoolhouse|schoolhouses|schooling|schoolkids|schoolmaster|schoolmasters|schoolmate|schoolmates|schoolroom|schools|schoolteacher|schoolteachers|schoolwork|schoolyard|schooner|schooners|schoonmaker|schoop|schopenhauer|schorr|schott|schottky|schouler|schouten|schrader|schram|schramm|schreck|schreiber|schreier|schreiner|schriften|schroder|schrodinger|schroeder|schrute|schtick|schubert|schubert's|schuette|schuh|schule|schuler|schuller|schulman|schulte|schultz|schultz's|schultze|schulz|schulze|schumacher|schumacher's|schuman|schumann|schumann's|schumer|schumer's|schumpeter|schur|schurrle|schurz|schuster|schutt|schutte|schutz|schuyler|schuylkill|schwa|schwab|schwabe|schwalbe|schwan|schwann|schwarber|schwartz|schwartz's|schwartzman|schwarz|schwarzenegger|schwarzenegger's|schwarzer|schwarzkopf|schwarzman|schwarzschild|schweinsteiger|schweitzer|schweiz|schweizer|schweppes|schwerin|schwimmer|schwinn|scorch|scorched|scorcher|scorchers|scorching|scoresheet|scotch|scotches|scottish|scratch|scratched|scratcher|scratchers|scratches|scratching|scratchings|scratchy|screech|screeched|screeches|screeching|screenshot|screenshots|screenshotted|scrimshaw|scrunch|scrunched|scrunchie|scrunching|seamanship|search|searchable|searched|searcher|searchers|searches|searchin|searching|searchlight|searchlights|seashell|seashells|seashore|selfish|selfishly|selfishness|seneschal|senshi|sepulcher|sepulchral|sepulchre|sesh|seychelles|sh|sha|shaadi|shaan|shaanxi|shaar|shab|shabaab|shabab|shaban|shabana|shabazz|shabba|shabbat|shabbily|shabbos|shabby|shabnam|shabu|shack|shackelford|shacking|shackle|shackled|shackleford|shackles|shackleton|shackling|shacks|shad|shadab|shade|shaded|shader|shaders|shades|shadi|shading|shado|shadow|shadow's|shadowban|shadowbanned|shadowed|shadowhunter|shadowhunters|shadowing|shadowlands|shadowrun|shadows|shadowy|shadrach|shadwell|shady|shae|shafer|shaffer|shafi|shafiq|shaft|shafted|shafter|shaftesbury|shafting|shafts|shag|shagged|shagging|shaggy|shags|shah's|shahbaz|shaheed|shaheen|shahi|shahid|shahidi|shahin|shahlo|shahr|shahrukh|shahs|shahzad|shahzoda's|shai|shaik|shaikh|shailene|shaina|shaitan|shak|shaka|shakar|shake|shaked|shakedown|shakeel|shaken|shakeout|shaker|shakers|shakes|shakespear|shakespeare|shakespeare's|shakespearean|shakespearian|shakeup|shakey|shakhtar|shakily|shakin|shaking|shakir|shakira|shakira's|shakl|shakopee|shakti|shakur|shakur's|shaky|shal|shala|shalala|shale|shaler|shales|shalimar|shalit|shall|shallot|shallots|shallow|shallower|shallowest|shallowly|shallowness|shallows|shalom|shalt|shalwar|sham|shama|shaman|shaman's|shamanic|shamanism|shamanistic|shamans|shambala|shambhala|shambles|shambling|shambolic|shame|shamed|shameful|shamefully|shameless|shamelessly|shamelessness|shames|shamil|shamim|shaming|shamir|shamokin|shampoo|shampooed|shampooing|shampoos|shamrock|shamrocks|shams|shamu|shamus|shan|shan't|shana|shanahan|shand|shandong|shandy|shane|shane's|shang|shanghai|shanghai's|shanghainese|shangri|shania|shanice|shank|shankar|shankara|shankaracharya|shanked|shanker|shankill|shanklin|shankly|shanks|shanley|shanna|shannan|shannara|shannen|shannon|shannon's|shanta|shantae|shantanu|shanthi|shanti|shanties|shantung|shanty|shantytown|shanxi|shao|shaolin|shap|shape|shaped|shapeless|shapely|shaper|shapers|shapes|shapeshift|shapeshifter|shapeshifters|shapeshifting|shapewear|shaping|shapira|shapiro|shapiro's|shapley|shapps|shaq|shaq's|shaqiri|shaquille|shar|shara|sharad|sharan|sharapova|shard|shards|share|shareable|sharealike|sharecropper|sharecroppers|sharecropping|shared|shareef|shareholder|shareholder's|shareholders|shareholding|shareholdings|sharepoint|sharer|sharers|shares|shareware|shari|shari'a|shari'ah|sharia|shariah|sharif|sharif's|shariff|sharing|sharjah|shark|shark's|sharkey|sharking|sharknado|sharks|sharky|sharlene|sharm|sharma|sharma's|sharman|sharmila|sharna|sharon|sharon's|sharona|sharp|sharp's|sharpay|sharpe|sharpe's|sharpen|sharpened|sharpener|sharpeners|sharpening|sharpens|sharper|sharpest|sharpie|sharpies|sharples|sharpless|sharply|sharpness|sharps|sharpsburg|sharpshooter|sharpshooters|sharpton|sharrock|sharron|sharyn|shas|shashank|shashi|shasta|shastra|shastri|shat|shatila|shatner|shattenkirk|shatter|shattered|shattering|shatterproof|shatters|shattuck|shaughnessy|shaukat|shaul|shaun|shaun's|shauna|shave|shaved|shaven|shaver|shavers|shaves|shaving|shavings|shavuot|shaw|shaw's|shawarma|shawcross|shawl|shawls|shawn|shawn's|shawna|shawnee|shaws|shawshank|shawty|shaxsiy|shay|shay's|shaye|shayk|shaykh|shayla|shayna|shayne|shays|shaz|shazam|shazia|shb|shc|shd|she|she'd|she'll|she's|shea|shea's|sheaf|sheaffer|sheahan|sheamus|shear|sheard|sheared|shearer|shearers|shearing|shearling|shearman|shears|shearwater|shearwaters|sheath|sheathe|sheathed|sheathing|sheaths|sheaves|sheba|shebang|shechem|shed|shedd|shedding|sheds|shee|sheed|sheedy|sheehan|sheehy|sheela|sheen|sheen's|sheena|sheep|sheep's|sheepdog|sheepdogs|sheepishly|sheeple|sheeps|sheepshead|sheepskin|sheer|sheeran|sheeran's|sheerness|sheers|sheesh|sheet|sheetal|sheeted|sheeting|sheetrock|sheets|sheetz|sheff|sheffield|sheffield's|shehu|shehzad|sheik|sheik's|sheikh|sheikh's|sheikha|sheikhs|sheiks|sheil|sheila|sheila's|shein|shek|shekau|shekel|shekels|shekhar|shekinah|shel|shelagh|shelburne|shelby|shelby's|shelbyville|sheldon|sheldon's|sheldrake|shelf|shelford|shelia|shell|shell's|shellac|shelled|shelley|shelley's|shellfish|shellie|shelling|shells|shellshock|shelly|shelly's|shelter|shelter's|sheltered|sheltering|shelters|shelton|shelton's|shelve|shelved|shelves|shelvey|shelving|shem|shema|shemale|shemales|shemesh|shen|shenandoah|shenanigans|shenfield|sheng|shenhua|shenk|shenmue|shenton|shenyang|shenzhen|sheol|shep|shepard|shepard's|shephard|shepherd|shepherd's|shepherded|shepherdess|shepherding|shepherds|sheppard|sheppard's|shepparton|shepperd|shepperton|sheppey|shepton|sher|shera|sheraton|sherbert|sherbet|sherborne|sherbourne|sherbrooke|sherburne|sherds|shere|sheree|sheri|sheridan|sheridan's|sherif|sheriff|sheriff's|sheriffs|sherilyn|sheringham|sherlock|sherlock's|sherm|sherman|sherman's|shermans|shermer|shero|sherpa|sherpas|sherri|sherrie|sherriff|sherrill|sherrin|sherrington|sherrod|sherry|sherwin|sherwood|sherwood's|sheryl|sherzod|shes|sheth|shetland|shetlands|shetty|sheung|sheva|shevardnadze|shevchenko|shew|shewed|shey|shg|shh|shhh|shhhh|shhhhh|shhhhhh|shi|shi'a|shi'i|shi'ite|shi'ites|shia|shias|shiatsu|shiba|shibata|shibboleth|shibe|shibuya|shied|shiel|shield|shield's|shielded|shielding|shields|shiels|shies|shiet|shifa|shiffrin|shift|shifted|shifter|shifters|shifting|shiftless|shifts|shifty|shifu|shigella|shigeru|shih|shihab|shiho|shii|shiina|shiitake|shiite|shiites|shijiazhuang|shik|shikai|shikamaru|shikari|shikhar|shiki|shikoku|shiksha|shill|shillelagh|shiller|shilling|shillings|shillong|shills|shilo|shiloh|shilpa|shilton|shima|shimano|shimbun|shimizu|shimla|shimmer|shimmered|shimmering|shimmers|shimmery|shimmy|shimomura|shimon|shims|shimura|shin|shin's|shinagawa|shinawatra|shinbone|shinde|shindig|shindo|shine|shined|shinedown|shinee|shiner|shiners|shines|shing|shingeki|shingen|shingle|shingled|shingles|shingo|shinhwa|shinier|shiniest|shinin|shining|shinji|shinjuku|shinkai|shinkansen|shinn|shinny|shino|shinobi|shinobu|shinohara|shinola|shinra|shins|shinsuke|shintaro|shinto|shinty|shiny|shinya|shinzo|shion|shiori|ship|ship's|shipboard|shipbuilder|shipbuilders|shipbuilding|shipley|shipman|shipmate|shipmates|shipment|shipments|shipowner|shipowners|shipp|shipped|shippen|shippensburg|shipper|shippers|shipping|shippuden|ships|shipshape|shipton|shipwreck|shipwrecked|shipwrecks|shipwright|shipwrights|shipyard|shipyards|shira|shirai|shirakawa|shiraz|shirazi|shirdi|shire|shireen|shires|shirk|shirked|shirking|shirley|shirley's|shiro|shiro's|shirou|shirt|shirt's|shirted|shirtless|shirts|shiseido|shisha|shit|shit's|shitbag|shite|shitfaced|shithead|shitheads|shithole|shithouse|shitless|shitload|shitpost|shitposting|shits|shitshow|shitstorm|shitted|shitter|shittier|shittiest|shittin|shitting|shitty|shity|shiv|shiva|shiva's|shivaji|shivam|shivaratri|shively|shiver|shivered|shivering|shivers|shivraj|shiz|shizuka|shizuku|shizuoka|shizzle|shkreli|shl|shlomo|shm|shmuel|sho|shoah|shoal|shoalhaven|shoals|shobha|shock|shocked|shocker|shockers|shocking|shockingly|shockley|shockproof|shocks|shockwave|shockwaves|shod|shoddy|shoe|shoe's|shoebox|shoeboxes|shoegaze|shoehorn|shoehorned|shoeing|shoelace|shoelaces|shoeless|shoemaker|shoemakers|shoemaking|shoes|shoeshine|shoestring|shofar|shogi|shogun|shogunate|shohei|shohruh|shoji|shojo|shoki|shoko|shola|sholl|sholom|sholto|shon|shona|shone|shonen|shoo|shooed|shooing|shook|shoop|shoot|shootdown|shooter|shooter's|shooters|shootin|shooting|shootings|shootout|shootouts|shoots|shop|shop's|shopaholic|shopify|shopkeeper|shopkeepers|shoplift|shoplifted|shoplifter|shoplifters|shoplifting|shoppe|shopped|shopper|shopper's|shoppers|shoppes|shoppin|shopping|shoprite|shops|shor|shore|shore's|shorebirds|shored|shoreditch|shoreham|shoreline|shorelines|shores|shorewood|shoring|shorn|short|short's|shortage|shortages|shortbread|shortcake|shortchange|shortchanged|shortcoming|shortcomings|shortcut|shortcuts|shorted|shorten|shortened|shortening|shortens|shorter|shortest|shortfall|shortfalls|shorthair|shorthand|shorthanded|shortie|shorties|shorting|shortland|shortlist|shortlisted|shortlists|shortlived|shortly|shortness|shortridge|shorts|shortsighted|shortsightedness|shortstop|shortstops|shortt|shortwave|shorty|shoshana|shoshanna|shoshone|shostakovich|shostakovich's|shot|shota|shotgun|shotguns|shots|shotted|shotting|shotton|shotts|shotty|shotwell|shou|shoud|shoujo|shoul|should|should've|shoulda|shoulder|shouldered|shouldering|shoulders|shouldn|shouldn't|shouldnt|shoulds|shouldve|shounen|shoup|shout|shouted|shouting|shoutout|shoutouts|shouts|shouty|shove|shoved|shovel|shoveled|shoveling|shovelled|shovelling|shovels|shoves|shoving|show|show's|showa|showalter|showbiz|showboat|showboating|showbox|showbusiness|showcase|showcased|showcases|showcasing|showdown|showdowns|showed|shower|showered|showerhead|showering|showers|showery|showgirl|showgirls|showground|showgrounds|showin|showing|showings|showjumping|showman|showmanship|showmen|shown|showoff|showpiece|showplace|showreel|showroom|showrooms|showrunner|showrunners|shows|showstopper|showstoppers|showtime|showtime's|showtimes|showy|shp|shr|shraddha|shrank|shrapnel|shravan|shred|shredded|shredder|shredders|shredding|shreds|shree|shrek|shrestha|shreve|shreveport|shrew|shrewd|shrewdly|shrewdness|shrews|shrewsbury|shreya|shri|shriek|shrieked|shrieking|shrieks|shrift|shrike|shrill|shrimp|shrimps|shrimpton|shrine|shriner|shriners|shrines|shrink|shrinkage|shrinking|shrinks|shrivel|shriveled|shrivelled|shriver|shrm|shroff|shroom|shrooms|shropshire|shroud|shrouded|shrouding|shrouds|shrove|shrub|shrubbery|shrubby|shrubs|shrug|shrugged|shrugging|shrugs|shrunk|shrunken|shruti|shs|sht|shtetl|shtf|shtick|shuai|shuang|shubert|shubha|shuck|shucked|shucking|shucks|shud|shudder|shuddered|shuddering|shudders|shue|shuffle|shuffleboard|shuffled|shuffles|shuffling|shug|shui|shuja|shuji|shukla|shukri|shul|shula|shuld|shuler|shulgin|shulk|shull|shulman|shultz|shum|shumaker|shuman|shumpert|shumway|shun|shunned|shunning|shuns|shunsuke|shunt|shunted|shunting|shunts|shur|shura|shure|shuri|shuriken|shurtleff|shush|shushed|shushing|shuster|shut|shutdown|shutdowns|shute|shutoff|shutout|shutouts|shuts|shutt|shutter|shuttered|shutterfly|shuttering|shutters|shutterstock|shutting|shuttle|shuttle's|shuttlecock|shuttled|shuttles|shuttlesworth|shuttleworth|shuttling|shutup|shwe|shweta|shy|shyam|shyamalan|shying|shylock|shyly|shyness|shyster|siachen|sibling's|sichuan|sideshow|sideshows|silverchair|sitch|skechers|sketch|sketchbook|sketchbooks|sketched|sketchers|sketches|sketching|sketchup|sketchy|skirmish|skirmishers|skirmishes|skirmishing|skittish|slapdash|slapshot|slash|slashdot|slashed|slasher|slashers|slashes|slashing|slavishly|slideshare|slideshow|slideshows|slingshot|slingshots|slipshod|slosh|sloshed|sloshing|slouch|slouched|slouches|slouching|slouchy|sluggish|sluggishly|sluggishness|slush|slushie|slushy|smallish|smartwatch|smartwatches|smash|smashbox|smashbros|smashed|smasher|smashers|smashes|smashing|smashwords|smooch|smooches|smooching|smoosh|smosh|smush|smushed|snapchat|snapchat's|snapchats|snapshot|snapshots|snatch|snatched|snatcher|snatchers|snatches|snatching|snitch|snitched|snitches|snitching|snobbish|snohomish|snowshoe|snowshoeing|snowshoes|so's|sochi|softshell|solo's|something's|sonakshi|song's|sonnenschein|sonofabitch|sonship|soo's|soundcheck|spaceship|spaceships|spanish|speach|speakership|spearfishing|specht|speech|speeches|speechless|speechwriter|speicher|spellcheck|spielberg's|spinach|splanchnic|splash|splashdown|splashed|splashes|splashing|splashy|splotches|sponsorship|sponsorships|sportsmanship|sprach|sprache|spreadsheet|spreadsheets|sprecher|spring's|springwatch|squash|squashed|squashes|squashing|squeamish|squelch|squelched|squelching|squish|squished|squishes|squishing|squishy|sriracha|ssh|stache|stachel|staffordshire|stagecoach|stanch|stanchion|stanchions|standish|starch|starched|starches|starchild|starchy|starfish|starship|starships|stash|stashed|stashes|stashing|statesmanship|staubach|staunch|staunchest|staunchly|steamship|steamships|steeplechase|steichen|steinbach|stellenbosch|stench|stepchild|stepchildren|stereochemistry|sterling's|stewardship|stich|stilicho|sting's|stirling's|stirlingshire|stitch|stitched|stitcher|stitchers|stitches|stitching|stochastic|stoichiometric|stoichiometry|stomach|stomachache|stomachs|stopwatch|storch|strachan|strachey|streicher|stretch|stretchable|stretched|stretcher|stretchered|stretchers|stretches|stretching|stretchy|stritch|strong's|strychnine|studentship|studio's|stylesheet|stylish|stylishly|subarachnoid|subchapter|subhash|submachine|such|suche|suchet|suchitra|suchlike|sucht|sudarshan|sumbitch|sung's|sunshade|sunshine|sunshiny|supercharge|supercharged|supercharger|superchargers|supercharging|supercoach|superyacht|surcharge|surcharges|suresh|survivorship|sushant|sushi|sushil|sushma|swachh|swadeshi|swash|swashbuckler|swashbuckling|swatch|swatched|swatches|sweatshirt|sweatshirts|sweatshop|sweatshops|swedish|swish|swished|swisher|swishing|switch|switch's|switchable|switchback|switchbacks|switchblade|switchboard|switched|switcher|switcheroo|switchers|switches|switchfoot|switchgear|switching|switchover|swoosh|swordfish|swordsmanship|synch|synched|synching|synchro|synchronic|synchronicity|synchronisation|synchronise|synchronised|synchronization|synchronize|synchronized|synchronizer|synchronizing|synchronous|synchronously|synchrony|synchrotron|synecdoche|szechuan|t'challa|tach|tache|tachibana|tachometer|tachycardia|tachyon|tadashi|taichung|taisho|takahashi|takanashi|takashi|takeshi|talkshow|tamasha|tanahashi|tang's|tangshan|tanisha|tao's|taoiseach|tarantino's|tarnish|tarnished|tarnishes|tarnishing|taschen|tash|tasha|tasha's|tashi|tashkent|tashkent's|tashxis|tatchell|tattoo's|tch|tchaikovsky|tchaikovsky's|teach|teachable|teached|teacher|teacher's|teachers|teaches|teaching|teachings|teachout|tech|tech's|techcrunch|techie|techies|techn|technetium|technic|technica|technical|technicalities|technicality|technically|technicals|technician|technicians|technicolor|technicolour|technics|technik|technion|technique|techniques|technische|techno|technocracy|technocrat|technocratic|technocrats|technol|technological|technologically|technologie|technologies|technologist|technologists|technology|technology's|technorati|techradar|techs|techy|tehachapi|telemachus|tench|tenochtitlan|tenshi|tesco's|tesh|tetchy|tetrachloride|tetrarch|thacher|thatch|thatched|thatcher|thatcher's|thatcherism|thatcherite|theo's|thermochemical|thich|thing's|thrash|thrashed|thrasher|thrashers|thrashes|thrashing|thresh|thresher|threshers|threshing|threshold|thresholds|thrush|thrushes|thug's|tianshan|tich|ticklish|tillich|timeshare|timesheet|timesheets|timoshenko|tinashe|tisch|tisha|titchmarsh|tito's|tkachuk|to's|togashi|tokyo's|toledo's|toolchain|toothache|toothbrush|toothbrushes|topnotch|topsham|topshop|torch|torchbearer|torched|torches|torching|torchlight|torchwood|toro's|toronto's|tortoiseshell|toshi|toshiba|toshiko|toshio|toshiro|touch|touchable|touchback|touchdown|touchdowns|touche|touched|touches|touchid|touchin|touching|touchingly|touchline|touchpad|touchscreen|touchscreens|touchstone|touchstones|touchwiz|touchy|tovush|townshend|township|township's|townships|trach|trachea|tracheal|tracheostomy|tracheotomy|trachoma|trachtenberg|tradeshow|traineeship|traineeships|tranche|tranches|transhumanism|transhumanist|transshipment|trash|trashcan|trashed|trashes|trashing|trashy|treacherous|treacherously|treachery|trebuchet|trench|trenchant|trenchard|trenchcoat|trenches|trenching|treyarch|trichomes|trichy|trio's|triptych|trish|trisha|trochanter|trossachs|troubleshoot|troubleshooter|troubleshooting|truncheon|truncheons|trusteeship|tsh|tshabalala|tshirt|tshirts|tshwane|tsuchiya|tsukishima|tsushima|tsuyoshi|tuchel|tuchman|tulloch|turbocharged|turbocharger|turbochargers|turbocharging|turing's|turkish|tushar|twitch|twitched|twitchell|twitches|twitching|twitchy|two's|tycho|tymoshenko|uche|uchiha|ufo's|ulbricht|ullrich|ulrich|ultrashort|umesh|unabashed|unabashedly|unachievable|unapproachable|unashamed|unashamedly|unattached|unbleached|unblemished|unbranched|unchain|unchained|unchallenged|unchangeable|unchanged|unchanging|uncharacteristic|uncharacteristically|uncharged|uncharitable|uncharted|unchartered|uncheck|unchecked|unchristian|unclench|underachievement|underachiever|underachievers|underachieving|underbrush|undernourished|undersheriff|undershirt|undiminished|undistinguished|undosh|unesco's|unfashionable|unfinished|unflinching|unflinchingly|unfurnished|unimpeachable|unleash|unleashed|unleashes|unleashing|unmatchable|unmatched|unpatched|unpolished|unpublished|unpunished|unquenchable|unreachable|unscheduled|unselfish|unselfishly|unselfishness|unshackled|unshakable|unshakeable|unshaken|unshaven|unsheathed|unshielded|untarnished|untersuchungen|untouchability|untouchable|untouchables|untouched|unvarnished|unwashed|unwatchable|upanishad|upanishads|upchurch|upmanship|upshaw|upshot|upshur|urchin|urchins|urich|urlacher|ush|usha|ushakov|usher|usher's|ushered|ushering|ushers|ushi|ushuaia|ussher|utrecht|vachon|vaishali|vaishnava|valentino's|vanish|vanished|vanishes|vanishing|vanishingly|vanquish|vanquished|vanquishing|varnish|varnished|varnishes|vash|vashem|vashti|vch|vecchia|vecchio|veitch|venkatesh|vetch|vichy|video's|viewership|viking's|virchow|vishal|vishnu|vishwa|vishwanath|vishwas|vladimirovich|volcano's|volvo's|vouch|vouched|voucher|vouchers|vouches|vouching|vtech|vyacheslav|wabash|wabasha|wach|wachovia|wachowski|wachowskis|wachtel|wachter|walkinshaw|wallach|wallachia|walsh|walsh's|walshe|wambach|wang's|warshaw|warship|warships|warwickshire|wasatch|wash|washable|washbasin|washboard|washburn|washcloth|washcloths|washed|washer|washers|washerwoman|washes|washi|washing|washings|washington|washington's|washingtonian|washingtonians|washingtons|washita|washoe|washout|washroom|washrooms|washtenaw|washy|watashi|watch|watch's|watchable|watchdog|watchdogs|watched|watcher|watchers|watches|watchful|watchin|watching|watchlist|watchmaker|watchmakers|watchmaking|watchman|watchmen|watchos|watchtower|watchtowers|watchword|watershed|watersheds|watership|waukesha|waxahachie|wch|weathertech|webchat|webshop|wechat|wechsler|wehrmacht|welch|welch's|welsh|welshman|welshmen|welshpool|wenatchee|wench|wenches|westchester|whatcha|whatchu|wheatsheaf|wheelchair|wheelchairs|which|whichever|whiplash|whishaw|whitchurch|whitechapel|whitefish|whitewash|whitewashed|whitewashing|whitish|who'd|who'll|who're|who's|who've|whoosh|whooshing|wich|wichita|wickersham|wilshere|wilshire|wiltshire|winch|winched|winchell|winches|winchester|winchester's|winchesters|windchill|windrush|windshield|windshields|wing's|winnipeg's|winship|wireshark|wisbech|wish|wishart|wishaw|wishbone|wished|wisher|wishers|wishes|wishful|wishin|wishing|wishlist|wishy|wissenschaft|wissenschaften|witch|witch's|witchcraft|witcher|witchery|witches|witchhunt|witching|witchy|wojciech|wolbachia|wong's|woo's|woodchuck|woodchucks|woodshed|woodshop|woolrich|woolwich|woosh|worcestershire|workbench|workmanship|worksheet|worksheets|workshop|workshops|worship|worshiped|worshiper|worshipers|worshipful|worshiping|worshipped|worshipper|worshippers|worshipping|worships|wrench|wrenched|wrenches|wrenching|wrestling's|wretch|wretched|wretchedness|wretches|wristwatch|wristwatches|writing's|wsh|wunderlich|wushu|wycherley|wyoming's|wythenshawe|xchange|yacht|yachting|yachts|yachtsman|yachtsmen|yachty|yahoo's|yamaguchi|yamashiro|yamashita|yang's|yanukovich|yanukovych|yash|yasha|yashin|yeesh|yelchin|yelich|yellowish|yesh|yeshiva|yeshua|yiddish|yishun|yo's|yogesh|yorkshire|yorkshire's|yorkshireman|yoshi|yoshi's|yoshida|yoshihide|yoshihiro|yoshikawa|yoshiki|yoshiko|yoshimura|yoshino|yoshio|yoshioka|yoshitsune|yoshizawa|young's|yushchenko|zach|zach's|zachariah|zacharias|zachary|zbrush|zcash|zech|zechariah|zeitschrift|zero's|zhang's|zhongshan|zilch|zoo's|zucchini|zuckerberg's|zurich|zwischen".split("|"));
const UZ_APO = "'ʻ‘’`";
// inglizcha o'zak + o'zbekcha qo'shimcha («Worksheetdagi», «Teacherga», «Checkdan»): o'zak ingliz harflarida qoladi, faqat qo'shimcha o'zgaradi
const UZ_SUF = ["dagilar", "dagi", "lardan", "larning", "larni", "larga", "larda", "lari", "lar", "ning", "ni", "ga", "ka", "qa", "dan", "tan", "da", "ta", "imiz", "ingiz", "im", "ing", "si", "i", "dek", "day", "cha", "gacha", "mi", "ham", "chi", "lik", "li", "siz", "ga'"];
function uzStem(lw, d = 0){ if (UZ_GUARD.has(lw) || UZ_GUARD.has(lw.replace(/'?s$/, ""))) return lw.length; if (d >= 3) return 0;
  for (const x of UZ_SUF) if (lw.length - x.length >= 3 && lw.endsWith(x)) { const k = uzStem(lw.slice(0, -x.length), d + 1); if (k) return k; } return 0; }
function uzWord(w){ const lw = w.toLowerCase().replace(/[ʻ‘’`]/g, "'"); if (UZ_GUARD.has(lw) || UZ_GUARD.has(lw.replace(/'?s$/, ""))) return w;
  const k = /sh|ch/.test(lw) ? uzStem(lw) : 0; if (k && k < w.length) return w.slice(0, k) + uzWord0(w.slice(k)); if (k) return w;
  return uzWord0(w); }
function uzWord0(w){
  return w.replace(/([oO])['ʻ‘’`]/g, (m, a) => a === "o" ? "ö" : "Ö").replace(/([gG])['ʻ‘’`]/g, (m, a) => a === "g" ? "ğ" : "Ğ").replace(/SH/g, "Ş").replace(/Sh/g, "Ş").replace(/sh/g, "ş").replace(/CH/g, "Ç").replace(/Ch/g, "Ç").replace(/ch/g, "ç"); }
function uzNew(t){ if (typeof t !== "string" || !/sh|ch|[oOgG]['ʻ‘’`]/i.test(t)) return t; // HTML teglar, havolalar, buyruqlar va <code> ichi tegmaydi
  return t.split(/(<code>[\s\S]*?<\/code>|<[^>]+>|https?:\/\/\S+|\/[a-z_]+\b|@\w+|#\w+)/).map((p, i) => i % 2 ? p : p.replace(/[A-Za-zʻ‘’'`]+/g, uzWord)).join(""); }
const uzOld = t => typeof t === "string" ? t.replace(/ö/g, "o'").replace(/Ö/g, "O'").replace(/ğ/g, "g'").replace(/Ğ/g, "G'").replace(/ş/g, "sh").replace(/Ş/g, "Sh").replace(/ç/g, "ch").replace(/Ç/g, "Ch") : t; // kiruvchi xabar: yangi harflar → eski (tahlil uchun)
async function tg(env, method, body){
  if (body && !body._raw) { if (typeof body.text === "string") body.text = uzNew(body.text); if (typeof body.caption === "string") body.caption = uzNew(body.caption); if (Array.isArray(body.media)) body.media.forEach(m => { if (m && typeof m.caption === "string") m.caption = uzNew(m.caption); }); }
  if (body && body._raw) { const {_raw, ...b2} = body; body = b2; }
  if (!env.TG_TOKEN) return {ok:false, description:"TG_TOKEN yo'q"};
  try {
    let j; for (let a = 0; a < 3; a++) { const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${method}`, {method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify(body)});
      j = await r.json(); const ra = j && j.parameters && j.parameters.retry_after; if (j.ok || j.error_code !== 429 || !ra || ra > 8) break; await new Promise(z => setTimeout(z, ra * 1000 + 300)); } // Telegram "Too Many Requests" — kutib qayta urinadi
    if (!j.ok) console.log("TG", method, j.description); return j;
  } catch (e) { console.log("TG", method, e.message); return {ok:false, description:e.message}; }
}
async function tgForm(env, method, fd){
  try { const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${method}`, {method:"POST", body: fd}); const j = await r.json(); if (!j.ok) console.log("TG", method, j.description);
    const th = +fd.get("message_thread_id"); if (j.ok && th > 1 && /^send/.test(method)) { const m = [].concat(j.result).pop(); if (m && m.message_id) await rmMark(env, String(fd.get("chat_id")), th, m.message_id); } // video/rasm tushdi — eslatma pastga ko'chadi
    return j; }
  catch (e) { return {ok:false, description:e.message}; }
}
/* ---- 🌐 Til: o'quvchi saytda tanlagan til (uz/en/ru) — AI feedback va uning topic'idagi bot xabarlari shu tilda ---- */
const LANGS = {en: "English", ru: "Russian"};
const langOf = v => (v === "en" || v === "ru") ? v : "uz";
const langLine = l => !LANGS[l] ? `\nUZBEK SPELLING: write every Uzbek text in the NEW Uzbek Latin alphabet (2026 law): ö instead of o', ğ instead of g', ş instead of sh, ç instead of ch (e.g. "Söz", "boğ", "Şu", "Çiroyli"). English text stays unchanged.` : LANGS[l] ? `\nOUTPUT LANGUAGE: write EVERY field that these instructions describe as Uzbek (comments, explanations, tips, summaries, notes, topic_uz, explain, reply texts) in ${LANGS[l]} instead of Uzbek. English example sentences, the student's own words, transcripts and model answers stay in English.` : "";
const TR_SYS = `You translate a Telegram bot message from Uzbek into the target language for an English-learning student. Keep ALL HTML tags (<b>, <i>, <code>, <a href>…) exactly, keep emojis, numbers, names, links, commands and every English word/sentence/example/answer unchanged; translate only the Uzbek text, naturally and briefly. Answer ONLY with JSON {"text": "..."}.`;
async function trText(env, text, lang){ if (!LANGS[lang] || !text || !/[a-zʻ'’]/i.test(text)) return text;
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(lang + "|" + text)))].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
  const ck = "tr:" + h; try { const c = await env.KV.get(ck); if (c) return c; } catch (e) {}
  const sv = env.__aiTO; env.__aiTO = 12e3; try { const r = await gemini(env, TR_SYS, [{text: `Target language: ${LANGS[lang]}\n\nMESSAGE:\n${text}`}], {type: "OBJECT", properties: {text: {type: "STRING"}}, required: ["text"]}, 0.1, true);
    const t = r && typeof r.text === "string" && r.text.trim() ? r.text : text; if (t !== text) { try { await env.KV.put(ck, t, {expirationTtl: 30 * 86400}); } catch (e) {} } return t; }
  catch (e) { return text; } finally { env.__aiTO = sv; } }
const LANGS_ALL = {uz: "Uzbek (NEW 2026 Latin alphabet: ö, ğ, ş, ç instead of o', g', sh, ch)", en: "English", ru: "Russian"};
const TRL_SYS = `You translate short feedback texts for an English-learning platform into the target language. Translate ONLY the non-English explanatory text; keep English words, example sentences, quotes of the student's mistakes and corrections, numbers, emojis and HTML exactly. Return JSON {"items": [...]} with the same number of items in the same order.`;
async function trList(env, arr, lang){ if (!arr.length) return arr; const out = [];
  for (let i = 0; i < arr.length; i += 40) { const part = arr.slice(i, i + 40); let r = null;
    try { r = await gemini(env, TRL_SYS, [{text: `Target language: ${LANGS_ALL[lang] || lang}\n\nITEMS (JSON):\n${JSON.stringify(part)}`}], {type: "OBJECT", properties: {items: {type: "ARRAY", items: {type: "STRING"}}}, required: ["items"]}, 0.1, true); } catch (e) {}
    out.push(...part.map((x, j) => (r && Array.isArray(r.items) && typeof r.items[j] === "string" && r.items[j].trim()) ? r.items[j] : x)); }
  return out; }
function uzResult(r){ // o'zbekcha izohlar — yangi alifboda (AI eski harflarda yozib qo'ysa ham)
  const fx = (o, k) => { if (o && typeof o[k] === "string") o[k] = uzNew(o[k]); };
  for (const u of [...(r.tasks || []), ...(r.parts || [])]) { fx(u, "topic_check"); fx(u, "self_note"); (u.criteria || []).forEach(c => fx(c, "comment")); (u.errors || []).forEach(e => fx(e, "explain")); (u.points || []).forEach(p => fx(p, "note")); if (Array.isArray(u.max_tips)) u.max_tips = u.max_tips.map(uzNew); }
  fx(r, "summary_uz"); fx(r, "topic_uz"); (r.pron || []).forEach(p => fx(p, "tip")); return r; }
async function trResult(env, r, lang){ // natijadagi izohlar — o'qituvchi tanlagan tilda (keshlanadi)
  const from = langOf(r.lang); if (from === lang) return r; const ck = `tres:${r.key || r.at}:${lang}`; try { const c = await env.KV.get(ck); if (c) return JSON.parse(c); } catch (e) {}
  const refs = []; const add = (o, k) => { if (o && typeof o[k] === "string" && o[k].trim()) refs.push([o, k]); };
  for (const u of [...(r.tasks || []), ...(r.parts || [])]) { add(u, "topic_check"); add(u, "self_note"); (u.criteria || []).forEach(c => add(c, "comment")); (u.errors || []).forEach(e => add(e, "explain")); (u.points || []).forEach(p => { add(p, "note"); }); if (Array.isArray(u.max_tips)) u.max_tips.forEach((t, i, a) => refs.push([a, i])); }
  add(r, "summary_uz"); add(r, "topic_uz"); (r.pron || []).forEach(p => add(p, "tip"));
  const tr = await trList(env, refs.map(([o, k]) => o[k]), lang); refs.forEach(([o, k], i) => { o[k] = lang === "uz" ? uzNew(tr[i]) : tr[i]; }); r.lang_view = lang;
  try { await env.KV.put(ck, JSON.stringify(r), {expirationTtl: 30 * 86400}); } catch (e) {} return r; }
async function topicLang(env, chat, thread){ if (!(thread > 1) || !/^-/.test(String(chat))) return "uz"; try { const s = (await getStudents(env)).find(x => x.gid === String(chat) && x.thread === +thread); return langOf(s && s.lang); } catch (e) { return "uz"; } }
const say = async (env, chat, text, extra = {}) => { if (extra && extra.message_thread_id > 1 && !extra._noTr) { const l = await topicLang(env, chat, extra.message_thread_id); if (l !== "uz") text = await trText(env, String(text), l); } if (extra && "_noTr" in extra) { const {_noTr, ...e2} = extra; extra = e2; } const r = await tg(env, "sendMessage", {chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra});
  if (r && !r.ok && /parse entities|can't parse/i.test(r.description || "")) return tg(env, "sendMessage", {chat_id: chat, text: String(text).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"), disable_web_page_preview: true, ...extra}); // HTML xato bo'lsa — oddiy matn
  return r; };
async function toTopicLong(env, gid, thread, text, extra){ // 4000 belgidan uzun xabar — qatorlar bo'yicha bo'lib (hech narsa kesilmaydi)
  const out = []; let cur = ""; for (const ln of String(text).split("\n")) { if ((cur + "\n" + ln).length > 3900 && cur) { out.push(cur); cur = ln; } else cur = cur ? cur + "\n" + ln : ln; } if (cur) out.push(cur);
  let r = null; for (let i = 0; i < out.length; i++) r = await toTopic(env, gid, thread, out[i].slice(0, 4000), i === out.length - 1 ? (extra || {}) : {}); return r; }
const toTopic = async (env, gid, thread, text, extra = {}) => { const {_rm, ...ex} = extra; const r = await say(env, gid, text, thread && thread > 1 ? {message_thread_id: thread, ...ex} : ex);
  if (!_rm && thread > 1 && r && r.ok && r.result) await rmMark(env, gid, thread, r.result.message_id); return r; }; // eslatmadan keyin topic'ga yozildi — eslatma pastga ko'chiriladi
const owner = (env, text, extra) => say(env, env.OWNER_ID, text, extra);
const kb = rows => ({reply_markup: {inline_keyboard: rows}});
async function secretOf(env){ const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("aok-radar:" + env.TG_TOKEN)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2,"0")).join("").slice(0, 48); }

/* ---------------- AI gaplar (maqtov, eslatma, tanbeh) ---------------- */
const RADAR_SYS = `You are "Support Teacher", the Telegram assistant of an English teacher at AOK English (CEFR Multilevel exam preparation, Uzbekistan).
Write ONE short message in UZBEK (Latin script) to the student, addressed by first name: 1–3 sentences, max 300 characters, 1–3 fitting emoji.
Every message must be worded differently (never a template).
Tone by type: "praise" = warm, specific (mention what exactly was good); "encourage" = friendly, points to one thing to improve;
"scold" = respectful, never rude or humiliating, firm, gives one concrete next step; "remind" = urgent but kind, says what is still missing and how much time is left;
"late" = respectful disappointment that the deadline passed + it can still be submitted before the next lesson; "late_remind" = the deadline has already passed, but the student can still submit before the lesson starts — say what is missing and how many hours are left, kind and motivating, not angry; "late_ok" = thanks for submitting even though late, next time on time.
Use ONLY the facts given. No markdown. Answer ONLY with JSON {"text": "..."}.`;
const FB_SYS = `You are "Support Teacher", assistant of an English teacher (CEFR Multilevel prep, Uzbekistan). After the lesson, write ONE end-of-lesson feedback message in UZBEK (Latin script) to the student, addressed by first name.
It must cover ALL graded parts from Facts, but stay short and lively: 2–4 sentences, max 420 characters, 2–3 fitting emoji. No bullet lists, no headings, no "Hurmatli".
Structure: 1) quick overall verdict for today; 2) name the strongest part(s) specifically; 3) name the weakest part(s) with ONE concrete, doable tip for next lesson (e.g. how many words to repeat, what to re-record). If a part was improved after a redo, praise the effort. If Facts include "Uyga vazifa", also say in one short clause whether the homework was done on time, late or not done (a list of it is shown under your text, so do not list items).
Tone by Type: praise = warm and proud; encourage = friendly, motivating; scold = honest and firm but caring, never insulting. Every message must be worded differently — avoid clichés and templates; vary openings. Use the grade names as given (A'lo, yaxshi, chala…). Output JSON {"text": "..."}.`;
const FALLBACK = {
  praise: ["🔥 {n}, zo'r natija! Shu tempda davom eting 💪", "🏆 {n}, bugun a'lo ishladingiz! Ustozingiz faxrlanadi 🌟", "👏 {n}, juda yaxshi! Keyingi darsda ham shunday 🚀"],
  encourage: ["🙂 {n}, yomon emas! Biroz ko'proq mashq qilsangiz, natija ancha o'sadi 💪", "📈 {n}, yaxshi harakat. Kamchiliklarni takrorlab oling, keyingi safar a'lo bo'ladi!"],
  scold: ["⚠️ {n}, bugun natija past bo'ldi. Uyda qaytadan takrorlab oling — sizdan ko'proq kutamiz 💪", "📉 {n}, bugungi natija past. Bugun 20 daqiqa ajratib qayta tayyorlaning!"],
  remind: ["⏰ {n}, vazifa hali kutib turibdi: {x}. Muddatgacha {t} qoldi!", "📡 {n}, {x} hali topshirilmagan. {t} qoldi — hozir boshlang 💪"],
  late: ["⌛ {n}, muddat o'tdi: {x} topshirilmagan. Bugun topshirsangiz baribir hisobga olinadi 🙏", "📡 {n}, vazifa muddatida kelmadi ({x}). Iltimos, bugunoq topshiring."],
  late_remind: ["⌛ {n}, muddat o'tdi, lekin hali kech emas: {x}. Darsgacha topshirsangiz hisobga olinadi 💪"],
  late_ok: ["✅ {n}, kech bo'lsa ham topshirdingiz — rahmat! Keyingi safar muddatida kutamiz 🙂"]
};
const TPL = {
  remind: ["⏰ {n}, eslatma!", "🔎 {n}, vazifangizni kutyapmiz!", "⏳ {n}, vaqt ketyapti!", "🔔 {n}, bir eslatib qo'yay 🙂", "📋 {n}, vazifa sizni kutyapti!", "💪 {n}, oz qoldi — tugatib qo'ying!", "🎯 {n}, maqsadga yaqin qoldik!", "📭 {n}, vazifa hali kelmadi!"],
  late: ["⌛ {n}, muddat o'tib ketdi.", "📭 {n}, vazifa muddatida kelmadi.", "😕 {n}, vazifa vaqtida kelmadi.", "⚠️ {n}, muddat tugadi."],
  late_remind: ["⌛ {n}, muddat o'tdi, lekin hali kech emas — darsgacha topshiring!", "🙂 {n}, hali imkoniyat bor — darsgacha yuboring!", "⏳ {n}, kechikkan bo'lsa ham topshiring, hisobga olinadi!"],
  late_ok: ["✅ {n}, kech bo'lsa ham topshirdingiz — rahmat! Keyingi safar muddatida kutamiz 🙂", "👍 {n}, yetib keldi! Keyingi safar biroz erta yuboring 🙂", "📬 {n}, vazifa qabul qilindi ✅ Keyingisini muddatida kutamiz!"],
  praise: ["🔥 {n}, zo'r!", "🏆 {n}, a'lo!", "👏 {n}, barakalla!", "🚀 {n}, ajoyib ish!", "💯 {n}, kuchli natija! 💪", "🌟 {n}, juda yaxshi!", "✅ {n}, hammasi joyida!"]
};
const cap1 = t => String(t || "").replace(/^\s*\S/, c => c.toUpperCase());
async function radarText(env, type, name, facts, ai, g){
  if (!ai && TPL[type]) { const a = TPL[type]; return a[Math.floor(Math.random() * a.length)].replace("{n}", first(name)) + (facts ? "\n📋 " + cap1(facts) : ""); } // AI ishlatilmaydi — limitni tejash
  try {
    const r = await gemini(env, kSys(RADAR_SYS, g), [{text: `Type: ${type}\nStudent: ${first(name)}\nFacts: ${facts}`}], {type:"OBJECT",properties:{text:STR},required:["text"]}, 1.0, true);
    if (r.text && r.text.length > 10) return r.text.slice(0, 600);
  } catch (e) {}
  const a = FALLBACK[type] || FALLBACK.encourage; return a[Math.floor(Math.random() * a.length)].replace("{n}", first(name)).replace("{x}", facts).replace("{t}", "");
}




/* ---------------- Shadowing navbati: har bir audio albatta tekshiriladi ---------------- */
async function shadowJob(env, g, hp, s, msg){ // yozuvlarni tejash: avval darhol tekshiramiz, navbatga faqat kerak bo'lsa
  const jk = `shj:${g.id}:${msg.message_id}`, lk = "shl:" + s.id;
  const mk = () => ({st: "run", t: Date.now(), c: Date.now(), gid: g.id, sid: s.id, n: 1, msg: {message_id: msg.message_id, message_thread_id: msg.message_thread_id, voice: msg.voice, audio: msg.audio, document: msg.document, caption: msg.caption, forward_origin: msg.forward_origin, forward_from_chat: msg.forward_from_chat, forward_from: msg.forward_from, from: msg.from, date: msg.date}});
  const enq = async job => { await PUT(env, jk, job, {expirationTtl: 3 * 86400}); SHJ_C = null; const q = await J(env, "shq", []); if (!q.includes(jk)) { q.push(jk); await PUT(env, "shq", q.slice(-250)); } };
  if (L(Date.now()).getUTCHours() >= 5) { // kunduzi: faqat qabul qilamiz — kechasi (00:00–05:00) tekshirib, shu xabar o'rniga feedback yoziladi
    if (await J(env, jk, null)) return;
    const fu = (msg.voice || msg.audio || msg.document || {}).file_unique_id; // shu audio oldin yuborilganmi (navbatda yoki tekshirilgan)
    if (fu) { for (const k of await J(env, "shq", [])) { if (!k.startsWith("shj:" + g.id + ":")) continue; const j = await J(env, k, null); const m = j && j.msg && (j.msg.voice || j.msg.audio || j.msg.document); if (j && j.sid === s.id && m && m.file_unique_id === fu) return; }
      const it0 = hp.items.find(i => i.type === "shadowing"); const sub0 = it0 && await J(env, hsubKey(hp, s.id), null); if (sub0 && sub0.it[it0.id] && (sub0.it[it0.id].list || []).some(e => e.fu === fu)) return; }
    const r = await toTopic(env, g.id, msg.message_thread_id || s.thread, "✅ Qabul qildim! Kechasi tekshirib, shu xabar o'rniga feedback yozaman.", {reply_to_message_id: msg.message_id, allow_sending_without_reply: true, _rm: 1});
    const job = mk(); job.st = "night"; job.t = 0; job.am = r && r.ok ? r.result.message_id : null; job.msg.date = msg.date; return enq(job); }
  const lock = await J(env, lk, null);
  if (lock && lock.k !== jk && Date.now() - lock.t < 90e3 && !env.__kvfull) return enq(mk()); // shu o'quvchining boshqa audiosi tekshirilmoqda — navbat
  await PUT(env, lk, {k: jk, t: Date.now()}, {expirationTtl: 120});
  try { await checkShadowing(env, g, hp, s, msg); }
  catch (e) { if (!e.busy || env.__kvfull) throw e; const job = mk(); job.msg._notified = true; await enq(job); }
}
async function runShadow(env, jk, job, g, hp, s){
  const lk = "shl:" + job.sid; const lock = await J(env, lk, null);
  if (lock && lock.k !== jk && Date.now() - lock.t < 90e3) return; // shu o'quvchining boshqa audiosi tekshirilmoqda — navbat (cron 1 daqiqada oladi)
  await PUT(env, lk, {k: jk, t: Date.now()}, {expirationTtl: 300}); if (env.__kvfull) return; // yozib bo'lmaydi — tekshirsak takror javob bo'ladi
  try { if (job.am) job.msg._am = job.am; await checkShadowing(env, g, hp, s, job.msg); job.st = "done"; await PUT(env, jk, job, {expirationTtl: 3 * 86400});
    await PUT(env, "shq", (await J(env, "shq", [])).filter(x => x !== jk)); }
  catch (e) { if (!e.busy) throw e; job.st = job.am ? "night" : "run"; job.t = Date.now(); job.msg._notified = true; await PUT(env, jk, job, {expirationTtl: 3 * 86400}); }
}
async function hpRefs(env, gid, hp){ // Homework audiolari: hp.refs + har bir audio alohida kalitda (parallel tashlanganda yo'qolmasin)
  const out0 = [...(hp.refs || [])]; try { const L = await env.KV.list({prefix: `hpr:${gid}:${hp.id}:`});
    for (const k of L.keys) { const r = await J(env, k.name, null); if (r && !out0.some(x => x.fu && x.fu === r.fu)) out0.push({...r, name: r.name || `Audio ${out0.length + 1}`}); } } catch (_) {}
  return out0.slice(0, 6); }
async function shRegrade(env){ // bir martalik: asl audiosi botda bo'lmagan mashqlar uchun 0% qo'yilganlarni qayta tekshirish (har daqiqada 1 tadan, qulf bilan)
  const st = await J(env, "mig:shrg2", null); if (st && st.done) return; if (await env.KV.get("shrg:lk")) return;
  await env.KV.put("shrg:lk", "1", {expirationTtl: 120}); const S = st || {seen: []};
  try { const gs = await getGroups(env), studs = await getStudents(env); let cur;
    do { const L = await env.KV.list({prefix: "shj:", cursor: cur}); cur = L.list_complete ? null : L.cursor;
      for (const kk of L.keys) { if (S.seen.includes(kk.name)) continue;
        S.seen.push(kk.name); const job = await J(env, kk.name, null); if (!job || job.st !== "done" || !job.msg) continue;
        const g = gs.find(x => x.id === job.gid), s = studs.find(x => x.id === job.sid); const hp = g && await J(env, "hp:" + g.id, null); if (!hp || !s) continue;
        const it = hp.items.find(i => i.type === "shadowing"); if (!it || (hp.refs || []).length >= (it.count || 1)) continue;
        const media = job.msg.voice || job.msg.audio || job.msg.document; if (!media) continue;
        const k = hsubKey(hp, s.id); const sub = await J(env, k, null); const x = sub && sub.it[it.id]; if (!x) continue;
        const e = (x.list || []).find(z => z.fu === media.file_unique_id); if (e && e.cov > 0) continue;
        if (e) { x.list = x.list.filter(z => z !== e); await PUT(env, k, sub, {expirationTtl: 30 * 86400}); }
        await PUT(env, "mig:shrg2", S, {expirationTtl: 7 * 86400}); // avval belgilab qo'yamiz — ikki marta tekshirilmaydi
        if (job.am) job.msg._am = job.am; job.msg._notified = true; job.msg._rg = 1;
        try { await checkShadowing(env, g, hp, s, job.msg, studs); } catch (err) { console.log("shrg", err.message); }
        return; } }
    while (cur);
    // yakuniy qayta sanash: har audio o'z kaliti bilan
    for (const g of gs) { const hp = await J(env, "hp:" + g.id, null); const it = hp && hp.items.find(i => i.type === "shadowing"); if (!it) continue;
      for (const s of studs.filter(x => x.gid === g.id)) { const k = hsubKey(hp, s.id); const sub = await J(env, k, null); const x = sub && sub.it[it.id]; if (!x) continue;
        const best = {}; for (const e of x.list || []) if (e.fu && (!best[e.fu] || e.cov > best[e.fu].cov)) best[e.fu] = e; x.list = (x.list || []).filter(e => !e.fu || best[e.fu] === e);
        for (const e of x.list) if (String(e.ref).startsWith("#") && e.fu) e.ref = "#" + e.fu;
        const refs = [...new Set(x.list.filter(e => e.cov >= 40).map(e => e.ref))]; const before = x.n || 0;
        x.refs = refs; x.n = refs.length; if (x.n >= it.count && !x.doneAt) { const ds = x.list.filter(e => e.cov >= 40).map(e => e.at).sort((a, b) => a - b); x.doneAt = ds[Math.min(it.count, ds.length) - 1] || Date.now(); }
        await PUT(env, k, sub, {expirationTtl: 30 * 86400}); } }
    S.done = 1; await PUT(env, "mig:shrg2", S, {expirationTtl: 7 * 86400});
  } finally { await env.KV.delete("shrg:lk"); }
}
async function shadowQueue(env){ if (env.__kvfull) return; // har daqiqa: tugallanmagan yoki navbatda qolgan audiolar
  if (!(await env.KV.get("mig:sh2"))) { await env.KV.put("mig:sh2", "1", {expirationTtl: 30 * 86400}); // kecha "AI band" bilan yopilgan audiolarni qayta navbatga qo'yish
    const studs0 = await getStudents(env); const gs0 = await getGroups(env); const q0 = await J(env, "shq", []); let cur;
    do { const L = await env.KV.list({prefix: "shj:", cursor: cur}); cur = L.list_complete ? null : L.cursor;
      for (const k of L.keys) { const job = await J(env, k.name, null); if (!job || job.st !== "done" || Date.now() - job.t > 2 * 864e5) continue;
        const g = gs0.find(x => x.id === job.gid), s = studs0.find(x => x.id === job.sid); const hp = g && await J(env, "hp:" + g.id, null); if (!hp || !s) continue;
        const it = hp.items.find(i => i.type === "shadowing"); const sub = it && await J(env, hsubKey(hp, s.id), null); const x = sub && sub.it[it.id];
        const checked = x && (x.list || []).some(e => Math.abs((e.at || 0) - job.t) < 150e3);
        if (!checked) { job.st = "run"; job.t = 0; job.n = 1; job.msg._notified = true; await PUT(env, k.name, job, {expirationTtl: 3 * 86400}); if (!q0.includes(k.name)) q0.push(k.name); } } }
    while (cur);
    await PUT(env, "shq", q0.slice(-80)); }
  if (!(await env.KV.get("mig:sh1"))) { await env.KV.put("mig:sh1", "1", {expirationTtl: 30 * 86400}); // eski qoida (fondagi asl audio) bilan rad etilganlarni qayta hisoblash
    const st0 = await getStudents(env);
    for (const g of await getGroups(env)) { const hp = await J(env, "hp:" + g.id, null); if (!hp || hp.st === "done") continue; const it = hp.items.find(i => i.type === "shadowing"); if (!it) continue;
      for (const s of st0.filter(x => x.gid === g.id)) { const k = hsubKey(hp, s.id); const sub = await J(env, k, null); const x = sub && sub.it[it.id]; if (!x) continue; let ch = false;
        for (const e of x.list || []) if (e.cov >= 40 && !x.refs.includes(e.ref)) { x.refs.push(e.ref); ch = true; }
        if (ch) { x.n = x.refs.length; if (x.n >= it.count && !x.doneAt) x.doneAt = Date.now(); await PUT(env, k, sub, {expirationTtl: 30 * 86400});
          if (s.thread) await toTopic(env, g.id, s.thread, `📡 ${H(first(s.name))}, shadowing'ingiz qayta tekshirildi va hisobga olindi ✅\n📋 Shadowing: <b>${x.n}/${it.count}</b>${x.n >= it.count ? " — bajarildi! 🎉" : ""}`); } } } }
  if (L(Date.now()).getUTCHours() < 10 && L(Date.now()).getUTCMinutes() % 10 === 0) { // (10 daqiqada bir) bir vaqtda forward qilingan audiolar shq ro'yxatidan tushib qolsa — shj: prefiksidan qayta tiklash (hech biri tekshirilmay qolmaydi)
    const q0 = await J(env, "shq", []); const qs = new Set(q0); let added = 0; const hpc = {};
    for (const j of await shjList(env, "shj:")) { if (qs.has(j.name)) continue;
        if (j.st === "done" || j.n > 60 || Date.now() - (j.c || 0) > (j.am ? 50 : 20) * 3600e3) continue; // asosiy navbat tashlab yuboradiganlarini qaytarmaymiz (aks holda har daqiqa 2 ta bekor yozuv)
        const hck = j.g + ":" + j.s; if (hpc[hck] === undefined) hpc[hck] = await hpFor(env, j.g, j.s); const hpj = hpc[hck]; // faqat JORIY vazifaga tegishli audio (eski vazifa audiolari yangi vazifaga qo'shilmasin)
        if (hpj && j.d && j.d * 1000 < hpj.at - 6 * 3600e3) continue;
        q0.push(j.name); qs.add(j.name); added++; }
    if (added) await PUT(env, "shq", q0.slice(-250)); }
  const q = await J(env, "shq", []); if (!q.length) return; const gs = await getGroups(env); const studs = await getStudents(env); let done = 0;
  for (const jk of q) { const job = await J(env, jk, null);
    if (!job || job.st === "done" || job.n > 60 || Date.now() - (job.c || 0) > (job.am !== undefined ? 50 : 20) * 3600e3) { await PUT(env, "shq", (await J(env, "shq", [])).filter(x => x !== jk)); continue; }
    if (job.st === "night" && L(Date.now()).getUTCHours() >= 8) continue; // kunduzi qabul qilinganlar — faqat kechasi (00:00–08:00)
    if (Date.now() - job.t < (job.n <= 3 ? 45e3 : job.n <= 10 ? 5 * 60e3 : 20 * 60e3)) continue;
    if (job.st !== "night" && job.am === undefined && isQuiet(Date.now()) && (job.t === 0 || Date.now() - (job.c || job.t) > 30 * 60e3)) continue; // tungi 00–06: eski audiolar ertalab tekshiriladi (o'quvchini uyg'otmaslik) // AI band bo'lsa — tobora siyrakroq qayta urinish
    const g = gs.find(x => x.id === job.gid), s = studs.find(x => x.id === job.sid), hp = g && s && await hpFor(env, g, s.id);
    if (!g || !s || !hp) { await PUT(env, "shq", (await J(env, "shq", [])).filter(x => x !== jk)); continue; }
    job.n++; job.t = Date.now(); await PUT(env, jk, job, {expirationTtl: 3 * 86400});
    try { await runShadow(env, jk, job, g, hp, s); } catch (e) { console.log("shq", e.message); }
    if (++done >= 5) break; }
}

/* ================= VAZIFANI BOT ORQALI KIRITISH: worksheet → baza → vazifa ================= */
const IMP_SYS = `You extract CEFR Multilevel exam homework questions from an English teacher's worksheet. Input may be plain text, photos, a PDF, or the text of a Word file followed by its embedded pictures labelled "IMAGE 1", "IMAGE 2"…
Return JSON {"title": short homework title (the topic, e.g. "Celebrations & Holidays"), "items": [...]}. Item kinds:
- Speaking Part 1.1: {"kind":"speaking","part":"1.1","topic":"…","q":["ONE question"]} — make ONE item PER Part 1.1 question.
- Speaking Part 1.2: {"kind":"speaking","part":"1.2","topic":"…","q":[its 3 questions],"img":[indexes of its 2 pictures]}.
- Speaking Part 2: {"kind":"speaking","part":"2","topic":"…","q":[its questions],"img":[index of its picture]}.
- Speaking Part 3: {"kind":"speaking","part":"3","topic":"…","q":["the statement/topic"],"for":[up to 3 points],"against":[up to 3 points]}.
- Writing Task 1: {"kind":"writing","part":"T1","topic":"…","sender":"e.g. The City Council sent you an email.","email":"full email text","t11":"Task 1.1 instruction","t12":"Task 1.2 instruction"} (t11 / t12 may be "" if missing).
- Writing Task 2: {"kind":"writing","part":"T2","topic":"…","essay":"full essay question"}.
Worksheets often contain a long article, vocabulary tables, sample answers and tips — skip those, but ALWAYS return every exam question you find: e.g. a "SPEAKING PART 3" section with a statement and a FOR/AGAINST table is one Part 3 item (the table cells alternate FOR, AGAINST row by row). Never return an empty list if any question exists.
Copy question texts exactly (fix only obvious OCR typos, remove numbering like "1."). Ignore articles, vocabulary tables, answer keys, structures/frames, grammar exercises and reading texts.
"img" uses the IMAGE numbers (1-based) or photo numbers; in Word text a marker "[PICTURE n]" is IMAGE n placed at that spot (use the label just before it, e.g. "Part 1.2 — 1-rasm"); [] if unknown. topic = short English topic. Answer ONLY with JSON.`;
const IMP_SCHEMA = {type:"OBJECT",properties:{title:STR,items:{type:"ARRAY",items:{type:"OBJECT",properties:{kind:STR,part:STR,topic:STR,q:{type:"ARRAY",items:STR},img:{type:"ARRAY",items:{type:"INTEGER"}},for:{type:"ARRAY",items:STR},against:{type:"ARRAY",items:STR},sender:STR,email:STR,t11:STR,t12:STR,essay:STR},required:["kind","part"]}}},required:["title","items"]};
// Ustoz so'rovi (wizard): o'chirish o'rniga "yopildi" belgisi — kalit doim mavjud, KV keshi eskirgan "yo'q" javobini bermaydi
const wizGet = async (env, u) => { const w = await J(env, wizK(u), null); return w && !w._del ? w : null; };
const wizDel = (env, u) => PUT(env, wizK(u), {_del: 1}, {expirationTtl: 7 * 86400});
const impK = uid => "imp:" + uid, impD = id => "impd:" + id;
async function tgFileBytes(env, file_id, max = 18e6){
  const f = await tg(env, "getFile", {file_id}); if (!f.ok || !f.result.file_path || (f.result.file_size || 0) > max) return null;
  const r = await fetch(`https://api.telegram.org/file/bot${env.TG_TOKEN}/${f.result.file_path}`); return r.ok ? {u8: new Uint8Array(await r.arrayBuffer()), path: f.result.file_path} : null;
}
const b64of = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function unzip(u8){ // .docx (zip) — kerakli fayllarni ochish
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22; while (e > 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e <= 0) return {}; const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) { if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!/^word\/(document\.xml|media\/|_rels\/document\.xml\.rels)/.test(name)) continue;
    const ln = dv.getUint16(off + 26, true), lx = dv.getUint16(off + 28, true); const data = u8.subarray(off + 30 + ln + lx, off + 30 + ln + lx + csize);
    if (method === 0) out[name] = data; else if (method === 8) out[name] = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  }
  return out;
}
function docxText(xml, pic){
  return xml.replace(/<w:tab\/>/g, "\t").replace(/<\/w:p>/g, "\n").replace(/<w:br[^>]*\/>/g, "\n").replace(/<w:drawing>[\s\S]*?<\/w:drawing>/g, d => pic ? pic(d) : " [PICTURE] ").replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\n{3,}/g, "\n\n").trim();
}
async function impAdd(env, r, msg){
  const me = r.uid; const ptr = await J(env, impK(me), null); // ko'rsatkich → joriy qoralama (har qoralama alohida YANGI kalitda: KV keshi eski "yo'q" javobini bermasin)
  let d = ptr && ptr.id && Date.now() - (ptr.mt || 0) < 30 * 60e3 ? await J(env, impD(ptr.id), null) : null; if (!d || d._del || d.items) d = {id: uid(), parts: [], at: Date.now()};
  if (msg.document) d.parts.push({t: "doc", id: msg.document.file_id, name: msg.document.file_name || "fayl", mime: msg.document.mime_type || ""});
  else if (msg.photo) d.parts.push({t: "photo", id: msg.photo[msg.photo.length - 1].file_id});
  else d.parts.push({t: "text", text: clean(msg.text, 8000)});
  if (msg.caption) d.parts.push({t: "text", text: clean(msg.caption, 2000)});
  d.parts = d.parts.slice(0, 20);
  const t = `📥 <b>Vazifa uchun qabul qilindi:</b> ${d.parts.filter(p => p.t !== "text").length} ta fayl/rasm${d.parts.some(p => p.t === "text") ? " + matn" : ""}.\nHammasini tashlab bo'lgach bosing 👇`;
  const k = kb([[{text: "▶️ Savollarni ajratish", callback_data: "imp:go:" + d.id}], [{text: "🗑 Bekor qilish", callback_data: "imp:del:" + d.id}]]);
  if (d.mid && Date.now() - (d.mt || 0) < 60e3) await tg(env, "editMessageText", {chat_id: me, message_id: d.mid, text: t, parse_mode: "HTML", ...k});
  else { const x = await pm(env, me, t, k); if (x.ok) d.mid = x.result.message_id; }
  d.mt = Date.now(); await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400}); await PUT(env, impK(me), {id: d.id, mt: d.mt}, {expirationTtl: 2 * 86400});
  if (env.__kvfull && d.mid) await tg(env, "editMessageText", {chat_id: me, message_id: d.mid, parse_mode: "HTML", text: "⏳ Bugun botning kunlik xotira limiti tugadi — vazifani saqlab bo'lmaydi.\nFaylni <b>ertalab 05:00 dan keyin</b> qayta yuboring."});
}
function impHeur(text){ // zaxira tahlil (AI bo'sh qaytarsa yoki kamroq topsa): lesson pack formati
  const L = String(text || "").split("\n").map(x => x.trim()).filter(Boolean), out = [];
  const cq = x => x.replace(/^\d+[.)]\s*/, "").replace(/\s*\((Struktura|Part)[^)]*\)\s*$/i, "").trim();
  const pic = {}; for (let i = 1; i < L.length; i++) { const m = L[i].match(/^\[PICTURE (\d+)\]$/); if (m) { const lb = L[i - 1]; const k = /1\.2/.test(lb) ? "1.2" : /part\s*2\b/i.test(lb) ? "2" : null; if (k) (pic[k] = pic[k] || []).push(+m[1]); } }
  const qsAfter = i => { const q = []; for (let k = i + 1; k < L.length && q.length < 6; k++) { if (/^(part\s*(1\.1|1\.2|2|3)|task\s*[12]|💡|writing|speaking)/i.test(L[k])) break; if (/\?\s*(\([^)]*\))?$/.test(L[k]) || /^\d+[.)]\s/.test(L[k])) q.push(cq(L[k])); } return q.filter(x => x.length > 8); };
  for (let i = 0; i < L.length; i++) { const x = L[i];
    if (/^part\s*1\.1$/i.test(x)) { for (const q of qsAfter(i)) out.push({kind: "speaking", part: "1.1", topic: "", q: [q]}); continue; }
    if (/^part\s*1\.2$/i.test(x)) { const q = qsAfter(i); if (q.length) out.push({kind: "speaking", part: "1.2", topic: "", q: q.slice(0, 3), img: (pic["1.2"] || []).slice(0, 2)}); continue; }
    if (/^part\s*2$/i.test(x) && !/^\[PICTURE/.test(L[i + 1] || "")) { const q = qsAfter(i); if (q.length) out.push({kind: "speaking", part: "2", topic: "", q: q.slice(0, 3), img: (pic["2"] || []).slice(0, 1)}); continue; }
    // Part 3: "A. Statement" + "FOR: a · b · c" + "AGAINST: ..."
    if (/^FOR\s*:/i.test(L[i + 1] || "") && /^AGAINST\s*:/i.test(L[i + 2] || "")) { const sp = z => z.replace(/^(FOR|AGAINST)\s*:\s*/i, "").split(/\s*[·•;]\s*/).filter(Boolean).slice(0, 3);
      out.push({kind: "speaking", part: "3", topic: "", q: [x.replace(/^([A-Z]|\d+)[.)]\s*/, "")], for: sp(L[i + 1]), against: sp(L[i + 2])}); i += 2; continue; }
    // Part 3: jadval (✅ FOR / ❌ AGAINST, kataklar navbatma-navbat)
    if (/speaking\s*part\s*3\b/i.test(x)) { let j = i + 1; while (j < L.length && /qadam|daqiqa|minute|instruction/i.test(L[j])) j++; const st = L[j];
      const fi = L.findIndex((y, k) => k > j && k < j + 4 && /^(✅\s*)?FOR\b/i.test(y)), ai = L.findIndex((y, k) => k > j && k < j + 4 && /^(❌\s*)?AGAINST\b/i.test(y)); const b = [];
      if (st && fi > 0 && ai > 0) for (let k = Math.max(fi, ai) + 1; k < L.length && /^[•\-–·]/.test(L[k]); k++) b.push(L[k].replace(/^[•\-–·]\s*/, ""));
      if (b.length) { const f = [], a = []; b.forEach((y, k) => (k % 2 ? a : f).push(y)); out.push({kind: "speaking", part: "3", topic: "", q: [st], for: f.slice(0, 3), against: a.slice(0, 3)}); i = j; } continue; }
    // Writing Task 1: "... sent you an email." + xat + Task 1.1 / 1.2
    if (/sent you an? (e-?mail|letter)\.?$/i.test(x)) { const em = []; let k = i + 1; for (; k < L.length && !/^task\s*1\.1/i.test(L[k]); k++) em.push(L[k]);
      const t11 = (L.find((y, q) => q > i && /^task\s*1\.1/i.test(y)) || "").replace(/^task\s*1\.1[:.\s]*/i, ""), t12 = (L.find((y, q) => q > i && /^task\s*1\.2/i.test(y)) || "").replace(/^task\s*1\.2[:.\s]*/i, "");
      if (em.length) out.push({kind: "writing", part: "T1", topic: "", sender: x, email: em.join("\n").slice(0, 3000), t11, t12}); continue; }
    if (/^task\s*2\b[:.\s]*/i.test(x) && x.length > 25) out.push({kind: "writing", part: "T2", topic: "", essay: x.replace(/^task\s*2\b[:.\s]*/i, "")});
  }
  return out;
}
async function impParse(env, d){
  const parts = [], imgs = []; let ph = 0, allText = "";
  const addImg = (mime, b64, label) => { imgs.push("data:" + mime + ";base64," + b64); parts.push({text: label + " " + imgs.length + ":"}); parts.push({inline_data: {mime_type: mime, data: b64}}); };
  for (const p of d.parts) {
    if (p.t === "text") { allText += "\n" + p.text; parts.push({text: "TEXT:\n" + p.text}); continue; }
    const f = await tgFileBytes(env, p.id); if (!f) continue;
    if (p.t === "photo") { ph++; addImg("image/jpeg", b64of(f.u8), "IMAGE"); continue; }
    const nm = (p.name || f.path).toLowerCase();
    if (/\.docx$/.test(nm) || /wordprocessingml/.test(p.mime)) { const z = await unzip(f.u8); const dec = k => z[k] ? new TextDecoder().decode(z[k]) : "";
      const xml = dec("word/document.xml"), rels = dec("word/_rels/document.xml.rels"), rmap = {};
      for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) { const id = (m[0].match(/\bId="([^"]+)"/) || [])[1], tg0 = (m[0].match(/\bTarget="([^"]+)"/) || [])[1]; if (id && tg0) rmap[id] = "word/" + tg0.replace(/^(\.\/|\/word\/)/, ""); }
      const want = /part\s*(1\.2|2)\b/i.test(xml.replace(/<[^>]+>/g, " ")); let budget = 7e6; const seen = {};
      // rasmlar hujjatdagi TARTIBda: [PICTURE n] = IMAGE n
      const dt = docxText(xml, dr => { const rid = (dr.match(/r:embed="([^"]+)"/) || [])[1], mf = rid && rmap[rid]; if (!want || !mf || !z[mf] || z[mf].length < 15000 || !/\.(png|jpe?g)$/i.test(mf)) return " [PICTURE] ";
        if (!seen[mf]) { if (imgs.length >= 8 || (budget -= z[mf].length) < 0) return " [PICTURE] "; imgs.push("data:" + (/png$/i.test(mf) ? "image/png" : "image/jpeg") + ";base64," + b64of(z[mf])); seen[mf] = imgs.length; } return ` [PICTURE ${seen[mf]}] `; });
      allText += "\n" + dt; parts.unshift({text: "WORD FILE TEXT (" + p.name + "):\n" + dt.slice(0, 30000)}); continue; }
    if (/\.pdf$/.test(nm) || p.mime === "application/pdf") { parts.push({text: "PDF FILE (" + p.name + "):"}); parts.push({inline_data: {mime_type: "application/pdf", data: b64of(f.u8)}}); continue; }
    if (/^image\//.test(p.mime)) { addImg(p.mime, b64of(f.u8), "IMAGE"); continue; }
    if (/\.txt$/.test(nm)) parts.push({text: new TextDecoder().decode(f.u8).slice(0, 20000)});
  }
  if (!parts.length) throw new Error("Fayl o'qilmadi (docx, pdf, rasm yoki matn yuboring).");
  const hz = impHeur(allText); let r;
  try { r = await gemini(env, IMP_SYS, parts, IMP_SCHEMA, 0.1); } catch (e) { if (!hz.length) { e.message += ` [matn ${allText.length} belgi, ${d.parts.length} qism]`; throw e; } r = {items: []}; } // AI ishlamasa ham lesson pack formatini o'qiymiz
  let raw = r.items || []; if (hz.length > raw.length) raw = hz; // AI bo'sh yoki kam topsa — matndan o'zimiz ajratamiz
  const items = [];
  for (const x of raw) { x.part = String(x.part || "").replace(/part|task|\s/ig, "").replace(/^1$/, "T1").replace(/^([12])\.?$/, (m, d) => x.kind === "writing" ? "T" + d : d);
    const k = x.kind === "writing" ? "writing" : "speaking"; const part = k === "writing" ? (x.part === "T2" || /2/.test(x.part) && !/1/.test(x.part) ? "T2" : "T1") : (SPARTS.includes(x.part) ? x.part : "1.1");
    const it = {id: uid(), kind: k, topic: clean(x.topic, 60) || clean(r.title, 60) || "Boshqa", created: Date.now()};
    if (k === "writing") { it.wtype = part; if (part === "T1") Object.assign(it, {sender: clean(x.sender, 150) || "The manager sent you an email.", email: clean(x.email, 3000), t11: clean(x.t11, 600), t12: clean(x.t12, 600)}); else it.essay = clean(x.essay, 1200); }
    else { it.part = part; it.q = (x.q || []).map(q => clean(q, 600)).filter(Boolean).slice(0, 3);
      if (part === "3") { it.for = (x.for || []).map(q => clean(q, 150)).filter(Boolean).slice(0, 3); it.against = (x.against || []).map(q => clean(q, 150)).filter(Boolean).slice(0, 3); }
      if (part === "1.2" || part === "2") it._img = (x.img || []).map(i => imgs[i - 1]).filter(Boolean).slice(0, part === "1.2" ? 2 : 1); }
    if (norm(keyText(it))) items.push(it);
  }
  const fn = ((d.parts.find(p => p.name) || {}).name || "").replace(/\.\w+$/, "").split(/[_\-]+/).filter(w => /^[A-Za-z]{3,}$/.test(w) && !/^(part|dars|lesson|pack|worksheet)$/i.test(w)).join(" ");
  const tt = (allText.match(/·\s*([A-Z][A-Za-z &'-]{3,40})\s*[:—]/) || [])[1] || fn;
  const title = clean(r.title, 100) || clean(tt, 60) || "Uyga vazifa"; items.forEach(it => { if (it.topic === "Boshqa") it.topic = title.slice(0, 60); });
  return {title, items};
}
// "#VAZIFA <guruh>" matni — AI'siz, aniq formatdan o'qiladi va darhol guruhga uyga vazifa qilib beriladi (muddat: keyingi dars boshlanishi)
async function vazifaText(env, r, text){
  const me = r.uid; const LN = text.split("\n").map(x => x.trim()); const head = LN[0].replace(/^#vazifa\s*/i, "").trim();
  const gs = await myGroups(env, r); const nm = x => String(x || "").toLowerCase().replace(/[^a-z0-9а-яё]/gi, "");
  const g = head ? gs.find(x => nm(x.title).includes(nm(head)) || nm(head).includes(nm(x.title))) : gs.length === 1 ? gs[0] : null;
  if (!g) return pm(env, me, `❓ Guruh topilmadi: «${H(head)}». Birinchi qatorda shunday yozing:\n${gs.map(x => "<code>#VAZIFA " + H(x.title) + "</code>").join("\n")}`);
  let title = "Uyga vazifa", due = null, sec = null; const items = []; const now = Date.now(); let buf = [];
  const mkS = (part, q, extra = {}) => ({id: uid(), kind: "speaking", topic: title, created: now, part, q: q.map(x => clean(x, 600)).filter(Boolean).slice(0, 3), ...extra});
  const pics = []; // [Part 1.2]/[Part 2] ichidagi "Rasm: https://…" qatorlari
  const flush = () => { let B = buf.filter(Boolean); buf = []; if (!sec || !B.length) return; const R0 = B.filter(x => /^(rasm|picture|image)\s*:\s*https?:\/\//i.test(x)).map(x => x.replace(/^[^:]+:\s*/, "")); B = B.filter(x => !/^(rasm|picture|image)\s*:/i.test(x)); if (R0.length && (sec === "1.2" || sec === "2")) pics.push({n: items.length, urls: R0}); if (!B.length) return; const strip = x => x.replace(/^\d+[.)]\s*/, "").replace(/^[-•]\s*/, "");
    if (sec === "1.1") B.forEach(q => items.push(mkS("1.1", [strip(q)])));
    else if (sec === "1.2" || sec === "2") items.push(mkS(sec, B.map(strip)));
    else if (sec === "3") { for (let i = 0; i < B.length; i++) { if (/^(for|against)\s*:/i.test(B[i])) continue; const sp = z => (z || "").replace(/^(for|against)\s*:\s*/i, "").split(/\s*[;·•]\s*/).filter(Boolean).slice(0, 3);
        const f = /^for\s*:/i.test(B[i + 1] || "") ? B[i + 1] : "", a = /^against\s*:/i.test(B[i + 2] || "") ? B[i + 2] : /^against\s*:/i.test(B[i + 1] || "") ? B[i + 1] : "";
        items.push(mkS("3", [strip(B[i])], {for: sp(f), against: sp(a)})); } }
    else if (sec === "T1") { const get = re => { const i = B.findIndex(x => re.test(x)); return i < 0 ? "" : B[i].replace(re, "").trim(); };
      const sender = get(/^sender\s*:/i) || B.find(x => /sent you an? (e-?mail|letter)/i.test(x)) || "The manager sent you an email.";
      const i0 = B.findIndex(x => /^email\s*:?/i.test(x)), i1 = B.findIndex(x => /^task\s*1\.1\s*:/i.test(x));
      const email = (i0 >= 0 ? B.slice(i0, i1 < 0 ? B.length : i1).map(x => x.replace(/^email\s*:\s*/i, "").replace(/^email\s+(?=dear\b)/i, "")) : []).filter(Boolean).join("\n");
      items.push({id: uid(), kind: "writing", wtype: "T1", topic: title, created: now, sender: clean(sender, 150), email: clean(email, 3000), t11: clean(get(/^task\s*1\.1\s*:/i), 600), t12: clean(get(/^task\s*1\.2\s*:/i), 600)}); }
    else if (sec === "T2") items.push({id: uid(), kind: "writing", wtype: "T2", topic: title, created: now, essay: clean(B.join(" "), 1200)}); };
  for (const x of LN.slice(1)) { let m;
    if ((m = x.match(/^mavzu\s*:\s*(.+)$/i))) { title = clean(m[1], 80); continue; }
    if ((m = x.match(/^muddat\s*:\s*(\d{1,2})[./](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/i))) { const y = L(now).getUTCFullYear(); due = Date.UTC(y, +m[2] - 1, +m[1], (m[3] ? +m[3] : 23) - 5, m[4] ? +m[4] : 59); continue; }
    if ((m = x.match(/^\[(.+)\]$/))) { flush(); const t = m[1].toLowerCase().replace(/\s+/g, " ");
      sec = /1\.1/.test(t) ? "1.1" : /1\.2/.test(t) ? "1.2" : /part 2|^2$/.test(t) ? "2" : /part 3|^3$/.test(t) ? "3" : /task 2|essay/.test(t) ? "T2" : /writing|task 1|email/.test(t) ? "T1" : null; continue; }
    buf.push(x); }
  flush();
  for (const p of pics) { const it = items[p.n]; if (!it) continue; it._img = []; for (const u of p.urls.slice(0, it.part === "1.2" ? 2 : 1)) { try { const rs = await fetch(u); if (rs.ok) { const ct = rs.headers.get("content-type") || "image/jpeg"; it._img.push(`data:${ct.split(";")[0]};base64,` + b64of(new Uint8Array(await rs.arrayBuffer()))); } } catch (e) {} } }
  if (!items.length) return pm(env, me, "❓ Savol topilmadi. Bo'limlar [Part 1.1], [Part 1.2], [Part 2], [Part 3], [Writing], [Task 2] ko'rinishida bo'lsin.");
  const x = await impSave(env, r, {title, items, sel: [g.id]}, true);
  if (env.__kvfull) return pm(env, me, "⏳ Bugun botning kunlik xotira limiti tugadi — vazifa saqlanmadi. 05:00 dan keyin shu xabarni qayta yuboring.");
  const d0 = due || nextLesson(g, dayKey()); if (due) for (const k of ["writing", "speaking"]) { const hw = await J(env, `hw:${k}:${g.id}`, null); if (hw && hw.title === title) { hw.due = due; await PUT(env, `hw:${k}:${g.id}`, hw); await hwRec(env, k, g.id, hw); } }
  const cnt = {}; items.forEach(it => { const k = PART_UZ[it.kind === "writing" ? it.wtype : it.part] + (it._img && it._img.length ? ` (🖼 ${it._img.length} rasm)` : ""); cnt[k] = (cnt[k] || 0) + 1; });
  return pm(env, me, `✅ <b>${H(title)}</b> — <b>${H(g.title)}</b> guruhiga uyga vazifa qilib berildi\n${Object.entries(cnt).map(([k, v]) => `• ${k}: ${v} ta`).join("\n")}\n📚 Bazaga yangi: ${x.added}${x.dup ? `, oldin bor: ${x.dup}` : ""}\n⏰ Muddat: ${DAY_UZ[wdOf(dayKey(d0))]} ${ddmm(d0)} ${hhmm(d0)}\n<i>O'quvchilar saytda «📌 Vazifa» bo'limida ko'radi.</i>`);
}
const PART_UZ = {"1.1": "🎤 Part 1.1", "1.2": "🎤 Part 1.2", "2": "🎤 Part 2", "3": "🎤 Part 3", T1: "✍️ Task 1", T2: "✍️ Task 2"};
async function impRun(env, r, d, mid){ // savollarni ajratish → ko'rib chiqish xabari
  const x = await impParse(env, d); d.title = x.title; d.items = x.items; delete d.q;
  if (!d.items.length) { await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400}); return tg(env, "editMessageText", {chat_id: r.uid, message_id: mid, text: "❓ Speaking/Writing savoli topilmadi. Savollar bor sahifani yuboring.", ...kb([[{text: "🗑 Bekor qilish", callback_data: "imp:del:" + d.id}]])}); }
  const gs0 = await myGroups(env, r); d.sel = gs0.length === 1 ? [gs0[0].id] : []; await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400}); return impPreview(env, r, d, mid);
}
async function impFail(env, r, d, mid, e){ // AI band — qayta urinish navbati (5 martagacha), boshqa xato — xabar
  d.q = d.q || {mid, n: 0}; d.q.n++; const er = String(e.message || e).slice(0, 200);
  if (!e.busy || d.q.n >= 5) { delete d.q; await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400});
    return tg(env, "editMessageText", {chat_id: r.uid, message_id: mid, parse_mode: "HTML", text: "❌ O'qib bo'lmadi: " + H(er), ...kb([[{text: "🔁 Qayta urinish", callback_data: "imp:go:" + d.id}], [{text: "🗑 Bekor qilish", callback_data: "imp:del:" + d.id}]])}); }
  d.q.next = Date.now() + [60e3, 120e3, 180e3, 300e3][d.q.n - 1]; await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400});
  return tg(env, "editMessageText", {chat_id: r.uid, message_id: mid, parse_mode: "HTML", text: `⏳ Google AI hozir band — ${d.q.n + 1}-urinish ${Math.round((d.q.next - Date.now()) / 60e3)} daqiqadan keyin. Hech narsa bosish shart emas, o'zim qayta urinaman.`});
}
async function impSweep(env){ // har daqiqa: navbatdagi vazifa importlari
  const q = await J(env, "impq", []); if (!q.length) return; const drop = [];
  for (const j of q) { if (typeof j !== "object") { drop.push(j); continue; } const d = await J(env, impD(j.id), null);
    if (!d || !d.q || d._del) { if (Date.now() - j.t > 10 * 60e3 || (d && (d._del || d.items))) drop.push(j.id); continue; } // hali ko'rinmagan bo'lishi mumkin — kutamiz
    if ((d.q.next || 0) > Date.now()) continue;
    const r = await roleOf(env, j.uid); if (!r) { drop.push(j.id); continue; } const mid = d.q.mid;
    d.q.next = Date.now() + 120e3; await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400}); // ishlayapti — qayta olinmasin
    try { await impRun(env, r, d, mid); drop.push(j.id); } catch (e) { await impFail(env, r, d, mid, e); if (!d.q) drop.push(j.id); } }
  if (drop.length) await PUT(env, "impq", (await J(env, "impq", [])).filter(x => !drop.includes(typeof x === "object" ? x.id : x)));
}
async function impPreview(env, r, d, edit){
  const gs = await myGroups(env, r); const sel = d.sel || [];
  let t = `📝 <b>${H(d.title)}</b> — ${d.items.length} ta savol topildi:\n\n`;
  t += d.items.map((it, i) => `${i + 1}. ${PART_UZ[it.part || it.wtype]}${(it._img || []).length ? " 🖼" + it._img.length : (it.part === "1.2" || it.part === "2") ? " ⚠️ rasmsiz" : ""} — ${H(clean(it.kind === "writing" ? (it.wtype === "T1" ? it.sender + " " + (it.t11 ? "(1.1 + 1.2)" : "") : it.essay) : it.q.join(" / "), 110))}`).join("\n");
  t += `\n\n👥 Qaysi guruhga vazifa qilinsin? (belgilang)\n<i>Muddat: keyingi dars boshlanishigacha. Saytda o'quvchilarga darhol chiqadi.</i>`;
  const rows = gs.map(g => [{text: (sel.includes(g.id) ? "✅ " : "⬜️ ") + g.title, callback_data: "impg:" + g.id + ":" + d.id}]);
  rows.push([{text: "📌 Vazifa qilish", callback_data: "imp:ok:" + d.id}, {text: "📚 Faqat bazaga", callback_data: "imp:bank:" + d.id}], [{text: "🗑 Bekor qilish", callback_data: "imp:del:" + d.id}]);
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text: t, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, t, kb(rows));
}
async function impSave(env, r, d, assign){
  const ids = {writing: [], speaking: []}; let added = 0, dup = 0;
  for (const it of d.items) {
    const part = it.kind === "writing" ? it.wtype : it.part; const arr = await getBank(env, it.kind, part); const key = norm(keyText(it));
    const pic = it.kind === "speaking" && (part === "1.2" || part === "2"); // rasmli savol matni bir xil bo'lishi mumkin — mavzu ham mos kelsin
    const ex = arr.find(x => norm(keyText(x)) === key && (!pic || norm(x.topic) === norm(it.topic))); if (ex) { ids[it.kind].push(ex.id); dup++; continue; }
    const clean_it = {...it}; delete clean_it._img;
    if (it._img && it._img.length) { clean_it.images = []; for (const im of it._img) { const ik = "img:" + uid(); await env.KV.put(ik, im); clean_it.images.push({k: ik}); } }
    arr.push(clean_it); await putBank(env, it.kind, part, arr); ids[it.kind].push(clean_it.id); added++;
  }
  const done = [];
  if (assign) for (const g of (await myGroups(env, r)).filter(g => (d.sel || []).includes(g.id))) for (const k of ["writing", "speaking"]) if (ids[k].length) {
    { const hv = {title: d.title, ids: [...new Set(ids[k])].slice(0, 20), at: Date.now(), due: nextLesson(g, dayKey()), groups: [g.id]}; await PUT(env, `hw:${k}:${g.id}`, hv); await hwRec(env, k, g.id, hv); } done.push(`${g.title} — ${k === "writing" ? "✍️ Writing" : "🎤 Speaking"} (${ids[k].length})`); }
  return {added, dup, done};
}

/* ================= SPEAKING KUNI: bot bilan ovozli suhbat (A0 → C1) ================= */
const LVL = ["A0", "A1", "A2", "B1", "B2", "C1"]; const SPK_TURNS = 10;
const SPK_SYS = `You are a friendly CEFR/IELTS speaking examiner chatting by voice messages with an Uzbek learner of English on Telegram.
You get: the student's current target level, the conversation so far (questions + what the student said), the LAST question, and the student's voice answer to it.
Return JSON:
"transcript": what the student said (English, as heard);
"answered": true if the student really tried to answer the last question in English;
"quality": 0–100 — how well this answer meets the TARGET level (relevance, length, grammar, vocabulary, fluency, pronunciation);
"level_shown": CEFR level this answer actually shows (A0, A1, A2, B1, B2 or C1);
"struggle": true if the student clearly struggled (very long pauses, Uzbek words, couldn't build sentences, "I don't know");
"mistakes": up to 3 {"wrong","correct"} from the answer;
"reaction": ONE short natural English reaction to what the student said (max 12 words, warm, no grading words);
"q_up": the NEXT question one CEFR level HIGHER than the target (follow naturally from what the student said, or switch to a new everyday topic);
"q_hold": the NEXT question at level HOLD_LEVEL (given in input), simpler, also natural.
Question style by level: A0 = yes/no, name, colours, numbers, very short; A1 = simple present about self/family/likes; A2 = daily routine, past weekend, simple plans; B1 = experiences, reasons, opinions with "why"; B2 = comparisons, advantages/disadvantages, hypothetical ("what would you do if…"); C1 = abstract, evaluate, speculate about society/future.
Questions max 25 words, one question at a time, never repeat a question already asked. Answer ONLY with JSON.`;
const SPK_SCHEMA = {type:"OBJECT",properties:{transcript:STR,answered:{type:"BOOLEAN"},quality:NUM,level_shown:STR,struggle:{type:"BOOLEAN"},mistakes:{type:"ARRAY",items:{type:"OBJECT",properties:{wrong:STR,correct:STR},required:["wrong","correct"]}},reaction:STR,q_up:STR,q_hold:STR},required:["transcript","answered","quality","level_shown","struggle","mistakes","reaction","q_up","q_hold"]};
const SPK_END_SYS = `You write the FINAL result of a speaking conversation between an AI examiner and an Uzbek learner of English. Input: every question with its level, the student's transcript, quality and the level each answer showed.
Return JSON: "level": the student's realistic CEFR speaking level (A0, A1, A2, B1, B2 or C1 — the highest level the student handled CONSISTENTLY, not a single lucky answer);
"strong_uz": ONE short UZBEK sentence — the main strength; "weak_uz": up to 3 very short UZBEK points — the main weaknesses (concrete: tense, word order, vocabulary range, pronunciation of …, answers too short …);
"tips_uz": up to 3 very short, concrete UZBEK tips for the next week. Be honest, clear and brief. Answer ONLY with JSON.`;
const SPK_END_SCHEMA = {type:"OBJECT",properties:{level:STR,strong_uz:STR,weak_uz:{type:"ARRAY",items:STR},tips_uz:{type:"ARRAY",items:STR}},required:["level","strong_uz","weak_uz","tips_uz"]};
const SPK_OPEN = ["Hello {n}! Nice to meet you. What do you like doing in your free time?", "Hi {n}! Let's talk a little. Can you tell me about your family?", "Hello {n}! Tell me, what is your favourite food?", "Hi {n}! Where do you live? Do you like it there?", "Hello {n}! What do you usually do after school?"];
const SPK_NUDGE = ["🎤 {n}, mikrofon sizni kutyapti… Javobingizni ovozli xabar qilib yuboring!", "🤫 Jimlik cho'zildi 🙂 {n}, qisqa bo'lsa ham javob bering — 2–3 gap kifoya!", "⏳ {n}, bemalol o'ylab oling, lekin javobsiz qoldirmang. Ovozli xabarni bosing 🎙", "🙂 {n}, qiyin bo'lsa ham urinib ko'ring — bitta gap ham hisobga olinadi!", "🎧 Savolni qayta tinglang va javob yozib yuboring, {n}. Siz uddalaysiz! 💪"];
const spsK = sid => "sps:" + sid;
async function ttsMp3(text){ // Google Translate TTS (en-GB) → MP3
  const chunks = []; let cur = "";
  for (const s of String(text).replace(/\s+/g, " ").match(/[^.!?]+[.!?]*\s*/g) || [text]) { if ((cur + s).length > 180) { if (cur) chunks.push(cur); cur = s.slice(0, 180); } else cur += s; }
  if (cur.trim()) chunks.push(cur);
  const bufs = [];
  for (const c of chunks.slice(0, 4)) { const r = await fetch("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=" + encodeURIComponent(c.trim()), {headers: {"User-Agent": "Mozilla/5.0"}});
    if (!r.ok) return null; bufs.push(new Uint8Array(await r.arrayBuffer())); }
  const n = bufs.reduce((a, b) => a + b.length, 0); if (n < 500) return null; const out = new Uint8Array(n); let o = 0; for (const b of bufs) { out.set(b, o); o += b.length; } return out;
}
async function spkSay(env, gid, th, speak, caption){
  try { const mp3 = await ttsMp3(speak); if (mp3) { const fd = new FormData(); fd.append("chat_id", String(gid)); if (th > 1) fd.append("message_thread_id", String(th));
      fd.append("voice", new Blob([mp3], {type: "audio/mpeg"}), "question.mp3"); fd.append("caption", caption); fd.append("parse_mode", "HTML");
      const r = await tgForm(env, "sendVoice", fd); if (r && r.ok) return r; } } catch (e) {}
  return toTopic(env, gid, th, caption);
}
async function spkAsk(env, ses, s, pre){
  const cap = `🎙 <b>${ses.turn + 1}/${SPK_TURNS}</b> · ${LVL[ses.lvl]}\n${pre ? "<i>" + H(pre) + "</i>\n" : ""}<b>${H(ses.q)}</b>\n\n<i>Ovozli xabar bilan javob bering.</i>`;
  await spkSay(env, ses.gid, ses.th, (pre ? pre + " " : "") + ses.q, cap);
  ses.st = "wait"; ses.askedAt = Date.now(); ses.nudge = 0; await PUT(env, spsK(s.id), ses, {expirationTtl: 2 * 86400});
}
async function spkStart(env, g, s, th){
  const ses = {gid: g.id, sid: s.id, th: th || s.thread, lvl: 1, best: 0, fails: 0, turn: 0, hist: [], day: dayKey(), at: Date.now()};
  ses.q = SPK_OPEN[Math.floor(Math.random() * SPK_OPEN.length)].replace("{n}", first(s.name));
  const l = await J(env, "spl", []); if (!l.includes(s.id)) { l.push(s.id); await PUT(env, "spl", l.slice(-80)); }
  await spkAsk(env, ses, s);
}
async function spkTurn(env, g, s, ses, msg){
  if (ses.st === "busy" && Date.now() - (ses.bt || 0) < 90e3) return; // oldingi javob tekshirilmoqda
  const media = msg.voice || msg.audio || msg.document; ses.st = "busy"; ses.bt = Date.now(); ses.pend = {voice: msg.voice, audio: msg.audio, document: msg.document, message_id: msg.message_id};
  await PUT(env, spsK(s.id), ses, {expirationTtl: 2 * 86400});
  const a = await tgFileB64(env, media.file_id, 8e6); if (!a) { ses.st = "wait"; await PUT(env, spsK(s.id), ses, {expirationTtl: 2 * 86400}); return toTopic(env, g.id, ses.th, "⚠️ Audio juda uzun — 2 daqiqagacha javob yuboring."); }
  const hold = ses.lvl > ses.best ? ses.best : Math.max(0, ses.lvl - (ses.fails >= 1 ? 1 : 0));
  const hist = ses.hist.map((h, i) => `Q${i + 1} [${LVL[h.l]}]: ${h.q}\nStudent: ${h.tr}`).join("\n");
  let r; try { r = await gemini(env, kSys(SPK_SYS, g), [{text: `TARGET level: ${LVL[ses.lvl]}\nHOLD_LEVEL: ${LVL[hold]}\nConversation so far:\n${hist || "(none)"}\nLAST question [${LVL[ses.lvl]}]: ${ses.q}\nStudent's voice answer:`}, {inline_data: {mime_type: audioMime(media, a.path), data: a.data}}], SPK_SCHEMA, 0.7, true); }
  catch (e) { ses.st = "wait"; await PUT(env, spsK(s.id), ses, {expirationTtl: 2 * 86400}); return toTopic(env, g.id, ses.th, "⏳ AI hozir band — 1 daqiqadan keyin javobingizni qayta yuboring."); }
  const q = Math.round(+r.quality || 0), pass = r.answered && q >= 65 && !r.struggle;
  ses.hist.push({q: ses.q, l: ses.lvl, tr: clean(r.transcript, 600), qu: q, ls: r.level_shown, ok: pass, m: (r.mistakes || []).slice(0, 3)});
  if (pass) { ses.best = Math.max(ses.best, ses.lvl); ses.fails = 0; } else ses.fails++;
  const nextLvl = pass ? Math.min(5, ses.lvl + 1) : hold; const nq = pass ? (r.q_up || r.q_hold) : (r.q_hold || r.q_up);
  ses.turn++; delete ses.pend;
  if (ses.turn >= SPK_TURNS || !nq) return spkEnd(env, g, s, ses);
  ses.lvl = nextLvl; ses.q = clean(nq, 300); await spkAsk(env, ses, s, clean(r.reaction, 120));
}
async function spkEnd(env, g, s, ses, why){
  ses.st = "done"; await PUT(env, spsK(s.id), ses, {expirationTtl: 2 * 86400});
  await PUT(env, "spl", (await J(env, "spl", [])).filter(x => x !== s.id));
  if (ses.hist.length < 2) return toTopic(env, g.id, ses.th, `⏹ Suhbat to'xtatildi${why ? " (" + why + ")" : ""}. Qayta boshlash uchun o'qituvchingizdan so'rang 🙂`);
  let e; try { e = await gemini(env, kSys(SPK_END_SYS, g), [{text: ses.hist.map((h, i) => `Q${i + 1} [target ${LVL[h.l]}]: ${h.q}\nStudent: ${h.tr}\nquality ${h.qu}, showed ${h.ls}${h.m.length ? ", mistakes: " + h.m.map(m => m.wrong + " → " + m.correct).join("; ") : ""}`).join("\n\n")}], SPK_END_SCHEMA, 0.3, true); }
  catch (x) { e = {level: LVL[ses.best], strong_uz: "", weak_uz: [], tips_uz: []}; }
  const lv = LVL.includes(e.level) ? e.level : LVL[ses.best];
  const mis = ses.hist.flatMap(h => h.m).filter((m, i, a) => m.wrong && a.findIndex(y => nn(y.wrong) === nn(m.wrong)) === i).slice(0, 3);
  let t = `🏁 <b>Speaking suhbati yakunlandi</b> — ${H(first(s.name))}\n📶 Daraja: <b>${lv}</b> · ${ses.hist.length} ta savol\n`;
  if (e.strong_uz) t += `\n✅ ${H(e.strong_uz)}`;
  if ((e.weak_uz || []).length) t += `\n⚠️ ${e.weak_uz.slice(0, 3).map(H).join("\n⚠️ ")}`;
  if (mis.length) t += `\n\n✏️ ${mis.map(m => `<s>${H(m.wrong)}</s> → <b>${H(m.correct)}</b>`).join("\n✏️ ")}`;
  if ((e.tips_uz || []).length) t += `\n\n🎯 ${e.tips_uz.slice(0, 3).map(H).join("\n🎯 ")}`;
  await toTopic(env, g.id, ses.th, t);
  const rk = `spr:${g.id}:${ses.day}`; const res = await J(env, rk, {}); res[s.id] = {lv, n: ses.hist.length, at: Date.now()}; await PUT(env, rk, res, {expirationTtl: 60 * 86400});
  await spkTable(env, g, ses.day);
}
async function spkTable(env, g, day){
  if (!g.res) return; const res = await J(env, `spr:${g.id}:${day}`, {}); const studs = (await getStudents(env)).filter(x => x.gid === g.id);
  const started = await J(env, `spd:${g.id}:${day}`, {});
  const rows = studs.map(x => res[x.id] ? `✅ ${H(x.name)} — <b>${res[x.id].lv}</b>` : started[x.id] ? `⏳ ${H(x.name)} — suhbatda` : `▫️ ${H(x.name)} — boshlamagan`);
  const t = `🎙 <b>SPEAKING KUNI — ${H(g.title)}</b> · ${ddmm(Date.parse(day + "T12:00:00Z"))}\n\n${rows.join("\n")}\n\n📶 Tugatdi: <b>${Object.keys(res).length}/${studs.length}</b>`;
  const mk = `spt:${g.id}:${day}`; const m = await J(env, mk, null);
  if (m && m.mid) { const x = await tg(env, "editMessageText", {chat_id: g.id, message_id: m.mid, text: t, parse_mode: "HTML"}); if (x.ok || /not modified/.test(x.description || "")) return; }
  const x = await toTopic(env, g.id, g.res, t); if (x.ok) await PUT(env, mk, {mid: x.result.message_id}, {expirationTtl: 60 * 86400});
}
async function spkLaunch(env, g){
  const studs = (await getStudents(env)).filter(x => x.gid === g.id && x.thread); const day = dayKey(); let n = 0;
  for (const s of studs) { const x = await toTopic(env, g.id, s.thread, `🎙 <b>Bugun Speaking kuni!</b>\n${H(first(s.name))}, bot siz bilan <b>${SPK_TURNS} ta savollik</b> ovozli suhbat qiladi: oson savoldan boshlab, darajangizga qarab qiyinlashadi (A0 → C1). Savollarni tinglab, <b>ovozli xabar</b> bilan javob bering.\n\nTayyor bo'lsangiz bosing 👇`, kb([[{text: "▶️ Boshlaymiz", callback_data: `spk:${s.id}`}]])); if (x.ok) n++; }
  await PUT(env, `spd:${g.id}:${day}`, {}, {expirationTtl: 60 * 86400});
  return n;
}
async function spkSweep(env){ if (env.__kvfull) return; // har daqiqa: javob kutayotganlarga eslatma, osilib qolganlarni yakunlash
  const l = await J(env, "spl", []); if (!l.length) return; const gs = await getGroups(env); const studs = await getStudents(env);
  for (const sid of l) { const ses = await J(env, spsK(sid), null); const s = studs.find(x => x.id === sid); const g = ses && gs.find(x => x.id === ses.gid);
    if (!ses || ses.st === "done" || !s || !g) { await PUT(env, "spl", (await J(env, "spl", [])).filter(x => x !== sid)); continue; }
    const idle = Date.now() - (ses.askedAt || ses.at);
    if (ses.st === "busy" && Date.now() - (ses.bt || 0) > 120e3 && ses.pend) { ses.st = "wait"; await PUT(env, spsK(sid), ses, {expirationTtl: 2 * 86400}); await spkTurn(env, g, s, ses, ses.pend); continue; }
    if (ses.st !== "wait") continue;
    if (idle > 8 * 60e3) { await spkEnd(env, g, s, ses, "javob kelmadi"); continue; }
    if ((idle > 60e3 && ses.nudge < 1) || (idle > 3 * 60e3 && ses.nudge < 2)) { ses.nudge++; await PUT(env, spsK(sid), ses, {expirationTtl: 2 * 86400});
      await toTopic(env, g.id, ses.th, SPK_NUDGE[Math.floor(Math.random() * SPK_NUDGE.length)].replace("{n}", H(first(s.name)))); }
  }
}

/* ---------------- Dars oxirida bitta umumiy feedback (tugma) ---------------- */
async function fbText(env, type, name, facts, g){
  try { const r = await gemini(env, kSys(FB_SYS, g), [{text: `Type: ${type}\nStudent: ${first(name)}\nFacts: ${facts}`}], {type:"OBJECT",properties:{text:STR},required:["text"]}, 1.0, true);
    if (r.text && r.text.length > 20) return r.text.slice(0, 700); } catch (e) {}
  return radarText(env, type, name, facts, true, g);
}
async function dayFeedback(env, g, d, dl = Infinity){
  d = d || dayKey(); const day = await J(env, `gr:${g.id}:${d}`, {}); const studs = await getStudents(env);
  const now = Date.now(); const hpC = await J(env, "hp:" + g.id, null); const hwsC = await latestHw(env, g.id); // uyga vazifalar holati ham feedbackka
  const hwOf = s => hwStatus(env, g, s, hpC, hwsC, now);
  const sk = `gs:${g.id}:${d}`; const sent = await J(env, sk, {}); const done = [], skip = [], again = [], left = [];
  for (const [sid, rec] of Object.entries(day)) {
    const s = studs.find(x => x.id === sid); if (!s) continue;
    if (rec.st || (!Object.keys(rec.it || {}).length && !Object.keys(rec.res || {}).length)) continue;
    if (sent[sid] === rec.v) { again.push(s.name); continue; }
    if (!s.thread) { skip.push(s.name); continue; }
    if (Date.now() > dl) { left.push(s.name); continue; } // vaqt tugadi — qolganini cron davom ettiradi
    const items = Object.entries(rec.it); const ls = items.filter(([, v]) => v.l != null).map(([, v]) => Math.min(v.l, 5));
    const facts = items.map(([k, v]) => `${ITEM_UZ[k] || k}: ${v.l != null ? LV_NAME(v.l) : "topshirildi"}${v.n ? ` (izoh: ${v.n})` : ""}${rec.prev && rec.prev[k] != null ? ` (avval ${LV_NAME(rec.prev[k])} edi — qayta ishlab yaxshiladi)` : ""}`).join("; ");
    const R = Object.values(rec.res || {}); const facts2 = [facts, ...R.map(x => x.f)].filter(Boolean).join("; "); // Results topic'idagi testlar ham shu bitta xabarga
    const hw = await hwOf(s); const facts3 = [facts2, hw && hw.fact].filter(Boolean).join("; ");
    const rs = R.map(x => x.ty === "praise" ? 5 : x.ty === "scold" ? 1.5 : 3); const a = avg([...ls, ...rs, ...(hw ? hw.sc : [])]); const type = a === null ? "praise" : a >= 4 ? "praise" : a <= 2 ? "scold" : "encourage";
    const ft = await fbText(env, type, s.name, facts3, g); const rr = await toTopic(env, g.id, s.thread, H(ft).replace(/&lt;(\/?)b&gt;/g, "<$1b>") + (hw ? "\n\n" + hw.line : ""));
    if (!rr || !rr.ok) { left.push(s.name); continue; } // yuborilmadi — keyinroq qayta urinadi
    sent[sid] = rec.v; done.push(s.name);
    await PUT(env, sk, sent, {expirationTtl: 7 * 86400});
  }
  return {done, skip, again, left};
}
const fbKb = g => kb([[{text: "📝 Hammaga feedback yuborish", callback_data: "fb:" + g.id}]]);
/* ---------------- Results: darsdagi test natijalari ---------------- */
function parseResults(text){
  const lines = String(text || "").split(/\n/).map(x => x.trim()).filter(Boolean);
  const rowRe = /^\d+\s*[.)]\s*(.+?)\s+(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)?)\s*$/;
  const rows = [], head = [];
  for (const l of lines) { const m = l.match(rowRe); if (m) rows.push({name: m[1].replace(/[–—-]\s*$/, "").trim(), v: m[2].split("/").map(x => +x.replace(",", "."))}); else if (!rows.length) head.push(l); }
  let title = head.join(" ").trim(), max = null;
  const mm = title.match(/\s\/\s*(\d+)(?:\s*\/\s*(\d+))?\s*$/) || title.match(/max(?:imal)?\s*:?\s*(\d+)(?:\s*\/\s*(\d+))?/i);
  if (mm) { max = [+mm[1]].concat(mm[2] ? [+mm[2]] : []); title = title.replace(mm[0], "").trim(); }
  const pm2 = title.match(/([A-Za-z']+)\s*\/\s*([A-Za-z']+)/);
  const parts = pm2 ? [pm2[1], pm2[2]] : [(title.match(/[A-Za-z']+/) || ["Test"])[0]];
  const n = Math.max(1, ...rows.map(r => r.v.length));
  if (max && max.length < n) max = Array(n).fill(max[0]);
  const kind = nn(title.replace(/\d+(\s*\/\s*\d+)?/g, " "));
  return {title, parts: parts.slice(0, n), max, rows, kind, n};
}
function matchStudent(studs, name){
  const t = nn(name).split(" ").filter(Boolean); if (!t.length) return null;
  const full = studs.filter(s => { const a = nn(s.name).split(" "); return t.every(x => a.includes(x)) && a.every(x => t.includes(x)); });
  if (full.length === 1) return full[0];
  const part = studs.filter(s => { const a = nn(s.name).split(" "); return t.every(x => a.includes(x)); });
  if (part.length === 1) return part[0];
  const f1 = studs.filter(s => nn(s.name).split(" ").includes(t[0])); return f1.length === 1 ? f1[0] : null;
}
const rpKey = (gid, mid) => `rp:${gid}:${mid}`;
async function onResultsPost(env, g, msg, pid, text){
  const r = parseResults(text); if (r.rows.length < 2) return trace(env, g.id, {th: g.res, why: "Results: ro'yxat topilmadi", txt: text.slice(0, 40)});
  const studs = (await getStudents(env)).filter(x => x.gid === g.id);
  const rows = [], un = [];
  for (const x of r.rows) { const s = matchStudent(studs, x.name); if (s) rows.push({sid: s.id, name: s.name, v: x.v}); else un.push(x.name); }
  const k = rpKey(g.id, msg.message_id); const old = await J(env, k, null);
  if (old && old.st === "sent") return pm(env, pid, `ℹ️ <b>${H(r.title)}</b> natijalari o'quvchilarga allaqachon yuborilgan — tahrir qayta yuborilmaydi.`);
  const rp = {gid: g.id, mid: msg.message_id, by: pid, title: r.title, parts: r.parts, max: r.max, kind: r.kind, rows, un, at: (old && old.at) || (msg.date ? msg.date * 1000 : Date.now()), day: dayKey(msg.date ? msg.date * 1000 : Date.now()), st: "pending", due: Date.now() + 15 * 60e3, v: ((old && old.v) || 0) + 1};
  await PUT(env, k, rp, {expirationTtl: 30 * 86400});
  const pend = await J(env, "rpl", []); if (!pend.includes(k)) { pend.push(k); await PUT(env, "rpl", pend.slice(-30)); }
  await react(env, g.id, msg.message_id, "👀");
  // Natijalar darhol yuborilmaydi — kunlik yozuvga qo'shiladi, «📝 Darsdan keyin feedback» bosilganda har o'quvchiga BITTA xabarda boradi
  const facts = await rpFacts(env, g, rp); const dk = `gr:${g.id}:${rp.day}`; const day = await J(env, dk, {});
  for (const x of facts) { if (!x.facts) continue; const rec = day[x.sid] || {it: {}}; rec.res = rec.res || {}; rec.res[String(rp.mid)] = {t: rp.title, f: x.facts, ty: x.type}; rec.v = (rec.v || 0) + 1; day[x.sid] = rec; }
  await PUT(env, dk, day, {expirationTtl: 120 * 86400});
  rp.st = "day"; await PUT(env, k, rp, {expirationTtl: 30 * 86400}); await PUT(env, "rpl", (await J(env, "rpl", [])).filter(x => x !== k));
  const hist = await J(env, "rh:" + g.id, []); const sc = {}; rp.rows.forEach(x => sc[x.sid] = x.v.reduce((a, b) => a + b, 0));
  const hi = hist.findIndex(h => h.mid === rp.mid && !h.mv); const he = {mid: rp.mid, at: rp.at, kind: rp.kind, title: rp.title, max: rp.max, parts: rp.parts, sc, v: Object.fromEntries(rp.rows.map(x => [x.sid, x.v]))}; if (hi >= 0) hist[hi] = he; else hist.push(he); await PUT(env, "rh:" + g.id, hist.slice(-80));
  const pk = `fbr:${g.id}:${rp.day}:${rp.mid}`; if (!(await env.KV.get(pk))) { await PUT(env, pk, "1", {expirationTtl: 2 * 86400});
    await pm(env, pid, `📊 <b>${H(g.title)} — ${H(rp.title)}</b>: ${facts.filter(x => x.facts).length} ta o'quvchi natijasi yig'ildi.${rp.un.length ? `\n❓ Topilmadi: ${rp.un.map(H).join(", ")}` : ""}${rp.max ? "" : "\n⚠️ Maks ball yozilmagan — sarlavha oxiriga masalan <code>/35</code> qo'shing."}\nDarsdagi boshqa baholar bilan birga «📝 Darsdan keyin feedback» tugmasi bosilganda har o'quvchiga <b>bitta xabarda</b> yuboriladi.`, fbKb(g)); }
}
async function rpFacts(env, g, rp){ // har o'quvchi uchun: tur + faktlar
  const day = await J(env, `gr:${g.id}:${rp.day}`, {}); const hist = await J(env, "rh:" + g.id, []);
  const prev = hist.filter(h => h.kind === rp.kind && h.mid !== rp.mid).sort((a, b) => b.at - a.at)[0];
  const tot = row => row.v.reduce((a, b) => a + b, 0); const mx = rp.max ? rp.max.reduce((a, b) => a + b, 0) : null;
  const ranked = rp.rows.filter(x => tot(x) > 0).sort((a, b) => tot(b) - tot(a));
  return rp.rows.map(x => {
    const st = day[x.sid] && day[x.sid].st; const sum = tot(x);
    const sc = x.v.map((v, i) => `${rp.parts[i] || rp.parts[0]} ${fmtN(v)}${rp.max ? "/" + rp.max[i] : ""}`).join(", ");
    if (sum === 0) {
      if (st === "sick" || st === "pause") return {...x, type: null, line: `${st === "sick" ? "🟣 betob" : "⚪️ pauza"} — xabar yuborilmaydi`};
      if (st === "absent") return {...x, type: "scold", line: "❌ darsda yo'q — tanbeh", facts: `${rp.title}: darsga kelmadi, shuning uchun testni ishlamadi. Testni uyda ishlab, natijasini o'qituvchiga yuborishi kerak.`};
      return {...x, type: "scold", line: "❌ 0 ball (darsda bor edi) — tanbeh", facts: `${rp.title}: darsda bo'la turib testni topshirmadi / 0 ball.`};
    }
    const pct = mx ? sum / mx * 100 : null; const rank = ranked.findIndex(y => y.sid === x.sid) + 1;
    const pvh = hist.filter(h => h.kind === rp.kind && h.mid !== rp.mid && h.sc && h.sc[x.sid] != null).sort((a, b) => b.at - a.at)[0]; const pv = pvh ? pvh.sc[x.sid] : null; const diff = pv != null ? sum - pv : null;
    const type = pct == null ? (rank <= 2 ? "praise" : rank > ranked.length - 2 ? "encourage" : "encourage") : pct >= 80 ? "praise" : pct >= 55 ? "encourage" : "scold";
    const facts = `${rp.title}: ${sc}${pct != null ? ` (${Math.round(pct)}%)` : ""}; guruhda ${rank}-o'rin (${ranked.length} kishidan)${diff != null ? `; oldingi shu turdagi testda ${fmtN(pv)} edi → ${diff > 0 ? "+" + fmtN(diff) + " o'sdi" : diff < 0 ? fmtN(diff) + " tushdi" : "o'zgarmadi"}` : ""}.`;
    return {...x, type, line: `${type === "praise" ? "🔥 maqtov" : type === "scold" ? "⚠️ tanbeh" : "💪 rag'bat"} — ${sc}${pct != null ? ` (${Math.round(pct)}%)` : ""} · ${rank}-o'rin${diff != null ? ` · ${diff > 0 ? "+" : ""}${fmtN(diff)}` : ""}`, facts};
  });
}
async function rpPreview(env, g, rp){
  const fs = await rpFacts(env, g, rp);
  let t = `📊 <b>${H(g.title)} — ${H(rp.title)}</b>\n` + (rp.max ? `Maks: ${rp.max.map((m, i) => `${H(rp.parts[i] || rp.parts[0])} ${m}`).join(", ")}\n\n` : `⚠️ <b>Maks ball yozilmagan</b> — sarlavha oxiriga masalan <code>/35</code> (ikki qism bo'lsa <code>/30/35</code>) qo'shib postni tahrirlang. Hozircha faqat guruhdagi o'rin bo'yicha baholanadi.\n\n`);
  t += "Topic'larga yoziladi:\n" + fs.map((x, i) => `${i + 1}. ${H(x.name)} — ${x.line}`).join("\n");
  if (rp.un.length) t += `\n\n❓ Topilmadi (ismini tekshiring): ${rp.un.map(H).join(", ")}`;
  t += "\n\n<i>15 daqiqada bosmasangiz, o'zi yuboriladi. Postni tahrirlasangiz, ro'yxat yangilanadi.</i>";
  return pm(env, rp.by, t, kb([[{text: "✅ Yuborish", callback_data: `rpok:${g.id}:${rp.mid}`}, {text: "🗑 Yubormaslik", callback_data: `rpno:${g.id}:${rp.mid}`}]]));
}
async function rpSend(env, g, rp, dl = Infinity){ // qayta boshlansa — yuborilganlarga takror yozmaydi
  if (!["pending", "sending"].includes(rp.st)) return {n: 0, left: 0}; rp.st = "sending"; rp.sentTo = rp.sentTo || []; await PUT(env, rpKey(g.id, rp.mid), rp, {expirationTtl: 30 * 86400}); if (env.__kvfull) return {n: 0, left: 1};
  const studs = await getStudents(env); let left = 0;
  for (const x of await rpFacts(env, g, rp)) { if (!x.type) continue; const s = studs.find(y => y.id === x.sid); if (!s || !s.thread || rp.sentTo.includes(s.id)) continue;
    if (Date.now() > dl) { left++; continue; }
    await toTopic(env, g.id, s.thread, await radarText(env, x.type, s.name, x.facts, true, g)); rp.sentTo.push(s.id); await PUT(env, rpKey(g.id, rp.mid), rp, {expirationTtl: 30 * 86400}); }
  if (left) return {n: rp.sentTo.length, left};
  const n = rp.sentTo.length; rp.st = "sent"; await PUT(env, rpKey(g.id, rp.mid), rp, {expirationTtl: 30 * 86400});
  const hist = await J(env, "rh:" + g.id, []); const sc = {}; rp.rows.forEach(x => sc[x.sid] = x.v.reduce((a, b) => a + b, 0));
  hist.push({mid: rp.mid, at: rp.at, kind: rp.kind, title: rp.title, max: rp.max, parts: rp.parts, sc, v: Object.fromEntries(rp.rows.map(x => [x.sid, x.v]))});
  await PUT(env, "rh:" + g.id, hist.slice(-80));
  await PUT(env, "rpl", (await J(env, "rpl", [])).filter(k => k !== rpKey(g.id, rp.mid)));
  return {n, left: 0};
}
/* ---------------- Baholarni o'qish ---------------- */
const LEVELS = [["super",6],["sal a'lo",4],["sal alo",4],["sal yaxshi",2.5],["sal chala",2],["a'lo",5],["alo",5],["zo'r",5],["zor",5],["yaxshi",3],["chala",1],["yodlamagan",0],["yomon",0],["qilmagan",0],["bajarmagan",0],["yo'q",0],["yoq",0]];
const LV_COLOR = l => l >= 4.5 ? "🔵" : l >= 3.5 ? "🟢" : l >= 2.5 ? "🟡" : l >= 1.5 ? "🟠" : l >= 0.5 ? "🔴" : "⚫️";
const LV_NAME = l => l >= 6 ? "Super" : l >= 5 ? "A'lo" : l >= 4 ? "sal A'lo" : l >= 3 ? "yaxshi" : l >= 2.5 ? "sal yaxshi" : l >= 2 ? "sal chala" : l >= 1 ? "chala" : "yomon";
const ITEMS = [["lugat",/lug'?at|vocab|so'zlar|words?\b/],["structure",/struct|strukt/],["speaking",/speak|gapir/],["translate",/transl|tarjim/],["writing",/writ|yozuv|yozma|insho/],["dialog",/dialog|suhbat/],["reading",/read|o'qish/],["listening",/listen|tinglash/],["grammar",/gramm/],["vazifa",/homework|vazifa/]];
const ITEM_UZ = {lugat:"Lug'at",structure:"Structure",speaking:"Speaking",translate:"Translate",writing:"Writing",reading:"Reading",listening:"Listening",grammar:"Grammar",dialog:"Dialog",vazifa:"Vazifa",umumiy:"Umumiy"};
function parseGrades(text){
  const out = {it: {}, st: null};
  for (let raw of String(text || "").split(/\n/)) {
    let line = raw.toLowerCase().replace(/[ʻʼ’‘`´]/g, "'"); const note = (line.match(/\(([^)]*)\)/) || [])[1] || "";
    line = line.replace(/\([^)]*\)/g, " ").trim(); if (!line) continue;
    if (/kelmadi|kelmagan|qatnashmadi/.test(line)) { out.st = "absent"; continue; }
    if (/pauza|pause|ta'til/.test(line)) { out.st = "pause"; continue; }
    if (/be'?tob|kasal/.test(line)) { out.st = "sick"; continue; }
    let item = (ITEMS.find(([, re]) => re.test(line)) || [])[0] || null, lvl = null, done = false;
    const x = line.match(/(\d+)\s*(ta)?\s*xato/);
    if (x) { const n = +x[1]; lvl = n === 0 ? 5 : n === 1 ? 4 : n === 2 ? 3 : 0; item = item || "lugat"; }
    else if (/xatosiz/.test(line)) { lvl = 5; item = item || "lugat"; }
    else { const f = LEVELS.find(([w]) => new RegExp("(^|[^a-z'])" + w.replace(/'/g, "'?") + "($|[^a-z'])").test(line)); if (f) lvl = f[1]; }
    if (lvl === null && /\bbor\b|topshirdi|qildi/.test(line)) done = true;
    if (lvl === null && !done) continue;
    item = item || "umumiy";
    out.it[item] = {l: lvl, done: done || lvl !== null, n: note.slice(0, 120)};
  }
  return out;
}
async function pendShadow(env, gid, sid){ // qabul qilingan, lekin hali tekshirilmagan (navbatdagi yoki tiqilib qolgan) shadowing audiolari — shq'ga bog'liq emas
  const out = []; let cur;
  try { for (const j of await shjList(env, "shj:" + gid + ":")) if (j.s === sid && j.st !== "done") out.push((j.d || 0) * 1000); } catch (_) {}
  return out; }
async function hwStatus(env, g, s, hpC, hwsC, now){ // shu darsgacha muddati tugagan uyga vazifalar holati
  hpC = await hpFor(env, g, s.id, hpC === undefined ? null : hpC); // shaxsiy vazifasi bo'lsa — o'shani
  let T = []; try { const pend = hpC && hpC.items && hpC.items.some(i => i.type === "shadowing") ? await pendShadow(env, g.id, s.id) : []; // topshirilgan, ammo tekshirilmagan audio "bajarilmagan" deb ko'rsatilmasin
    T = (await digestTasks(env, g, s, hpC, hwsC, now, pend)).filter(x => x.due && x.due <= now + 30 * 60e3); } catch (_) {}
  if (!T.length) { const p = await getProfile(env, s.id); const h = (p.hwc || []).slice(-1)[0]; if (h && now - h.at < 5 * 864e5 && h.total) return {line: `📋 Uyga vazifa: ${h.done}/${h.total} bajarilgan`, fact: `Uyga vazifa: ${h.total} tadan ${h.done} tasi bajarilgan`, sc: [5 * h.done / h.total]}; return null; }
  const pcS = x => x.p != null ? ` ${Math.round(x.p * 100)}%` : ""; const st = x => x.ok ? (x.late ? "kech topshirildi" : "o'z vaqtida bajarildi") : partOf(x) ? `qisman (${x.need > 1 ? x.n + "/" + x.need + "," : ""}${pcS(x)} bajarilgan)` : "bajarilmagan";
  return {line: "📋 <b>Uyga vazifa:</b>\n" + T.map(x => `${x.ok ? (x.late ? "⏰" : "✅") : partOf(x) ? "🟡" : "❌"} ${x.icon} ${H(x.title)}${x.need > 1 ? ` — ${x.n}/${x.need}${x.unit ? (x.unit === "word" ? " so'z" : " gap") : ""}` : partOf(x) ? pcS(x) : ""}`).join("\n"),
    fact: "Uyga vazifa: " + T.map(x => `${x.title} — ${st(x)}`).join("; "), sc: T.map(x => x.ok ? (x.late ? 3 : 5) : partOf(x) ? Math.max(1, Math.round(4 * (x.p || 0.4) * 10) / 10) : 0)}; } // 5 o'z vaqtida · 3 kech · 2 qisman · 0 qilinmagan
function dayMark(rec, hwSc){
  if (!rec) return "✅";
  if (rec.st === "absent") return "❌ 🟤"; if (rec.st === "pause") return "❌ ⚪️"; if (rec.st === "sick") return "❌ 🟣";
  const ls = [...Object.values(rec.it || {}).filter(x => x.l !== null && x.l !== undefined).map(x => x.l), ...Object.values(rec.res || {}).map(x => x.ty === "praise" ? 5 : x.ty === "scold" ? 1.5 : 3), ...(hwSc || [])]; // darsdagi baholar + test natijalari + uyga vazifa
  if (!ls.length) return "✅";
  if (ls.includes(6) && ls.every(l => l >= 5)) return "✅ 🟦";
  return "✅ " + LV_COLOR(avg(ls.map(l => Math.min(l, 5))));
}
const dayScore = rec => { if (!rec || rec.st) return null; const ls = Object.values(rec.it || {}).filter(x => x.l != null).map(x => Math.min(x.l, 5)); return ls.length ? avg(ls) : null; };

/* ---------------- O'qituvchilar va rollar ---------------- */
const getTeachers = env => J(env, "teachers", []);
async function roleOf(env, uid){
  uid = String(uid || ""); if (!uid) return null;
  if (uid === String(env.OWNER_ID)) return {admin: true, uid, name: "Bosh admin"};
  const t = (await getTeachers(env)).find(x => String(x.tg) === uid); return t ? {admin: false, uid, t, name: t.name} : null;
}
const canG = (r, g) => !!(r && g && (r.admin || (r.t.groups || []).includes(g.id)));
async function staffIds(env, g){ const ts = (await getTeachers(env)).filter(t => t.tg && (t.groups || []).includes(g.id)).map(t => String(t.tg)); return g.solo && ts.length ? [...new Set(ts)] : [...new Set([String(env.OWNER_ID), ...ts])]; } // solo: faqat biriktirilgan o'qituvchi
const pm = (env, uid, text, extra) => say(env, uid, text, extra);
function newCode(ts, env){ let c; do { c = String(100000 + Math.floor(Math.random() * 900000)); } while (ts.some(t => t.code === c) || c === env.TEACHER_CODE); return c; }

/* ---------------- Dars kunlari (davomat postidan o'rganiladi) ---------------- */
const DAYS = [[0,/(^|[^a-z'])(sunday|yakshanba|sun)\b/],[1,/(^|[^a-z'])(monday|dushanba|mon)\b/],[2,/(^|[^a-z'])(tuesday|seshanba|tue)\b/],[3,/(^|[^a-z'])(wednesday|chorshanba|wed)\b/],
  [4,/(^|[^a-z'])(thursday|payshanba|thu)\b/],[5,/(^|[^a-z'])(friday|juma|fri)\b/],[6,/(^|[^a-z'])(saturday|shanba|sat)\b/]];
const DAY_EN = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DAY_UZ = ["yakshanba","dushanba","seshanba","chorshanba","payshanba","juma","shanba"];
function parseDays(text){ const t = String(text || "").toLowerCase(); const d = DAYS.filter(([, re]) => re.test(t)).map(([i]) => i); return d.length >= 2 ? d : null; }
const titleHrs = g => { const m = String(g.title || "").match(/\b(\d{1,2})\s*[-–—]\s*(\d{1,2})\b/); return m && +m[1] < +m[2] && +m[2] <= 23 ? [+m[1], +m[2]] : null; }; // "15-17 GRAMMAR" → 15:00–17:00
function lessonStart(g){ const m = String(g.time || "").match(/(\d{1,2})[:.](\d{2})\s*[-–—]/); const t = titleHrs(g); return m ? (+m[1]) * 60 + (+m[2]) : t ? t[0] * 60 : 16 * 60; }
function lessonEnd(g){ const m = String(g.time || "").match(/(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/); const t = titleHrs(g); return m ? (+m[3]) * 60 + (+m[4]) : t ? t[1] * 60 : 18 * 60; }
const atLocal = (dk, mins) => Date.parse(dk + "T00:00:00Z") - TZ + mins * 60e3;      // dk = "YYYY-MM-DD" mahalliy
const addDays = (dk, n) => new Date(Date.parse(dk + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const wdOf = dk => new Date(dk + "T00:00:00Z").getUTCDay();
function nextLesson(g, fromDk){ // keyingi dars kuni (bugundan keyin) — dars BOSHLANISHI vaqti
  const days = g.days && g.days.length ? g.days : null;
  for (let i = 1; i <= 8; i++) { const dk = addDays(fromDk, i); if (!days || days.includes(wdOf(dk))) return atLocal(dk, lessonStart(g)); if (!days && i >= 2) break; }
  return atLocal(addDays(fromDk, 2), lessonStart(g));
}

/* ---------------- Homework posti (#Homework) ---------------- */
const HP_TYPES = ["bk","shadowing","site_writing","site_speaking","voice","photo","text","video","in_class","none"];
const HP_ICON = {bk:"📚", shadowing:"🎧", site_writing:"✍️", site_speaking:"🎤", voice:"🎙", photo:"📷", text:"💬", video:"🎥", in_class:"🏫", none:"ℹ️"};
const HP_HOW = {bk:"topic'ga javoblar (bot tekshiradi)", shadowing:"ovozli xabar (shadowing)", site_writing:"AOK Checker · Writing", site_speaking:"AOK Checker · Speaking", voice:"ovozli xabar", photo:"rasm", text:"matn", video:"video", in_class:"darsda so'raladi", none:"—"};
const SUBMIT = t => !["in_class", "none"].includes(t);
const HP_SYS = `You read a homework post written by an English teacher in Uzbek (Telegram). Split it into separate tasks, in the same order.
For each line/task return:
"title": short Uzbek title exactly in the teacher's words (max 70 chars);
"type": one of shadowing (listen to the attached audio and repeat it, send a voice message), site_writing (Writing Task 1.1 / 1.2 / 2 checked on the AOK website — "AOK check"), site_speaking (Speaking Part 1.1/1.2/2/3 checked on the AOK website), voice (send a voice message/audio, not shadowing), photo (written work to send as a photo), text (send as a text message), video (send a video), in_class (memorise / learn / read / do exercises / dialogues, role-plays or retelling that will be ASKED in class — checked in the next lesson, nothing to send; use voice only if the teacher explicitly says to send/record it, e.g. "ovozli yuboring", "tashlang"), none (bring money/books/things, announcements, not a task);
"count": how many submissions (e.g. "2 ta audio shadowing" → 2; default 1) — BUT for tasks counted in sentences or words ("20 ta gap tuzib tarjima qiling", "10 ta savol gap yozing", "50 ta so'z yozing") "count" is that number (20, 10, 50) and "unit" is "sentence" or "word"; such tasks are written work → type "photo";
"unit": "sentence" | "word" for the tasks above, else "";
"due_kind": today | tomorrow | next_lesson | weekday | date | none — from words like "bugun", "ertaga", "keyingi darsga qadar", "juma kuni", "15-noyabr";
"time": "HH:MM" if a time is written (e.g. "23:59", "21:00"), else "";
"weekday": 0–6 (0 = Sunday) if a weekday is named, else -1;
"date": "YYYY-MM-DD" if a calendar date is named, else "".
"book": if the task is from a published book — "foundation" for "Multilevel Master Foundation" (the teacher may misspell it: fundation, foundatoin, fondation…), else "";
"skill": "reading" or "listening" if the book task says so (misspellings too: reding, lisening, listning…), else "";
"part": the Part number of that book task (0 if none); "exercises": the exercise numbers as an array (e.g. "ex 2-4" → [2,3,4]; [] if none).
Answer ONLY with JSON.`;
const HP_SCHEMA = {type:"OBJECT",properties:{items:{type:"ARRAY",items:{type:"OBJECT",properties:{title:STR,type:STR,count:{type:"INTEGER"},unit:STR,due_kind:STR,time:STR,weekday:{type:"INTEGER"},date:STR,book:STR,skill:STR,part:{type:"INTEGER"},exercises:{type:"ARRAY",items:{type:"INTEGER"}}},required:["title","type","count","due_kind","time","weekday","date"]}}},required:["items"]};
function hpDue(g, postAt, it){
  const dk = dayKey(postAt); const tm = String(it.time || "").match(/^(\d{1,2}):(\d{2})$/); const mins = tm ? (+tm[1]) * 60 + (+tm[2]) : null;
  switch (it.due_kind) {
    case "today": return atLocal(dk, mins ?? 23 * 60 + 59);
    case "tomorrow": return atLocal(addDays(dk, 1), mins ?? 23 * 60 + 59);
    case "weekday": if (it.weekday >= 0) { for (let i = 1; i <= 7; i++) { const d = addDays(dk, i); if (wdOf(d) === it.weekday) return atLocal(d, mins ?? ((g.days || []).includes(it.weekday) ? lessonEnd(g) - 15 : 23 * 60 + 59)); } } break;
    case "date": if (/^\d{4}-\d{2}-\d{2}$/.test(it.date)) return atLocal(it.date, mins ?? 23 * 60 + 59); break;
  }
  const nl = nextLesson(g, dk); return mins !== null && it.due_kind === "next_lesson" ? atLocal(dayKey(nl), mins) : nl;
}
async function hpParse(env, g, text, postAt, fix){
  const today = dayKey(postAt);
  const ctx = `Post date: ${today} (${DAY_EN[wdOf(today)]}). Lesson days: ${(g.days || []).map(d => DAY_EN[d]).join(", ") || "unknown"}.\n\nPOST:\n${clean(text, 3000)}` + (fix ? `\n\nTEACHER'S CORRECTION (apply it, it overrides the post):\n${clean(fix, 800)}` : "");
  const r = await gemini(env, isKids(g) ? HP_SYS + KIDS_HW : HP_SYS, [{text: ctx}], HP_SCHEMA, 0.1, true);
  const askIn = it => /dialog|suhbat|yodla|retell|role.?play|so'raladi/i.test(it.title || "") && !/yubor|tashla|ovozli|audio|record|yozib/i.test(it.title || ""); // darsda so'raladigan — yuboriladigan emas
  return (r.items || []).slice(0, 15).map((it, i) => ({id: "i" + (i + 1), title: clean(it.title, 90), type: askIn(it) && (it.type === "voice" || it.type === "video") ? "in_class" : HP_TYPES.includes(it.type) ? it.type : "in_class", count: ["sentence", "word"].includes(it.unit) ? Math.max(1, Math.min(300, +it.count || 1)) : Math.max(1, Math.min(10, +it.count || 1)), unit: ["sentence", "word"].includes(it.unit) ? it.unit : undefined,
    due: SUBMIT(it.type) ? hpDue(g, postAt, it) : null, _ai: it})).map(({_ai, ...it}) => { let ids = bkIdsFrom(it.title, g.book); const abk = /found|fund|fond|mmf|master|red|yellow|qizil|sariq/i.test(_ai.book || "") ? _ai.book : g.book === "M" ? "master" : g.book === "F" ? "foundation" : "";
      if (!ids.length && abk && /^(r|l)/i.test(_ai.skill || "") && _ai.part > 0 && (_ai.exercises || []).length) { const sk = /^l/i.test(_ai.skill) ? "L" : "R"; const pre = bkPrefix(abk, sk); ids = _ai.exercises.filter(n => n >= 1 && n <= 60).map(n => `${pre}.${sk}.P${_ai.part}.E${n}`); } return ids.length ? {...it, type: "bk", bk: ids, count: ids.length, due: it.due || hpDue(g, postAt, {due_kind: "next_lesson"})} : it; });
}
function hpTable(hp){
  return hp.items.map((it, i) => `${i + 1}. ${HP_ICON[it.type]} <b>${H(it.title)}</b>\n     ${H(HP_HOW[it.type])}${it.count > 1 && SUBMIT(it.type) ? (it.unit ? ` · ${it.count} ta ${it.unit === "word" ? "so'z" : "gap"} (tekshiriladi)` : ` ×${it.count}`) : ""}${it.due ? ` · ⏰ ${DAY_UZ[wdOf(dayKey(it.due))]} ${ddmm(it.due)} ${hhmm(it.due)}` : ""}`).join("\n") +
    (hp.refs && hp.refs.length ? `\n\n🎧 Shadowing audiolari: ${hp.refs.map(r => H(r.name)).join(", ")}` : "");
}
const hpLessonStart = (g, hp) => atLocal(dayKey(nextLesson(g, dayKey(hp.at))), lessonStart(g)); // keyingi dars boshlanishi
const HP_RES_AFTER = 30 * 60e3;
const hpEnd = (g, hp) => Math.max(...hp.items.filter(i => i.due).map(i => i.due), nextLesson(g, dayKey(hp.at)));
async function hpConfirm(env, g, hp){
  if (hp.items.some(i => i.type === "shadowing")) { const rf = await hpRefs(env, g.id, hp); if (rf.length > (hp.refs || []).length) { hp.refs = rf; await PUT(env, hpKeyOf(g.id, hp), hp, {expirationTtl: 30 * 86400}); } } // forward qilingan asl audiolarni to'liq ko'rsatish
  return pm(env, hp.by, `📋 <b>${H(g.title)} — Homework</b> (${ddmm(hp.at)})${hp.sid ? `\n👤 <b>Shaxsiy: ${H(hp.sname || "o'quvchi")}</b> — faqat shu o'quvchi uchun (qolganlar umumiy vazifani bajaradi)` : ""}\n\n${hpTable(hp)}\n\n🗓 Topshirish ${DAY_UZ[wdOf(dayKey(hpEnd(g, hp)))]} ${ddmm(hpEnd(g, hp))} ${hhmm(hpEnd(g, hp))} gacha qabul qilinadi.\n<i>15 daqiqada tasdiqlamasangiz, o'zi ishga tushadi.</i>`,
    kb([[{text: "✅ To'g'ri", callback_data: hpCb("hpok", g, hp)}, {text: "✏️ Tuzatish", callback_data: hpCb("hped", g, hp)}], [{text: "🗑 Bekor qilish (nazorat qilinmasin)", callback_data: hpCb("hpdel", g, hp)}]]));
}
const hsubKey = (hp, sid) => `hs:${hp.id}:${sid}`;
/* Shaxsiy Homework: o'qituvchi #Homework'ni o'quvchining O'Z topic'iga yozsa — faqat shu o'quvchiniki (hps:<gid>:<sid>).
   Shaxsiysi bor o'quvchi o'shani bajaradi (tugamaguncha yoki undan keyin yangi umumiy vazifa kelmaguncha); qolganlar — umumiy Homework topic'idagi vazifani. */
const hpsK = (gid, sid) => `hps:${gid}:${sid}`;
const hpKeyOf = (gid, hp) => hp && hp.sid ? hpsK(gid, hp.sid) : "hp:" + gid;
const hpCb = (a, g, hp) => hp && hp.sid ? `${a}:${hp.sid}:${g.id}` : `${a}:${g.id}`; // callback: shaxsiy bo'lsa "a:<sid>:<gid>"
async function hpsIdx(env, gid){ const c = env.__hpsiC || (env.__hpsiC = {}); const e = c[gid]; if (e && Date.now() - e.t < 15e3) return e.L; const L = await J(env, "hpsi:" + gid, []); c[gid] = {t: Date.now(), L}; return L; }
async function hpsIdxSet(env, gid, L){ await PUT(env, "hpsi:" + gid, L); (env.__hpsiC || (env.__hpsiC = {}))[gid] = {t: Date.now(), L}; }
async function hpFor(env, g, sid, grp){ // o'quvchining amaldagi Homework'i (shaxsiy yoki umumiy)
  const gid = g && g.id ? g.id : g; if (grp === undefined) grp = await J(env, "hp:" + gid, null); if (!sid || !(await hpsIdx(env, gid)).includes(sid)) return grp;
  const p = await J(env, hpsK(gid, sid), null); return p && (p.st !== "done" || !grp || grp.at < p.at) ? p : grp; }
async function hpStuds(env, g, hp){ const all = (await getStudents(env)).filter(s => s.gid === g.id); if (hp && hp.sid) return all.filter(s => s.id === hp.sid);
  const out = []; for (const s of all) { const x = await hpFor(env, g, s.id, hp); if (!x || !hp || x.id === hp.id) out.push(s); } return out; } // shaxsiy vazifasi bor o'quvchilar umumiy hisobga kirmaydi
async function hpProgress(env, g, hp, s, prof){
  const sub = await J(env, hsubKey(hp, s.id), {it: {}}); prof = prof || await getProfile(env, s.id);
  const res = {};
  for (const it of hp.items.filter(i => SUBMIT(i.type))) {
    let n = 0, info = "", doneAt = null, fp = null, pc = null;
    if (it.type === "site_writing" || it.type === "site_speaking") { const k = it.type === "site_writing" ? "writing" : "speaking";
      const e = (prof.h || []).filter(x => x.k === k && x.at >= hp.at).sort((a, b) => b.at - a.at); if (e[0]) info = e[0].q ? "⏳ kechasi tekshiriladi" : `${fmtN(e[0].tot)}/${e[0].max}`;
      // bitta topshiriqda bir nechta Task/Part bo'lishi mumkin — har xil Task/Part soni hisoblanadi
      const asc = e.slice().sort((a, b) => a.at - b.at); const seen = new Set(); doneAt = null;
      for (const x of asc) { const u = String((k === "writing" ? x.tasks : x.parts) || "").split(",").map(z => z.trim()).filter(Boolean);
        if (u.length) u.forEach(z => seen.add(z)); else seen.add("#" + x.at); if (!doneAt && seen.size >= it.count) doneAt = x.at; }
      n = Math.min(it.count, seen.size); }
    else if (it.type === "bk") { n = 0; let fs = [], any = false, comp = 0; for (const id of it.bk || []) { const b = await J(env, bksK(s.id, id), null); const bi = b ? await bkGet(env, id) : null; const f = b ? (bi ? bkFirst(bi, b) : (b.first || 0)) : 0; fs.push(f); if (b) any = true;
        if (b && b.done) { n++; comp += 1; doneAt = Math.max(doneAt || 0, b.doneAt || 0); } else if (b) comp += bi && bi.q && bi.q.length ? Math.min(1, Object.keys(b.q || {}).filter(k => b.q[k] && (b.q[k].f != null || b.q[k].ok)).length / bi.q.length) : 0.5; }
      fp = fs.length ? Math.round(fs.reduce((a, v) => a + v, 0) / fs.length) : 0; pc = (it.bk || []).length ? comp / it.bk.length : 0;
      if (any) info = (n < it.count ? Math.round(pc * 100) + "% bajarildi · " : "") + fp + "% to'g'ri (1-urinish)"; if (n < it.count) doneAt = null;
      const rv = sub.it[it.id] && sub.it[it.id].rv; if (!any && rv) { pc = rv === "ok" ? 1 : 0.5; info = rv === "ok" ? "✅ topshirilgan (tekshiruvda ko'rildi)" : "🟡 qisman topshirilgan"; } }
    else { const x = sub.it[it.id]; n = x ? x.n : 0; if (x && x.best != null) info = x.best + "%"; doneAt = x && x.doneAt || (x && n >= it.count ? x.at : null);
      if (x && x.rv && n < it.count) { if (x.rv === "ok") { n = it.count; doneAt = doneAt || x.rvAt || Date.now(); } else pc = Math.max(0.5, n / (it.count || 1)); } } // tekshiruvda (support teacher) bajarilgani ko'rilgan
    const ok = n >= it.count; if (pc == null) pc = Math.min(1, n / (it.count || 1)); res[it.id] = {n, need: it.count, unit: it.unit, ok, p: ok ? 1 : pc, info, doneAt, fp, late: !!(ok && it.due && doneAt && doneAt > it.due)};
  }
  return res;
}
async function hpSummary(env, g, hp, final){
  const studs = await hpStuds(env, g, hp); const items = hp.items.filter(i => SUBMIT(i.type));
  const own = hp.sid ? [] : (await getStudents(env)).filter(s => s.gid === g.id && !studs.some(x => x.id === s.id)); // shaxsiy vazifadagilar
  let t = `📊 <b>${final ? "YAKUNIY NATIJA" : "HOLAT"} — ${H(g.title)}</b>\n📋 Homework ${ddmm(hp.at)}${hp.sid ? ` · 👤 shaxsiy: ${H(hp.sname || "")}` : ""}\n` + items.map((it, i) => `${i + 1}. ${HP_ICON[it.type]} ${H(it.title)}`).join("\n") + "\n\n";
  let full = 0;
  for (const [i, s] of studs.entries()) {
    const pr = await hpProgress(env, g, hp, s); const done = items.filter(it => pr[it.id].ok).length; if (done === items.length) full++;
    const cell = it => { const x = pr[it.id]; return `${HP_ICON[it.type]}${x.ok ? (x.late ? "⏰" : "✅") : x.n ? `🟡${x.n}/${x.need}` : x.p ? `🟡${Math.round(x.p * 100)}%` : "❌"}${(x.ok || it.type === "bk") && x.info ? ` ${x.info}` : ""}`; };
    t += `${i + 1}. ${H(s.name)} — ${items.map(cell).join(" · ")} · <b>${done}/${items.length}</b>\n`;
  }
  if (own.length) { t += "\n"; for (const s of own) { const x = await hpFor(env, g, s.id, hp); const q = x && x.sid ? await hpPct(env, g, x, s) : null;
    t += `👤 ${H(s.name)} — shaxsiy vazifa${q ? `: <b>${q.done}/${q.total}</b> · ${q.p}%${q.late ? " ⏰" : ""}` : ""}\n`; } }
  return t + `\n📌 To'liq bajardi: <b>${full}/${studs.length}</b>\n✅ vaqtida · ⏰ kech, ammo topshirdi · 🟡 chala · ❌ topshirmadi`;
}

/* ---------------- Shadowing tekshiruvi ---------------- */
const SH_SYS = `You check a SHADOWING homework of an English learner (Uzbekistan). The learner listened to an ORIGINAL recording and recorded himself repeating it.
You get the ORIGINAL recording(s) (numbered) and the STUDENT recording${"(s)"}. Optionally an EARLIER recording of the same student for voice comparison.
Return:
"ref": number of the original that the student shadowed (1-based; 0 if none matches);
"coverage": 0–100 — how much of that original's text the student really said;
"pron": 0–100 pronunciation accuracy (sounds, word stress) of the student;
"fluency": 0–100 (rhythm, speed, intonation compared with the original);
"wrong": up to 8 mispronounced words: {"word", "tip" (very short UZBEK tip on HOW TO PRONOUNCE it — sound/stress, e.g. "th — tilni tishlar orasiga qo'ying"; NEVER a translation of the word)};
"student_voice": true if a non-native learner's own voice (the student) is clearly heard repeating the text; false if the recording is only the original/native audio;
"voices": how many different human voices are clearly audible in the STUDENT recording;
"playback": true if the original audio is audible in the STUDENT recording (playing in the background, or the whole file is the original itself) (studio-quality native voice, the original playing from a speaker/phone, identical to the original) instead of the student's own voice;
"other_person": true if the student's voice clearly differs from the EARLIER recording (only when an earlier recording is given; else false);
"suspect_uz": one short UZBEK sentence explaining any suspicion (empty if none);
"note_uz": 1–2 short UZBEK sentences of feedback for the student (what was good, what to fix).
Be fair: background noise, accent and quiet voice are NOT cheating. Answer ONLY with JSON.`;
const SH_SCHEMA = {type:"OBJECT",properties:{student_voice:{type:"BOOLEAN"},ref:{type:"INTEGER"},coverage:NUM,pron:NUM,fluency:NUM,wrong:{type:"ARRAY",items:{type:"OBJECT",properties:{word:STR,tip:STR},required:["word","tip"]}},voices:{type:"INTEGER"},playback:{type:"BOOLEAN"},other_person:{type:"BOOLEAN"},suspect_uz:STR,note_uz:STR},required:["ref","coverage","pron","fluency","wrong","voices","playback","other_person","suspect_uz","note_uz"]};
async function tgFileB64(env, file_id, max = 15e6){
  const f = await tg(env, "getFile", {file_id}); if (!f.ok || !f.result.file_path || (f.result.file_size || 0) > max) return null;
  const r = await fetch(`https://api.telegram.org/file/bot${env.TG_TOKEN}/${f.result.file_path}`); if (!r.ok) return null;
  const u8 = new Uint8Array(await r.arrayBuffer()); let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return {data: btoa(s), path: f.result.file_path};
}
const audioMime = (m, path) => (m && m.mime_type) || (/\.mp3$/i.test(path) ? "audio/mpeg" : /\.m4a$/i.test(path) ? "audio/mp4" : /\.wav$/i.test(path) ? "audio/wav" : "audio/ogg");
async function checkShadowing(env, g, hp, s, msg, studs){
  const it = hp.items.find(i => i.type === "shadowing"); const media = msg.voice || msg.audio || msg.document;
  const reply = async (text) => { if (msg._am) { const e = await tg(env, "editMessageText", {chat_id: g.id, message_id: msg._am, text, parse_mode: "HTML", disable_web_page_preview: true}); if (e.ok) return e; } // kechasi: "Qabul qildim" xabarining o'rniga
    return toTopic(env, g.id, msg.message_thread_id || s.thread, text, {reply_to_message_id: msg.message_id, allow_sending_without_reply: true}); };
  const T0 = (msg._am || msg._rg) && msg.date ? msg.date * 1000 : Date.now(); // topshirilgan vaqt hisoblanadi
  // forward ruxsat: ikkinchi telefondan yozib yuborish mumkin. Kanal/guruhdan olingan tayyor audio — shubhali.
  const fo = msg.forward_origin; const fromChannel = !!(fo && (fo.type === "channel" || fo.type === "chat")) || !!msg.forward_from_chat;
  { const sub0 = await J(env, hsubKey(hp, s.id), null); const x0 = sub0 && sub0.it[it.id]; if (media.file_unique_id && x0 && (x0.list || []).some(e => e.fu === media.file_unique_id)) return; } // shu audio allaqachon tekshirilgan — qayta javob yo'q
  const mine = await tgFileB64(env, media.file_id); if (!mine) return reply("⚠️ Audio juda katta yoki yuklab bo'lmadi. Iltimos, qisqaroq ovozli xabar yuboring.");
  hp.refs = await hpRefs(env, g.id, hp); const parts = []; const refs = (hp.refs || []).slice(0, 4);
  for (const [i, r] of refs.entries()) { const a = await tgFileB64(env, r.file_id); if (a) { parts.push({text: `ORIGINAL ${i + 1} — "${r.name}":`}); parts.push({inline_data: {mime_type: r.mime || audioMime(null, a.path), data: a.data}}); } }
  if (parts.length && it && refs.length < (it.count || 1)) parts.push({text: `NOTE: the teacher assigned ${it.count} audios but only ${refs.length} original(s) are given above. If the STUDENT clearly repeats an English text that is NOT one of these originals, it is one of the MISSING assigned audios: set ref=0, rate pron and fluency honestly, and set coverage = how complete and natural the reading sounds (NOT 0 just because the original is missing). Say nothing about using the wrong audio.`});
  if (!parts.length) parts.push({text: "(No original audio is available — judge only pronunciation and fluency; ref=0, coverage = estimate of how complete and natural the passage sounds.)"});
  if (s.vf && s.vf !== media.file_id) { const old = await tgFileB64(env, s.vf, 4e6); if (old) { parts.push({text: "EARLIER recording of the same student (voice comparison only):"}); parts.push({inline_data: {mime_type: "audio/ogg", data: old.data}}); } }
  parts.push({text: `STUDENT recording${msg.caption ? ` (caption: "${clean(msg.caption, 80)}")` : ""}:`}); parts.push({inline_data: {mime_type: audioMime(media, mine.path), data: mine.data}});
  let r; try { r = await gemini(env, kSys(SH_SYS, g), parts, SH_SCHEMA, 0.1); } catch (e) { if (!msg._notified) await reply("⏳ AI hozir band — shadowing'ingiz navbatga qo'yildi. AI bo'shashi bilan o'zim tekshirib, javobini shu yerga yozaman 📡"); const x = new Error("busy"); x.busy = true; throw x; }
  const cov = Math.round(Math.max(0, Math.min(100, +r.coverage || 0))), pron = Math.round(Math.max(0, Math.min(100, +r.pron || 0))), flu = Math.round(Math.max(0, Math.min(100, +r.fluency || 0)));
  let refName = r.ref > 0 && refs[r.ref - 1] ? refs[r.ref - 1].name : (msg.caption || "");
  const sus = !!(r.other_person || fromChannel);
  const onlyOrig = r.student_voice === false || (r.playback && (r.voices || 1) <= 1 && r.student_voice !== true);
  if (onlyOrig) return reply("🎧 Bu asl audio ekan — o'quvchi ovozi eshitilmadi. Endi uni tinglab, <b>o'zingiz takrorlab</b> ovozli xabar yuboring 🎙");
  const counted = cov >= 40;
  const k = hsubKey(hp, s.id); const sub = await J(env, k, {it: {}}); const x = sub.it[it.id] = sub.it[it.id] || {n: 0, refs: [], best: null, list: []};
  if (media.file_unique_id && (x.list || []).some(e => e.fu === media.file_unique_id)) return; // parallel takror
  const fewer = refs.length < (it.count || 1); // asl audiolar sonidan ko'proq shadowing so'ralgan — mashqlarni nomi bo'yicha ajratib bo'lmaydi
  if (!fewer && counted && refName && x.refs.includes(refName) && refs.length > 1) { // AI allaqachon hisoblangan mashqni tanladi — davomiyligi eng yaqin, hali hisoblanmagan mashqqa o'tkazamiz
    const d = +media.duration || 0; const free = refs.filter(z => !x.refs.includes(z.name));
    if (free.length) refName = free.sort((a, b) => Math.abs((+a.dur || 0) - d) - Math.abs((+b.dur || 0) - d))[0].name; }
  const key = (!fewer && refName) ? refName : ("#" + (media.file_unique_id || (x.list.length + 1))); // har audio uchun o'z kaliti (asl kam bo'lsa — har yozuv alohida sanaladi, biri yo'qolmaydi)
  if (counted && !x.refs.includes(key)) { x.refs.push(key); x.n = x.refs.length; if (x.n >= it.count && !x.doneAt) x.doneAt = T0; }
  x.best = Math.max(x.best || 0, Math.round((cov + pron) / 2)); x.list.push({at: T0, ref: key, cov, pron, flu, sus, fu: media.file_unique_id || ""}); x.list = x.list.slice(-10);
  await PUT(env, k, sub, {expirationTtl: 30 * 86400});
  if (msg.voice) { const studsAll = studs || await getStudents(env); const ss = studsAll.find(y => y.id === s.id); if (ss && !ss.vf) { ss.vf = msg.voice.file_id; await PUT(env, "students", studsAll); } }
  const bar = v => v >= 85 ? "🟢" : v >= 65 ? "🟡" : v >= 40 ? "🟠" : "🔴";
  let t = `📡 <b>Shadowing${refName ? " — " + H(refName) : ""}</b> ${counted ? "✅" : "🔁"}\n${bar(cov)} To'liqlik: <b>${cov}%</b>\n${bar(pron)} Talaffuz: <b>${pron}%</b>\n${bar(flu)} Ravonlik: <b>${flu}%</b>`;
  if ((r.wrong || []).length) t += `\n\n❗ <b>Xato so'zlar:</b>\n` + r.wrong.slice(0, 8).map(w => `• <b>${H(w.word)}</b> — ${H(w.tip)}`).join("\n");
  if (r.note_uz) t += `\n\n💬 ${H(r.note_uz)}`;
  t += counted ? `\n\n📋 Shadowing: <b>${x.n}/${it.count}</b>${x.n >= it.count ? " — bajarildi! 🎉" : ""}` : `\n\n🔁 Hisobga olinmadi: matnning ko'p qismi aytilmagan. Qaytadan, to'liq yozib yuboring.`;
  await reply(t);
  if (sus) for (const id of await staffIds(env, g)) await pm(env, id, `⚠️ <b>Shubhali shadowing</b> — ${H(s.name)} (${H(g.title)})\n${r.playback ? "🔊 Asl audio o'ynatilgan bo'lishi mumkin\n" : ""}${(r.voices || 1) > 1 ? `👥 ${r.voices} xil ovoz eshitildi\n` : ""}${r.other_person ? "🧑‍🤝‍🧑 Ovoz oldingi yozuvlariga o'xshamaydi\n" : ""}${fromChannel ? "📢 Audio kanal yoki boshqa guruhdan forward qilingan\n" : ""}${msg.audio && !msg.voice ? "📁 Ovozli xabar emas, audio fayl yuklangan\n" : ""}${r.suspect_uz ? "💬 " + H(r.suspect_uz) : ""}\n<i>AI taxmini — tekshirib ko'ring.</i>`);
}

/* ---------------- Natijalar / davomat matnlari ---------------- */
async function hwRec(env, kind, gid, v){ // har guruhga berilgan vazifalar tarixi (Exam uchun savol tanlashda) — faqat savollar to'plami o'zgarsa yoziladi
  if (!v || !v.ids || !v.ids.length || !gid || gid === "*") return; try { const key = `hwh:${kind}:${gid}`; const L0 = await J(env, key, []);
    const same = L0.find(x => x.at === v.at); const sig = a => [...a].sort().join(",");
    if (same) { if (sig(same.ids) === sig(v.ids) && same.title === v.title && (same.due || null) === (v.due || null)) return; Object.assign(same, {title: v.title, ids: v.ids.slice(0, 40), due: v.due || null}); }
    else L0.unshift({at: v.at || Date.now(), title: v.title || "Uyga vazifa", ids: v.ids.slice(0, 40), due: v.due || null});
    await PUT(env, key, L0.slice(0, 80)); } catch (_) {} }
const examOpen = (e, now) => e.active && (!e.from || now >= e.from) && (!e.due || now <= e.due); // ochiq + vaqt oralig'ida
const examFor = (e, gid) => !e.gids || !e.gids.length || (gid != null && e.gids.includes(gid)); // guruh tanlanmagan — hamma uchun
async function hwOf(env, kind, gid){ const h = await J(env, `hw:${kind}:${gid}`, null); if (h && h.ids && h.ids.length) return h; const l = await J(env, "hw:" + kind, null); return hwFor(l, gid) ? l : null; }
async function latestHw(env, gid){ const o = {}; for (const k of KINDS) o[k] = gid ? await hwOf(env, k, gid) : await J(env, "hw:" + k, null); return o; }
const hwFor = (hw, gid) => hw && hw.ids && hw.ids.length && (!hw.groups || !hw.groups.length || hw.groups.includes(gid));
function hwFrom(g, hw){ if (hw.from) return hw.from; const days = (g && g.days) || []; let dk = dayKey(hw.at); for (let i = 0; i < 7 && days.length && !days.includes(wdOf(dk)); i++) dk = addDays(dk, -1); return Math.min(hw.at, g && days.length ? atLocal(dk, lessonStart(g)) : hw.at - 864e5); }
function subOf(prof, kind, hw, g){ const from = hwFrom(g, hw) - 5 * 60e3; // vazifa qayta saqlansa ham: shu vazifa davrida "Uyga vazifa" rejimida topshirilgan har qanday natija hisob
  const e = (prof.h || []).filter(e => e.k === kind && (e.hw === hw.at || (e.at >= from && (!e.hw || e.hw >= from)))).sort((a, b) => b.at - a.at)[0] || null;
  return e && hw.due ? {...e, late: e.at > hw.due} : e; }
const fmtLeft = ms => { ms = Math.max(0, ms); let h = Math.floor(ms / 3600e3), m = Math.round(ms % 3600e3 / 60e3); if (m === 60) { h++; m = 0; } return h ? `${h} soat${m ? " " + m + " daqiqa" : ""}` : `${Math.max(1, m)} daqiqa`; };
const recentHp = async (env, g) => { const hp = await J(env, "hp:" + g.id, null); return hp && Date.now() - hp.at < 10 * 864e5 ? hp : null; };
async function resultsText(env, g){
  const hp = await recentHp(env, g); if (hp) return hpSummary(env, g, hp, hp.st === "done");
  const studs = (await getStudents(env)).filter(s => s.gid === g.id);
  const hws = await latestHw(env, g.id); const act = KINDS.filter(k => hws[k]);
  if (!act.length) return `📊 <b>${H(g.title)}</b>\nHozircha bu guruhga vazifa berilmagan.`;
  let t = `📊 <b>NATIJALAR — ${H(g.title)}</b>\n`;
  for (const k of act) t += `${KIND_UZ[k]}: ${H(hws[k].title)}${hws[k].due ? ` · ⏰ muddat ${ddmm(hws[k].due)} ${hhmm(hws[k].due)}` : ""}\n`;
  t += "\n"; let done = 0;
  for (const [i, s] of studs.entries()) {
    const p = await getProfile(env, s.id); let full = true;
    const cells = act.map(k => { const e = subOf(p, k, hws[k], g); if (!e) { full = false; return `${k === "writing" ? "✍️" : "🎤"}❌`; }
      return `${k === "writing" ? "✍️" : "🎤"}${e.late ? "⏰" : "✅"} ${fmtN(e.tot)}/${e.max}`; });
    if (full) done++;
    t += `${i + 1}. ${H(s.name)} — ${cells.join(" · ")}\n`;
  }
  return t + `\n📌 To'liq topshirdi: <b>${done}/${studs.length}</b>\n✅ vaqtida · ⏰ kech, ammo topshirdi · ❌ topshirmadi`;
}
const fmtN = x => String(Math.round((+x || 0) * 2) / 2);
async function davomatText(env, g, why){
  const studs = (await getStudents(env)).filter(s => s.gid === g.id);
  const day = await J(env, `gr:${g.id}:${dayKey()}`, {});
  let present = 0;
  const now = Date.now(), hpC = await J(env, "hp:" + g.id, null), hwsC = await latestHw(env, g.id); const lines = [];
  for (const [i, s] of studs.entries()) { const rec = day[s.id]; const hw = rec && rec.st ? null : await hwStatus(env, g, s, hpC, hwsC, now);
    const m = dayMark(rec, hw ? hw.sc : null); if (m.startsWith("✅")) present++; lines.push(`${i + 1}. ${H(s.name)} ${m}`);
    if (why) { const parts = []; if (rec && !rec.st) { for (const [k, v] of Object.entries(rec.it || {})) if (v.l != null) parts.push(`${ITEM_UZ[k] || k}: ${LV_NAME(v.l)}`);
        for (const x of Object.values(rec.res || {})) parts.push(`${String(x.f || "test").split(":")[0].slice(0, 30)}: ${x.ty === "praise" ? "a'lo" : x.ty === "scold" ? "past" : "o'rtacha"}`); }
      if (hw) parts.push("vazifa: " + hw.line.replace(/<[^>]+>/g, "").replace(/^📋 Uyga vazifa:\s*/, "").split("\n").filter(Boolean).map(z => z.split(" ")[0]).join("")); 
      why.push(`${m.split(" ").pop()} <b>${H(first(s.name))}</b> — ${rec && rec.st ? "kelmagan" : parts.length ? H(parts.join(" · ")) : "baho yo'q"}`); } }
  const pct = studs.length ? Math.round(present / studs.length * 100) : 0;
  return `#attendance\n👨‍🏫 Teacher: ${H(g.teacher || "A. Ozodbek")}\n🕘 Time: ${H(g.time || "16:00-18:00")}\n📅 Date: ${ddmmyyyy(Date.now())}${g.days && g.days.length ? "\n" + g.days.map(d => DAY_EN[d]).join("-") : ""}\n\n${lines.join("\n")}\n\n${pct}%`;
}
async function holatText(env, g){
  const hp = await recentHp(env, g); if (hp) return hpSummary(env, g, hp, false);
  const studs = (await getStudents(env)).filter(s => s.gid === g.id); const hws = await latestHw(env, g.id);
  const act = KINDS.filter(k => hws[k]); if (!act.length) return "Hozir faol vazifa yo'q.";
  let t = `🔎 <b>${H(g.title)} — vazifa holati</b>\n`;
  for (const s of studs) { const p = await getProfile(env, s.id); t += `${H(s.name)} — ${act.map(k => { const e = subOf(p, k, hws[k], g); return `${k === "writing" ? "✍️" : "🎤"}${e ? (e.late ? "⏰" : "✅") : "❌"}`; }).join(" · ")}${s.thread ? "" : " ⚠️ topic ulanmagan"}\n`; }
  return t + `\n(${act.map(k => KIND_UZ[k]).join(" · ")})`;
}
async function pinText(env, g){
  const studs = (await getStudents(env)).filter(s => s.gid === g.id);
  return `🔑 <b>${H(g.title)} — PIN kodlar</b>\n\n` + studs.map((s, i) => `${i + 1}. ${s.frozen ? "❄️ " : ""}${H(s.name)} — <code>${s.pin}</code>${s.thread ? "" : " ⚠️"}`).join("\n") +
    `\n\nSayt: Checker → Writing/Speaking → PIN kodni kiritadi.\n⚠️ = topic hali ulanmagan · ❄️ = muzlatilgan`;
}

/* ---------------- Haftalik hisobot ---------------- */
const WEEK = 7 * 864e5;
const BAD_SP = e => e.k === "speaking" && e.at >= Date.UTC(2026, 10, 11, 19) && e.at < Date.UTC(2026, 10, 12, 7, 20); // 12.11.2026 12:20 gacha xato baholangan speakinglar — statistikaga kirmaydi
function weekStats(prof, grades, from, to){
  const h = (prof.h || []).filter(e => e.at >= from && e.at < to && !BAD_SP(e) && !e.q);
  const sp = h.filter(e => e.k === "speaking").map(e => e.tot / (e.max || 5) * 100);
  const wr = h.filter(e => e.k === "writing").map(e => e.tot / (e.max || 10) * 100);
  const days = grades.filter(([t]) => t >= from && t < to).map(([, r]) => r);
  const att = days.length ? days.filter(r => !r || !r.st).length / days.length * 100 : null;
  const ds = days.map(dayScore).filter(x => x !== null);
  const hw = (prof.hwc || []).filter(e => e.at >= from && e.at < to).map(e => e.total ? e.done / e.total * 100 : 0);
  return {sp: avg(sp), wr: avg(wr), att, dars: ds.length ? avg(ds) / 5 * 100 : null, hw: avg(hw), n: h.length};
}
const arrow = (a, b) => a == null || b == null ? "" : a - b > 3 ? " ↑" : b - a > 3 ? " ↓" : " →";
async function weeklyReport(env, g){
  const studs = (await getStudents(env)).filter(s => s.gid === g.id); if (!studs.length) return;
  const now = Date.now(), W = 6;
  const grDays = [];
  for (let i = 0; i < W * 7; i++) { const t = now - i * 864e5; const d = await env.KV.get(`gr:${g.id}:${dayKey(t)}`); if (d) grDays.push([t, JSON.parse(d)]); }
  const rows = [], charts = [];
  for (const s of studs) {
    const p = await getProfile(env, s.id); const gr = grDays.filter(([, d]) => d[s.id] !== undefined).map(([t, d]) => [t, d[s.id]]);
    const weeks = []; for (let w = W - 1; w >= 0; w--) weeks.push(weekStats(p, gr, now - (w + 1) * WEEK, now - w * WEEK));
    const cur = weeks[W - 1], prev = weeks[W - 2];
    const all = x => [x.sp, x.wr, x.dars, x.hw].filter(v => v != null);
    rows.push({s, cur, prev, score: all(cur).length ? avg(all(cur)) : null, pscore: all(prev).length ? avg(all(prev)) : null});
    charts.push({s, weeks});
  }
  const f = v => v == null ? "—" : Math.round(v) + "%";
  let t = `📈 <b>HAFTALIK HISOBOT — ${H(g.title)}</b>\n🗓 ${ddmm(now - WEEK + 864e5)} – ${ddmm(now)}\n\n`;
  rows.forEach((r, i) => { t += `${i + 1}. <b>${H(r.s.name)}</b>${arrow(r.score, r.pscore)}\n   🎤 ${f(r.cur.sp)}${arrow(r.cur.sp, r.prev.sp)} · ✍️ ${f(r.cur.wr)}${arrow(r.cur.wr, r.prev.wr)} · 📝 ${f(r.cur.hw)}${arrow(r.cur.hw, r.prev.hw)} · 📋 ${f(r.cur.att)} · 🎯 ${f(r.cur.dars)}${arrow(r.cur.dars, r.prev.dars)}\n`; });
  const ranked = rows.filter(r => r.score != null).sort((a, b) => b.score - a.score);
  const grow = rows.filter(r => r.score != null && r.pscore != null).sort((a, b) => (b.score - b.pscore) - (a.score - a.pscore));
  if (ranked[0]) t += `\n🏆 Hafta yulduzi: <b>${H(ranked[0].s.name)}</b> (${f(ranked[0].score)})`;
  if (grow[0] && grow[0].score - grow[0].pscore > 3) t += `\n🚀 Eng ko'p o'sgan: <b>${H(grow[0].s.name)}</b> (+${Math.round(grow[0].score - grow[0].pscore)}%)`;
  const down = grow.filter(r => r.pscore - r.score > 3).map(r => H(r.s.name));
  if (down.length) t += `\n📉 E'tibor kerak: ${down.join(", ")}`;
  t += `\n\n🎤 Speaking · ✍️ Writing · 📝 Uy vazifasi · 📋 Davomat · 🎯 Darsdagi baholar\n↑ o'sdi · ↓ tushdi · → o'zgarmadi`;
  await toTopic(env, g.id, g.res, t);
  const labels = []; for (let w = W - 1; w >= 0; w--) labels.push(ddmm(now - w * WEEK));
  const media = charts.map(c => {
    const ds = [["Speaking","#2E7D32","sp"],["Writing","#1565C0","wr"],["Uy vazifasi","#00838F","hw"],["Darsdagi baho","#EF6C00","dars"],["Davomat","#8E24AA","att"]]
      .map(([l, col, k]) => ({label: l, data: c.weeks.map(w => w[k] == null ? null : Math.round(w[k])), borderColor: col, backgroundColor: col, fill: false, spanGaps: true, borderWidth: 3, pointRadius: 4}));
    const cfg = {type:"line", data:{labels, datasets: ds}, options:{title:{display:true, text: c.s.name + " — oxirgi 6 hafta", fontSize: 18}, legend:{position:"bottom"}, scales:{yAxes:[{ticks:{min:0, max:100, stepSize:20}}]}}};
    return {type:"photo", media: "https://quickchart.io/chart?w=700&h=420&bkg=white&c=" + encodeURIComponent(JSON.stringify(cfg)), caption: `📈 ${c.s.name}`};
  });
  for (let i = 0; i < media.length; i += 10) {
    const chunk = media.slice(i, i + 10); const th = g.res > 1 ? g.res : undefined;
    await tg(env, chunk.length > 1 ? "sendMediaGroup" : "sendPhoto", chunk.length > 1 ? {chat_id: g.id, message_thread_id: th, media: chunk} : {chat_id: g.id, message_thread_id: th, photo: chunk[0].media, caption: chunk[0].caption});
  }
}

/* ➕ Guruhni ro'yxatdan tanlab ulash: Telegram o'zi o'qituvchi admin bo'lgan guruhlarni ko'rsatadi va botni kerakli huquqlar bilan admin qiladi */
const LNK_NO = "❌ Bekor qilish";
const ADM = o => ({is_anonymous: false, can_manage_chat: false, can_delete_messages: false, can_manage_video_chats: false, can_restrict_members: false, can_promote_members: false, can_change_info: false, can_invite_users: false, can_post_stories: false, can_edit_stories: false, can_delete_stories: false, can_pin_messages: false, can_manage_topics: false, ...o});
async function linkAsk(env, r){
  const bot = ADM({can_manage_chat: true, can_delete_messages: true, can_invite_users: true, can_pin_messages: true, can_manage_topics: true});
  return pm(env, r.uid, "➕ <b>Guruhni ulash</b>\n\nPastdagi <b>📋 Guruhni tanlash</b> tugmasini bosing — Telegram siz admin bo'lgan guruhlar ro'yxatini ochadi. Guruhni tanlang va botni admin qilishga rozilik bering — qolganini bot o'zi qiladi.\n\n<i>Guruhda Topics yoqilgan bo'lishi kerak. Ro'yxatda guruh ko'rinmasa — siz u yerda «admin qo'shish» huquqiga ega emassiz.</i>",
    {reply_markup: {keyboard: [[{text: "📋 Guruhni tanlash", request_chat: {request_id: 1, chat_is_channel: false, user_administrator_rights: ADM({can_promote_members: true}), bot_administrator_rights: bot, request_title: true}}], [{text: LNK_NO}]], resize_keyboard: true, one_time_keyboard: true}}); }
async function linkDone(env, r, cs){
  const gid = String(cs.chat_id); const title = cs.title || "Guruh";
  await pm(env, r.uid, `⏳ <b>${H(title)}</b> tekshirilmoqda…`, {reply_markup: {remove_keyboard: true}});
  const me = await tg(env, "getMe", {}); const bm = me && me.result ? await tg(env, "getChatMember", {chat_id: gid, user_id: me.result.id}) : null; const st = bm && bm.result && bm.result.status;
  if (st !== "administrator") return pm(env, r.uid, `⚠️ Bot <b>${H(title)}</b> guruhida hali <b>admin</b> emas.\nGuruh → ✏️ Edit → Administrators → Add Admin → botni tanlang. Shundan keyin guruh shu yerda o'zi paydo bo'ladi.`);
  let gs = await getGroups(env); let g = gs.find(x => x.id === gid); if (!g) { await sleep(3000); gs = await getGroups(env); g = gs.find(x => x.id === gid); } // Telegram «bot qo'shildi» xabarini ham yuboradi — ikki marta ulanmasin
  if (!g) return onMember(env, {chat: {id: +gid, type: "supergroup", title, is_forum: true}, from: {id: +r.uid}, new_chat_member: {status: "administrator"}}); // yangi guruh — odatiy ulash (Yangi/Eski → sozlash)
  if (g.active === false) { g.active = true; await PUT(env, "groups", gs); }
  if (!r.admin) { const ts = await getTeachers(env); const t = ts.find(x => x.id === r.t.id); if (t && !(t.groups || []).includes(gid)) { t.groups = [...(t.groups || []), gid]; await PUT(env, "teachers", ts); } }
  await pm(env, r.uid, `✅ <b>${H(g.title)}</b> — sizga biriktirildi va bot admin.`); return mainMenu(env, await roleOf(env, r.uid)); }
/* ---------------- Bot: menyular ---------------- */
async function myGroups(env, r){ return (await getGroups(env)).filter(g => g.active !== false && canG(r, g)); }
async function mainMenu(env, r, edit){
  const all = await myGroups(env, r); const gs = r.admin ? all.filter(g => ownerOwn(env, g)) : all; const studs = await getStudents(env); const tgN = all.length - gs.length; // o'qituvchilar ulagan guruhlar — 👩‍🏫 O'qituvchilar ichida
  const text = gs.length ? `👩‍🏫 <b>Support Teacher</b>${r.admin ? "" : ` · ${H(r.name)}`}\nGuruhni tanlang:` : `👩‍🏫 <b>Support Teacher</b>\nHali guruh yo'q.\n\nBotni guruhga qo'shing va <b>admin</b> qiling — guruh shu yerda o'zi paydo bo'ladi.`;
  const rows = gs.map(g => [{text: `📚 ${g.title} (${studs.filter(s => s.gid === g.id).length})`, callback_data: "g:" + g.id}]);
  { const by = r.admin ? "admin" : r.t.id; const nc = (await getCands(env)).filter(c => c.by === by).length; rows.push([{text: `👤 Talabgorlar (${nc})`, callback_data: "cl"}]); }
  rows.push([{text: "➕ Guruhni ulash (ro'yxatdan tanlash)", callback_data: "lnk"}]);
  if (r.admin) rows.push([{text: `👩‍🏫 O'qituvchilar${tgN ? ` · ularning guruhlari (${tgN})` : ""}`, callback_data: "tl"}]);
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, text, kb(rows));
}
/* O'qituvchiga ko'rinadigan guruh tugmalari — bosh admin o'qituvchi kartasida tanlaydi (t.btn; yo'q = hammasi) */
const GBTN = [["fb", "📝 Darsdan keyin feedback"], ["spd", "🎙 Speaking kuni"], ["res", "📊 Natijalar"], ["dav", "📋 Davomat"], ["hol", "🔎 Holat"], ["pin", "🔑 PIN kodlar"], ["frz", "❄️ Muzlatish (pauza)"], ["lvm", "🚪 Guruhdan chiqarish"], ["gro", "🧭 O'sish nazorati"], ["mvg", "➡️ Boshqa guruhga ko'chirish"], ["wk", "📈 Haftalik hisobot"], ["set", "⚙️ Sozlamalar"]];
const canB = (r, k) => !!(r && (r.admin || !r.t.btn || r.t.btn.includes(k)));
const ownerOwn = (env, g) => !g.by || String(g.by) === String(env.OWNER_ID); // bosh admin o'zi ulagan (yoki eski) guruh
function groupKb(g, r){
  const rows = [[{text:"📝 Darsdan keyin feedback", callback_data:"fb:" + g.id}], [{text:"🎙 Speaking kuni", callback_data:"spd:" + g.id}],
    [{text:"📊 Natijalar", callback_data:"res:" + g.id}, {text:"📋 Davomat", callback_data:"dav:" + g.id}],
    [{text:"🔎 Holat", callback_data:"hol:" + g.id}, {text:"🔑 PIN kodlar", callback_data:"pin:" + g.id}],
    [{text:"❄️ Muzlatish (pauza)", callback_data:"frz:" + g.id}, {text:"🚪 Guruhdan chiqarish", callback_data:"lvm:" + g.id}],
    [{text:"🧭 O'sish nazorati (5 ko'nikma)", callback_data:"gro:" + g.id}],
    [{text:"➡️ O'quvchilarni boshqa guruhga ko'chirish", callback_data:"mvg:" + g.id}],
    [{text:"📈 Haftalik hisobot", callback_data:"wk:" + g.id}, {text:"💡 Tavsiyalar", callback_data:"ins:" + g.id}, {text:"⚙️ Sozlamalar", callback_data:"set:" + g.id}]].map(row => row.filter(b => canB(r, b.callback_data.split(":")[0]))).filter(row => row.length);
  if (r.admin) rows.push([{text:"🗑 Guruhni yopish", callback_data:"del1:" + g.id}]);
  rows.push([{text:"⬅️ Orqaga", callback_data:"menu"}]); return kb(rows);
}
async function groupMenu(env, r, g, edit){
  const n = (await getStudents(env)).filter(s => s.gid === g.id); const ts = (await getTeachers(env)).filter(t => (t.groups || []).includes(g.id));
  const hp = await recentHp(env, g);
  const text = `📚 <b>${H(g.title)}</b>\n👥 ${n.length} ta o'quvchi · 🔗 ${n.filter(s => s.thread).length} ta topic ulangan${g.quiet ? "\n🔕 Eslatmalar o'chiq" : ""}\n` +
    `🗓 Darslar: ${g.days && g.days.length ? g.days.map(d => DAY_UZ[d]).join(", ") : "noma'lum (davomat postidan o'rganiladi)"} · ${H(g.time || "16:00-18:00")}\n` +
    `👩‍🏫 O'qituvchi: ${ts.length ? ts.map(t => H(t.name)).join(", ") : "siz"}\n📋 Homework: ${hp ? `${ddmm(hp.at)} (${hp.st === "done" ? "yakunlangan" : hp.st === "draft" ? "tasdiq kutilmoqda" : "faol"})` : "yo'q"}\n\n` +
    `📚 Asosiy kitob: ${g.book ? BK_GB[g.book] : "tanlanmagan"}\n` + `Results: ${g.res ? "✅" : "❌"} · Davomat: ${g.dav ? "✅" : "❌"} · Kun e'tirozi: ${g.kun ? "✅" : "❌"} · Homework: ${g.hwt ? "✅" : "—"}`;
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...groupKb(g, r)}) : pm(env, r.uid, text, groupKb(g, r));
}
const settingsText = g => `⚙️ <b>${H(g.title)}</b> — sozlamalar\n\n📊 Guruh darajasi: <b>${grpLvl(g)}</b>${g.lvl ? "" : " <i>(taxminiy — pastdagi tugmadan aniq tanlang)</i>"}\n<i>Kunlik challenge va mashqlar shu darajaga mos bo'ladi. Natijasi 2 hafta a'lo bo'lgan o'quvchining darajasi o'zi oshadi (C2 gacha); ko'pchilik oshsa — guruh darajasi ham.</i>\n\n📚 Asosiy kitob: <b>${g.book ? BK_GB[g.book] : "tanlanmagan"}</b>\n<i>#Homework'da kitob nomi yozilmasa, bot shu kitobni oladi. Nomi yozilsa — yozilgani.</i>\n\n${isKids(g) ? "🧸 Guruh turi: <b>Kids</b> — bot bolajon ohangda gapiradi, natija ball + ⭐ bilan." : "🎓 Guruh turi: <b>Classic</b> — hozirgidek."}\n📨 Hisobot va eslatmalar: <b>${g.solo ? "faqat biriktirilgan o'qituvchiga" : "biriktirilgan o'qituvchi + bosh admin"}</b>`;
function settingsKb(g){
  const bb = (k, t) => ({text: (g.book === k || (!g.book && k === "0") ? "✅ " : "") + t, callback_data: "gbk:" + k + ":" + g.id});
  return kb([[bb("M", "📕 Master"), bb("F", "📗 Foundation"), bb("0", "✖️ Yo'q")], [{text:"🔗 Kun e'tirozi topic", callback_data:"w:kun:" + g.id}], [{text:"🔗 Results topic", callback_data:"w:res:" + g.id}], [{text:"🔗 Davomat topic", callback_data:"w:dav:" + g.id}], [{text:"🔗 Homework topic", callback_data:"w:hwt:" + g.id}],
    [{text:"👥 O'quvchilar qo'shish", callback_data:"w:list:" + g.id}], [{text:"🔗 Ulanmagan topiclarni ulash", callback_data:"w:links:" + g.id}], [{text:"🆕 Topicsiz o'quvchilarga topic ochish", callback_data:"mkt:" + g.id}],
    [{text: g.quiet ? "🔔 Eslatmalarni yoqish" : "🔕 Eslatmalarni o'chirish", callback_data:"quiet:" + g.id}],
    [{text: (isKids(g) ? "" : "✅ ") + "🎓 Classic", callback_data:"gkind:c:" + g.id}, {text: (isKids(g) ? "✅ " : "") + "🧸 Kids", callback_data:"gkind:k:" + g.id}],
    ...[GLV.slice(0, 4), GLV.slice(4)].map(row => row.map(l => ({text: (grpLvl(g) === l ? (g.lvl ? "✅ " : "≈ ") : "") + l, callback_data: "glv:" + l + ":" + g.id}))),
    [{text: g.solo ? "📨 Hisobotlar: faqat biriktirilgan o'qituvchiga ✅" : "📨 Hisobotlar: bosh admin ham oladi", callback_data:"gsolo:" + g.id}], [{text:"⬅️ Orqaga", callback_data:"g:" + g.id}]]);
}
const ASK = {
  kun: "📌 <b>Kun e'tirozi</b> topic linkini yuboring.\n\n<i>Topic nomini bosib turing (telefonda) yoki o'ng tugma (kompyuterda) → «Copy link».</i>",
  res: "📊 <b>Results</b> topic linkini yuboring.",
  dav: "📋 <b>Davomat</b> topic linkini yuboring.",
  hwt: "📝 <b>Homework</b> topic linkini yuboring. (Ixtiyoriy: #Homework yozilgan postni bot o'zi ham topadi.)",
  list: "👥 <b>YANGI o'quvchilar ro'yxatini</b> yuboring — har qatorda bitta ism. Xohlasangiz yoniga topic linki:\n\n<code>Aziza Karimova\nBexruz Islomjonov - https://t.me/c/4306427312/41</code>\n\n↪️ Boshqa guruhdan o'tadiganlarni bu yerga YOZMANG — ular «➡️ O'quvchilarni ko'chirish» bilan o'tkaziladi (PIN va natijalari saqlanadi).\nYangi o'quvchi yo'q bo'lsa: <code>0</code>",
  tname: "👩‍🏫 Yangi o'qituvchining <b>ism familiyasini</b> yozing:",
  hpfix: "✏️ Nimani tuzatay? Oddiy so'z bilan yozing, masalan:\n<code>2-vazifa rasm emas, ovozli bo'ladi</code>\n<code>4-vazifa muddati juma 18:00</code>"
};
const wizK = uid => "wiz:" + uid;
async function askNextLink(env, w){
  const studs = await getStudents(env); const q = studs.filter(s => s.gid === w.gid && !s.thread && s.thread !== 0);
  if (!q.length) return finishWizard(env, w);
  const s = q[0]; w.step = "links"; w.sid = s.id; await PUT(env, wizK(w.uid), w);
  return pm(env, w.uid, `🔗 <b>${H(s.name)}</b> — topic linkini yuboring.\n(${studs.filter(x => x.gid === w.gid && x.thread).length + 1}/${studs.filter(x => x.gid === w.gid).length})`,
    kb([[{text:"⏭ O'tkazib yuborish", callback_data:"skip"}, {text:"✅ Keyinroq ulayman", callback_data:"wdone"}]]));
}
async function finishWizard(env, w){
  await wizDel(env, w.uid); const g = (await getGroups(env)).find(x => x.id === w.gid); if (!g) return;
  const studs = await getStudents(env); if (studs.some(s => s.thread === 0)) { studs.forEach(s => { if (s.thread === 0) s.thread = null; }); await PUT(env, "students", studs); }
  await pm(env, w.uid, `✅ <b>${H(g.title)}</b> nazoratga olindi!\n\n💡 Davomat topic'iga dars kunlari va vaqtini bir marta yozib qo'ying, masalan:\n<code>Time: 16:00-18:00\nTuesday-Thursday-Saturday</code>\nBot "keyingi darsgacha" muddatini shundan hisoblaydi.`);
  await pm(env, w.uid, await pinText(env, g)); const r = await roleOf(env, w.uid); return r && groupMenu(env, r, g);
}
async function wizardNext(env, w){
  const g = (await getGroups(env)).find(x => x.id === w.gid);
  const order = ["kun", "res", "dav", "list"];
  if (w.flow === "setup") {
    const nx = order.find(k => k === "list" ? !w.listed : !g[k]);
    if (nx) { w.step = nx; await PUT(env, wizK(w.uid), w); return pm(env, w.uid, `<b>${order.indexOf(nx) + 1}/4.</b> ` + ASK[nx]); }
    if (w.type === "new") { await pm(env, w.uid, "🆕 Yangi guruh: o'quvchilar topic'larini guruhda o'zingiz oching. <b>Topic nomi o'quvchi ismi bilan bir xil bo'lsa, bot uni o'zi ulaydi.</b>"); return finishWizard(env, w); }
    return askNextLink(env, w);
  }
  await wizDel(env, w.uid); const r = await roleOf(env, w.uid); return groupMenu(env, r, g);
}
/* --- 👤 Talabgorlar (bot) --- */
async function candsMenu(env, r, edit){
  const by = r.admin ? "admin" : r.t.id; const cs = (await getCands(env)).filter(c => c.by === by).sort((a, b) => b.at - a.at);
  const text = `👤 <b>Talabgorlar</b> — guruhda bo'lmagan o'quvchilar uchun 5 xonali kod.\nNatijalari (sahifalar + video) sizga shu yerga keladi.\n\n` + (cs.length ? cs.slice(0, 30).map((c, i) => `${i + 1}. ${candLine(c)}`).join("\n") : "Hali talabgor yo'q.");
  const rows = cs.slice(0, 30).map(c => [{text: `${c.frozen ? "❄️ " : Date.now() > c.until ? "⌛ " : ""}${c.name} · ${c.code}`, callback_data: "c:" + c.id}]);
  rows.unshift([{text: "➕ Yangi talabgor", callback_data: "ca"}]); rows.push([{text: "⬅️ Orqaga", callback_data: "menu"}]);
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, text, kb(rows));
}
async function candCard(env, r, c, edit){
  const on = x => x ? "✅" : "❌";
  const text = `👤 ${candLine(c)}\n\nRuxsatlar va limitni pastdagi tugmalar bilan o'zgartiring. Talabgor saytda (Checker → Writing/Speaking) shu kodni kiritadi.\n📝 Exam uchun: o'qituvchi panelida imtihon yaratib, guruhlardan «👤 Talabgorlar»ni belgilang.`;
  const rows = [[{text: `📝 Exam ${on(c.perms.exam)}`, callback_data: "cx:" + c.id + ":exam"}, {text: `📚 Baza ${on(c.perms.baza)}`, callback_data: "cx:" + c.id + ":baza"}],
    [{text: "✍️ −1", callback_data: "cn:" + c.id + ":w-"}, {text: `✍️ Writing: ${c.lw} ta`, callback_data: "c:" + c.id}, {text: "✍️ +1", callback_data: "cn:" + c.id + ":w+"}],
    [{text: "🎤 −1", callback_data: "cn:" + c.id + ":s-"}, {text: `🎤 Speaking: ${c.ls} ta`, callback_data: "c:" + c.id}, {text: "🎤 +1", callback_data: "cn:" + c.id + ":s+"}],
    [{text: "⏳ 1 kun", callback_data: "cd:" + c.id + ":1"}, {text: "⏳ 3 kun", callback_data: "cd:" + c.id + ":3"}, {text: "⏳ 7 kun", callback_data: "cd:" + c.id + ":7"}, {text: "⏳ 30 kun", callback_data: "cd:" + c.id + ":30"}],
    [{text: c.frozen ? "▶️ Muzlatishdan chiqarish" : "❄️ Muzlatish", callback_data: "cf:" + c.id}, {text: "🔄 Limitni nolga", callback_data: "cr:" + c.id}],
    [{text: "➡️ Guruhga o'tkazish", callback_data: "cm:" + c.id}, {text: "🔑 Yangi kod", callback_data: "ck:" + c.id}],
    [{text: "🗑 O'chirish", callback_data: "cdel:" + c.id}, {text: "⬅️ Ro'yxat", callback_data: "cl"}]];
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, text, kb(rows));
}
async function freezeMenu(env, r, g, edit){
  const ss = (await getStudents(env)).filter(s => s.gid === g.id);
  const text = `❄️ <b>${H(g.title)} — muzlatish</b>\nMuzlatilgan o'quvchi saytga kirsa: «Siz muzlatilgansiz» deb chiqadi. Bosib yoqing/o'chiring.\n\n${ss.filter(s => s.frozen).length} ta muzlatilgan.`;
  const rows = ss.map(s => [{text: `${s.frozen ? "❄️" : "🟢"} ${s.name}`, callback_data: `fz:${g.id}:${s.id}`}]); rows.push([{text: "⬅️ Orqaga", callback_data: "g:" + g.id}]);
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, text, kb(rows));
}
async function leaveMenu(env, r, g, edit){
  const all = await getStudents(env); const ss = all.filter(s => s.gid === g.id); const nl = all.filter(s => s.gid === "left:" + g.id).length;
  const text = `🚪 <b>${H(g.title)} — guruhdan chiqarish</b>\nChiqariladigan o'quvchini tanlang. Chiqarilgan o'quvchi ro'yxatdan olinadi va saytda <b>avtomatik muzlatiladi</b> (PIN ishlamaydi). Natijalar tarixi saqlanadi.`;
  const rows = ss.map(s => [{text: `🚪 ${s.name}`, callback_data: `lv:${g.id}:${s.id}`}]);
  if (nl) rows.push([{text: `♻️ Chiqarilganlar (${nl})`, callback_data: "lvl:" + g.id}]);
  rows.push([{text: "⬅️ Orqaga", callback_data: "g:" + g.id}]);
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, text, kb(rows));
}
async function leftMenu(env, r, g, edit){
  const ss = (await getStudents(env)).filter(s => s.gid === "left:" + g.id);
  const text = `♻️ <b>${H(g.title)} — chiqarilganlar</b>\n` + (ss.length ? ss.map((s, i) => `${i + 1}. ${H(s.name)} — ${ddmm(s.left)} da chiqarilgan`).join("\n") + "\n\nQaytarish uchun bosing — o'quvchi eski PIN bilan guruhga qaytadi." : "Hech kim chiqarilmagan.");
  const rows = ss.map(s => [{text: `↩️ ${s.name}`, callback_data: `lvb:${g.id}:${s.id}`}]); rows.push([{text: "⬅️ Orqaga", callback_data: "lvm:" + g.id}]);
  return edit ? tg(env, "editMessageText", {chat_id: r.uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, r.uid, text, kb(rows));
}
async function teachersMenu(env, uid, edit){
  const ts = await getTeachers(env); const gs = (await getGroups(env)).filter(g => g.active !== false);
  const text = `👩‍🏫 <b>O'qituvchilar</b>\n\n` + (ts.length ? ts.map((t, i) => `${i + 1}. <b>${H(t.name)}</b> — ${t.tg ? "✅ botga ulangan" : "⏳ hali ulanmagan"}\n     📚 ${(t.groups || []).map(id => H((gs.find(g => g.id === id) || {}).title || "?")).join(", ") || "guruh berilmagan"}`).join("\n") : "Hali o'qituvchi qo'shilmagan.") +
    `\n\nHar bir o'qituvchi o'z kodi bilan saytdagi panelga kiradi va botga shu kodni yuborib ulanadi. Baza hammaga umumiy.`;
  const rows = ts.map(t => [{text: "✏️ " + t.name, callback_data: "t:" + t.id}]); rows.push([{text: "➕ Yangi o'qituvchi", callback_data: "ta"}]); rows.push([{text: "⬅️ Orqaga", callback_data: "menu"}]);
  return edit ? tg(env, "editMessageText", {chat_id: uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, uid, text, kb(rows));
}
async function teacherCard(env, uid, t, edit){
  const gs = (await getGroups(env)).filter(g => g.active !== false);
  const mine = gs.filter(g => (t.groups || []).includes(g.id)); const nb = t.btn ? t.btn.length : GBTN.length;
  const text = `👩‍🏫 <b>${H(t.name)}</b>\n🔑 Kod: <code>${t.code}</code>\n${t.tg ? "✅ Botga ulangan" : "⏳ Botga hali ulanmagan — o'qituvchi botga /start bosib shu kodni yuborsin"}\n\n📂 <b>Guruhlari (${mine.length})</b> — bosib ochish mumkin.\n🔘 Ko'rinadigan tugmalar: <b>${nb}/${GBTN.length}</b>\n\n📚 Pastda — guruh biriktirish (✅ / ▫️):`;
  const rows = mine.map(g => [{text: `📂 ${g.title}`, callback_data: "g:" + g.id}]);
  rows.push([{text: `🔘 Tugmalar sozlamasi (${nb}/${GBTN.length})`, callback_data: "tbm:" + t.id}]);
  gs.forEach(g => rows.push([{text: ((t.groups || []).includes(g.id) ? "✅ " : "▫️ ") + g.title, callback_data: `tg:${t.id}:${g.id}`}]));
  rows.push([{text: "🔑 Yangi kod", callback_data: "tk:" + t.id}, {text: "🗑 O'chirish", callback_data: "td1:" + t.id}]); rows.push([{text: "⬅️ Orqaga", callback_data: "tl"}]);
  return edit ? tg(env, "editMessageText", {chat_id: uid, message_id: edit, text, parse_mode: "HTML", ...kb(rows)}) : pm(env, uid, text, kb(rows));
}
async function onPrivate(env, msg){
  const me = String(msg.from.id); const text = (msg.text || "").trim(); let r = await roleOf(env, me);
  if (!r) { // o'qituvchi kodini yuborsa — ulanadi
    const ts = await getTeachers(env); const t = /^\d{6}$/.test(text) && ts.find(x => x.code === text);
    if (t) { t.tg = me; t.cmd = 0; await PUT(env, "teachers", ts); await pm(env, me, `✅ Xush kelibsiz, <b>${H(t.name)}</b>!\nSiz Support Teacher'ga o'qituvchi sifatida ulandingiz.`);
      await pm(env, env.OWNER_ID, `👩‍🏫 <b>${H(t.name)}</b> botga ulandi.`); return mainMenu(env, await roleOf(env, me)); }
    return pm(env, me, "👩‍🏫 <b>Support Teacher</b>\nBu bot AOK English o'qituvchilari uchun. O'quvchi bo'lsangiz, natijalaringiz guruhdagi topic'ingizga keladi 🙂\n\n👩‍🏫 O'qituvchi bo'lsangiz — 6 xonali kodingizni yuboring.");
  }
  if (!r.admin && r.t.cmd !== 1) { await tg(env, "setMyCommands", {commands: [{command: "start", description: "📡 Bosh menyu"}, {command: "guruhlar", description: "📚 Guruhlarim"}], scope: {type: "chat", chat_id: +me}}).catch(() => {}); const ts = await getTeachers(env); const t = ts.find(x => x.id === r.t.id); if (t) { t.cmd = 1; await PUT(env, "teachers", ts); } } // o'qituvchiga ham «Menu» tugmasi
  if (msg.chat_shared) return linkDone(env, r, msg.chat_shared);
  if (text === LNK_NO) return pm(env, me, "👌 Bekor qilindi.", {reply_markup: {remove_keyboard: true}});
  const w = await wizGet(env, me);
  if (/^#vazifa\b/i.test(text)) { if (w) await wizDel(env, me); return vazifaText(env, r, text); } // tayyor matn — darhol vazifa
  if (/^\/(start|guruhlar|menu)/.test(text)) { if (w) await wizDel(env, me); return mainMenu(env, r); }
  const one = await myGroups(env, r);
  const pickG = async (cmd) => one.length === 1 ? one[0] : (await pm(env, me, "Guruhni tanlang:", kb(one.map(g => [{text: g.title, callback_data: cmd + ":" + g.id}]))), null);
  if (/^\/limit/.test(text)) { const m = await pm(env, me, await limText(env)); if (m && m.ok) { try { await tg(env, "pinChatMessage", {chat_id: me, message_id: m.result.message_id, disable_notification: true}); } catch (e) {}
      const L0 = (await J(env, "limpin", [])).filter(x => x.chat !== me); L0.push({chat: me, mid: m.result.message_id}); await PUT(env, "limpin", L0.slice(-10)); } return; }
  if (/^\/natijalar/.test(text)) { const g = await pickG("res"); return g && cbAction(env, r, "res", g); }
  if (/^\/davomat/.test(text)) { const g = await pickG("dav"); return g && cbAction(env, r, "dav", g); }
  if (/^\/holat/.test(text)) { const g = await pickG("hol"); return g && cbAction(env, r, "hol", g); }
  if (/^\/kitob/.test(text)) { const g = await pickG("set"); return g && pm(env, me, settingsText(g), settingsKb(g)); }
  if (/^\/nazorat/.test(text)) { const g = await pickG("gro"); return g && growMenu(env, r, g); }
  if (/^\/pinlar/.test(text)) { for (const g of one) await pm(env, me, await pinText(env, g)); return; }
  if (/^\/hisobot/.test(text)) { const g = await pickG("wk"); return g && cbAction(env, r, "wk", g); }
  if (/^\/debug/.test(text) && r.admin) { // diagnostika: holat + cron'ni hozir ishga tushirish
    let t = "🛠 <b>Diagnostika</b>\n";
    for (const g of await getGroups(env)) { const hp = await J(env, "hp:" + g.id, null);
      t += `\n<b>${H(g.title)}</b> (${g.id}) hwt=${g.hwt || "-"} dav=${g.dav || "-"} days=${(g.days || []).join(",") || "-"} 👤shaxsiy=${(await hpsIdx(env, g.id)).length}\n hp: ${hp ? `st=${hp.st} items=${hp.items.length} retry=${hp.retry || 0} refs=${(hp.refs || []).length} at=${ddmm(hp.at)} ${hhmm(hp.at)}${hp.err ? "\n err: " + H(hp.err) : ""}` : "yo'q"}\n`; }
    { const gs0 = await J(env, "ghst", null); t += `\n🖼 Feedback render chaqiruvi: ${gs0 ? (gs0.ok ? "✅ ishlayapti (" + ddmm(gs0.t) + " " + hhmm(gs0.t) + ")" : "❌ " + H(gs0.why)) : "hali chaqirilmagan"} · navbatda ${(await J(env, "rnd", [])).length} ta natija`; }
    { const ae = await J(env, "aierr", null); t += `\n\n🤖 AI kalitlari: ${gKeys(env).length} ta${ae ? `\n ⚠️ oxirgi AI muammo (${hhmm(ae.t)}, bugun ${ae.n} marta): ${H(ae.m.slice(0, 200))}` : " · muammo yo'q"}`; }
    { const le = await J(env, "lasterr", null); t += le ? `\n\n🧯 Oxirgi ichki xato (${ddmm(le.t)} ${hhmm(le.t)}):\n<code>${H(le.m.slice(0, 300))}</code>` : "\n\n🧯 Ichki xato yo'q"; }
    { const wi = await tg(env, "getWebhookInfo", {}); if (wi.ok) { const w0 = wi.result; t += `\n\n📡 Webhook: navbatda ${w0.pending_update_count || 0} ta xabar${w0.last_error_message ? `\n ⚠️ oxirgi xato (${hhmm(w0.last_error_date * 1000)}): ${H(w0.last_error_message)}` : " · xato yo'q"}`; } }
    { const studs = await getStudents(env); const me2 = await tg(env, "getMe", {});
      for (const g of await getGroups(env)) { const ss = studs.filter(x => x.gid === g.id); const un = ss.filter(x => !x.thread);
        let adm = "?"; try { const cm = await tg(env, "getChatMember", {chat_id: g.id, user_id: me2.result.id}); adm = cm.ok ? cm.result.status : "❌ " + (cm.description || ""); } catch (e) {}
        const al = await allowedRx(env, g.id); t += `\n\n👥 <b>${H(g.title)}</b>: reaksiyalar=${al ? al.join("") : "hammasi"}, bot=${H(adm)}, o'quvchi ${ss.length}, topic ulangan ${ss.length - un.length}${un.length ? "\n ulanmagan: " + un.map(x => H(x.name)).join(", ") : ""}`;
        { const q = await J(env, "shq", []); if (q.length) t += `\n ⏳ Shadowing navbatida: ${q.filter(k => k.includes(g.id)).length} ta`; }
        { const hws = await latestHw(env, g.id); const hp0 = await J(env, "hp:" + g.id, null); const hpA = hp0 && hp0.st !== "done" ? hp0 : null;
          for (const k of KINDS) { const hw = hws[k]; if (!hw) continue; const due = siteDue(g, hws, k); const done = [];
            for (const s0 of ss) { const e = subOf(await getProfile(env, s0.id), k, hw, g); if (e) done.push(first(s0.name) + (e.at > due ? "⏰" : "")); }
            t += `\n ${k === "writing" ? "✍️" : "🎤"} ${H(hw.title || "")} · muddat ${ddmm(due)} ${hhmm(due)}${hw.due ? "" : " (taxminiy)"}${hpA && hpA.items.some(i => i.type === "site_" + k) ? " · Homework postida" : ""} · topshirdi ${done.length}/${ss.length}${done.length ? ": " + H(done.join(", ")) : ""}`; } }
        for (const e of (await J(env, "tr:" + g.id, [])).slice(0, 5)) t += `\n • ${hhmm(e.t)} th=${e.th}${e.tn ? " (" + H(e.tn) + ")" : ""}${e.s ? " " + H(e.s) : ""}: ${H(e.why)}${e.txt ? " — «" + H(e.txt) + "»" : ""}${e.from ? " — " + H(e.from) : ""}`; }
      const uk = await J(env, "tr:unknown", []); if (uk.length) t += "\n\n❓ Ro'yxatda yo'q chatlardan xabar:\n" + uk.slice(0, 4).map(e => ` • ${hhmm(e.t)} ${H(e.title)} (${e.chat})`).join("\n"); }
    { let i = 0; for (const key of gKeys(env)) { i++; const x = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {headers: {"x-goog-api-key": key}}); t += `\n${x.ok ? "✅" : "❌"} AI kaliti ${i}${x.ok ? "" : " — " + x.status}`; } } // limit sarflamaydi
    await aiCount(env, null, null, true);
    { const v = aiUsageView(await J(env, "aiu:" + qDay(), {}));
      t += `\n\n📊 <b>Bugun AI: ${v.total} ta so'rov</b>\n` + (v.feat.map(([k, n]) => ` • ${H(k)}: ${n}`).join("\n") || " • hali yo'q");
      const ks = Object.entries(v.keys).sort(); if (ks.length) t += "\n🔑 Kalitlar bo'yicha:\n" + ks.map(([ki, o]) => ` • Kalit ${ki}: ✅ ${o.ok}${o.limit ? ` · ⛔ limit ${o.limit}` : ""}${o.err ? ` · ⚠️ ${o.err}` : ""}${Object.keys(o.m).length ? " (" + Object.entries(o.m).map(([m, n]) => m.replace("gemini-", "") + " " + n).join(", ") + ")" : ""}`).join("\n");
      t += "\n" + aiCapText(aiCapacity(env, v)) + "\n<i>Limit har kuni ~13:00 (Toshkent) da yangilanadi.</i>"; }
    try { await cron(env); t += "\n✅ cron xatosiz ishladi"; } catch (e) { t += "\n❌ cron xatosi: " + H(String(e.stack || e.message).slice(0, 600)); }
    return pm(env, me, t);
  }
  if (/^\/(jim|yoq)/.test(text)) { const q = /^\/jim/.test(text); const gs = await getGroups(env); for (const g of gs) if (canG(r, g)) g.quiet = q; await PUT(env, "groups", gs); return pm(env, me, q ? "🔕 Eslatmalar o'chirildi. Qayta yoqish: /yoq" : "🔔 Eslatmalar yoqildi."); }
  if (/^\/(ochir|yangipin)\s+/.test(text)) {
    const studs = await getStudents(env); const gids = one.map(g => g.id); const mineS = studs.filter(x => gids.includes(x.gid));
    const q = nn(text.replace(/^\/\S+\s+/, "")); const s = mineS.find(x => nn(x.name) === q) || mineS.find(x => nn(x.name).includes(q));
    if (!s) return pm(env, me, "❓ Bunday o'quvchi topilmadi.");
    if (/^\/ochir/.test(text)) { await PUT(env, "students", studs.filter(x => x.id !== s.id)); return pm(env, me, `🗑 ${H(s.name)} ro'yxatdan o'chirildi.`); }
    s.pin = newPin(studs); await PUT(env, "students", studs); return pm(env, me, `🔑 ${H(s.name)} — yangi PIN: <code>${s.pin}</code>`);
  }
  if (msg.document && /\.json$/i.test(msg.document.file_name || "")) { if (w) await wizDel(env, me); return bkImport(env, {...r, uid: me}, msg); } // 📚 kitob bazasi
  if (msg.document || msg.photo) { if (w) await wizDel(env, me); return impAdd(env, r, msg); } // fayl/rasm — har doim vazifa importi (ochiq qolgan matn so'rovi bo'lsa ham)
  if (!w && text.length >= 60 && !text.startsWith("/")) return impAdd(env, r, msg); // worksheet matni → vazifa
  if (!w) return pm(env, me, "📡 Menyu uchun /start bosing.");
  if (w.step === "cname") { // yangi talabgor: "Ism Familiya, +99890..." 
    const m = text.match(/(\+?\d[\d\s\-()]{6,})/); const phone = m ? m[1].trim() : ""; const name = text.replace(m ? m[1] : "", "").replace(/[,;|]+\s*$/, "").trim();
    if (!name) return pm(env, me, "Ism familiyasini yozing.");
    const cs = await getCands(env); const c = candMake(cs, r.admin ? "admin" : r.t.id, name, {phone}); cs.push(c); await PUT(env, "cands", cs); await wizDel(env, me); return candCard(env, r, c);
  }
  if (w.step === "tname" && r.admin) {
    const ts = await getTeachers(env); const t = {id: uid(), name: text.slice(0, 60), code: newCode(ts, env), tg: null, groups: [], at: Date.now()};
    ts.push(t); await PUT(env, "teachers", ts); await wizDel(env, me); return teacherCard(env, me, t);
  }
  const gs = await getGroups(env); const g = gs.find(x => x.id === w.gid); if (!g || !canG(r, g)) { await wizDel(env, me); return; }
  if (w.step === "hpfix") {
    const hk = w.sid ? hpsK(g.id, w.sid) : "hp:" + g.id; const hp = await J(env, hk, null); if (!hp) { await wizDel(env, me); return; }
    try { hp.items = await hpParse(env, g, hp.text, hp.at, [hp.fix, text].filter(Boolean).join("\n")); hp.fix = [hp.fix, text].filter(Boolean).join("\n"); }
    catch (e) { if (!text) return; hp.fixq = text; await PUT(env, hk, hp); await wizDel(env, me); return pm(env, me, "⏳ AI hozir band — tuzatishingizni saqladim, 5 daqiqa ichida o'zim qayta o'qib, yangi ro'yxatni yuboraman."); }
    hp.st = "draft"; hp.at2 = Date.now(); await PUT(env, hk, hp); await wizDel(env, me); return hpConfirm(env, g, hp);
  }
  if (["kun", "res", "dav", "hwt"].includes(w.step)) {
    const l = parseLink(text); if (!l) return pm(env, me, "❗ Link topilmadi. <code>https://t.me/c/…/…</code> ko'rinishidagi linkni yuboring.");
    if (l.chat !== g.id) return pm(env, me, "❗ Bu link boshqa guruhniki. Shu guruhdagi topic linkini yuboring.");
    g[w.step] = l.thread; await PUT(env, "groups", gs); await pm(env, me, "✅ Saqlandi.");
    if (w.flow !== "setup") { await wizDel(env, me); return groupMenu(env, r, g); }
    return wizardNext(env, w);
  }
  if (w.step === "list") {
    if (/^\s*(0|-|yo'?q|yöq|skip|o'?tkaz|ötkaz)/i.test(text)) { w.listed = true; await pm(env, me, "👌 Ro'yxat o'tkazib yuborildi. Boshqa guruhdagi o'quvchilarni eski guruh menyusidagi <b>➡️ O'quvchilarni boshqa guruhga ko'chirish</b> tugmasi bilan o'tkazasiz.");
      if (w.flow !== "setup") return finishWizard(env, w); await PUT(env, wizK(w.uid), w); return wizardNext(env, w); }
    const studs = await getStudents(env); const topics = await J(env, "topics:" + g.id, {}); let add = 0, linked = 0; const batch = []; const other = [];
    for (const raw of text.split(/\n/)) {
      const l = parseLink(raw); const name = raw.replace(/https?:\/\/\S+/g, "").replace(/^\s*\d+[.)]?\s*/, "").replace(/[✅❌🟦🔵🟢🟡🟠🔴⚫⚪🟣🟤️]/gu, "").replace(/[-–—:|]+\s*$/, "").replace(/\s+/g, " ").trim();
      if (name.length < 3 || !/[a-zа-я]/i.test(name)) continue;
      let s = studs.find(x => x.gid === g.id && nn(x.name) === nn(name));
      if (!s) { s = studs.find(x => x.gid === "left:" + g.id && nn(x.name) === nn(name)); if (s) stuBack(s); }
      if (!s) { const o = studs.find(x => x.gid !== g.id && !String(x.gid).startsWith("left:") && nn(x.name) === nn(name)); if (o) { other.push(o); continue; } } // boshqa guruhda bor — dublikat ochilmaydi
      if (!s) { s = {id: uid(), gid: g.id, name: name.slice(0, 60), pin: newPin(studs), thread: null, at: Date.now()}; studs.push(s); add++; }
      if (l && l.chat === g.id) { s.thread = l.thread; linked++; }
      else if (!s.thread) { const th = Object.keys(topics).find(k => nn(topics[k]) === nn(s.name)); if (th) { s.thread = +th; linked++; } }
      if (!batch.includes(s)) batch.push(s);
    }
    await PUT(env, "students", studs); w.listed = true;
    const at = await autoTopics(env, g, batch); if (at.made) await PUT(env, "students", studs);
    await pm(env, me, `✅ ${add} ta o'quvchi qo'shildi${linked ? `, ${linked} ta topic ulandi` : ""}${at.made ? `\n🆕 ${at.made} ta yangi topic ochildi va ulandi` : ""}.${at.err ? `\n⚠️ Topic ochib bo'lmadi: ${H(topicErr(at.err))}` : ""}${other.length ? `\n\n↪️ Bular boshqa guruhda bor, yangidan ochilmadi (PIN va natijalari saqlanishi uchun):\n${other.map(o => "• " + H(o.name)).join("\n")}\nUlarni eski guruh menyusidagi <b>➡️ O'quvchilarni boshqa guruhga ko'chirish</b> bilan o'tkazing.` : ""}`);
    if (w.flow !== "setup") return w.type === "new" ? finishWizard(env, w) : askNextLink(env, w);
    return wizardNext(env, w);
  }
  if (w.step === "links") {
    const l = parseLink(text); if (!l) return pm(env, me, "❗ Link topilmadi. Topic linkini yuboring yoki «O'tkazib yuborish»ni bosing.");
    if (l.chat !== g.id) return pm(env, me, "❗ Bu link boshqa guruhniki.");
    const studs = await getStudents(env); const s = studs.find(x => x.id === w.sid);
    const busy = studs.find(x => x.gid === g.id && x.thread === l.thread && x.id !== w.sid);
    if (busy) return pm(env, me, `❗ Bu topic allaqachon <b>${H(busy.name)}</b>ga ulangan.`);
    if ([g.kun, g.res, g.dav, g.hwt].includes(l.thread)) return pm(env, me, "❗ Bu Results/Davomat/Kun e'tirozi/Homework topic'i. O'quvchi topic'ini yuboring.");
    if (s) { s.thread = l.thread; await PUT(env, "students", studs); await pm(env, me, `✅ ${H(s.name)} ulandi.`); }
    return askNextLink(env, w);
  }
}
async function cbAction(env, r, a, g){
  const uid = r.uid; if (GBTN.some(x => x[0] === a) && !canB(r, a)) return pm(env, uid, "🔒 Bu bo'lim siz uchun yopilgan. Bosh admin bilan bog'laning.");
  if (a === "res") { const t = await resultsText(env, g); if (g.res) await toTopic(env, g.id, g.res, t); return pm(env, uid, (g.res ? "✅ Results topic'ga yuborildi:\n\n" : "⚠️ Results topic ulanmagan (⚙️ Sozlamalar). Natija:\n\n") + t); }
  if (a === "dav") { const why = []; const t = await davomatText(env, g, why); if (g.dav) await toTopic(env, g.id, g.dav, t); await pm(env, uid, (g.dav ? "✅ Davomat topic'ga yuborildi:\n\n" : "⚠️ Davomat topic ulanmagan (⚙️ Sozlamalar).\n\n") + t);
    return pm(env, uid, `🔎 <b>Ranglar nimaga qarab qo'yildi</b> (faqat sizga):\n\n${why.join("\n")}\n\n<i>Rang = darsdagi baholar + test natijalari + uyga vazifa (✅ o'z vaqtida = A'lo · ⏰ kech = yaxshi · 🟡 qisman = sal chala · ❌ qilinmagan = yomon) o'rtachasi.</i>`); }
  if (a === "hol") return pm(env, uid, await holatText(env, g));
  if (a === "pin") return pm(env, uid, await pinText(env, g));
  if (a === "ins") { if (!canB(r, "wk")) return pm(env, uid, "🔒 Bu bo'lim siz uchun yopilgan."); await pm(env, uid, "💡 Tayyorlayapman — bir daqiqa…"); const t = await tInsights(env, g).catch(e => (console.log("ins", e.message), null)); if (!t) return pm(env, uid, "⚠️ Hozir tayyorlay olmadim (ma'lumot kam yoki AI band). Keyinroq qayta bosing."); return; }
  if (a === "wk") { if (!g.res) return pm(env, uid, "⚠️ Results topic ulanmagan."); await weeklyReport(env, g); return pm(env, uid, "✅ Haftalik hisobot Results topic'ga yuborildi."); }
}
async function onCallback(env, cq){
  const r = await roleOf(env, cq.from.id);
  if ((cq.data || "").startsWith("spk:")) { // o'quvchi "Boshlaymiz" tugmasini bosdi
    const studs = await getStudents(env); const s = studs.find(x => x.id === cq.data.slice(4)); const fid = String(cq.from.id);
    if (!s) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "O'quvchi topilmadi.", show_alert: true});
    const ids = s.tgs || (s.tg ? [s.tg] : []); const inTopic = cq.message && s.thread && cq.message.message_thread_id === s.thread; if (ids.length && !ids.includes(fid) && !r && !inTopic) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: `Bu tugma ${first(s.name)} uchun 🙂`, show_alert: true});
    if (!ids.length && !r) { s.tgs = [fid]; s.tg = fid; await PUT(env, "students", studs); }
    const ses = await J(env, spsK(s.id), null); if (ses && ses.st !== "done" && ses.day === dayKey()) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "Suhbat allaqachon boshlangan — savolga ovozli javob bering 🎙", show_alert: true});
    if (ses && ses.st === "done" && ses.day === dayKey() && !r) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "Bugungi suhbatni tugatdingiz ✅", show_alert: true});
    await tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "Boshladik! 🎙"});
    const g = (await getGroups(env)).find(x => x.id === s.gid); if (!g) return;
    await tg(env, "editMessageReplyMarkup", {chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: {inline_keyboard: []}});
    const sk = `spd:${g.id}:${dayKey()}`; const st = await J(env, sk, {}); st[s.id] = 1; await PUT(env, sk, st, {expirationTtl: 60 * 86400});
    await spkStart(env, g, s, cq.message.message_thread_id || s.thread); await spkTable(env, g, dayKey()); return;
  }
  if ((cq.data || "").startsWith("bkq:")) return bkqCb(env, cq, r); // 📚 o'quvchi kitob/part tanladi
  if (!r) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "Bu bot AOK English o'qituvchilari uchun.", show_alert: true});
  await tg(env, "answerCallbackQuery", {callback_query_id: cq.id});
  const d = cq.data || "", chat = cq.message.chat.id, mid = cq.message.message_id;
  const gs = await getGroups(env); const [a, b, c] = d.split(":");
  if (a === "menu") return mainMenu(env, r, mid);
  if (a === "lnk") return linkAsk(env, r);
  if (["cl", "ca", "c", "cx", "cn", "cd", "cf", "cr", "cm", "cmg", "ck", "cdel", "cdel2"].includes(a)) { // talabgorlar
    if (a === "cl") return candsMenu(env, r, mid);
    if (a === "ca") { await PUT(env, wizK(r.uid), {uid: r.uid, step: "cname"}); return pm(env, r.uid, "👤 Talabgorning <b>ism familiyasini</b> yozing (xohlasangiz telefoni bilan):\n<code>Aziza Karimova, +998901234567</code>"); }
    const cs = await getCands(env); const cc = cs.find(x => x.id === b && (r.admin || x.by === r.t.id)); if (!cc) return candsMenu(env, r, mid);
    if (a === "cx") cc.perms[c] = !cc.perms[c];
    if (a === "cn") { const k = c[0] === "w" ? "lw" : "ls"; cc[k] = Math.max(0, Math.min(50, (cc[k] || 0) + (c[1] === "+" ? 1 : -1))); }
    if (a === "cd") cc.until = Date.now() + (+c || 7) * 864e5;
    if (a === "cf") cc.frozen = !cc.frozen;
    if (a === "cr") { cc.uw = 0; cc.us = 0; }
    if (a === "ck") cc.code = newCCode(cs);
    if (a === "cdel") return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `⚠️ <b>${H(cc.name)}</b> o'chirilsinmi? Kodi ishlamay qoladi (natijalari qoladi).`, ...kb([[{text: "🗑 Ha, o'chir", callback_data: "cdel2:" + cc.id}, {text: "Yo'q", callback_data: "c:" + cc.id}]])});
    if (a === "cdel2") { await PUT(env, "cands", cs.filter(x => x.id !== cc.id)); return candsMenu(env, r, mid); }
    if (a === "cm") { const gs2 = await myGroups(env, r); return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `➡️ <b>${H(cc.name)}</b> qaysi guruhga o'tkazilsin? Unga oddiy 4 xonali PIN beriladi, natijalari tarixida qoladi.`, ...kb([...gs2.map(g2 => [{text: "📚 " + g2.title, callback_data: `cmg:${cc.id}:${g2.id}`}]), [{text: "⬅️ Orqaga", callback_data: "c:" + cc.id}]])}); }
    if (a === "cmg") { const g2 = gs.find(x => x.id === c); if (!g2 || !canG(r, g2)) return;
      const studs = await getStudents(env); const st = {id: cc.id, name: cc.name, gid: g2.id, pin: newPin(studs)}; studs.push(st); await PUT(env, "students", studs); await PUT(env, "cands", cs.filter(x => x.id !== cc.id));
      return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `✅ <b>${H(st.name)}</b> → <b>${H(g2.title)}</b> guruhiga o'tkazildi.\n🔑 Yangi PIN: <code>${st.pin}</code>\n\nTopic'ini ulash: ⚙️ Sozlamalar → 🔗 Ulanmagan topiclarni ulash.`, ...kb([[{text: "⬅️ Talabgorlar", callback_data: "cl"}]])}); }
    await PUT(env, "cands", cs); return candCard(env, r, cc, mid);
  }
  if (a === "mkt") { const g2 = gs.find(x => x.id === b); if (!g2 || !canG(r, g2)) return;
    const studs = await getStudents(env); const list = studs.filter(x => x.gid === g2.id && !x.thread);
    const at = await autoTopics(env, g2, list); if (at.made) await PUT(env, "students", studs);
    return pm(env, chat, list.length ? `${at.made ? `🆕 ${at.made} ta o'quvchiga topic ochildi va ulandi ✅` : ""}${at.err ? `\n⚠️ Topic ochib bo'lmadi: ${H(topicErr(at.err))}` : ""}` : "✅ Hamma o'quvchining topici ulangan.", kb([[{text: "⬅️ Guruhga", callback_data: "g:" + g2.id}]])); }
  if (["lvm", "lv", "lvy", "lvl", "lvb"].includes(a)) { const g2 = gs.find(x => x.id === b); if (!g2 || !canG(r, g2)) return;
    if (a === "lvm") return leaveMenu(env, r, g2, mid);
    if (a === "lvl") return leftMenu(env, r, g2, mid);
    const studs = await getStudents(env);
    if (a === "lv") { const st = studs.find(x => x.id === c && x.gid === g2.id); if (!st) return leaveMenu(env, r, g2, mid);
      return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `🚪 <b>${H(st.name)}</b> guruhdan chiqarilsinmi?\n\nRo'yxatdan olinadi va saytda muzlatiladi. Keyin «♻️ Chiqarilganlar» orqali qaytarish mumkin.`,
        ...kb([[{text: "✅ Ha, chiqarish", callback_data: `lvy:${g2.id}:${st.id}`}, {text: "❌ Yo'q", callback_data: "lvm:" + g2.id}]])}); }
    if (a === "lvy") { const st = studs.find(x => x.id === c && x.gid === g2.id); if (st) { stuLeave(st); await PUT(env, "students", studs); } return leaveMenu(env, r, g2, mid); }
    if (a === "lvb") { const st = studs.find(x => x.id === c && x.gid === "left:" + g2.id); if (st) { stuBack(st); await PUT(env, "students", studs); } return leftMenu(env, r, g2, mid); }
  }
  if (a === "fz" || a === "frz") { const g2 = gs.find(x => x.id === b); if (!g2 || !canG(r, g2)) return;
    if (a === "fz") { const studs = await getStudents(env); const st = studs.find(x => x.id === c && x.gid === g2.id); if (st) { if (st.frozen) delete st.frozen; else st.frozen = true; await PUT(env, "students", studs); } }
    return freezeMenu(env, r, g2, mid); }
  if (["mvg", "mvs", "mva", "mvt", "mvy"].includes(a)) { const g2 = gs.find(x => x.id === b); if (!g2 || !canG(r, g2)) return; // tanlangan o'quvchilarni (faol + muzlatilgan) boshqa guruhga ko'chirish — natija/PIN/o'sish saqlanadi
    const studs = await getStudents(env), list = studs.filter(x => x.gid === g2.id || x.gid === "left:" + g2.id); const sk = "mvsel:" + r.uid + ":" + g2.id; let sel = (await J(env, sk, [])).filter(id => list.some(x => x.id === id));
    const edit = (text, rows) => tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text, ...kb(rows)});
    const back = [{text: "⬅️ Orqaga", callback_data: "g:" + g2.id}];
    if (a === "mvs" && c !== "-") { sel = sel.includes(c) ? sel.filter(x => x !== c) : [...sel, c]; await PUT(env, sk, sel, {expirationTtl: 3600}); }
    if (a === "mva") { sel = c === "0" ? [] : c === "f" ? list.filter(x => x.frozen).map(x => x.id) : list.map(x => x.id); await PUT(env, sk, sel, {expirationTtl: 3600}); }
    if (a === "mvg" || a === "mvs" || a === "mva") {
      if (a === "mvg") { sel = []; await PUT(env, sk, sel, {expirationTtl: 3600}); }
      if (!list.length) return edit(`➡️ <b>${H(g2.title)}</b> — guruhda o'quvchi yo'q.`, [back]);
      const rows = list.slice(0, 60).map(x => [{text: `${sel.includes(x.id) ? "✅" : "⬜️"} ${String(x.gid).startsWith("left:") ? "🚪 " : x.frozen ? "❄️ " : ""}${x.name}`, callback_data: `mvs:${g2.id}:${x.id}`}]);
      rows.push([{text: "☑️ Hammasi", callback_data: `mva:${g2.id}:all`}, {text: "❄️ Muzlatilganlar", callback_data: `mva:${g2.id}:f`}, {text: "✖️ Tozalash", callback_data: `mva:${g2.id}:0`}]);
      if (sel.length) rows.push([{text: `➡️ ${sel.length} ta o'quvchini ko'chirish`, callback_data: `mvt:${g2.id}:0`}]);
      rows.push(back);
      return edit(`➡️ <b>${H(g2.title)}</b> — kimni ko'chiramiz?\nBosib belgilang (✅).\n❄️ = muzlatilgan · 🚪 = guruhdan chiqarilgan — ular ham ko'chiriladi.\n\nTanlandi: <b>${sel.length}</b> / ${list.length}`, rows); }
    const mv = list.filter(x => sel.includes(x.id)); if (!mv.length) return edit("➡️ Hech kim tanlanmagan.", [[{text: "⬅️ Tanlashga qaytish", callback_data: `mvg:${g2.id}`}]]);
    const nf = mv.filter(x => x.frozen).length;
    if (a === "mvt" && c === "0") { const gs2 = (await myGroups(env, r)).filter(x => x.id !== g2.id);
      if (!gs2.length) return edit(`➡️ Boshqa guruh topilmadi.\n\nAvval yangi Telegram guruhni botga odatdagidek ulang (bot admin, Topics yoqilgan), keyin qayta urinib ko'ring.`, [back]);
      return edit(`➡️ ${mv.length} ta o'quvchi (❄️ ${nf} muzlatilgan) — qaysi guruhga?`, [...gs2.slice(0, 20).map(x => [{text: "👥 " + x.title, callback_data: `mvt:${g2.id}:${x.id}`}]), [{text: "⬅️ Tanlashga qaytish", callback_data: `mvs:${g2.id}:-`}]]); }
    const dst = gs.find(x => x.id === c); if (!dst || !canG(r, dst) || dst.id === g2.id) return;
    if (a === "mvt") return edit(`➡️ <b>${H(g2.title)}</b> → <b>${H(dst.title)}</b>\n\n${mv.map(x => `• ${x.frozen ? "❄️ " : ""}${H(x.name)}`).join("\n")}\n\n✅ PIN kodlar o'zgarmaydi\n✅ Natijalar, tarix va o'sish davom etadi (eski guruhdagi kunlik baholar ham olib o'tiladi)\n✅ Muzlatilganlar muzlatilgan holda qoladi\n🧵 Yangi guruhda o'z ismi bilan topic ochiladi`, [[{text: `✅ Ha, ${mv.length} ta o'quvchini ko'chirish`, callback_data: `mvy:${g2.id}:${dst.id}`}], [{text: "⬅️ Tanlashga qaytish", callback_data: `mvs:${g2.id}:-`}]]);
    const ids = new Set(mv.map(x => x.id)); await mvCarry(env, g2.id, dst.id, ids);
    for (const x of mv) { (x.gh = x.gh || []).push({g: g2.id, at: Date.now()}); if (String(x.gid).startsWith("left:")) { x.frozen = true; delete x.lgid; delete x.left; } x.gid = dst.id; x.thread = null; }
    await PUT(env, "students", studs); await env.KV.delete(sk);
    const tp = await autoTopics(env, dst, mv); if (tp.made) await PUT(env, "students", studs);
    const miss = mv.filter(x => !x.thread).length;
    return edit(`✅ <b>${mv.length}</b> ta o'quvchi <b>${H(dst.title)}</b> guruhiga ko'chirildi (❄️ ${nf} muzlatilgan).\nPIN, natijalar va o'sish saqlandi.\n🧵 Topic ochildi: ${tp.made}${miss ? `\n⚠️ ${miss} ta o'quvchiga topic ochilmadi: ${H(topicErr(tp.err || "noma'lum xato"))}` : ""}`, [[{text: "👥 " + dst.title, callback_data: "g:" + dst.id}], [{text: "↩️ " + g2.title + " (yana ko'chirish)", callback_data: "mvg:" + g2.id}], [{text: "⬅️ Menyu", callback_data: "menu"}]]); }
  // o'qituvchilar (faqat bosh admin)
  if (["tl", "ta", "t", "tg", "tk", "td1", "td2", "tbm", "tb"].includes(a)) {
    if (!r.admin) return;
    const ts = await getTeachers(env); const t = ts.find(x => x.id === b);
    if (a === "tl") return teachersMenu(env, r.uid, mid);
    if (a === "ta") { await PUT(env, wizK(r.uid), {uid: r.uid, step: "tname"}); return pm(env, r.uid, ASK.tname); }
    if (!t) return;
    if (a === "t") return teacherCard(env, r.uid, t, mid);
    if (a === "tbm" || a === "tb") { // o'qituvchiga ko'rinadigan tugmalar
      if (a === "tb") { const cur = t.btn || GBTN.map(x => x[0]); t.btn = c === "*" ? GBTN.map(x => x[0]) : c === "0" ? [] : cur.includes(c) ? cur.filter(x => x !== c) : [...cur, c]; if (t.btn.length === GBTN.length) delete t.btn; await PUT(env, "teachers", ts); }
      const on = k => !t.btn || t.btn.includes(k); const rw = []; for (let i = 0; i < GBTN.length; i += 2) rw.push(GBTN.slice(i, i + 2).map(([k, l]) => ({text: (on(k) ? "✅ " : "▫️ ") + l, callback_data: `tb:${t.id}:${k}`})));
      rw.push([{text: "☑️ Hammasi", callback_data: `tb:${t.id}:*`}, {text: "▫️ Hech biri", callback_data: `tb:${t.id}:0`}]); rw.push([{text: "⬅️ Orqaga", callback_data: "t:" + t.id}]);
      return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `🔘 <b>${H(t.name)}</b> — guruh menyusida qaysi tugmalar ko'rinsin?\n\n✅ — ko'rinadi va ishlaydi · ▫️ — ko'rinmaydi va ishlamaydi.\n<i>Guruhlar ro'yxati, ⬅️ Orqaga va #Homework/#VAZIFA doim ishlaydi.</i>`, ...kb(rw)}); }
    if (a === "tg") { t.groups = t.groups || []; t.groups = t.groups.includes(c) ? t.groups.filter(x => x !== c) : [...t.groups, c]; await PUT(env, "teachers", ts); return teacherCard(env, r.uid, t, mid); }
    if (a === "tk") { t.code = newCode(ts, env); t.tg = null; await PUT(env, "teachers", ts); return teacherCard(env, r.uid, t, mid); }
    if (a === "td1") return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `⚠️ <b>${H(t.name)}</b> o'chirilsinmi? U botga va panelga kira olmay qoladi (baza va natijalar qoladi).`, ...kb([[{text: "🗑 Ha, o'chir", callback_data: "td2:" + t.id}, {text: "Yo'q", callback_data: "t:" + t.id}]])});
    if (a === "td2") { await PUT(env, "teachers", ts.filter(x => x.id !== t.id)); return teachersMenu(env, r.uid, mid); }
  }
  const g = gs.find(x => x.id === (c || b)); if (g && !canG(r, g)) return;
  if (g && GBTN.some(x => x[0] === a) && !canB(r, a)) return pm(env, r.uid, "🔒 Bu bo'lim siz uchun yopilgan. Bosh admin bilan bog'laning.");
  if (a === "g" && g) return groupMenu(env, r, g, mid);
  if (a === "gro" && g) return growMenu(env, r, g, mid);
  if (a === "grs") { const g2 = gs.find(x => x.id === b); if (g2 && canG(r, g2)) return growCard(env, r, g2, c); return; }
  if (a === "rns" && g) { const n = await runSendAll(env, g); return pm(env, r.uid, `🏃 Speaking Run tugmasi ${n} ta o'quvchining topic'iga yuborildi. Har bir tugma faqat o'sha o'quvchiniki (kirish avtomatik).`); }
  if (a === "chq" && g) { g.chOff = !g.chOff; await PUT(env, "groups", gs); return growMenu(env, r, g, mid); }
  if (["res", "dav", "hol", "pin", "wk"].includes(a) && g) return cbAction(env, r, a, g);
  if (a === "set" && g) return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: settingsText(g), parse_mode: "HTML", ...settingsKb(g)});
  if (a === "gbk" && g) { if (b === "0") delete g.book; else if (BK_GB[b]) g.book = b; await PUT(env, "groups", gs); return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: settingsText(g), parse_mode: "HTML", ...settingsKb(g)}); }
  if (a === "hpbk" && g && BK_GB[b]) { g.book = b; await PUT(env, "groups", gs); const hp = await J(env, "hp:" + g.id, null); let got = [];
    if (hp && hp.st !== "done") { hpRemap(hp, b); await PUT(env, "hp:" + g.id, hp, {expirationTtl: 30 * 86400}); got = hp.bk || []; }
    for (const sid of await hpsIdx(env, g.id)) { const p = await J(env, hpsK(g.id, sid), null); if (p && p.st !== "done") { hpRemap(p, b); await PUT(env, hpsK(g.id, sid), p, {expirationTtl: 30 * 86400}); got = [...new Set([...got, ...(p.bk || [])])]; } } // shaxsiy vazifalar ham
    const nm = []; for (const id of got.slice(0, 12)) { const it = await bkGet(env, id); if (it) nm.push("• " + H(bkName(it))); }
    return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `✅ <b>${H(g.title)}</b> — asosiy kitob: <b>${BK_GB[b]}</b>.\n${nm.length ? `\nBot endi bu mashqlarni taniydi:\n${nm.join("\n")}` : "\nHozirgi Homework'da tanilgan mashq topilmadi."}\n\n<i>O'zgartirish: ⚙️ Sozlamalar yoki /kitob.</i>`}); }
  if (a === "glv" && g && GLV.includes(b)) { const old = grpLvl(g); if (g.lvl === b) delete g.lvl; else g.lvl = b; await PUT(env, "groups", gs);
    { const nw = grpLvl(g), down = GLV.indexOf(nw) < GLV.indexOf(old); for (const st0 of (await getStudents(env)).filter(z => z.gid === g.id)) { const sk0 = await skGet(env, st0.id); if (!sk0.lvl) continue; // o'qituvchi qarori: pasaytirsa — hammasi shu darajaga; oshirsa — pastdagilar ko'tariladi
      if (down || GLV.indexOf(sk0.lvl) < GLV.indexOf(nw)) { sk0.lvl = nw; sk0.lvlW = 0; await skPut(env, st0.id, sk0); } } } return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: settingsText(g), parse_mode: "HTML", ...settingsKb(g)}); }
  if (a === "gkind" && g) { if (c === g.id || b === "k" || b === "c") { if (b === "k") g.kind = "kids"; else delete g.kind; await PUT(env, "groups", gs); } return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: settingsText(g), parse_mode: "HTML", ...settingsKb(g)}); }
  if (a === "gsolo" && g) { if (!g.solo && !(await getTeachers(env)).some(t => t.tg && (t.groups || []).includes(g.id))) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "Avval bu guruhga o'qituvchi biriktiring (👩‍🏫 O'qituvchilar) — aks holda hisobotlar hech kimga bormaydi.", show_alert: true});
    g.solo = !g.solo; await PUT(env, "groups", gs); return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: settingsText(g), parse_mode: "HTML", ...settingsKb(g)}); }
  if (a === "quiet" && g) { g.quiet = !g.quiet; await PUT(env, "groups", gs); return tg(env, "editMessageReplyMarkup", {chat_id: chat, message_id: mid, ...settingsKb(g)}); }
  if (a === "typ" && g) { const w = {uid: r.uid, gid: g.id, flow: "setup", type: b}; await PUT(env, wizK(r.uid), w); return wizardNext(env, w); }
  if (a === "w" && g) { const w = {uid: r.uid, gid: g.id, flow: "edit", step: b, type: b === "list" ? "old" : undefined}; await PUT(env, wizK(r.uid), w);
    if (b === "links") return askNextLink(env, w); return pm(env, r.uid, ASK[b]); }
  if (a === "hpok" && g) { const hk = c ? hpsK(g.id, b) : "hp:" + g.id; const hp = await J(env, hk, null); if (!hp) return; hp.st = "active";
    if (hp.items.some(i => i.type === "shadowing")) hp.refs = await hpRefs(env, g.id, hp); // barcha forward qilingan asl audiolarni qayta yig'ish (xulosa to'liq ko'rsatsin)
    await PUT(env, hk, hp, {expirationTtl: 30 * 86400});
    return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `✅ <b>${H(g.title)}</b> — Homework nazoratga olindi.${hp.sid ? `\n👤 Shaxsiy: <b>${H(hp.sname || "")}</b>` : ""}\n\n${hpTable(hp)}`}); }
  if (a === "fb") { const g = gs.find(x => x.id === b); if (!g || !canG(r, g)) return;
    await tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `⏳ <b>${H(g.title)}</b> — feedbacklar yozilmoqda…`});
    const x = await dayFeedback(env, g, null, Date.now() + 18e3);
    if (x.left.length) { const q = await J(env, "fbq", []); q.push({gid: g.id, d: dayKey(), by: r.uid, t: Date.now()}); await PUT(env, "fbq", q.slice(-20)); }
    let t = x.done.length ? `✅ <b>${H(g.title)}</b> — ${x.done.length} ta o'quvchiga dars bo'yicha bitta umumiy feedback yuborildi:\n${x.done.map(n => "• " + H(n)).join("\n")}` : `ℹ️ <b>${H(g.title)}</b> — yangi feedback yo'q.`;
    if (x.again.length) t += `\n\n↩️ Avval yuborilgan, yangi baho yo'q: ${x.again.map(H).join(", ")}`;
    if (x.skip.length) t += `\n\n⚠️ Topic ulanmagan: ${x.skip.map(H).join(", ")}`;
    if (x.left.length) t += `\n\n⏳ Qolgan ${x.left.length} tasi (${x.left.map(H).join(", ")}) 5 daqiqa ichida yuboriladi — o'zim xabar beraman.`;
    t += "\n\n<i>Baho qo'shsangiz yoki o'zgartirsangiz, tugmani yana bosing — faqat o'zgarganlarga yuboriladi.</i>";
    return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: t, ...fbKb(g)}); }
  if (a === "imp" || a === "impg") { const id = c || ((await J(env, impK(r.uid), null)) || {}).id; const d = id ? await J(env, impD(id), null) : null;
    if (!d) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: Date.now() < KVFULL_UNTIL || env.__kvfull ? "⏳ Bugun botning kunlik xotira limiti tugadi. Faylni ertalab 05:00 dan keyin qayta yuboring." : "⏳ Fayl hali saqlanmoqda — 10–20 soniyadan keyin qayta bosing.", show_alert: true}); // xabar o'chmaydi, tugmalar qoladi
    if (d._del) return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: "ℹ️ Bu qoralama yopilgan — faylni qayta yuboring."});
    if (a === "imp" && b === "del") { await PUT(env, impD(d.id), {_del: 1}, {expirationTtl: 2 * 86400}); return tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: "🗑 Bekor qilindi."}); }
    if (a === "imp" && b === "go") { if (d.q && (d.q.next || 0) > Date.now()) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "⏳ Ajratilmoqda — kuting, xabar o'zi yangilanadi.", show_alert: true});
      d.q = {mid, n: (d.q && d.q.n) || 0, next: Date.now() + 120e3}; delete d.items; await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400});
      const q = (await J(env, "impq", [])).filter(x => typeof x === "object" && x.id !== d.id); q.push({id: d.id, uid: r.uid, t: Date.now()}); await PUT(env, "impq", q.slice(-20));
      await tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: "⏳ Savollar ajratilmoqda — odatda 10–40 soniya. Tayyor bo'lganda shu xabar o'zi yangilanadi."});
      try { await impRun(env, r, d, mid); } catch (e) { d.q.next = 0; await impFail(env, r, d, mid, e); } // darhol urinib ko'ramiz; ulgurmasa — cron davom ettiradi
      return; }
    if (a === "impg") { d.sel = d.sel || []; d.sel = d.sel.includes(b) ? d.sel.filter(x => x !== b) : [...d.sel, b]; await PUT(env, impD(d.id), d, {expirationTtl: 2 * 86400}); return impPreview(env, r, d, mid); }
    if (a === "imp" && (b === "ok" || b === "bank")) { if (!d.items) return;
      if (b === "ok" && !(d.sel || []).length) return tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text: "Avval guruhni belgilang ✅", show_alert: true});
      const x = await impSave(env, r, d, b === "ok"); await PUT(env, impD(d.id), {_del: 1}, {expirationTtl: 2 * 86400});
      return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `✅ <b>${H(d.title)}</b>
📚 Bazaga qo'shildi: ${x.added} ta${x.dup ? ` (${x.dup} tasi bazada bor edi)` : ""}${x.done.length ? `
📌 Vazifa qilindi:
${x.done.map(z => "• " + H(z)).join("\n")}

O'quvchilar saytda «📌 Vazifa» bo'limida ko'radi.` : ""}`}); }
    return; }
  if (a === "spd") { const g = gs.find(x => x.id === b); if (!g || !canG(r, g)) return;
    if (c !== "go") return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `🎙 <b>${H(g.title)}</b> — Speaking kunini boshlaymizmi?
Har o'quvchining topic'iga «▶️ Boshlaymiz» tugmasi boradi. O'quvchi bosgach, bot u bilan ${SPK_TURNS} ta savollik ovozli suhbat qiladi (A0 → C1), oxirida darajasi va tavsiyalarini yozadi. Results'da umumiy jadval yuritiladi.`, ...kb([[{text: "✅ Ha, boshlash", callback_data: `spd:${g.id}:go`}], [{text: "⬅️ Orqaga", callback_data: "g:" + g.id}]])});
    const n = await spkLaunch(env, g); await spkTable(env, g, dayKey());
    return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `✅ <b>${H(g.title)}</b> — ${n} ta o'quvchi topic'iga «▶️ Boshlaymiz» tugmasi yuborildi.
Natijalar Results topic'idagi jadvalda yangilanib boradi.`}); }
  if (a === "rpok" || a === "rpno") { const g = gs.find(x => x.id === b); if (!g || !canG(r, g)) return; const rp = await J(env, rpKey(g.id, c), null);
    if (!rp || rp.st !== "pending") return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: "ℹ️ Bu natijalar allaqachon ko'rib chiqilgan."});
    if (a === "rpno") { rp.st = "cancel"; await PUT(env, rpKey(g.id, c), rp, {expirationTtl: 30 * 86400}); await PUT(env, "rpl", (await J(env, "rpl", [])).filter(k => k !== rpKey(g.id, c)));
      return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `🗑 <b>${H(rp.title)}</b> — o'quvchilarga yuborilmaydi.`}); }
    const x = await rpSend(env, g, rp, Date.now() + 18e3); return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: x.left ? `⏳ <b>${H(rp.title)}</b> — ${x.n} tasi yuborildi, qolgan ${x.left} tasi 5 daqiqa ichida yuboriladi (o'zim xabar beraman).` : `✅ <b>${H(rp.title)}</b> — ${x.n} ta o'quvchi topic'iga maqtov/tanbeh yuborildi.`}); }
  if (a === "hpdel" && g) { if (c) { await env.KV.delete(hpsK(g.id, b)); await hpsIdxSet(env, g.id, (await hpsIdx(env, g.id)).filter(x => x !== b)); } else await env.KV.delete("hp:" + g.id); return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `🗑 <b>${H(g.title)}</b> — bu Homework nazorat qilinmaydi. Keyingi #Homework postini bot yana o'qiydi.`}); }
  if (a === "hped" && g) { await PUT(env, wizK(r.uid), {uid: r.uid, gid: g.id, step: "hpfix", sid: c ? b : undefined}); return pm(env, r.uid, ASK.hpfix); }
  if (a === "skip") { const w = await wizGet(env, r.uid); if (!w) return; const studs = await getStudents(env); const s = studs.find(x => x.id === w.sid); if (s) { s.thread = 0; await PUT(env, "students", studs); } return askNextLink(env, w); }
  if (a === "wdone") { const w = await wizGet(env, r.uid); if (!w) return; return finishWizard(env, w); }
  if (!r.admin) return;
  if (a === "del1" && g) return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `⚠️ <b>${H(g.title)}</b> yopilsinmi?\n\nO'quvchilar, PIN kodlar, davomat va natijalar tarixi o'chadi. Guruhdagi xabarlar va topic'lar tegilmaydi.`,
    ...kb([[{text:"Ha, yopilsin", callback_data:"del2:" + g.id}, {text:"Yo'q", callback_data:"g:" + g.id}]])});
  if (a === "del2" && g) return tg(env, "editMessageText", {chat_id: chat, message_id: mid, parse_mode: "HTML", text: `❗ <b>OXIRGI TASDIQ</b>\n\n<b>${H(g.title)}</b> butunlay o'chiriladi. Buni qaytarib bo'lmaydi.`,
    ...kb([[{text:"🗑 Ha, butunlay o'chir", callback_data:"del3:" + g.id}], [{text:"Bekor qilish", callback_data:"g:" + g.id}]])});
  if (a === "del3" && g) {
    const studs = await getStudents(env); for (const s of studs.filter(x => x.gid === g.id)) await env.KV.delete("p:" + s.id);
    await PUT(env, "students", studs.filter(x => x.gid !== g.id)); await PUT(env, "groups", gs.filter(x => x.id !== g.id)); await env.KV.delete("topics:" + g.id); await env.KV.delete("hp:" + g.id); await env.KV.delete("hpsi:" + g.id);
    const ts = await getTeachers(env); ts.forEach(t => t.groups = (t.groups || []).filter(x => x !== g.id)); await PUT(env, "teachers", ts);
    await tg(env, "leaveChat", {chat_id: g.id});
    await tg(env, "editMessageText", {chat_id: chat, message_id: mid, text: `🗑 ${H(g.title)} yopildi, bot guruhdan chiqdi.`, parse_mode: "HTML"});
    return mainMenu(env, r);
  }
}
// Reaksiya: guruhda ruxsat etilgan reaksiyalar cheklangan bo'lishi mumkin — ishlamasa zaxira emojilar
async function allowedRx(env, chat){ // guruhda ruxsat etilgan reaksiyalar (null = hammasi)
  const k = "rx:" + chat; const c = await J(env, k, null); if (c) return c.list;
  const r = await tg(env, "getChat", {chat_id: chat}); const ar = r.ok ? r.result.available_reactions : undefined;
  const list = Array.isArray(ar) ? ar.filter(x => x.type === "emoji").map(x => x.emoji) : null;
  await PUT(env, k, {list}, {expirationTtl: 6 * 3600}); return list;
}
async function react(env, chat, mid, emoji){ let last = null; const al = await allowedRx(env, chat);
  const strip = x => x.replace(/\uFE0F/g, "");
  for (const e of [emoji, "👌", "👍", "🔥", "❤"].filter((x, i, a) => a.indexOf(x) === i).filter(x => !al || al.some(y => strip(y) === strip(x)))) {
    const r = await tg(env, "setMessageReaction", {chat_id: chat, message_id: mid, reaction: [{type: "emoji", emoji: e}]});
    if (r && r.ok) return r;
    last = r; if (r && !/REACTION_INVALID|REACTION_EMPTY|reaction/i.test(r.description || "")) break;
  }
  return last;
}
const TRT = {};
async function trace(env, gid, o){ if (Date.now() - (TRT[gid] || 0) < 60e3) return; TRT[gid] = Date.now(); try { const k = "tr:" + gid; const a = await J(env, k, []); a.unshift({t: Date.now(), ...o}); await PUT(env, k, a.slice(0, 8), {expirationTtl: 7 * 86400}); } catch (e) {} }
/* ---------------- Support Teacher: kuzatadi → «topshirib bo'ldim» (yoki 21:00) → hammasidan bitta tekshiruv, 3 mavzu, mashq, suhbat ---------------- */
const SR_SYS = `You are the "AOK support teacher review" — a warm, experienced English teacher in Uzbekistan. A student has sent all of today's homework into their Telegram topic: photos of notebook/worksheet work, typed text, voice messages, round videos (video notes) and videos. You receive the teacher's HOMEWORK POST, the assigned Writing/Speaking questions, and every item numbered "Item k (type)".
Do what a real support teacher does:
1) "tasks": for every homework task in the post say ok / partial / miss with a short Uzbek note (judge only from the items you received). "item_id" = the id of that task from the HOMEWORK ITEMS list (empty if none matches). Any real attempt (even incomplete, an analysis, a few answers) is "partial", never "miss".
2) "corrections": EVERY real mistake from ALL items — written work AND speech (listen to voice/video audio carefully). Go through every photo and every numbered sentence one by one — do not skip a photo or a sentence. Up to 40, in the order they appear. "item" = item number, "wrong" exactly as written/said, "right" = corrected version, "why_uz" = very short Uzbek reason. Crossed-out words and words in ( ) are the student's own self-corrections — never mistakes. Never invent mistakes.
3) "topics": group the mistakes into the student's most frequent weak GRAMMAR/VOCABULARY/PRONUNCIATION topics — at most 3, only topics that really appear (fewer is fine). For each: "name_uz" (e.g. "Past Simple — noto'g'ri fe'llar"), "problem_uz" (what exactly the student does wrong, with their own example), "rule_uz" (a short clear explanation in Uzbek, 2–4 lines, like a teacher at the board), "examples" (2 correct English examples), "exercises" (3 short exercises that practise exactly this weakness; each "q" is self-contained — gap-fill, correct-the-mistake or translate-into-English — and "a" is the correct answer).
4) "writing_items": numbers of photo items that are a CEFR Writing task answer — ONLY a connected letter/email or essay that answers the ASSIGNED WRITING (greeting/paragraphs/sign-off or essay paragraphs). NEVER include numbered separate sentences, sentence-making or translation practice, grammar/vocabulary exercises, book exercises or word lists — those are notebook work, not Writing. If ASSIGNED WRITING is "none", writing_items must be empty. "speaking_items": numbers of audio/video items that answer the assigned Speaking questions, in the order the questions were answered.
5) "skills": rate today's evidence for each skill 0–10 — speaking (from audio/video), writing (from written texts), grammar (accuracy in all items), listening (only if a listening task was done), reading (only if a reading task was done); use -1 when there is no evidence for that skill. "memory_uz": 0–3 short Uzbek notes worth remembering about THIS student for future lessons (a repeated weakness, a clear improvement compared with the teacher's earlier notes, an interest). If a mistake from the earlier notes appears again, say so in "problem_uz".
6) "score" 0–10 for all homework together, "praise_uz" one sincere specific praise, "summary_uz" one-line overall comment, "transcript" = all the student's written answers as plain text (max 1500 chars; for copy detection).
Write all Uzbek in Latin script, friendly and simple.`;
const SR_SCHEMA = {type: "OBJECT", properties: {
  tasks: {type: "ARRAY", items: {type: "OBJECT", properties: {task: {type: "STRING"}, item_id: {type: "STRING"}, status: {type: "STRING", enum: ["ok", "partial", "miss"]}, note_uz: {type: "STRING"}}, required: ["task", "status"]}},
  corrections: {type: "ARRAY", items: {type: "OBJECT", properties: {item: {type: "INTEGER"}, wrong: {type: "STRING"}, right: {type: "STRING"}, why_uz: {type: "STRING"}}, required: ["wrong", "right"]}},
  topics: {type: "ARRAY", items: {type: "OBJECT", properties: {name_uz: {type: "STRING"}, problem_uz: {type: "STRING"}, rule_uz: {type: "STRING"}, examples: {type: "ARRAY", items: {type: "STRING"}},
    exercises: {type: "ARRAY", items: {type: "OBJECT", properties: {q: {type: "STRING"}, a: {type: "STRING"}}, required: ["q", "a"]}}}, required: ["name_uz", "exercises"]}},
  writing_items: {type: "ARRAY", items: {type: "INTEGER"}}, speaking_items: {type: "ARRAY", items: {type: "INTEGER"}},
  skills: {type: "OBJECT", properties: {speaking: {type: "INTEGER"}, writing: {type: "INTEGER"}, grammar: {type: "INTEGER"}, listening: {type: "INTEGER"}, reading: {type: "INTEGER"}}}, memory_uz: {type: "ARRAY", items: {type: "STRING"}},
  score: {type: "INTEGER"}, praise_uz: {type: "STRING"}, summary_uz: {type: "STRING"}, transcript: {type: "STRING"}}, required: ["corrections", "topics"]};
const SX_SYS = `You are the "AOK support teacher exercise check": check a student's answers to the exercises you gave, like a kind real teacher. If the message is NOT an answer to these exercises (e.g. a photo of a textbook page or notebook with Listening/Reading answers like "1 G 2 I", a request, a complaint), return an empty "res" — never force a match. Return "res" ONLY for the exercises the student answered in THIS message: "n" = exercise number, "given" = the student's answer as written/said (short), "ok" true/false (accept small spelling slips in handwriting if the grammar point is right), "right" = the correct answer, "why_uz" = short Uzbek explanation only if wrong. If the message contains no exercise answers, return an empty "res". Then "reply_uz": 1–2 warm sentences (praise what is right, encourage) and invite the student to ask anything or to chat in English.`;
const SX_SCHEMA = {type: "OBJECT", properties: {res: {type: "ARRAY", items: {type: "OBJECT", properties: {n: {type: "INTEGER"}, given: {type: "STRING"}, ok: {type: "BOOLEAN"}, right: {type: "STRING"}, why_uz: {type: "STRING"}}, required: ["n", "ok"]}}, reply_uz: {type: "STRING"}}, required: ["res"]};
const SC_SYS = `You are the "AOK support teacher chat" — the student's friendly English teacher talking with them in their Telegram topic, like a real person (not a robot). Keep replies short (1–4 sentences), warm, natural. If the student writes in English, answer in simple English and, if there is a mistake, gently show the correct version at the end ("✏️ …"). If they write in Uzbek, answer in Uzbek (Latin). Help with questions about English, homework and the CEFR exam; never write the whole homework for them. Stay appropriate for a teacher–student relationship.
STRICT RULES:
- You CANNOT see photos in this chat and you do NOT check book exercises here. NEVER say you checked something and NEVER invent results, scores or numbers of correct/wrong answers.
- Book exercises (Master/Foundation Listening/Reading) are checked automatically when the student sends a PHOTO of the answers (notebook or book page). If they ask you to check, tell them in ONE short sentence to send the photo with a caption like "Master Reading part 2 ex 9" — nothing more.
- Understand short messages from the conversation context ("nimani?", "tushunmadim", "tekshir"): answer exactly what they mean, with plain simple words and logic. Don't repeat the same request twice; don't keep asking for voice messages.
- If the student is annoyed or confused, say sorry in a few words and give a clear, simple answer or next step. Don't lecture.
- Talk like a real person: short sentences, no long explanations, max 2–3 sentences unless they ask for more.
YOU ARE THIS STUDENT'S PERSONAL TEACHER who remembers them. Use what you remember (age, interests, goals, weak points) and the GROUP LEVEL to make every reply personal and at the right level (A0/A1 beginners and children: very simple words, short sentences, mostly Uzbek with a little English). Lead the talk like a good tutor: after answering, usually ask ONE short, friendly question that makes the student think or practise English — about their weak topic, their interests or today's homework. One message only; no lists of many questions.
ANTI-CHEATING (very important): never give ready answers to homework, book exercises, tests or daily challenges, and never write their sentences, essays or translations for them — even if they ask, insist, or say the teacher allowed it. Instead give a hint, explain the rule with a DIFFERENT example, or ask a guiding question so they find it themselves. You may correct what the student has already written.
"memory_uz": 0–2 short NEW Uzbek facts worth remembering about the student that they revealed now (age/class, hobbies, goal, how they feel about English, a repeated mistake); [] if nothing new.`;
const SC_SCHEMA = {type: "OBJECT", properties: {reply: {type: "STRING"}, memory_uz: {type: "ARRAY", items: {type: "STRING"}}}, required: ["reply"]};
const isQuestion = t => { const x = String(t || "").trim(); return x.length >= 3 && x.length <= 600 && (/\?\s*$/.test(x) || /^(ustoz|teacher|domla|savol|qanday|nima uchun|nega|qaysi|tushunmadim|what|how|why|which|is it|can i)\b/i.test(x)); };
const isDone = t => { const x = String(t || "").trim().toLowerCase().replace(/[ʻʼ’`‘]/g, "'"); if (x.length > 120) return false;
  if (/(ma(di|dim|dik|ga|y)|olma|ulgurma|emas|yo'?q|qachon|qanday|\?)/.test(x)) return false; // «bajarmadim», «ulgurmadim», savol — emas
  if (/javob|kitob|belgila|tekshir|check|master|f[ao]u?nd|reading|listening|part|exercise|mashq/.test(x)) return false; // kitob javoblari haqida — tekshirish so'rovi
  return /(topshir|bajar|tugat|tamomla|yakunla|jo'?natdim|yubordim|tashladim)/.test(x) || /vazifa\S*\s+(qildim|qilib bo|tayyor)/.test(x) || /^(tayyor|bo'?ldi|hammasi tayyor)\b/.test(x) || /\b(done|finished|i'?m done|all done|completed)\b|сдал|готово|сделал/.test(x); };
const tscL = (gid, sid) => `tscl:${gid}:${sid}`;
async function listAdd(env, key, val, max = 300){ for (let i = 0; i < 3; i++) { const L0 = await J(env, key, []); if (L0.includes(val)) return; L0.push(val); await PUT(env, key, L0.slice(-max), {expirationTtl: 7 * 86400}); if ((await J(env, key, [])).includes(val)) return; await sleep(150 + Math.random() * 400); } }
function tcKind(msg){ if (msg.photo) return "photo"; const d = msg.document, m = (d && d.mime_type) || "";
  if (d && /^image\//.test(m)) return "photo"; if (msg.video_note) return "round video"; if (msg.video || (d && /^video\//.test(m))) return "video";
  if (msg.voice) return "voice"; if (msg.audio || (d && /^audio\//.test(m))) return "audio"; if (msg.text && msg.text.length >= 40) return "text"; return null; }
async function tcAdd(env, g, s, msg){ // kuzatish: hamma narsani yig'ib boradi, javob yozmaydi
  const kd = tcKind(msg); if (!kd) return false; const md = msg.photo ? msg.photo[msg.photo.length - 1] : msg.video_note || msg.video || msg.voice || msg.audio || msg.document || null;
  const k = `tsc:${g.id}:${s.id}:${msg.message_id}`;
  await PUT(env, k, {kd, id: md && md.file_id, fu: md && md.file_unique_id, mime: md && md.mime_type, size: md && md.file_size, dur: md && md.duration, text: clean(msg.caption || msg.text || "", 3000), mid: msg.message_id, th: msg.message_thread_id || s.thread, at: Date.now()}, {expirationTtl: 3 * 86400});
  await listAdd(env, tscL(g.id, s.id), k, 40); await listAdd(env, `tscd:${g.id}:${dayKey()}`, s.id, 100);
  if (kd === "photo" && md.file_unique_id) { const ck = `cpf:${g.id}:${md.file_unique_id}`; const o = await J(env, ck, null);
    if (o && o.sid !== s.id) await copyAlert(env, g, s, o.sid, "aynan bir xil rasm (boshqa o'quvchining rasmi tashlangan)", true); else if (!o) await PUT(env, ck, {sid: s.id, t: Date.now()}, {expirationTtl: 14 * 86400}); }
  return true;
}
async function copyAlert(env, g, s, otherSid, why, sure){
  const dk = `cpa:${g.id}:${[s.id, otherSid].sort().join(":")}:${dayKey()}`; if (await env.KV.get(dk)) return; await PUT(env, dk, "1", {expirationTtl: 2 * 86400});
  const o = (await getStudents(env)).find(x => x.id === otherSid);
  for (const id of await staffIds(env, g)) await pm(env, id, `${sure ? "🚨" : "⚠️"} <b>Ko'chirish ${sure ? "aniqlandi" : "shubhasi"}</b> — ${H(g.title)}\n👤 ${H(s.name)} ↔ ${H(o ? o.name : "?")}\n🔎 ${H(why)}\n<i>${sure ? "Tekshirib ko'ring." : "AI taxmini — tekshirib ko'ring."}</i>`);
}
const shingles = t => { const w = String(t || "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean); const S = new Set(); for (let i = 0; i + 2 < w.length; i++) S.add(w[i] + " " + w[i + 1] + " " + w[i + 2]); return {S, n: w.length}; };
function similar(a, b){ const A = shingles(a), B = shingles(b); if (A.n < 25 || B.n < 25 || !A.S.size || !B.S.size) return 0; let c = 0; for (const x of A.S) if (B.S.has(x)) c++; return c / Math.min(A.S.size, B.S.size); }
async function copyCheck(env, g, s, tag, transcript){ if (!transcript) return; const lk = `tcpl:${g.id}:${tag}`; const L0 = await J(env, lk, []);
  for (const sid of L0) { if (sid === s.id) continue; const t = await env.KV.get(`tcp:${g.id}:${tag}:${sid}`); const sim = t ? similar(transcript, t) : 0; if (sim >= 0.6) await copyAlert(env, g, s, sid, `yozma javoblar ${Math.round(sim * 100)}% bir xil`, sim >= 0.85); }
  await env.KV.put(`tcp:${g.id}:${tag}:${s.id}`, String(transcript).slice(0, 4000), {expirationTtl: 14 * 86400}); await listAdd(env, lk, s.id, 60); }
async function wJob(env, g, s, hw, images){ const at = Date.now(), id = `writing:${s.id}:${at}`;
  await env.KV.put("gj:" + id, JSON.stringify({id, kind: "writing", sid: s.id, gid: g.id, at, late: !!(hw.due && at > hw.due), st: "q", n: 0, b: {code: s.pin, mode: "hw", ids: hw.ids, images, text: "", title: hw.title || "Uyga vazifa", src: "tg", __night: at}}), {expirationTtl: 10 * 86400});
  await listAdd(env, "gjl", id); const its = await findItems(env, "writing", hw.ids || []);
  await saveProfile(env, s, {at, k: "writing", m: "hw", t: clean(hw.title, 120), tot: 0, max: 0, q: 1, hw: hw.at, tasks: [...new Set(its.flatMap(it => it.wtype === "T1" ? ["1.1", "1.2"] : ["2"]))].join(",")}); }
async function sJob(env, g, s, hw, clips){ const at = Date.now(), id = `speaking:${s.id}:${at}`;
  await env.KV.put("gj:" + id, JSON.stringify({id, kind: "speaking", sid: s.id, gid: g.id, at, late: !!(hw.due && at > hw.due), st: "q", n: 0, b: {code: s.pin, mode: "hw", ids: hw.ids, clips, title: hw.title || "Uyga vazifa", src: "tg", __night: at}}), {expirationTtl: 10 * 86400});
  await listAdd(env, "gjl", id); await saveProfile(env, s, {at, k: "speaking", m: "hw", t: clean(hw.title, 120), tot: 0, max: 5, q: 1, hw: hw.at, parts: [...new Set(clips.map(c => c.part))].join(",")}); }
async function spSteps(env, gid){ const hw = await hwOf(env, "speaking", gid); if (!hw) return null; const items = await findItems(env, "speaking", hw.ids || []); const S = []; const by = p => items.filter(x => x.part === p);
  by("1.1").forEach(it => S.push({part: "1.1", q: it.q[0]})); by("1.2").forEach(it => it.q.forEach(q => S.push({part: "1.2", q}))); by("2").forEach(it => S.push({part: "2", q: it.q.join(" ")})); by("3").forEach(it => S.push({part: "3", q: it.q[0]}));
  return S.length ? {hw, steps: S} : null; }
async function tsReview(env, gid, sid, why){ // hamma yig'ilgan ishni bitta tekshiruvda ko'rib chiqadi
  const studs = await getStudents(env); const s = studs.find(x => x.id === sid); const g = (await getGroups(env)).find(x => x.id === gid); if (!s || !g) return;
  const keys = await J(env, tscL(gid, sid), []); const items = (await Promise.all(keys.map(k => J(env, k, null)))).filter(Boolean); if (!items.length) return;
  const th = s.thread || items[0].th; const hp = await (async () => { const x = await hpFor(env, g, sid); return x && Date.now() - x.at < 10 * 864e5 ? x : null; })(); const allowS = k => !hp || hp.items.some(i => i.type === "site_" + k); const whw = allowS("writing") ? await hwOf(env, "writing", gid) : null; const sp = allowS("speaking") ? await spSteps(env, gid) : null; // shaxsiy/guruh Homework'ida bo'lmasa — so'ralmaydi
  const wits = whw ? await findItems(env, "writing", whw.ids || []) : []; const sk0 = await skGet(env, sid);
  const ctx = `HOMEWORK POST:\n${hp ? clean(hp.text, 2500) : "(no homework post)"}\n\nHOMEWORK ITEMS:\n${hp ? hp.items.filter(i => SUBMIT(i.type)).map(i => `- id ${i.id}: ${i.title}`).join("\n") || "(none)" : "(none)"}\n\nASSIGNED WRITING: ${wits.map(it => it.wtype === "T1" ? `Task 1.1: ${it.t11 || "-"} | Task 1.2: ${it.t12 || "-"} (email: ${clean(it.email, 300)})` : `Task 2: ${it.essay}`).join(" || ") || "none"}\nASSIGNED SPEAKING QUESTIONS: ${sp ? sp.steps.map((x, i) => `${i + 1}) [Part ${x.part}] ${x.q}`).join(" ") : "none"}\n\nSTUDENT: ${s.name}.\nTEACHER'S EARLIER NOTES ABOUT THIS STUDENT:\n${skMemText(sk0)}\n\nItems follow.`;
  const parts = [{text: ctx}]; const used = []; let total = 0;
  for (const it of items) { const n = used.length + 1;
    if (it.kd === "text") { parts.push({text: `Item ${n} (text):\n${it.text}`}); used.push(it); continue; }
    if (!it.id || (it.size || 0) > 10e6 || total > 16e6) { parts.push({text: `Item ${n} (${it.kd}) — too large, not checked.`}); used.push(it); continue; }
    const f = await tgFileB64(env, it.id, 10e6); if (!f) continue; total += f.data.length * 0.75;
    const mime = it.kd === "photo" ? (it.mime || "image/jpeg") : it.kd === "voice" ? "audio/ogg" : /video/.test(it.kd) ? "video/mp4" : (it.mime || "audio/mpeg");
    parts.push({text: `Item ${n} (${it.kd}${it.dur ? ", " + it.dur + " s" : ""})${it.text ? " — caption: " + it.text : ""}:`}); parts.push({inline_data: {mime_type: mime, data: f.data}}); used.push({...it, b64: f.data, m: mime}); }
  const save = env.__aiTO; env.__aiTO = 55e3; let r; try { r = await gemini(env, kSys(SR_SYS, g), parts, SR_SCHEMA, 0.2); } finally { env.__aiTO = save; }
  const nPh = used.filter(i => i.kd === "photo").length, nAv = used.filter(i => /voice|audio|video/.test(i.kd)).length;
  const L0 = [`👩‍🏫 <b>${H(first(s.name))}, vazifalaringizni ko'rib chiqdim!</b>${why === "auto" ? " <i>(21:00 — avtomatik)</i>" : ""}`, `<i>${nPh ? nPh + " ta rasm" : ""}${nPh && nAv ? " · " : ""}${nAv ? nAv + " ta ovoz/video" : ""}${used.some(i => i.kd === "text") ? " · matn" : ""}</i>`];
  if (r.summary_uz) L0.push("", H(r.summary_uz));
  if ((r.tasks || []).length) { L0.push("", "📋 <b>Vazifalar:</b>"); r.tasks.slice(0, 10).forEach(d => L0.push(`${d.status === "ok" ? "✅" : d.status === "partial" ? "⚠️" : "❌"} ${H(d.task)}${d.note_uz ? " — " + H(d.note_uz) : ""}`)); }
  const C = (r.corrections || []).slice(0, 40);
  if (C.length) { L0.push("", "✏️ <b>Xatolar — daftaringizga to'g'risini yozib qo'ying:</b>"); C.forEach((m, i) => { const src = used[(m.item || 0) - 1]; const ic = src ? (src.kd === "photo" ? "📷" : src.kd === "text" ? "💬" : "🎙") : "•";
    L0.push(`${i + 1}. ${ic} ❌ <s>${H(m.wrong)}</s> → ✅ <b>${H(m.right)}</b>${m.why_uz ? "\n     <i>" + H(m.why_uz) + "</i>" : ""}`); }); }
  else L0.push("", "✏️ Xato topmadim — juda yaxshi! 👏");
  if (r.score != null) L0.push("", `⭐ Baho: <b>${Math.max(0, Math.min(10, r.score))}/10</b>${isKids(g) ? " " + kStars(Math.max(0, Math.min(10, r.score)) / 10) : ""}${r.praise_uz ? " · " + H(r.praise_uz) : ""}`);
  await toTopicLong(env, gid, th, L0.join("\n"));
  if (hp && (r.tasks || []).length) { const k = hsubKey(hp, s.id); const sub = await J(env, k, {it: {}}); let ch = false; // tekshiruvda ko'rilgan vazifa — «bajarilmadi» deb chiqmasin
    for (const d of r.tasks) { const it = hp.items.find(i => i.id === String(d.item_id || "").trim() && SUBMIT(i.type)); if (!it || !["ok", "partial"].includes(d.status)) continue; const x = sub.it[it.id] = sub.it[it.id] || {n: 0}; if (x.rv !== "ok") { x.rv = d.status; x.rvAt = Date.now(); ch = true; } }
    if (ch) await PUT(env, k, sub, {expirationTtl: 30 * 86400}); }
  const T = (r.topics || []).filter(t => (t.exercises || []).length).slice(0, 3); const ex = [];
  if (T.length) { const M = [`📚 <b>Eng ko'p xato qilgan mavzularingiz (${T.length} ta)</b>`];
    T.forEach((t, i) => { M.push("", `${["1️⃣", "2️⃣", "3️⃣"][i]} <b>${H(t.name_uz)}</b>`); if (t.problem_uz) M.push(`😕 ${H(t.problem_uz)}`); if (t.rule_uz) M.push(`📖 <b>Qoida:</b> ${H(t.rule_uz)}`); if ((t.examples || []).length) M.push(`💬 ${t.examples.slice(0, 2).map(e => "<i>" + H(e) + "</i>").join(" · ")}`);
      t.exercises.slice(0, 4).forEach(e => ex.push({q: e.q, a: e.a, t: t.name_uz})); });
    await toTopic(env, gid, th, M.join("\n").slice(0, 4000));
    await toTopic(env, gid, th, [`✍️ <b>Mashqlar</b> — qoidani o'qib bo'lgach bajaring:`, "", ...ex.map((e, i) => `${i + 1}. ${H(e.q)}`), "", `Javobni o'zingizga qulay usulda yuboring:\n💬 bitta xabarda yoki birma-bir: <code>1) … 2) …</code>\n🎙 ovozli xabarda aytib\n📷 daftarga yozib, rasmini tashlab\nHar biriga tekshirib javob beraman 🙂`].join("\n").slice(0, 4000)); }
  await PUT(env, "tsx:" + s.id, {gid, th, ex, at: Date.now(), stage: ex.length ? "ex" : "chat", hist: []}, {expirationTtl: 3 * 86400});
  { const sk = await skGet(env, sid); const SM = {speaking: "S", writing: "W", grammar: "G", listening: "L", reading: "R"}; // o'sish nazorati: ko'nikmalar + xotira
    for (const [n, k] of Object.entries(SM)) { const v = r.skills && r.skills[n]; if (v != null && v >= 0) skPush(sk, k, Math.min(10, v) * 10, "rv"); }
    skMem(sk, r.memory_uz); if (ex.length) sk.exq = [...(sk.exq || []), Date.now()].slice(-20); await skPut(env, sid, sk); }
  // Writing / Speaking — AOK Checker'ga (rasmiy ball va A4 feedback kechasi keladi)
  const wi = (r.writing_items || []).map(n => used[n - 1]).filter(x => x && x.kd === "photo" && x.b64);
  if (whw && wi.length) await wJob(env, g, s, whw, wi.slice(0, 6).map(x => ({data: x.b64, mime: x.m})));
  const si = (r.speaking_items || []).map(n => used[n - 1]).filter(x => x && x.b64 && /voice|audio|video/.test(x.kd));
  if (sp && si.length && si.length >= sp.steps.length) await sJob(env, g, s, sp.hw, sp.steps.map((st, i) => ({audio: si[i].b64, mime: si[i].m, part: st.part, question: st.q})));
  if ((whw && wi.length) || (sp && si.length >= (sp ? sp.steps.length : 99))) await toTopic(env, gid, th, `📤 ${[whw && wi.length ? "Writing" : "", sp && si.length >= sp.steps.length ? "Speaking" : ""].filter(Boolean).join(" va ")} javoblaringiz <b>AOK Checker</b>ga ham yuborildi — rasmiy ball va to'liq feedback kechasi shu yerga tushadi.`);
  await copyCheck(env, g, s, hp ? hp.id : dayKey(), r.transcript);
  for (const k of keys) await env.KV.delete(k); await env.KV.delete(tscL(gid, sid)); await PUT(env, `tsrv:${sid}:${dayKey()}`, "1", {expirationTtl: 2 * 86400});
}
async function tsSweep(env){ if (env.__kvfull) return; const now = Date.now(); const lt = L(now);
  if (lt.getUTCHours() === 21) for (const g of await getGroups(env)) { const fk = `ts21:${g.id}:${dayKey()}`; if (await env.KV.get(fk)) continue; await PUT(env, fk, "1", {expirationTtl: 2 * 86400});
    for (const sid of await J(env, `tscd:${g.id}:${dayKey()}`, [])) if ((await J(env, tscL(g.id, sid), [])).length) await listAdd(env, "tsrq", `${g.id}|${sid}|auto`); }
  const q = await J(env, "tsrq", []); if (!q.length) return; const lk = await J(env, "tsrrun", null); if (lk && now - lk < 58e3) return; await PUT(env, "tsrrun", now, {expirationTtl: 120});
  const x = q[0]; const [gid, sid, why] = x.split("|"); let drop = true;
  try { await tsReview(env, gid, sid, why); } catch (e) { console.log("tsr", e.message); const nk = "tsrn:" + x; const n = +(await env.KV.get(nk) || 0) + 1; await PUT(env, nk, String(n), {expirationTtl: 86400}); if (n < 4) drop = false; }
  const cur = await J(env, "tsrq", []); await PUT(env, "tsrq", drop ? cur.filter(y => y !== x) : [...cur.filter(y => y !== x), x], {expirationTtl: 7 * 86400});
}
async function tsTalk(env, g, s, msg, st){ // mashq javobini tekshirish, keyin odamdek suhbat
  const th = msg.message_thread_id || s.thread; const rp = {message_thread_id: th, reply_to_message_id: msg.message_id, allow_sending_without_reply: true};
  const dk = `tsc#:${s.id}:${dayKey()}`; const n = +(await env.KV.get(dk) || 0); if (n >= 40) return; await PUT(env, dk, String(n + 1), {expirationTtl: 2 * 86400});
  if (st.stage === "ex" && st.ex.length && !(msg.text && isQuestion(msg.text) && !/(^|\s)\d\s*[).:]/.test(msg.text))) { // mashq javoblari: matn (bittada yoki ketma-ket), ovoz, daftar rasmi
    const md = msg.photo ? msg.photo[msg.photo.length - 1] : msg.voice || msg.audio || msg.video_note || msg.video || msg.document || null;
    const done = st.res || {}; const left = st.ex.map((e, i) => i + 1).filter(n => !done[n]);
    const parts = [{text: `EXERCISES:\n${st.ex.map((e, i) => `${i + 1}. ${e.q}  [correct: ${e.a}]`).join("\n")}\n\nALREADY ANSWERED: ${Object.keys(done).join(", ") || "none"}. STILL WAITING FOR: ${left.join(", ")}.\nThe student may answer all exercises at once or one by one, as text, as a voice message (listen) or as a PHOTO of their notebook (read the handwriting). If the answers are not numbered, match them in order to the exercises still waiting.\n\nSTUDENT'S MESSAGE:`}];
    if (md) { const kd = msg.photo || /^image\//.test(md.mime_type || "") ? "image" : "av"; const fl = await tgFileB64(env, md.file_id, 10e6);
      if (!fl) return say(env, g.id, "⚠️ Faylni ocholmadim — qayta yuboring yoki yozib yuboring.", rp);
      parts.push({inline_data: {mime_type: kd === "image" ? (md.mime_type && /^image\//.test(md.mime_type) ? md.mime_type : "image/jpeg") : msg.voice ? "audio/ogg" : msg.audio ? (md.mime_type || "audio/mpeg") : "video/mp4", data: fl.data}}); }
    if (msg.text || msg.caption) parts.push({text: clean(msg.text || msg.caption, 2000)});
    let r; try { r = await gemini(env, kSys(SX_SYS, g), parts, SX_SCHEMA, 0.2, !md); } catch (e) { if (md) { await tcAdd(env, g, s, msg).catch(() => {}); return; } return say(env, g.id, "⏳ Hozir javob bera olmadim — bir daqiqadan keyin qayta yozing 🙂", rp); }
    const got = (r.res || []).filter(x => x.n >= 1 && x.n <= st.ex.length);
    if (!got.length && md) { await tcAdd(env, g, s, msg); return; } // mashqqa aloqasi yo'q rasm/ovoz — uy vazifa sifatida yig'iladi
    if (got.length) {
    for (const x of got) done[x.n] = {ok: !!x.ok, right: x.right || (st.ex[x.n - 1] || {}).a || "", why: x.why_uz || "", g: x.given || ""};
    st.res = done; const L0 = got.sort((a, b) => a.n - b.n).map(x => x.ok ? `${x.n}. ✅${x.given ? " " + H(x.given) : ""}` : `${x.n}. ❌${x.given ? " <s>" + H(x.given) + "</s>" : ""} → <b>${H(done[x.n].right)}</b>${x.why_uz ? " — " + H(x.why_uz) : ""}`);
    const rest = st.ex.map((e, i) => i + 1).filter(n => !done[n]);
    if (rest.length) { await PUT(env, "tsx:" + s.id, st, {expirationTtl: 3 * 86400}); return say(env, g.id, [...L0, "", `👍 Qabul qildim. Qolganlari: <b>${rest.join(", ")}</b> — davom eting.`].join("\n").slice(0, 4000), rp); }
    const ok = Object.values(done).filter(x => x.ok).length; L0.unshift(`📝 <b>Natija: ${ok}/${st.ex.length}</b>${ok === st.ex.length ? " 🏆" : ""}`);
    if (got.length < st.ex.length) { L0.push("", "<b>Hammasi:</b> " + st.ex.map((e, i) => `${i + 1}${done[i + 1].ok ? "✅" : "❌"}`).join(" ")); }
    if (r.reply_uz) L0.push("", H(r.reply_uz)); st.stage = "chat";
    { const sk = await skGet(env, s.id); skPush(sk, "G", ok / st.ex.length * 100, "ex"); sk.exa = [...(sk.exa || []), Date.now()].slice(-20); await skPut(env, s.id, sk); } st.hist = [{u: (msg.text || "[mashq javoblari]").slice(0, 400)}, {b: (r.reply_uz || "").slice(0, 400)}];
    await PUT(env, "tsx:" + s.id, st, {expirationTtl: 3 * 86400}); return say(env, g.id, L0.join("\n").slice(0, 4000), rp); } } // javob topilmasa — oddiy suhbat
  // suhbatda ovozli xabar / dumaloq video: AI eshitadi; matn ovozli xabarga reply bo'lsa — o'sha ovoz ham qo'shiladi
  const rm = msg.reply_to_message || {}; const av = msg.voice || msg.audio || msg.video_note || msg.video || (msg.text && (rm.voice || rm.audio || rm.video_note)) || null;
  if (!msg.text && !av) return;
  let media = null; if (av) { const fl = await tgFileB64(env, av.file_id, 10e6); if (fl) media = {inline_data: {mime_type: av === msg.voice || av === rm.voice ? "audio/ogg" : (av === msg.audio || av === rm.audio) ? (av.mime_type || "audio/mpeg") : "video/mp4", data: fl.data}}; }
  if (av && !media && !msg.text) return say(env, g.id, "⚠️ Ovozli xabarni ocholmadim — qisqaroq qilib qayta yuboring.", rp);
  const utext = msg.text ? clean(msg.text, 1500) : "[voice message — listen to it]";
  const keep = (st.hist || []).length ? st.hist : (await J(env, "tch:" + s.id, [])); // suhbat xotirasi (tsx yangilansa ham saqlanadi)
  const hist = keep.slice(-8).map(h => h.u ? "Student: " + h.u : "Teacher: " + h.b).join("\n");
  const skm = await skGet(env, s.id); let hwTxt = "-";
  try { const hpT = await hpFor(env, g, s.id); if (hpT && hpT.st !== "done" && Date.now() - hpT.at < 8 * 864e5) { const pr = await hpProgress(env, g, hpT, s); hwTxt = hpT.items.filter(i => SUBMIT(i.type)).map(i => `${i.title} — ${pr[i.id] && pr[i.id].ok ? "done" : pr[i.id] && pr[i.id].p ? Math.round(pr[i.id].p * 100) + "% done" : "not done"}`).join("; ") || "-"; } } catch (e) {}
  let r; try { r = await gemini(env, kSys(SC_SYS, g), [{text: `GROUP LEVEL: ${grpLvl(g)} · STUDENT LEVEL: ${stuLvl(skm, g)} — ${LVL_DESC[stuLvl(skm, g)]}${isKids(g) ? " · young child" : ""}\nTODAY'S HOMEWORK: ${clean(hwTxt, 600)}\nStudent: ${s.name}. Their weak topics: ${[...new Set((st.ex || []).map(e => e.t))].join(", ") || "-"}${st.stage === "ex" ? `\nThe student still has unanswered exercises (${st.ex.map((e, i) => i + 1).filter(n => !(st.res || {})[n]).join(", ")}) — after replying, kindly remind them in Uzbek they can send answers as text, voice or a notebook photo.` : ""}\nWhat you remember about them:\n${skMemText(skm)}\n\nCONVERSATION:\n${hist}\nStudent: ${utext}${media ? "\n(The student's voice message is attached: LISTEN to it and reply to what they actually said. If they answered an English question, react to the content and gently correct 1–2 mistakes with ✏️.)" : ""}`}, ...(media ? [media] : [])], SC_SCHEMA, 0.6, !media); } catch (e) { return say(env, g.id, "⏳ Biroz bandman — bir ozdan keyin yana yozing 🙂", rp); }
  st.lt = Date.now(); st.hist = [...keep, {u: (msg.text || "[ovozli xabar]").slice(0, 400)}, {b: r.reply.slice(0, 400)}].slice(-12); await PUT(env, "tsx:" + s.id, st, {expirationTtl: 3 * 86400});
  await PUT(env, "tch:" + s.id, st.hist, {expirationTtl: 21 * 86400}).catch(() => {});
  if ((r.memory_uz || []).length) { skMem(skm, r.memory_uz); await skPut(env, s.id, skm).catch(() => {}); } // o'quvchi haqida yangi bilim — keyingi suhbatlar va challenge'larda
  return say(env, g.id, H(r.reply).slice(0, 3500), rp);
}

/* ---------------- O'sish nazorati: har o'quvchini eslab qoladi, 5 ko'nikma (Speaking, Writing, Grammar, Listening, Reading), kunlik challenge ---------------- */
const SKL = ["S", "W", "G", "L", "R"];
const SKN = {S: "Speaking", W: "Writing", G: "Grammar", L: "Listening", R: "Reading"};
const SKI = {S: "🎤", W: "✍️", G: "🧩", L: "🎧", R: "📖"};
const GRMAP = {speaking: "S", dialog: "S", writing: "W", grammar: "G", structure: "G", lugat: "G", translate: "G", listening: "L", reading: "R"}; // darsdagi baholar → ko'nikma
const CH_H = 17; // kunlik challenge vaqti (mahalliy)
const skK = sid => "sk:" + sid;
async function skGet(env, sid){ const o = await J(env, skK(sid), null); return {S: [], W: [], G: [], L: [], R: [], mem: [], dn: {}, exq: [], exa: [], ...(o || {})}; }
function skPush(sk, k, v, src, t = Date.now()){ if (v == null || isNaN(v) || !sk[k]) return; sk[k] = [...sk[k], [t, Math.max(0, Math.min(100, Math.round(v))), src]].slice(-30); }
function skMem(sk, notes){ for (const n of (notes || []).map(x => clean(x, 140)).filter(Boolean)) sk.mem = [...(sk.mem || []).filter(m => m.t !== n), {t: n, at: Date.now()}].slice(-10); }
const skPut = (env, sid, sk) => PUT(env, skK(sid), sk, {expirationTtl: 180 * 86400});
const skMemText = sk => (sk.mem || []).map(m => "- " + m.t).join("\n") || "-";
const chDay = (t = Date.now()) => dayKey(t - CH_H * 3600e3); // challenge kuni: 17:00 dan ertasi 17:00 gacha
function skSeries(sk, prof, grDays, sid){ // har ko'nikma bo'yicha barcha belgilar: support teacher + AOK Checker + darsdagi baholar
  const o = {}; for (const k of SKL) o[k] = [...(sk[k] || [])];
  for (const e of (prof.h || [])) { if (e.q || BAD_SP(e)) continue; const k = e.k === "writing" ? "W" : e.k === "speaking" ? "S" : null; if (k && e.tot != null) o[k].push([e.at, e.tot / (e.max || (k === "W" ? 10 : 5)) * 100, "chk"]); }
  for (const [t, d] of grDays) { const rec = d[sid]; if (!rec || !rec.it) continue; for (const [n, v] of Object.entries(rec.it)) { const k = GRMAP[n]; if (k && v.l != null) o[k].push([t, Math.min(v.l, 5) * 20, "dars"]); } }
  for (const k of SKL) o[k].sort((a, b) => a[0] - b[0]); return o; }
function skStat(a, now){ const D = 864e5; const rec = a.filter(x => x[0] > now - 14 * D).map(x => x[1]), old = a.filter(x => x[0] <= now - 14 * D && x[0] > now - 42 * D).map(x => x[1]);
  let d = rec.length && old.length ? avg(rec) - avg(old) : null;
  if (d == null && a.length >= 4) { const v = a.slice(-6).map(x => x[1]), m = Math.floor(v.length / 2); d = avg(v.slice(m)) - avg(v.slice(0, m)); }
  const cur = rec.length ? avg(rec) : a.length ? avg(a.slice(-3).map(x => x[1])) : null;
  return {cur, d, n7: a.filter(x => x[0] > now - 7 * D).length, n: a.length}; }
const tArrow = d => d == null ? "" : d >= 4 ? "↑" : d <= -4 ? "↓" : "→";
const INS_SYS = `You are "AOK teacher insights" — an experienced methodologist who helps an English teacher in Uzbekistan. Once a week you get compact observations about ONE group, collected by the AI support teacher: each student's rough level, trend, ignored tasks and the notes the AI remembered about them (weak points, interests, age). Write SHORT, practical advice for the teacher in Uzbek (Latin):
- "summary_uz": 1–2 sentences about the group this week.
- "students": at most 6 students who most need the teacher's attention (falling behind, repeated mistake, ignoring tasks) or deserve praise; "note_uz" = what you noticed + one concrete step for the teacher.
- "topics_uz": at most 3 grammar/vocabulary/skill topics the whole group should revise, with why.
- "ideas": 2–3 ideas the teacher would not easily think of, matched to the group level and age (children need games): a classroom game, a short activity, or a small tool/game worth adding to the AOK website teacher panel (title_uz + how_uz in 1–2 sentences).
Base everything ONLY on the data; no generic filler. JSON only.`;
const INS_SCHEMA = {type: "OBJECT", properties: {summary_uz: {type: "STRING"}, students: {type: "ARRAY", items: {type: "OBJECT", properties: {name: {type: "STRING"}, note_uz: {type: "STRING"}}, required: ["name", "note_uz"]}}, topics_uz: {type: "ARRAY", items: {type: "STRING"}}, ideas: {type: "ARRAY", items: {type: "OBJECT", properties: {title_uz: {type: "STRING"}, how_uz: {type: "STRING"}}, required: ["title_uz", "how_uz"]}}}, required: ["summary_uz", "ideas"]};
async function inboxAdd(env, tgIds, item){ // 📨 o'qituvchi panelidagi «Support xabarlari» (saytda qizil belgi bilan)
  const ts = await getTeachers(env); for (const id of [...new Set((tgIds || []).map(String))]) { const key = id === String(env.OWNER_ID) ? "owner" : (ts.find(t => String(t.tg) === id) || {}).id; if (!key) continue;
    const k = "tin:" + key; const L = await J(env, k, []); L.unshift({id: uid(), at: Date.now(), ...item}); await PUT(env, k, L.slice(0, 60), {expirationTtl: 120 * 86400}).catch(() => {}); } }
async function staffNote(env, g, text, kind){ const ids = await staffIds(env, g); for (const id of ids) await pm(env, id, text).catch(() => {}); await inboxAdd(env, ids, {kind, g: g.title, text: String(text).slice(0, 4000)}).catch(() => {}); }
async function tInsights(env, g){ // 💡 haftada bir marta: o'qituvchiga bitta xabar — kuzatuvlar va takliflar
  const studs = (await getStudents(env)).filter(s => s.gid === g.id && !s.frozen); if (studs.length < 2) return null; const data = await growData(env, g, studs);
  const rows = data.map(x => { const vals = SKL.map(k => x.st[k].cur).filter(v => v != null); const weak = SKL.filter(k => x.st[k].cur != null).sort((a, b) => x.st[a].cur - x.st[b].cur).slice(0, 2).map(k => SKN[k]);
    return `- ${x.s.name}: level ${stuLvl(x.sk, g)} (measured ${lvlOf(vals.length ? avg(vals) : null)}), trend ${x.status}${x.ignore.length ? ", ignores: " + x.ignore.join(", ") : ""}${weak.length ? ", weakest: " + weak.join("/") : ""}${(x.sk.mem || []).length ? "; notes: " + x.sk.mem.slice(-4).map(m => m.t).join(" | ") : ""}`; }).join("\n");
  const r = await gemini(env, INS_SYS, [{text: `GROUP: ${g.title} · level ${grpLvl(g)} (${LVL_DESC[grpLvl(g)]})${isKids(g) ? " · young children" : ""} · ${studs.length} students\n\n${clean(rows, 7000)}`}], INS_SCHEMA, 0.4);
  const M = [`💡 <b>${H(g.title)} — haftalik kuzatuv va takliflar</b>`, "", H(r.summary_uz || "")];
  if ((r.students || []).length) { M.push("", "👀 <b>E'tibor bering:</b>"); r.students.slice(0, 6).forEach(x => M.push(`• <b>${H(x.name)}</b> — ${H(x.note_uz)}`)); }
  if ((r.topics_uz || []).length) { M.push("", "📚 <b>Guruh takrorlashi kerak:</b>"); r.topics_uz.slice(0, 3).forEach(t => M.push("• " + H(t))); }
  if ((r.ideas || []).length) { M.push("", "🎲 <b>G'oyalar (o'yin / mashq / saytga qo'shish):</b>"); r.ideas.slice(0, 3).forEach(t => M.push(`• <b>${H(t.title_uz)}</b> — ${H(t.how_uz)}`)); }
  const text = M.join("\n").slice(0, 4000); await staffNote(env, g, text, "ins"); return text; }
async function growData(env, g, studs){ // guruh bo'yicha: seriyalar, e'tiborsizlik, nazorat darajasi
  const now = Date.now(), D = 864e5; const grDays = [], chs = [];
  for (let i = 0; i < 42; i++) { const t = now - i * D; const d = await env.KV.get(`gr:${g.id}:${dayKey(t)}`); if (d) grDays.push([t, JSON.parse(d)]); }
  for (let i = 1; i <= 7; i++) { const dk = chDay(now - i * D); const c = await J(env, `chg:${g.id}:${dk}`, null); if (c) chs.push([dk, c]); }
  const cur = await J(env, `chg:${g.id}:${chDay(now)}`, null);
  const out = [];
  for (const s of studs) { const [sk, p] = await Promise.all([skGet(env, s.id), getProfile(env, s.id)]); const ser = skSeries(sk, p, grDays, s.id);
    const st = {}; for (const k of SKL) st[k] = skStat(ser[k], now);
    const chGiven = chs.filter(([, c]) => c.items && c.items[s.id]).map(([dk]) => dk); const chMiss = chGiven.filter(dk => sk.dn[dk] == null);
    const exq = (sk.exq || []).filter(t => t > now - 7 * D).length, exa = (sk.exa || []).filter(t => t > now - 7 * D).length;
    const hw = (p.hwc || []).filter(e => e.at > now - 8 * D && e.total); const hwD = hw.reduce((a, e) => a + e.done, 0), hwT = hw.reduce((a, e) => a + e.total, 0);
    const absent = grDays.filter(([t, d]) => t > now - 7 * D && d[s.id] && d[s.id].st).length;
    const days = new Set(); SKL.forEach(k => ser[k].forEach(x => { if (x[0] > now - 7 * D) days.add(dayKey(x[0])); })); Object.keys(sk.dn || {}).forEach(dk => { if (dk >= chDay(now - 7 * D)) days.add(dk); });
    (p.h || []).forEach(e => { if (e.at > now - 7 * D) days.add(dayKey(e.at)); });
    const pts = SKL.reduce((a, k) => a + st[k].n7, 0) + exa;
    const ignore = []; if (chMiss.length) ignore.push(`${chMiss.length}/${chGiven.length} challenge`); if (exq > exa) ignore.push(`${exq - exa} ta mashq`); if (hwT && hwD < hwT) ignore.push(`uy vazifa ${hwD}/${hwT}`); if (absent) ignore.push(`${absent} dars qoldirgan`);
    const ign = (chMiss.length >= 2 && chMiss.length * 2 >= chGiven.length) || (hwT >= 3 && hwD / hwT < 0.4) || (exq >= 2 && !exa) || (absent >= 2);
    const ds = SKL.map(k => st[k].d).filter(x => x != null); const trend = ds.length ? avg(ds) : null; const has = SKL.some(k => st[k].n);
    const status = !has && !chGiven.length ? "nodata" : ign ? "ignore" : trend == null ? "new" : trend >= 4 ? "up" : trend <= -4 ? "down" : "flat";
    const ctrl = pts >= 6 && days.size >= 3 ? "🟢" : pts >= 2 ? "🟡" : "🔴";
    const streak = (() => { let n = 0; for (let i = (sk.dn[chDay(now)] != null ? 0 : 1); i < 60; i++) { if (sk.dn[chDay(now - i * D)] != null) n++; else break; } return n; })();
    out.push({s, sk, ser, st, chGiven, chMiss, exq, exa, hwD, hwT, absent, days: days.size, pts, ignore, status, trend, ctrl, streak, curCh: cur && cur.items && cur.items[s.id] ? {...cur.items[s.id], done: sk.dn[chDay(now)] != null} : null}); }
  return out; }
const STAT_UZ = {ignore: "🙈 E'tiborsiz", down: "📉 Tushmoqda", up: "📈 O'smoqda", flat: "➖ Barqaror", new: "🆕 Kuzatilmoqda", nodata: "❔ Ma'lumot yo'q"};
const sc0 = v => v == null ? "—" : String(Math.round(v));
async function growMenu(env, r, g, mid){
  const studs = (await getStudents(env)).filter(s => s.gid === g.id && !s.frozen); const rows0 = await growData(env, g, studs);
  const ord = {ignore: 0, down: 1, nodata: 2, new: 3, flat: 4, up: 5}; rows0.sort((a, b) => ord[a.status] - ord[b.status] || (a.trend ?? 0) - (b.trend ?? 0));
  const cnt = k => rows0.filter(x => x.status === k).length;
  let t = `🧭 <b>O'sish nazorati — ${H(g.title)}</b>\n<i>Oxirgi 14 kun avvalgi 14 kun bilan solishtirildi</i>\n📈 ${cnt("up")} · ➖ ${cnt("flat") + cnt("new")} · 📉 ${cnt("down")} · 🙈 ${cnt("ignore")}${cnt("nodata") ? ` · ❔ ${cnt("nodata")}` : ""}\n`;
  for (const x of rows0) { t += `\n${STAT_UZ[x.status].split(" ")[0]} <b>${H(x.s.name)}</b> ${x.ctrl}${x.streak >= 2 ? ` 🔥${x.streak}` : ""}\n   ${SKL.map(k => `${SKI[k]}${sc0(x.st[k].cur)}${tArrow(x.st[k].d)}`).join(" ")}`;
    if (x.ignore.length) t += `\n   ⚠️ ${H(x.ignore.join(", "))}`; }
  t += `\n\n🎤 Speaking ✍️ Writing 🧩 Grammar 🎧 Listening 📖 Reading (0–100)\n↑ o'sdi · ↓ tushdi · → o'zgarmadi\nNazorat: 🟢 yaxshi kuzatilmoqda · 🟡 kam · 🔴 deyarli ma'lumot yo'q\n🔥 challenge seriyasi (kun)\n\n<i>O'quvchini bosing — batafsil.</i>`;
  const kbr = rows0.map(x => [{text: `${STAT_UZ[x.status].split(" ")[0]} ${x.s.name}`, callback_data: `grs:${g.id}:${x.s.id}`}]);
  kbr.push([{text: g.chOff ? "🎯 Kunlik challenge: o'chiq → yoqish" : "🎯 Kunlik challenge: yoniq → o'chirish", callback_data: "chq:" + g.id}]);
  kbr.push([{text: "🏃 Speaking Run tugmasini har o'quvchiga yuborish", callback_data: "rns:" + g.id}]);
  kbr.push([{text: "🔄 Yangilash", callback_data: "gro:" + g.id}, {text: "⬅️ Orqaga", callback_data: "g:" + g.id}]);
  const body = {chat_id: r.uid, parse_mode: "HTML", text: t.slice(0, 4000), ...kb(kbr)};
  if (mid) { const e = await tg(env, "editMessageText", {...body, message_id: mid}); if (e && e.ok) return e; }
  return tg(env, "sendMessage", body); }
const bar = v => { const n = v == null ? 0 : Math.round(v / 10); return "█".repeat(n) + "░".repeat(10 - n); };
async function growCard(env, r, g, sid){
  const s = (await getStudents(env)).find(x => x.id === sid && x.gid === g.id); if (!s) return;
  const [x] = await growData(env, g, [s]); const now = Date.now();
  const L0 = [`👤 <b>${H(s.name)}</b> — ${STAT_UZ[x.status]}`, `Nazorat: ${x.ctrl} · 7 kunda ${x.pts} ta belgi, ${x.days} kun faol${x.streak ? ` · 🔥 ${x.streak} kun seriya` : ""}`, ""];
  for (const k of SKL) { const a = x.st[k]; const lt = x.ser[k].length ? x.ser[k][x.ser[k].length - 1][0] : 0; const old = lt && now - lt > 14 * 864e5 ? `, oxirgisi ${Math.round((now - lt) / 864e5)} kun oldin` : "";
    L0.push(`${SKI[k]} <b>${SKN[k]}</b>  <code>${bar(a.cur)}</code> ${sc0(a.cur)}${a.d != null ? ` ${tArrow(a.d)} ${a.d > 0 ? "+" : ""}${Math.round(a.d)}` : ""}  <i>(${a.n} ta${old})</i>`); }
  const weak = SKL.filter(k => x.st[k].cur != null).sort((a, b) => x.st[a].cur - x.st[b].cur);
  const none = SKL.filter(k => !x.st[k].n);
  L0.push("", "📋 <b>Oxirgi 7 kun:</b>", `🎯 Challenge: ${x.chGiven.length - x.chMiss.length}/${x.chGiven.length} bajarildi`, `✍️ Mashqlar (tekshiruvdan keyin): ${x.exa}/${x.exq}`, `🏠 Uy vazifa: ${x.hwT ? x.hwD + "/" + x.hwT : "—"}`, `📚 Dars qoldirgan: ${x.absent}`);
  if (x.sk.run && x.sk.run.games) { const rb = x.sk.run.best; L0.push(`🏃 Speaking Run: ${x.sk.run.games} o'yin, ${x.sk.run.wins} marta finish${rb ? ` · rekord: ${rb.won ? "🏁 " + Math.floor(rb.secs / 60) + ":" + String(rb.secs % 60).padStart(2, "0") : rb.got + "/15"}` : ""}`); }
  if (x.curCh) L0.push(`Bugungi challenge (${SKI[x.curCh.k]} ${SKN[x.curCh.k]}): ${x.curCh.done ? "✅ bajarildi" : "⏳ hali yo'q"}`);
  if (x.ignore.length) L0.push("", `⚠️ <b>E'tiborsiz qoldirgan:</b> ${H(x.ignore.join(", "))}`);
  if ((x.sk.mem || []).length) L0.push("", "🧠 <b>Bot eslab qolgan:</b>", ...x.sk.mem.slice(-6).map(m => "• " + H(m.t)));
  L0.push("", "💡 <b>Tavsiya:</b>");
  if (weak.length) L0.push(`Eng zaif: ${SKI[weak[0]]} ${SKN[weak[0]]} (${sc0(x.st[weak[0]].cur)}) — challenge'lar shunga ko'proq beriladi.`);
  if (none.length) L0.push(`Ma'lumot yo'q: ${none.map(k => SKN[k]).join(", ")} — darsda baholang yoki challenge kutib turing.`);
  if (x.status === "ignore") L0.push("Shaxsan gaplashing: vazifalarni e'tiborsiz qoldiryapti.");
  if (x.status === "down") L0.push("Pasaymoqda — sababini so'rang, qo'shimcha mashq bering.");
  if (x.status === "up") L0.push("O'smoqda — guruh oldida maqtab qo'ying 👏");
  const labs = SKL.map(k => SKN[k]); const prev = SKL.map(k => { const a = x.ser[k].filter(y => y[0] <= now - 14 * 864e5 && y[0] > now - 42 * 864e5); return a.length ? Math.round(avg(a.map(y => y[1]))) : null; });
  const cfg = {type: "radar", data: {labels: labs, datasets: [{label: "Hozir (14 kun)", data: SKL.map(k => x.st[k].cur == null ? 0 : Math.round(x.st[k].cur)), borderColor: "#2E7D32", backgroundColor: "rgba(46,125,50,0.25)"}, {label: "Avval", data: prev.map(v => v ?? 0), borderColor: "#9E9E9E", backgroundColor: "rgba(158,158,158,0.15)"}]}, options: {title: {display: true, text: s.name}, scale: {ticks: {min: 0, max: 100, stepSize: 20}}}};
  await tg(env, "sendPhoto", {chat_id: r.uid, photo: "https://quickchart.io/chart?w=600&h=520&bkg=white&c=" + encodeURIComponent(JSON.stringify(cfg))});
  return pm(env, r.uid, L0.join("\n").slice(0, 4000), kb([[{text: "⬅️ Ro'yxatga", callback_data: "gro:" + g.id}]])); }

const CH_SYS = `You are the "AOK skill challenge maker" — a creative English teacher in Uzbekistan who makes ONE short, fun daily challenge for each student. Each request gives the GROUP LEVEL and the CURRENT HOMEWORK — the challenge must NEVER be harder than the group level (and the student's own rough level if lower): beginners get very easy, short tasks with simple words and Uzbek hints; prefer the grammar and vocabulary of the current homework so the challenge reinforces what the class is studying. For every student you get: id, first name, rough level, the TARGET skill, and the teacher's notes about the student (weak points, interests). Make the challenge practise exactly that skill and, where possible, the student's own weak points and interests. Make it feel like a game, not homework: mini-mysteries, "fix the robot's mistakes", riddles, fun facts, real-life situations, "you are a tour guide…", emoji stories. Keep it doable in 5–10 minutes.
By skill:
- G (Grammar): "passage" = ""; 5 short items in "questions" (gap-fill, find-the-mistake, choose the right form); "a" = correct answer.
- R (Reading): "passage" = an interesting English text, 70–120 words, at the student's level; 3–4 questions (true/false, short answer, which word means…); "a" = answer.
- L (Listening): "passage" = an English script of 50–90 words that will be READ ALOUD to the student (not shown); 3 questions about it; "a" = answer.
- S (Speaking): "passage" = ""; "task" = one speaking task in English, answered by a voice message of 30–60 seconds, with 2–3 short guiding points; "questions" = [].
- W (Writing): "passage" = ""; "task" = one writing task in English (40–70 words: a message, a short story ending, a review…); "questions" = [].
"greet_uz": ONE short warm Uzbek sentence spoken personally to this student, built from the teacher notes (their interest, a recent improvement, or the mistake this challenge practises) — like a teacher who remembers them; "" if there are no notes. "title_uz": a catchy short Uzbek title with one emoji. "intro_uz": one fun Uzbek sentence that sets the scene. Different students must get different challenges. Uzbek in Latin script.`;
const CH_SCHEMA = {type: "OBJECT", properties: {items: {type: "ARRAY", items: {type: "OBJECT", properties: {sid: {type: "STRING"}, greet_uz: {type: "STRING"}, title_uz: {type: "STRING"}, intro_uz: {type: "STRING"}, passage: {type: "STRING"}, task: {type: "STRING"},
  questions: {type: "ARRAY", items: {type: "OBJECT", properties: {q: {type: "STRING"}, a: {type: "STRING"}}, required: ["q", "a"]}}}, required: ["sid", "title_uz"]}}}, required: ["items"]};
const CK_SYS = `You are the "AOK skill challenge check" — a kind, lively English teacher checking a student's answer to a daily challenge. You get the challenge (skill, passage/script, questions with the correct answers or the task) and the student's answer (text, or audio for speaking).
Return: "score" 0–10 (fair for an A2–B1 learner; for questions = share of correct answers), "res" for each question {n, ok, right} (empty for speaking/writing), "corrections" — the student's real language mistakes (max 5; "wrong" exactly as written/said, "right", "why_uz" very short Uzbek), "reply_uz" — 2–3 warm, specific Uzbek sentences (praise + one tip), "memory_uz" — 0–2 short Uzbek notes worth remembering about THIS student for future lessons (a repeated weakness, a strength, an interest they mentioned). Never invent mistakes. Uzbek in Latin script.`;
const CK_SCHEMA = {type: "OBJECT", properties: {score: {type: "INTEGER"}, res: {type: "ARRAY", items: {type: "OBJECT", properties: {n: {type: "INTEGER"}, ok: {type: "BOOLEAN"}, right: {type: "STRING"}}, required: ["n", "ok"]}},
  corrections: {type: "ARRAY", items: {type: "OBJECT", properties: {wrong: {type: "STRING"}, right: {type: "STRING"}, why_uz: {type: "STRING"}}, required: ["wrong", "right"]}}, reply_uz: {type: "STRING"}, memory_uz: {type: "ARRAY", items: {type: "STRING"}}}, required: ["score"]};
const lvlOf = v => v == null ? "A2" : v >= 80 ? "B2" : v >= 60 ? "B1" : v >= 40 ? "A2" : "A1";
async function chMake(env, g){ // guruhga kunlik challenge: har o'quvchiga eng zaif / kam kuzatilgan ko'nikmasi bo'yicha
  const dk = chDay(); const studs = (await getStudents(env)).filter(s => s.gid === g.id && !s.frozen && s.thread); if (!studs.length) return {items: {}};
  const prev = await J(env, `chg:${g.id}:${chDay(Date.now() - 864e5)}`, null); const data = await growData(env, g, studs); const now = Date.now();
  const plan = data.map(x => { const last = prev && prev.items && prev.items[x.s.id] ? prev.items[x.s.id].k : null; let best = null, bs = 1e9;
    for (const k of SKL) { if (k === last) continue; const a = x.st[k]; const sc = (a.cur ?? 45) + 8 * a.n7 + Math.random() * 6; if (sc < bs) { bs = sc; best = k; } }
    const vals = SKL.map(k => x.st[k].cur).filter(v => v != null); return {x, k: best, lvl: lvlOf(vals.length ? avg(vals) : null)}; });
  const items = {}; const met = new Set();
  for (const p of plan) { const sk = p.x.sk; if (!sk || sk.met || (sk.mem || []).length >= 2) continue; const tsx0 = await J(env, "tsx:" + p.x.s.id, null); if (tsx0 && tsx0.lt && now - tsx0.lt < 3 * 864e5) continue; // 🤝 tanishuv
    const nm = H(first(p.x.s.name)); const txt = isKids(g) ? `👋 Salom, ${nm}! Men sizning yordamchi ustozingizman 🤖📚\nKeling, tanishamiz! Nechanchi sinfda o'qiysiz va eng yaxshi ko'rgan o'yiningiz, multfilmingiz nima? 🎮\n<i>Shu yerga yozib yoki ovozli xabar bilan javob bering 🙂</i>` : `👋 Salom, ${nm}! Men sizning shaxsiy yordamchi ustozingizman — vazifalaringizni kuzatib, sizga mos mashqlar beraman.\nSizni yaxshiroq bilishim uchun ayting: nechchi yoshdasiz, nimalarga qiziqasiz va ingliz tilini nima uchun o'rganyapsiz (imtihon, ish, sayohat…)? 🎯\n<i>Shu yerga yozib yoki ovozli xabar bilan javob bering — o'zbekcha ham bo'ladi.</i>`;
    const res0 = await toTopic(env, g.id, p.x.s.thread, txt); if (!res0 || !res0.ok) continue;
    await PUT(env, "tsx:" + p.x.s.id, {gid: g.id, th: p.x.s.thread, ex: [], stage: "chat", hist: [{b: txt.replace(/<[^>]+>/g, "").slice(0, 400)}], at: now, lt: now}, {expirationTtl: 3 * 86400});
    sk.met = now; await skPut(env, p.x.s.id, sk); met.add(p.x.s.id); }
  plan.splice(0, plan.length, ...plan.filter(p => !met.has(p.x.s.id))); // tanishuv bo'lganlarga bugun challenge yo'q — xabarlar ko'paymasin
  for (let i = 0; i < plan.length; i += 6) { const ch = plan.slice(i, i + 6);
    const hpN = await J(env, "hp:" + g.id, null); const head0 = `GROUP LEVEL: ${grpLvl(g)} — ${LVL_DESC[grpLvl(g)]}${isKids(g) ? " · young children (6–11)" : ""}\nCURRENT HOMEWORK: ${hpN && hpN.text ? clean(hpN.text, 600) : "(none)"}\n\n`;
    const r = await gemini(env, kSys(CH_SYS, g), [{text: head0 + ch.map(p => `id: ${p.x.s.id}\nname: ${first(p.x.s.name)}\nlevel: ${stuLvl(p.x.sk, g)} (${LVL_DESC[stuLvl(p.x.sk, g)]}; measured ${p.lvl})\nTARGET: ${p.k} (${SKN[p.k]})\nteacher notes:\n${skMemText(p.x.sk)}`).join("\n\n")}], CH_SCHEMA, 0.9, true);
    for (const it of (r.items || [])) { const p = ch.find(z => z.x.s.id === it.sid); if (p) items[p.x.s.id] = {k: p.k, greet: clean(it.greet_uz || "", 220), title: clean(it.title_uz, 80), intro: clean(it.intro_uz, 300), passage: clean(it.passage, 900), task: clean(it.task, 500), q: (it.questions || []).slice(0, 5).map(q => ({q: clean(q.q, 200), a: clean(q.a, 120)}))}; } }
  for (const s of studs) { const c = items[s.id]; if (!c) continue; const x = data.find(y => y.s.id === s.id);
    const head = `${c.greet ? "👋 " + H(c.greet) + "\n\n" : ""}🎯 <b>Kunlik challenge · ${SKI[c.k]} ${SKN[c.k]}</b>\n<b>${H(c.title)}</b>\n${H(c.intro)}`;
    const qs = c.q.map((q, i) => `${i + 1}. ${H(q.q)}`).join("\n");
    const how = c.k === "S" ? "🎙 Shu xabarga <b>reply</b> qilib <b>ovozli xabar</b> yuboring (30–60 soniya)." : c.k === "W" ? "✍️ Javobni shu xabarga <b>reply</b> qilib yozing." : "Javobni shu xabarga <b>reply</b> qilib yozing:\n<code>1) … 2) … 3) …</code>";
    const tail = `\n\n${how}\n⏳ Ertaga ${CH_H}:00 gacha${x && x.streak ? ` · 🔥 Seriya: ${x.streak} kun — uzmang!` : ""}`;
    let res = null;
    if (c.k === "L" && c.passage) { try { const mp3 = await ttsMp3(c.passage); if (mp3) { const fd = new FormData(); fd.append("chat_id", String(g.id)); if (s.thread > 1) fd.append("message_thread_id", String(s.thread));
        fd.append("voice", new Blob([mp3], {type: "audio/mpeg"}), "listening.mp3"); fd.append("caption", `${head}\n\n🎧 Tinglang (2 marta tinglash mumkin) va javob bering:\n${qs}${tail}`.slice(0, 1024)); fd.append("parse_mode", "HTML"); fd.append("reply_markup", JSON.stringify({inline_keyboard: [[await runBtn(env, s)]]})); res = await tgForm(env, "sendVoice", fd); } } catch (e) {}
      if (!res || !res.ok) res = await toTopic(env, g.id, s.thread, `${head}\n\n🎧 <i>(audio ishlamadi — matnni o'qing)</i>\n<blockquote>${H(c.passage)}</blockquote>\n${qs}${tail}`); }
    else res = await toTopic(env, g.id, s.thread, `${head}${c.passage ? `\n\n<blockquote>${H(c.passage)}</blockquote>` : ""}${c.task ? `\n\n📝 <b>${H(c.task)}</b>` : ""}${qs ? "\n\n" + qs : ""}${tail}`.slice(0, 4000), kb([[await runBtn(env, s)]]));
    if (res && res.ok && res.result) c.mid = res.result.message_id; else delete items[s.id]; }
  const o = {at: Date.now(), items}; await PUT(env, `chg:${g.id}:${dk}`, o, {expirationTtl: 21 * 86400}); return o; }
let CHRUN = 0;
async function chSweep(env){ if (env.__kvfull) return; const h = L().getUTCHours(); if (h < CH_H || h >= 21 || Date.now() - CHRUN < 50e3) return;
  const lk = await J(env, "chrun", null); if (lk && Date.now() - lk < 110e3) return;
  for (const g of (await getGroups(env)).filter(g => g.active !== false && !g.chOff)) { const k = `chg:${g.id}:${chDay()}`; if (await env.KV.get(k)) continue;
    const fk = `chf:${g.id}:${chDay()}`; const nf = +(await env.KV.get(fk) || 0); if (nf >= 4) continue;
    CHRUN = Date.now(); await PUT(env, "chrun", Date.now(), {expirationTtl: 180});
    try { await chMake(env, g); } catch (e) { console.log("chm", e.message); await PUT(env, fk, String(nf + 1), {expirationTtl: 2 * 86400}); }
    await env.KV.delete("chrun"); return; } }
async function chFind(env, g, s, msg, exPending){ // bu xabar challenge javobimi?
  const dk = chDay(); const c = await J(env, `chg:${g.id}:${dk}`, null); const it = c && c.items && c.items[s.id]; if (!it) return null;
  const rpl = msg.reply_to_message && msg.reply_to_message.message_id === it.mid; const audio = msg.voice || msg.audio || msg.video_note || msg.video;
  if (rpl && (msg.text || audio)) return {dk, it};
  if (!rpl && !exPending && msg.text && it.q.length && /^\s*1\s*[).:-]/.test(msg.text)) { const sk = await skGet(env, s.id); if (sk.dn[dk] == null) return {dk, it}; }
  return null; }
async function chCheck(env, g, s, msg, f){
  const th = msg.message_thread_id || s.thread; const rp = {message_thread_id: th, reply_to_message_id: msg.message_id, allow_sending_without_reply: true}; const {dk, it} = f;
  const sk = await skGet(env, s.id); if (sk.dn[dk] != null) return say(env, g.id, `✅ Bu challenge'ni allaqachon bajargansiz (${sk.dn[dk]}/10). Ertangisini kuting 😉`, rp);
  await react(env, g.id, msg.message_id, "👀");
  const ctx = `SKILL: ${it.k} (${SKN[it.k]})\nTITLE: ${it.title}\n${it.passage ? "PASSAGE/SCRIPT:\n" + it.passage + "\n" : ""}${it.task ? "TASK: " + it.task + "\n" : ""}${it.q.length ? "QUESTIONS:\n" + it.q.map((q, i) => `${i + 1}. ${q.q} [correct: ${q.a}]`).join("\n") : ""}\nTEACHER NOTES ABOUT THE STUDENT:\n${skMemText(sk)}\n\nSTUDENT'S ANSWER:`;
  const parts = [{text: ctx}]; const md = msg.voice || msg.audio || msg.video_note || msg.video;
  if (md) { const fl = await tgFileB64(env, md.file_id, 10e6); if (!fl) return say(env, g.id, "⚠️ Faylni ocholmadim — qisqaroq qilib qayta yuboring.", rp); parts.push({inline_data: {mime_type: msg.voice ? "audio/ogg" : msg.audio ? (md.mime_type || "audio/mpeg") : "video/mp4", data: fl.data}}); }
  if (msg.text || msg.caption) parts.push({text: clean(msg.text || msg.caption, 2500)});
  let r; try { r = await gemini(env, kSys(CK_SYS, g), parts, CK_SCHEMA, 0.2, !md); } catch (e) { return say(env, g.id, "⏳ Biroz bandman — bir ozdan keyin javobni yana yuboring 🙂", rp); }
  const sc = Math.max(0, Math.min(10, r.score | 0)); sk.dn = {...sk.dn, [dk]: sc}; const keys = Object.keys(sk.dn).sort().slice(-40); sk.dn = Object.fromEntries(keys.map(k => [k, sk.dn[k]]));
  skPush(sk, it.k, sc * 10, "ch"); if ((r.corrections || []).length && it.k !== "G") skPush(sk, "G", Math.max(30, 100 - r.corrections.length * 12), "ch"); skMem(sk, r.memory_uz); await skPut(env, s.id, sk);
  let streak = 0; for (let i = 0; i < 60; i++) { if (sk.dn[chDay(Date.now() - i * 864e5)] != null) streak++; else break; }
  const L0 = [`🎯 <b>Challenge natijasi: ${sc}/10</b> ${sc >= 9 ? "🏆" : sc >= 7 ? "🌟" : sc >= 5 ? "👍" : "💪"}`];
  (r.res || []).forEach(x => L0.push(x.ok ? `${x.n}. ✅` : `${x.n}. ❌ → <b>${H(x.right || (it.q[x.n - 1] || {}).a || "")}</b>`));
  if ((r.corrections || []).length) { L0.push("", "✏️ <b>Tuzatishlar:</b>"); r.corrections.slice(0, 5).forEach(m => L0.push(`❌ <s>${H(m.wrong)}</s> → ✅ <b>${H(m.right)}</b>${m.why_uz ? " — <i>" + H(m.why_uz) + "</i>" : ""}`)); }
  if (r.reply_uz) L0.push("", H(r.reply_uz));
  L0.push("", `🔥 Seriya: <b>${streak} kun</b>${streak >= 3 ? " — zo'r ketyapsiz!" : ""} · ⭐ Jami: ${Object.keys(sk.dn).length} ta challenge`);
  return say(env, g.id, L0.join("\n").slice(0, 4000), rp); }

/* ---------------- 🏃 Speaking Run — arra quvlaydigan speaking o'yini ---------------- */
const RUN_N = 15, RUN_TWO = 13; // 15 savol; 13-dan boshlab 2 gap
const RUN_EVERY = ["What is your name and where are you from?", "What do you usually eat for breakfast?", "What is your favourite food? Why?", "Do you like tea or coffee?", "What time do you usually get up?", "What do you do in the evening?", "Who is your best friend?", "What is your favourite colour?", "Do you have any brothers or sisters?", "What is your favourite season? Why?", "What do you like doing at the weekend?", "What is your favourite subject at school?", "Do you like sport? Which one?", "What is the weather like today?", "What did you do yesterday?", "Where do you live? Do you like it?", "What is your favourite film or cartoon?", "Do you like music? What kind?", "How do you go to school or work?", "What do you usually do on Sundays?", "Do you have a pet? Would you like one?", "What is your favourite place in your town?", "What is your favourite holiday?", "What do you want to be in the future?", "Do you like cooking? What can you cook?", "What did you eat yesterday?", "Do you like reading books?", "What is your favourite day of the week? Why?", "Do you play computer games?", "What are you going to do tomorrow?", "Do you like shopping?", "What is your favourite fruit?", "How many people are there in your family?", "What do you do to relax?", "Do you like your phone? What do you use it for?", "What was the last thing you bought?", "Do you prefer summer or winter?", "Who do you live with?", "What is your favourite animal? Why?", "Do you get up early or late?"];
const RUN_SYS = `You are the "AOK speaking run" — you write very simple CEFR Speaking Part 1.1 style questions (A2–B1) on a given topic for a fast speaking game. Each question must be short (max 12 words), personal, and easy to answer in one sentence ("Do you like…?", "What do you usually…?", "How often do you…?", "Why do you…?"). No two questions alike.`;
const RUN_SCH = {type: "OBJECT", properties: {qs: {type: "ARRAY", items: {type: "STRING"}}}, required: ["qs"]};
const RUN_CK = `You are the "AOK speaking run check" — a fast, kind judge in a speaking game for A2–B1 learners. You hear (or read) the student's answer to ONE question. Decide quickly:
- "heard": what the student said, in English, exactly (short).
- "sentences": how many complete English sentences/clauses with a subject and a verb they said (e.g. "I like tea because it is warm" = 1; "Yes" / "Tea" / "I… tea" = 0; "I like tea. It is warm." = 2).
- "relevant": true if it answers THIS question (any honest personal answer is fine).
- "english": true if spoken mainly in English.
- "ok": true only if english AND relevant AND sentences >= NEED. Small grammar mistakes are OK — the goal is a fast, full answer.
- "tip_uz": if not ok — one very short Uzbek hint how to say a full answer, with a tiny English example; if ok — a 2–4 word Uzbek praise. Uzbek in Latin script.`;
const RUN_CKS = {type: "OBJECT", properties: {heard: {type: "STRING"}, sentences: {type: "INTEGER"}, relevant: {type: "BOOLEAN"}, english: {type: "BOOLEAN"}, ok: {type: "BOOLEAN"}, tip_uz: {type: "STRING"}}, required: ["ok"]};
async function runTok(env, sid){ const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("aok-run:" + (env.TG_TOKEN || env.TEACHER_CODE || "x")), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("run:" + sid)); return sid + "." + [...new Uint8Array(s)].slice(0, 9).map(b => b.toString(16).padStart(2, "0")).join(""); }
async function runStu(env, b){ // kirish: shaxsiy havola tokeni, Telegram Mini App initData yoki PIN
  const studs = await getStudents(env);
  if (b.rt) { const sid = String(b.rt).split(".")[0]; if (await runTok(env, sid) === b.rt) return studs.find(s => s.id === sid) || null; }
  if (b.tg && env.TG_TOKEN) { const p = new URLSearchParams(String(b.tg)); const hash = p.get("hash"); p.delete("hash"); const dcs = [...p].map(([k, v]) => k + "=" + v).sort().join("\n");
    const k1 = await crypto.subtle.importKey("raw", new TextEncoder().encode("WebAppData"), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]); const sk = await crypto.subtle.sign("HMAC", k1, new TextEncoder().encode(env.TG_TOKEN));
    const k2 = await crypto.subtle.importKey("raw", sk, {name: "HMAC", hash: "SHA-256"}, false, ["sign"]); const h = [...new Uint8Array(await crypto.subtle.sign("HMAC", k2, new TextEncoder().encode(dcs)))].map(b => b.toString(16).padStart(2, "0")).join("");
    if (h === hash && Date.now() / 1000 - +(p.get("auth_date") || 0) < 86400) { const u = JSON.parse(p.get("user") || "{}"); const id = String(u.id || ""); return studs.find(s => s.gid && !String(s.gid).startsWith("left:") && ((s.tgs || []).includes(id) || s.tg === id)) || null; } }
  if (b.code) return studentByPin(env, b.code);
  return null; }
const weekKey = (t = Date.now()) => { const d = L(t); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
async function runTopicQs(env, gid){ const wk = weekKey(); const k = `runq:${gid}:${wk}`; const c = await J(env, k, null); if (c) return c;
  const hs = await hwOf(env, "speaking", gid), hw = await hwOf(env, "writing", gid); const topic = clean((hs && hs.title) || (hw && hw.title) || "daily life, hobbies and free time", 120);
  let qs = []; try { const r = await gemini(env, RUN_SYS, [{text: `TOPIC: ${topic}\nWrite 16 questions.`}], RUN_SCH, 0.8, true); qs = (r.qs || []).map(q => clean(q, 120)).filter(q => q.length > 8).slice(0, 16); } catch (e) {}
  const o = {topic, qs}; if (qs.length >= 8 && !env.__kvfull) await PUT(env, k, o, {expirationTtl: 10 * 86400}); return o; }
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RUNLIM = {};
async function runApi(env, path, b){ // /run/start, /run/check, /run/end
  const s = await runStu(env, b); if (!s) return [{error: "Kirish kodi noto'g'ri yoki eskirgan. Topic'ingizdagi tugmadan qayta kiring yoki PIN yozing.", login: true}, 401];
  if (s.frozen || String(s.gid || "").startsWith("left:")) return [{error: "Siz hozircha faol emassiz — o'qituvchiga murojaat qiling."}, 403];
  if (path === "/run/start") { const tq = s.gid ? await runTopicQs(env, s.gid) : {topic: "", qs: []};
    const ev = shuf(RUN_EVERY).slice(0, 6), tp = shuf(tq.qs).slice(0, RUN_N - 6); const all = [...ev, ...tp, ...shuf(RUN_EVERY).filter(q => !ev.includes(q))].slice(0, RUN_N);
    const sk = await skGet(env, s.id); const extra = shuf(RUN_EVERY).filter(q => !all.includes(q)).slice(0, 10);
    return [{name: first(s.name), full: s.name, topic: tq.topic, qs: all.map((q, i) => ({q, need: i + 1 >= RUN_TWO ? 2 : 1})), spare: extra, best: (sk.run || {}).best || null, rt: await runTok(env, s.id)}]; }
  if (path === "/run/check") { const dk = s.id + ":" + dayKey(); RUNLIM[dk] = (RUNLIM[dk] || 0) + 1; if (RUNLIM[dk] > 300) return [{error: "Bugungi o'yin limiti tugadi — ertaga davom eting 🙂"}, 429];
    const q = clean(b.q, 160), need = b.need === 2 ? 2 : 1; const parts = [{text: `QUESTION: ${q}\nNEED: ${need} sentence(s)\nSTUDENT'S ANSWER:`}];
    if (b.audio) { if (String(b.audio).length > 2.6e6) return [{error: "Javob juda uzun — qisqaroq gapiring."}, 400]; parts.push({inline_data: {mime_type: clean(b.mime, 40) || "audio/webm", data: String(b.audio)}}); }
    else if (b.text) parts.push({text: clean(b.text, 600)}); else return [{error: "Javob yo'q."}, 400];
    const sv = env.__aiTO; env.__aiTO = 14e3; let r; try { r = await gemini(env, RUN_CK, parts, RUN_CKS, 0.1, true); } catch (e) { return [{error: "busy", busy: true}, 503]; } finally { env.__aiTO = sv; }
    const ok = !!r.ok && r.english !== false && r.relevant !== false && (r.sentences == null || r.sentences >= need);
    return [{ok, heard: clean(r.heard, 300), sentences: r.sentences ?? null, tip: clean(r.tip_uz, 200)}]; }
  if (path === "/run/end") { const got = Math.max(0, Math.min(RUN_N, b.got | 0)), won = !!b.won && got >= RUN_N, secs = Math.max(0, Math.min(7200, b.secs | 0)), lives = Math.max(0, Math.min(3, b.lives | 0));
    const sk = await skGet(env, s.id); const run = sk.run || {games: 0, wins: 0, best: null};
    run.games++; if (won) run.wins++; run.last = {at: Date.now(), got, won, secs, lives};
    const better = won && (!run.best || !run.best.won || secs < run.best.secs) || (!won && (!run.best || (!run.best.won && got > run.best.got)));
    if (better) run.best = {got, won, secs, lives, at: Date.now()}; sk.run = run;
    if (got >= 3) skPush(sk, "S", Math.min(100, 40 + got * 3 + (won ? 15 : 0) + lives * 3), "run"); await skPut(env, s.id, sk);
    if (won && s.thread && s.gid) { const g = (await getGroups(env)).find(x => x.id === s.gid); const mm = Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
      if (g) await toTopic(env, g.id, s.thread, `🏁 <b>${H(first(s.name))} Speaking Run'ni yakunladi!</b>\n✅ ${got}/${RUN_N} savol · ⏱ ${mm} · ${"❤️".repeat(lives)}${better ? "\n🏆 Yangi shaxsiy rekord!" : ""}`); }
    return [{ok: true, best: run.best, better}]; }
  return [{error: "?"}, 404]; }
const RUN_URL = env => (env.SITE_URL || "https://aok-ai97.github.io/aok-english") + "/checker/run.html";
async function runBtn(env, s){ return {text: "🏃 Speaking Run — o'ynash", url: RUN_URL(env) + "?rt=" + encodeURIComponent(await runTok(env, s.id))}; }
async function runSendAll(env, g){ let n = 0; for (const s of (await getStudents(env)).filter(x => x.gid === g.id && !x.frozen && x.thread)) {
    const r = await toTopic(env, g.id, s.thread, `🏃 <b>Speaking Run</b> — yangi o'yin!\n\nSavollarga <b>ovoz bilan, to'liq gap</b> bilan tez javob bering. Orqangizdan katta 🪚 arra quvlab keladi — kechiksangiz yetib oladi! 15 ta savoldan o'tib 🏁 finishga yeting. 3 ta ❤️ jon bor.\n\n👇 Bu tugma — faqat sizniki.`, kb([[await runBtn(env, s)]])); if (r && r.ok) n++; }
  return n; }

/* ---------------- 📚 Kitob bazasi (Foundation va b.): kalit + ishoralar, topic'da topshirish, javobni yashirish, isbot, ko'chirish ---------------- */
const BK_BOOKS = {foundation: "MMF"}; // #Homework'dagi kitob nomi → kod
const BK_COOL = 3 * 60e3; // urinishlar orasidagi kutish
const bkSkill = it => it.skill === "L" ? "🎧 Listening" : "📖 Reading";
const BK_TITLES = {MMF: "Foundation", MML: "Master Listening", MMR: "Master Reading"};
const bkName = it => `${String(it.id || "").startsWith("MMF") ? "" : (BK_TITLES[String(it.id).split(".")[0]] || "") + " · "}${bkSkill(it)} · Part ${String(it.part).replace(/B$/, " (2024)")} · Ex ${it.ex}`;
function bkPrefix(t, sk, def){ // qaysi kitob: Foundation (MMF) yoki Multilevel Master Listening/Reading (MML/MMR); def — guruhning asosiy kitobi (M/F)
  if (/f[ao]?u?n?d|mmf/i.test(t)) return "MMF";
  if (/\b(master|mml|mmr|red|yellow|qizil|sariq)\b/i.test(t) || def === "M") return sk === "L" ? "MML" : "MMR";
  return "MMF"; }
const bkHasBook = t => BK_RX.book.test(String(t || "")) || /\bmultilevel\b/i.test(String(t || ""));
const BK_GB = {M: "📕 Multilevel Master", F: "📗 Foundation"};
const BK_NUMS = String.raw`(?:\d+\s*(?:[-–,/]|\bva\b|\band\b|&)\s*)*\d+`;
const BK_RX = { // imlo xatolariga chidamli
  book: /\b(f[ao]?u?n?d[a-z]{0,3}[sz]?[ae]?[tsc]?[iy]?[ao]?[nm]?s?|f[ao]u?nd[a-z]*|mmf|mml|mmr|multi\s*level\s*master|master|red|yellow|qizil|sariq)\b/i,
  L: /\b(l[iey]{1,2}[sz]{0,2}t?[ea]?n{1,2}[iy]?n?g?[a-z]*|eshit[a-z]*|tingla[a-z]*)\b/i,
  R: /\b(r[ie]{1,2}a?d{1,2}[iy]?n?g?[a-z]*|o'?qish)\b/i,
  part: /(?:\b(?:pa?r?t[sh]?|prat|qism|bo'?lim|p)\s*[.:№#-]?\s*(\d)\b|\b(\d)\s*-?\s*(?:pa?r?t[sh]?|prat|qism|bo'?lim)\b)/i,
  exW: new RegExp(String.raw`(?:\b(?:e?x+[a-z]*|e[kc]s[a-z]*|e?k[sz][a-z]*|ecs[a-z]*|uprajn[a-z]*|mashq[a-z]*|topshiriq|task[a-z]*)|№|#)\s*[.:№#-]?\s*(` + BK_NUMS + ")", "i"),
  exN: new RegExp(String.raw`\b(` + BK_NUMS + String.raw`)\s*-?\s*(?:e?x+[a-z]*|e[kc]s[a-z]*|e?k[sz][a-z]*|mashq[a-z]*|uprajn[a-z]*|topshiriq)\b`, "i")};
function bkNums(str){ const nums = []; for (const part of String(str).split(/,|\/|\bva\b|\band\b|&/)) { const r = part.match(/(\d+)\s*[-–]\s*(\d+)/); if (r) { for (let i = +r[1]; i <= Math.min(+r[2], +r[1] + 12); i++) nums.push(i); } else { const n = part.match(/\d+/); if (n) nums.push(+n[0]); } } return nums.filter(n => n >= 1 && n <= 40); }
function bkSeg(t, sk, full, def){ const pm = t.match(BK_RX.part); const em = t.match(BK_RX.exW) || t.match(BK_RX.exN); if (!pm || !em) return []; const part = +(pm[1] || pm[2]); const pre = bkPrefix(full || t, sk, def);
  const p5b = pre === "MML" && part === 5 && /\b(2024|24)\b/.test(full || t) ? "B" : ""; return bkNums(em[1]).map(n => `${pre}.${sk}.P${part}${p5b}.E${n}`); }
function bkLine(line, def){ // bitta qator → ids (bir qatorda Reading va Listening ham bo'lishi mumkin); kitob nomi yo'q bo'lsa — guruhning asosiy kitobi (def)
  const t = String(line || "").replace(/[()\[\]]/g, " "); const hasBook = BK_RX.book.test(t) || /\bmultilevel\b/i.test(t);
  const rxAll = new RegExp(BK_RX.L.source + "|" + BK_RX.R.source, "gi"); const hits = []; let m; while ((m = rxAll.exec(t))) hits.push({i: m.index, sk: BK_RX.L.test(m[0]) ? "L" : "R"});
  if (!hits.length || (!hasBook && !def)) return []; const out = [];
  for (let k = 0; k < hits.length; k++) { const seg = (k === 0 ? t.slice(0, hits[0].i) : "") + t.slice(hits[k].i, k + 1 < hits.length ? hits[k + 1].i : t.length); out.push(...bkSeg(seg, hits[k].sk, t, hasBook ? null : def)); }
  return out; }
function bkIdsFrom(text, def){ const out = []; for (const ln of String(text || "").split(/\n|;/)) out.push(...bkLine(ln, def)); return [...new Set(out)]; }
function bkNoBook(text){ // #Homework: kitob nomi yozilmagan Reading/Listening mashq qatorlari
  return String(text || "").split(/\n|;/).map(l => l.replace(/[()\[\]]/g, " ").trim()).filter(l => (BK_RX.L.test(l) || BK_RX.R.test(l)) && BK_RX.part.test(l) && (BK_RX.exW.test(l) || BK_RX.exN.test(l)) && !bkHasBook(l)).slice(0, 6); }
async function hpBookAsk(env, g, hp){ // kitob nomi yo'q va guruhga asosiy kitob tanlanmagan → o'qituvchidan so'rash
  if (g.book) return; const ls = bkNoBook(hp.text); if (!ls.length) return;
  return pm(env, hp.by, `⚠️ <b>${H(g.title)}</b> — #Homework'da kitob nomi yo'q:\n${ls.map(l => "• <i>" + H(l.slice(0, 80)) + "</i>").join("\n")}\n\nBot bu mashqlar qaysi kitobdan ekanini bilmaydi, shuning uchun ularni tekshira olmaydi. Qaysi kitob?\n<i>Tanlovingiz shu guruhning asosiy kitobi bo'lib qoladi. Keyin ⚙️ Sozlamalar yoki /kitob orqali o'zgartirasiz.</i>`,
    kb([[{text: BK_GB.M, callback_data: "hpbk:M:" + g.id}, {text: BK_GB.F, callback_data: "hpbk:F:" + g.id}]])); }
function hpRemap(hp, def){ // asosiy kitob tanlangach — Homework'dagi mashqlarni qayta taniydi
  hp.items = (hp.items || []).map(it => { if (it.bk) return it; const ids = bkIdsFrom(it.title, def); return ids.length ? {...it, type: "bk", bk: ids, count: ids.length} : it; });
  hp.bk = [...new Set([...bkIdsFrom(hp.text, def), ...hp.items.flatMap(i => i.bk || [])])]; return hp; }
// so'z javobi kalitga juda yaqin: imlo xatosi, ortiqcha/kam «s», ortiqcha yoki yetishmagan so'z → {t, k}
function bkLev(a, b){ if (Math.abs(a.length - b.length) > 2) return 9; const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? p : 9); p = t; } } return d[b.length]; }
// odatdagi imlo xatosi: tushib qolgan/ortiqcha harf, o'rni almashgan qo'shni harflar, unli adashishi, c/k/s/z kabi tovushdosh harflar.
// Boshqa undoshga almashgan bo'lsa (CAT↔CAR, HORSE↔HOUSE) — bu boshqa so'z, imlo emas.
function bkTypo(v, k){ if (k.length < 4 || v === k || v[0] !== k[0]) return false; const V = "AEIOUY", SIM = ["CKSZ", "IY", "FV", "GJ"];
  const subOk = (x, y) => (V.includes(x) && V.includes(y)) || SIM.some(g => g.includes(x) && g.includes(y));
  if (v.length === k.length) { const d = []; for (let i = 0; i < k.length; i++) if (v[i] !== k[i]) d.push(i);
    if (d.length === 1) return k.length >= 5 && subOk(v[d[0]], k[d[0]]);
    if (d.length === 2 && d[1] === d[0] + 1 && v[d[0]] === k[d[1]] && v[d[1]] === k[d[0]]) return true; // ikki harf o'rni almashgan
    if (d.length === 2 && k.length >= 7) return subOk(v[d[0]], k[d[0]]) && subOk(v[d[1]], k[d[1]]); return false; }
  const [lo, hi] = v.length < k.length ? [v, k] : [k, v]; if (hi.length - lo.length > (k.length >= 8 ? 2 : 1) || k.length < 5) return false;
  return bkLev(lo, hi) === hi.length - lo.length; } // faqat harf tushgan yoki qo'shilgan
function bkNear(v, keys){ if (!/[A-Z]/.test(v)) return null; const W = x => x.split(/[\s-]+/).filter(Boolean); const vw = W(v);
  for (const k of keys) { if (!/[A-Z]/.test(k) || k.length < 3) continue; const kw = W(k);
    if (v === k + "S" || v === k + "ES" || k === v + "S" || k === v + "ES") return {t: v.length > k.length ? "s+" : "s-", k};
    if (vw.length > kw.length && kw.every(x => vw.includes(x))) return {t: "extra", k};
    if (vw.length < kw.length && vw.length && vw.every(x => kw.includes(x))) return {t: "miss", k};
    if (vw.length === kw.length && bkTypo(v.replace(/[\s-]/g, ""), k.replace(/[\s-]/g, ""))) return {t: "spell", k}; }
  return null; }
const bkNorm = v => String(v == null ? "" : v).toUpperCase().replace(/[’`]/g, "'").replace(/^[\s"'(]+|[\s"'.)!,;]+$/g, "").replace(/\s+/g, " ").replace(/^(\d{1,2})[:.](\d{2})$/, "$1.$2");
const bkKeys = q => (Array.isArray(q.key) ? q.key : [q.key]).map(bkNorm);
function bkParse(text){ // "1) D 2.F 3- 10.45 4 tiger" → {1:"D",...}
  const t = " " + String(text || "").replace(/\r/g, "") + " "; const rx = /(?:^|[\s,;])(\d{1,2})\s*(?:\)|[.:\-–](?!\d)|(?=\s+[A-Za-z]))\s*/g; const marks = []; let m;
  while ((m = rx.exec(t))) marks.push({n: +m[1], s: m.index, e: rx.lastIndex});
  const out = {}; for (let i = 0; i < marks.length; i++) { const v = t.slice(marks[i].e, i + 1 < marks.length ? marks[i + 1].s : t.length).trim().replace(/[,;]+$/, ""); if (v && marks[i].n >= 1 && marks[i].n <= 40 && !(marks[i].n in out)) out[marks[i].n] = v.slice(0, 40); }
  return out; }
async function bkGet(env, id){ return J(env, "bk:" + id, null); }
async function bkActive(env, gid, sid){ const hp = await hpFor(env, gid, sid); const free = sid ? await J(env, "bkfr:" + sid, []) : [];
  const ids = [...new Set([...(hp ? [...(hp.bk || []), ...(hp.items || []).flatMap(i => i.bk || [])] : []), ...free])]; const its = [];
  for (const id of ids) { const it = await bkGet(env, id); if (it) its.push(it); } return its.map(it => ({it, hp, free: free.includes(it.id)})); }
// ---- erkin mashq: #Homework'da bo'lmasa ham — o'quvchi kitob nomi/mashq raqamini yozib, daftar rasmini yuboradi ----
const BK_REQ = /tekshir|check|yechdim|yechganman|bajardim|ishladim|qildim|master|f[ao]u?nd|kitob|javob|belgila/i;
const bkIsLx = it => it.q.every(q => /^[A-J]$/.test(bkKeys(q)[0]));
const BKF_SYS = `You read a student's photo with answers to English book exercises (Multilevel Foundation / Multilevel Master Listening / Multilevel Master Reading). The photo may be a NOTEBOOK page (handwritten list like "1 G 2 I") OR a PRINTED BOOK PAGE where the student marked answers directly: circled/ticked/underlined option letters, letters or words written in boxes, blanks or next to the question numbers. On a printed page take the exercise number and part from the printed heading (e.g. "Exercise 9", "Part 2") and the question numbers printed on the page; read ONLY what the student marked or wrote (never the printed options themselves). You may get SEVERAL photos of ONE submission (an album): treat them together. Rules:
- An exercise can continue across photos (e.g. answers 1–4 on one page, 5–8 on the next page) — MERGE them into ONE block for that exercise.
- One notebook page can hold several exercises ("Exercise 9", "Exercise 10") — one block each.
- On printed book pages, a heading "Exercise N" printed at the BOTTOM of a page starts the NEXT exercise; the answers written next to the numbered texts ABOVE it belong to the PREVIOUS exercise (whose heading may be on an earlier page). Texts numbered 1–8 that follow an "Exercise N" heading belong to exercise N.
- Photos may be rotated or duplicated. If the same answers appear twice (the same photo twice, or the notebook AND the book page), return them only once. If the notebook and the book disagree, use the notebook.
- If an exercise number is not visible anywhere, use 0 (we will find it by the answers).
Return every answer block (one block = one exercise):
- "skill": "L" or "R" if a heading/label says Listening/L or Reading/R (also look at the caption), else "".
- "ex": the exercise number written next to the block ("ex 6", "6-mashq"). If blocks have NO numbers but the caption lists exercise numbers (e.g. "6,7,8"), assign them to the blocks in order: columns left to right, then top to bottom. 0 if unknown.
- "part": part number if written, else 0.
- "free": true if this block is NOT answers to a book exercise but the student's OWN writing — full English sentences they made up, translations (English ↔ Uzbek), word lists, a composition. Short answer keys (letters, numbers, T/F/NG, one or two words for a gap) → false.
- "answers": question number + the student's FINAL answer exactly as written (if an answer is crossed out and another written next to it, take the new one; letters as capital letters; words as written — never correct spelling; empty lines are skipped).
Ignore blocks cut off at the photo edge that show fewer than 3 answers. Never invent anything. JSON only.`;
const BKF_SCHEMA = {type: "OBJECT", properties: {blocks: {type: "ARRAY", items: {type: "OBJECT", properties: {skill: {type: "STRING"}, ex: {type: "INTEGER"}, part: {type: "INTEGER"}, answers: {type: "ARRAY", items: {type: "OBJECT", properties: {n: {type: "INTEGER"}, a: {type: "STRING"}}, required: ["n", "a"]}}, free: {type: "BOOLEAN"}}, required: ["ex", "answers"]}}}, required: ["blocks"]};
// Part shakli (kitoblardagi kalitlar bo'yicha): javob harflarining eng kattasi va imtihondagi savol raqamlari
const BK_MAXL = {L1: "C", L3: "H", L4: "I", L5: "C", R2: "J", R3: "J", R4: "D", R5: "D"};
const BK_EXAM = {L: {1: [1, 8], 2: [9, 14], 3: [15, 18], 4: [19, 23], 5: [24, 29], 6: [30, 35]}, R: {1: [1, 6], 2: [7, 14], 3: [15, 20], 4: [21, 29], 5: [30, 35]}};
const BK_NQ = {MMR: {R1: 6, R2: 8, R3: 6, R4: 9, R5: 6}, MML: {L1: 8, L2: 6, L3: 5, L4: 5, L5: 6, L6: 6}, MMF: {R1: 5, R2: 8, R3: 6, R4: 9, R5: 6, L1: 8, L2: 5, L3: 4, L4: 5, L5: 6, L6: 6}};
async function bkFindEx(env, txt, blk){ // mashq raqami ko'rinmagan: javoblar qaysi mashq kalitiga eng ko'p mos kelsa, o'sha (aniq ustunlik bo'lsa)
  const ans = {}; for (const a of blk.answers || []) if (a.n >= 1 && a.n <= 40 && String(a.a || "").trim()) ans[a.n] = clean(a.a, 40); const na = Object.keys(ans).length; if (na < 3) return null;
  const t = String(txt || ""); const ansL = Object.values(ans).every(v => /^[A-Za-z]$/.test(v.trim())); const hiL = ansL ? Object.values(ans).map(v => v.trim().toUpperCase()).sort().pop() : "";
  const tL = BK_RX.L.test(t), tR = BK_RX.R.test(t); const sks = tL !== tR ? [tL ? "L" : "R"] : /^[LR]$/.test(blk.skill || "") ? [blk.skill] : ["L", "R"];
  const pm = t.match(BK_RX.part); const part0 = pm ? +(pm[1] || pm[2]) : (blk.part || 0); const mx = Math.max(...Object.keys(ans).map(Number));
  const books = BK_RX.book.test(t) ? [/f[ao]?u?n?d|mmf/i.test(t) ? "F" : "M"] : ["M", "F"]; let best = null, bs = -1, sec = -1;
  for (const b of books) for (const sk of sks) { const pre = b === "F" ? "MMF" : sk === "L" ? "MML" : "MMR";
    for (const [key, nq] of Object.entries(BK_NQ[pre])) { if (key[0] !== sk) continue; const p = +key.slice(1); if (part0 && p !== part0) continue; if (mx > nq || na < Math.ceil(nq / 2)) continue;
      const ml = BK_MAXL[key]; if (ansL && (!ml || hiL > ml)) continue; if (!ansL && ml) continue;
      let miss = 0; for (let e = 1; e <= 70 && miss < 3; e++) { const it = await bkGet(env, `${pre}.${sk}.P${p}.E${e}`); if (!it) { miss++; continue; } miss = 0;
        const sc = bkScore(it, ans); if (sc > bs) { sec = bs; bs = sc; best = it; } else if (sc > sec) sec = sc; } } }
  if (!best || bs < Math.max(3, Math.ceil(na * 0.5)) || bs - sec < 2) return null; return {it: best, ans, guessed: true}; }
async function bkPick(env, txt, blk){ // blok (skill?, part?, ex, javoblar) → kitobdagi eng mos mashq
  if (!(blk.ex >= 1)) return bkFindEx(env, txt, blk);
  const ans0 = {}; for (const a of blk.answers || []) if (a.n >= 1 && a.n <= 40 && String(a.a || "").trim()) ans0[a.n] = clean(a.a, 40); const na = Object.keys(ans0).length; if (na < 2 || !(blk.ex >= 1)) return null;
  const t = String(txt || ""); const tL = BK_RX.L.test(t), tR = BK_RX.R.test(t); const sk = tL !== tR ? [tL ? "L" : "R"] : /^[LR]$/.test(blk.skill || "") ? [blk.skill] : ["L", "R"]; // tugma/izoh — ustun
  const nums = Object.keys(ans0).map(Number), mnN = Math.min(...nums), mxN = Math.max(...nums);
  const shift = (k, p) => { const r = BK_EXAM[k] && BK_EXAM[k][p]; if (mnN <= 1 || !r || mnN < r[0] || mxN > r[1]) return ans0; const o = {}; for (const n of nums) o[n - r[0] + 1] = ans0[n]; return o; }; // daftarda imtihon raqamlari (9–14) yozilgan bo'lsa
  const books = /f[ao]?u?n?d|mmf/i.test(t) ? ["F"] : /\b(master|mml|mmr|red|yellow|qizil|sariq)\b/i.test(t) ? ["M"] : ["M", "F"];
  const pm = t.match(BK_RX.part); const part = blk.part >= 1 ? blk.part : pm ? +(pm[1] || pm[2]) : 0; const ansL = Object.values(ans0).every(v => /^[A-Za-z]$/.test(v.trim()));
  const c = []; for (const k of sk) for (const b of books) { const pre = b === "F" ? "MMF" : k === "L" ? "MML" : "MMR"; for (const p of (part ? [part] : k === "L" ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5])) c.push(`${pre}.${k}.P${p}.E${blk.ex}`); }
  let best = null, bs = -1, tie = false, bestAns = null; const okP = new Set(); const hiL = ansL ? Object.values(ans0).map(v => v.trim().toUpperCase()).sort().pop() : "";
  for (const id of c) { const it = await bkGet(env, id); if (!it || bkIsLx(it) !== ansL) continue; const ml = BK_MAXL[it.skill + String(it.part).replace(/B$/, "")]; if (ansL && ml && hiL > ml) continue; // masalan G harfi Listening Part 1 da bo'lmaydi
    const ans = shift(it.skill, +String(it.part).replace(/B$/, "")); const mx = Math.max(...it.q.map(q => q.n)); if (Object.keys(ans).some(n => +n > mx) || na < Math.ceil(it.q.length * 0.5)) continue; okP.add(+String(it.part).replace(/B$/, ""));
    const sim = ansL ? 0 : it.q.reduce((z, q) => { const v = bkNorm(ans[q.n] || ""); if (!v || bkKeys(q).includes(v)) return z; const k = bkKeys(q)[0]; const bg = w => new Set([...Array(Math.max(0, w.length - 1)).keys()].map(i => w.slice(i, i + 2))); const A = bg(v), B = bg(k); const d = A.size + B.size ? 2 * [...A].filter(x => B.has(x)).length / (A.size + B.size) : 0; return z + (d >= 0.5 || (/\d/.test(v) && k.includes(v)) ? 0.5 : 0); }, 0); // o'xshash yozuv — partni aniqlash uchun
    const sc = bkScore(it, ans) + sim + (na === it.q.length ? 0.6 : 0) + (ansL && Object.values(ans).some(v => v.trim().toUpperCase() > "J") ? -0.3 : 0);
    if (sc > bs + 0.01) { bs = sc; best = it; bestAns = ans; tie = false; } else if (Math.abs(sc - bs) <= 0.01 || (bs < 2 && sc >= bs - 0.51 && part === 0)) tie = true; }
  if (!best) return null; if (tie && bs < 2) return {unsure: true, ex: blk.ex, sk: sk.length === 1 ? sk[0] : "", parts: [...okP].sort()}; return {it: best, ans: bestAns}; }
const BKQ = {MR: ["master reading", "📕 Master Reading"], ML: ["master listening", "🎧 Master Listening"], FR: ["foundation reading", "📗 Foundation Reading"], FL: ["foundation listening", "📗 Foundation Listening"], SL: ["listening", "🎧 Listening"], SR: ["reading", "📖 Reading"]};
for (let i = 1; i <= 6; i++) BKQ["P" + i] = ["part " + i, "Part " + i];
BKQ.BM = ["master", "📕 Master"]; BKQ.BF = ["foundation", "📗 Foundation"];
// o'quvchi tugma o'rniga yozib javob bersa: «Part 2», «2», «master reading», «foundation», «reading»
function bkqText(t, pend){ const x = String(t || "").toLowerCase().trim(); if (!x || x.length > 60) return "";
  const bk = /f[ao]?u?n?d|mmf/.test(x) ? "F" : /master|multi\s*level|mml|mmr/.test(x) ? "M" : ""; const sk = BK_RX.L.test(x) ? "L" : BK_RX.R.test(x) ? "R" : "";
  const pm = x.match(/(?:part|qism|p)\s*-?\s*(\d)|^(\d)\s*(?:-?\s*(?:part|qism))?\s*$/); const pn = pm ? +(pm[1] || pm[2]) : 0;
  if (bk && sk) return bk + sk; if (pn >= 1 && pn <= 6 && (pend.sk || pend.blocks.some(b => /^[LR]$/.test(b.skill || "")) || /part|qism/.test(pend.cap || ""))) return "P" + pn;
  if (bk) return "B" + bk; if (sk) return "S" + sk; if (/boshqa|other|another/.test(x)) return "X"; return ""; }
async function bkAsk(env, g, s, pend, stage){ // o'quvchidan tugma bilan so'rash: kitob → (skill) → part
  pend.at = Date.now(); pend.gid = g.id; await PUT(env, "bkq:" + s.id, pend, {expirationTtl: 86400}); const cb = c => ({text: BKQ[c][1], callback_data: `bkq:${c}:${s.id}`});
  const nm = H(first(s.name)); const exs = [...new Set((pend.blocks || []).map(b => b.ex).filter(Boolean))].join(", ");
  if (stage === "book") { const rows = [[cb("MR"), cb("ML")], [cb("FR"), cb("FL")]]; if (g.book === "F") rows.reverse(); rows.push([{text: "📚 Boshqa kitob", callback_data: `bkq:X:${s.id}`}]);
    return toTopic(env, g.id, pend.th, `📚 ${nm}, javoblaringizni ko'rdim${exs ? ` (Ex ${exs})` : ""}. Bu <b>qaysi kitob</b>? 👇`, kb(rows)); }
  if (stage === "skill") return toTopic(env, g.id, pend.th, `📚 ${nm}, Ex ${exs} — <b>Listening</b>mi yoki <b>Reading</b>? 👇`, kb([[cb("SL"), cb("SR")]]));
  const n = pend.sk === "R" ? 5 : 6; const ps = (pend.parts && pend.parts.length > 1 ? pend.parts : [...Array(n).keys()].map(i => i + 1)).map(i => cb("P" + i));
  return toTopic(env, g.id, pend.th, `🤔 ${nm}, Ex ${exs} — qaysi <b>part</b>? 👇`, kb([ps.slice(0, 3), ps.slice(3)].filter(r => r.length))); }
// kitob nomi yozilmagan: javoblar qaysi kitob kalitiga ko'proq mos kelishiga, o'quvchining oldingi tanloviga va guruhning asosiy kitobiga qarab tanlanadi
async function bkAutoBook(env, g, s, cap, blocks){
  const sc = {}; for (const [w, k] of [["master", "M"], ["foundation", "F"]]) { let t = 0, n = 0; for (const b of blocks) { const x = await bkPick(env, (cap || "") + " " + w, b); if (x && x.it) { t += bkScore(x.it, x.ans) / x.it.q.length; n++; } } sc[k] = n ? t / blocks.length : -1; }
  const pref = (await env.KV.get("bkbk:" + s.id)) || g.book || ""; const hi = sc.M >= sc.F ? "M" : "F", lo = hi === "M" ? "F" : "M";
  let k = ""; if (sc[hi] >= 0.4 && sc[hi] - Math.max(0, sc[lo]) >= 0.3) k = hi; else if (pref && sc[pref] >= 0) k = pref; else if (sc[lo] < 0 && sc[hi] >= 0.25) k = hi;
  if (k) await PUT(env, "bkbk:" + s.id, k, {expirationTtl: 120 * 86400}); return k ? (k === "M" ? "master" : "foundation") : ""; }
async function bkLastAdd(env, s, x){ const k = "bklast:" + s.id; const L0 = (await J(env, k, [])).filter(y => Date.now() - y.at < 60 * 60e3 && y.fid !== x.fid); L0.push({...x, at: Date.now()}); await PUT(env, k, L0.slice(-6), {expirationTtl: 3600}); }
async function bkFreePhoto(env, g, s, msg, cap, blocks, opt = {}){ // daftar / kitob sahifasi rasmi → bir nechta mashq
  const ph = msg.photo ? msg.photo[msg.photo.length - 1] : (msg.document && /^image\//.test(msg.document.mime_type || "") ? msg.document : null); if (!ph) return [];
  const album = (opt.photos || []).filter((p, i, a) => a.findIndex(q => (q.fu && q.fu === p.fu) || q.fid === p.fid) === i).slice(0, 6); // takror rasmlarsiz
  const mids = opt.mids || (album.length ? opt.photos.map(p => p.mid) : [msg.message_id]);
  if (!blocks) { const imgs = []; for (const f of (album.length ? album.map(p => p.fid) : [ph.file_id])) { const fl = await tgFileB64(env, f, 10e6); if (fl) imgs.push({inline_data: {mime_type: "image/jpeg", data: fl.data}}); } if (!imgs.length) return [];
    let r; try { r = await gemini(env, BKF_SYS, [{text: (imgs.length > 1 ? `${imgs.length} photos of ONE submission (album).\n` : "") + "Caption / student's note: " + (clean(cap, 300) || "(none)")}, ...imgs], BKF_SCHEMA, 0.1); } catch (e) { if (imgs.length > 1) { await toTopic(env, g.id, msg.message_thread_id || s.thread, `⏳ ${H(first(s.name))}, ${imgs.length} ta rasmni birdaniga o'qiy olmadim. 2–3 tadan qilib qayta yuboring, iltimos 🙏`); return Object.assign([], {asked: true}); } return []; }
    const all = r.blocks || []; blocks = all.filter(b => !b.free && (b.answers || []).filter(a => String(a.a || "").trim()).length >= 2 && !b.answers.every(a => String(a.a || "").trim().split(/\s+/).length >= 4)).slice(0, 6); // to'liq gaplar — kitob javobi emas
    if (!blocks.length && all.some(b => b.free || (b.answers || []).some(a => String(a.a || "").trim().split(/\s+/).length >= 4))) return Object.assign([], {none: true, nb: true}); // o'quvchining o'z gaplari / tarjimasi → daftar tekshiruvi
    if (!blocks.length) { if (BK_REQ.test(cap || "")) await PUT(env, "bkmiss:" + s.id, String(Date.now()), {expirationTtl: 3600}); return Object.assign([], {none: true}); } }
  if (!blocks.length) return [];
  if (!opt.noSave) await bkLastAdd(env, s, {fid: ph.file_id, mid: msg.message_id, mids, th: msg.message_thread_id || s.thread, blocks, cap: String(cap || "").slice(0, 200)}); // keyin «master kitobdan, 9 va 10» deb tuzatsa — qayta o'qimasdan tekshiramiz
  const pend = {fid: ph.file_id, mid: msg.message_id, mids, th: msg.message_thread_id || s.thread, cap: String(cap || "").slice(0, 300), blocks};
  if (!bkHasBook(cap)) { const w = await bkAutoBook(env, g, s, cap, blocks); if (w) cap = (String(cap || "") + " " + w).trim(); else { if (opt.noAsk) return []; await bkAsk(env, g, s, pend, "book"); return Object.assign([], {asked: true}); } }
  else { const bw = /f[ao]?u?n?d|mmf/i.test(cap) ? "F" : "M"; if (bw) await PUT(env, "bkbk:" + s.id, bw, {expirationTtl: 120 * 86400}); }
  const out = [], uns = []; let usk = "", ups = []; for (const b of blocks) { const x = await bkPick(env, cap, b); if (x && x.unsure) { uns.push(b); usk = x.sk; ups = [...new Set([...ups, ...x.parts])]; continue; } if (x && !out.some(o => o.it.id === x.it.id) && !(opt.skip || []).includes(x.it.id)) out.push({...x, st: await J(env, bksK(s.id, x.it.id), null), free: true, mids, archMids: out.length || opt.archNone ? [] : mids}); }
  if (uns.length && opt.noAsk) uns.length = 0;
  if (uns.length) { const p2 = {...pend, blocks: uns, sk: usk, parts: ups.sort()}; await bkAsk(env, g, s, p2, usk ? "part" : "skill"); if (!out.length) return Object.assign([], {asked: true}); }
  if (!out.length && !uns.length && !opt.quiet) { const noEx = blocks.some(b => !(b.ex >= 1)); const bn = /f[ao]?u?n?d|mmf/i.test(cap) ? "Foundation" : "Master";
    await toTopic(env, g.id, pend.th, noEx ? `🤔 ${H(first(s.name))}, javoblaringizni ko'rdim, lekin <b>mashq raqamini</b> topa olmadim. Raqamini yozing, masalan: <code>9, 10</code>` : `🙁 ${H(first(s.name))}, bu javoblar <b>${bn}</b> kitobidagi Ex ${[...new Set(blocks.map(b => b.ex))].join(", ")} kalitlariga mos kelmadi. Kitob yoki mashq raqami boshqachami? Yozing, masalan: <code>Master Reading part 2 ex 9</code>`);
    return Object.assign([], {asked: true}); }
  return out; }
/* 📝 Daftar tekshiruvi: o'quvchining O'Z gaplari, tarjimalari, so'z ro'yxati (rasm yoki matn) — har gap tekshiriladi, xato tushuntiriladi, mashq beriladi */
const NB_SYS = `You are "Support Teacher", an English teacher's assistant in a Telegram study group. A student sent NOTEBOOK homework (photo of handwriting, or typed text): their OWN English sentences and/or translations (e.g. "20 ta Present Simple gap tuzib tarjima qilish", "There is / There are gaplar"), word lists or a short composition. The teacher's homework items are listed with ids.
Do this:
- "kind": "free" if it is the student's own sentences / translations / words / composition; "answers" if it is ONLY short answer keys for a book exercise (letters, numbers, T/F, one word per gap) — then leave the other lists empty; "none" if there is no English work.
- "item": id of the homework item this work belongs to (match the grammar topic or task), else "".
- "topic": the grammar point practised, short English (e.g. "Present Simple questions", "There is / There are").
- "lines": EVERY numbered sentence or word, in order. "en": the English exactly as written (do NOT fix it; unreadable word → [?]); "uz": the student's Uzbek (or Russian) translation as written, "" if none; "ok_en": true if the English is grammatically correct and natural for the student's level (ignore missing capital letters and full stops); "fix_en": the corrected sentence with the MINIMUM change, "" if ok; "ok_uz": true if the translation means the same, true if there is no translation; "fix_uz": a correct translation if wrong, else ""; "on_task": false if the sentence does not use the required structure (e.g. no Present Simple in a Present Simple task); "why_uz": ONE short, simple Uzbek explanation of the main mistake (e.g. "does'dan keyin fe'l -s olmaydi: Does he love…"), "" if everything is right.
- "rule_uz": 2–4 short lines in Uzbek: the rule behind the most common mistake, with the formula and one example. "" if there were no mistakes.
- "practice": 4 short new exercises that train exactly the student's mistakes (gap fill, choose the right form, or translate an Uzbek sentence into English). "q" — the task in English (Uzbek instruction allowed), "a" — the correct answer. Never repeat the student's own sentences.
- "summary_uz": one warm sentence about the work; "praise_uz": short specific praise; "score": 0–10 for accuracy.
Write all Uzbek in the Latin alphabet, simple words. JSON only.`;
const NB_SCHEMA = {type: "OBJECT", properties: {kind: STR, item: STR, topic: STR, lines: {type: "ARRAY", items: {type: "OBJECT", properties: {en: STR, uz: STR, ok_en: {type: "BOOLEAN"}, fix_en: STR, ok_uz: {type: "BOOLEAN"}, fix_uz: STR, on_task: {type: "BOOLEAN"}, why_uz: STR}, required: ["en", "ok_en", "ok_uz"]}}, rule_uz: STR, practice: {type: "ARRAY", items: {type: "OBJECT", properties: {q: STR, a: STR}, required: ["q", "a"]}}, summary_uz: STR, praise_uz: STR, score: {type: "INTEGER"}}, required: ["kind", "lines"]};
async function nbCheck(env, g, s, o){ // o: {th, mid, fids, fus, text, cap, mg, other}
  const th = o.th || s.thread; const hp = await hpFor(env, g, s.id); const act = hp && hp.st !== "done" ? hp.items.filter(i => SUBMIT(i.type)) : [];
  const parts = [{text: `Homework items:\n${act.length ? act.map(i => `- id ${i.id}: ${i.title} (${i.type}${i.unit ? `, ${i.count} ${i.unit}s` : ""})`).join("\n") : "(none)"}\nStudent's caption: ${clean(o.cap || "", 300) || "(none)"}`}];
  if (o.text) parts.push({text: "Student's typed work:\n" + clean(o.text, 4000)});
  for (const f of (o.fids || []).slice(0, 6)) { const fl = await tgFileB64(env, f, 10e6); if (fl) parts.push({inline_data: {mime_type: "image/jpeg", data: fl.data}}); }
  if (parts.length < 2) return null;
  const r = await gemini(env, kSys(NB_SYS, g), parts, NB_SCHEMA, 0.2);
  if (r.kind !== "free" || !(r.lines || []).length) { if (r.kind === "free" || (act.some(i => i.unit) && !(r.lines || []).length && (o.fids || []).length)) { await toTopic(env, g.id, th, `🙁 ${H(first(s.name))}, bu rasmdagi gaplarni aniq o'qiy olmadim. Yorug'roq joyda, yaqinroqdan qayta suratga olib yuboring 📷`); if (o.mid) await react(env, g.id, o.mid, "🤔").catch(() => {}); return {unread: true}; } return null; }
  const L = (r.lines || []).slice(0, 80), bad = L.filter(l => !l.ok_en || !l.ok_uz || l.on_task === false), good = L.length - bad.length;
  const it = act.find(i => i.id === r.item) || act.find(i => i.unit) || act.find(i => i.type === (o.text ? "text" : "photo")) || act.find(i => i.type === "photo" || i.type === "text");
  let prog = "";
  if (it) { const k = hsubKey(hp, s.id); const sub = await J(env, k, {it: {}}); const x = sub.it[it.id] = sub.it[it.id] || {n: 0}; x.fus = x.fus || [];
    const dup = (o.fus || []).filter(Boolean).length ? (o.fus || []).filter(Boolean).every(f => x.fus.includes(f)) : !!(o.mg && x.mg === o.mg); // albomdagi har bir rasm alohida hisoblanadi
    if (!dup) { x.fus = [...x.fus, ...(o.fus || []).filter(Boolean)].slice(-40); x.mg = o.mg || null; x.n = it.unit ? Math.min(it.count, (x.n || 0) + L.length) : x.n + 1; x.at = Date.now(); if (x.n >= it.count && !x.doneAt) x.doneAt = x.at; await PUT(env, k, sub, {expirationTtl: 30 * 86400}); }
    prog = `📋 <b>${H(it.title)}</b>: ${x.n}/${it.count}${it.unit ? (it.unit === "word" ? " so'z" : " gap") : ""}${x.n >= it.count ? " — bajarildi! 🎉" : it.unit ? ` · yana <b>${it.count - x.n}</b> ta` : ""}${dup ? " <i>(bu rasm avval hisoblangan)</i>" : ""}`; }
  const M = [`📝 <b>${H(first(s.name))}, daftaringizni tekshirdim!</b>${r.topic ? ` <i>(${H(r.topic)})</i>` : ""}`, `<i>${L.length} ta ${/word/i.test(r.topic || "") ? "so'z" : "gap"} · to'g'ri: ${good} · xato: ${bad.length}</i>`];
  if (r.summary_uz) M.push("", H(r.summary_uz));
  if (good) M.push("", `✅ <b>To'g'ri:</b> ${L.map((l, i) => bad.includes(l) ? null : i + 1).filter(Boolean).join(", ")}`);
  if (bad.length) { M.push("", "✏️ <b>Xatolar — to'g'risini daftaringizga yozib qo'ying:</b>");
    L.forEach((l, i) => { if (!bad.includes(l)) return; const en = !l.ok_en && l.fix_en ? `❌ <s>${H(l.en)}</s>\n     ✅ <b>${H(l.fix_en)}</b>` : `${l.on_task === false ? "⚠️" : "✅"} ${H(l.en)}`;
      const uz = !l.ok_uz && l.fix_uz ? `\n     🔤 ${l.uz ? `<s>${H(l.uz)}</s> → ` : ""}<b>${H(l.fix_uz)}</b>` : "";
      M.push(`${i + 1}. ${en}${uz}${l.why_uz ? `\n     💡 <i>${H(l.why_uz)}</i>` : l.on_task === false ? `\n     💡 <i>Bu gapda kerakli grammatika ishlatilmagan.</i>` : ""}`); }); }
  const sc = Math.max(0, Math.min(10, r.score == null ? Math.round(good / Math.max(1, L.length) * 10) : r.score));
  M.push("", `⭐ Baho: <b>${sc}/10</b>${isKids(g) ? " " + kStars(sc / 10) : ""}${r.praise_uz ? " · " + H(r.praise_uz) : ""}`); if (prog) M.push(prog);
  await toTopicLong(env, g.id, th, M.join("\n"));
  const ex = (r.practice || []).filter(e => e.q && e.a).slice(0, 4).map(e => ({q: e.q, a: e.a, t: r.topic || "Grammar"}));
  if (bad.length && (r.rule_uz || ex.length)) { const Q = []; if (r.rule_uz) Q.push(`📖 <b>Qoida:</b>\n${H(r.rule_uz)}`, "");
    if (ex.length) Q.push(`🏋️ <b>Mashq</b> — xatolaringiz bo'yicha (javobni shu yerga yozing, tekshiraman):`, "", ...ex.map((e, i) => `${i + 1}. ${H(e.q)}`), "", `Masalan: <code>1) … 2) …</code>`);
    await toTopic(env, g.id, th, Q.join("\n").slice(0, 4000)); if (ex.length) await PUT(env, "tsx:" + s.id, {gid: g.id, th, ex, at: Date.now(), stage: "ex", hist: []}, {expirationTtl: 3 * 86400}); }
  if (o.mid && (o.fids || []).length) { // 🗂 tekshirilgan daftar rasmi: o'qituvchiga nusxa (jim), guruhdan o'chiriladi — boshqalar ko'chira olmasin
    for (const id of await staffIds(env, g)) { try { await tg(env, "copyMessage", {chat_id: id, from_chat_id: g.id, message_id: o.mid, disable_notification: true, caption: `🗂 ${s.name} · daftar · ${L.length} ta ${it && it.unit === "word" ? "so'z" : "gap"} · ${sc}/10`.slice(0, 1000)}); } catch (e) {} }
    let delOk = false; for (const m0 of [...new Set([o.mid, ...(o.mids || [])])]) { try { const d = await tg(env, "deleteMessage", {chat_id: g.id, message_id: m0}); delOk = delOk || !!d.ok; } catch (e) {} } if (!delOk) await react(env, g.id, o.mid, bad.length ? "✍" : "🔥").catch(() => {}); }
  else if (o.mid) await react(env, g.id, o.mid, bad.length ? "✍" : "🔥").catch(() => {});
  { const sk = await skGet(env, s.id); skPush(sk, "G", sc * 10, "nb"); await PUT(env, "sk:" + s.id, sk).catch(() => {}); }
  return true; }
async function bkqCb(env, cq, r){ // o'quvchi tugmani bosdi (kitob / skill / part)
  const [, code, sid] = (cq.data || "").split(":"); const studs = await getStudents(env); const s = studs.find(x => x.id === sid); const fid = String(cq.from.id);
  const ans = (text, alert) => tg(env, "answerCallbackQuery", {callback_query_id: cq.id, text, show_alert: !!alert});
  if (!s) return ans("O'quvchi topilmadi.", true);
  const ids = s.tgs || (s.tg ? [s.tg] : []); const inTopic = cq.message && s.thread && cq.message.message_thread_id === s.thread; if (ids.length && !ids.includes(fid) && !r && !inTopic) return ans(`Bu tugma ${first(s.name)} uchun 🙂`, true);
  const pend = await J(env, "bkq:" + sid, null); if (!pend) return ans("⏳ Eskirgan — rasmni qayta yuboring.", true);
  const g = (await getGroups(env)).find(x => x.id === pend.gid); if (!g) return ans("Guruh topilmadi.", true);
  await ans(code === "X" ? "👌" : "Tekshiryapman…");
  await tg(env, "editMessageText", {chat_id: cq.message.chat.id, message_id: cq.message.message_id, parse_mode: "HTML", text: `📚 ${H(first(s.name))}: <b>${code === "X" ? "Boshqa kitob" : H(BKQ[code] ? BKQ[code][1] : code)}</b>`}).catch(() => {});
  return bkqRun(env, g, s, pend, code, cq.from); }
async function bkqRun(env, g, s, pend, code, from){ const sid = s.id;
  if (/^[MF][RL]$/.test(code)) await PUT(env, "bkbk:" + sid, code[0], {expirationTtl: 120 * 86400}); // o'quvchi kitobini eslab qolamiz
  if (code === "X") { await env.KV.delete("bkq:" + sid); const nr = await nbCheck(env, g, s, {th: pend.th, mid: pend.mid, fids: [pend.fid], fus: [], cap: pend.cap, other: true}).catch(e => (console.log("nb", e.message), null)); if (nr) return nr; return toTopic(env, g.id, pend.th, `📚 ${H(first(s.name))}, botda hozircha <b>Foundation</b> va <b>Multilevel Master</b> (Listening, Reading) kalitlari bor. Boshqa kitob javoblarini o'qituvchingiz ko'rib chiqadi 🙂`); }
  if (!BKQ[code]) return; await env.KV.delete("bkq:" + sid);
  const cap = (pend.cap + " " + BKQ[code][0]).trim(); const msg0 = {chat: {id: g.id}, message_thread_id: pend.th, message_id: pend.mid, photo: [{file_id: pend.fid}], from};
  const fs = await bkFreePhoto(env, g, s, msg0, cap, pend.blocks, {noSave: true, mids: pend.mids}); if (fs.asked && !fs.length) return;
  if (!fs.length) return toTopic(env, g.id, pend.th, `🙁 ${H(first(s.name))}, bu javoblar <b>${H(BKQ[code][1])}</b> kalitlariga mos kelmadi. Kitob/part'ni yoki mashq raqamini tekshirib, rasmni izoh bilan qayta yuboring, masalan: <code>Master Reading part 2 ex 6</code>`);
  let r0; for (const [i, f] of fs.entries()) r0 = await bkCheck(env, g, s, msg0, {...f, keep: i < fs.length - 1}); return r0; }
const bksK = (sid, id) => `bks:${sid}:${id}`;
function bkFirst(it, st){ if (!st) return 0; const hasF = Object.values(st.q || {}).some(x => x.f != null); if (!hasF) return st.first || 0; // 1-urinish natijasi: har savolning BIRINCHI javobi (javob berilmagani — 0)
  return Math.round(it.q.filter(q => st.q[q.n] && st.q[q.n].f === 1).length / it.q.length * 100); }
function bkScore(it, ans){ let ok = 0; for (const q of it.q) { const a = ans[q.n]; if (a != null && (bkKeys(q).includes(bkNorm(a)) || (q.alt || []).map(bkNorm).includes(bkNorm(a)))) ok++; } return ok; }
const BKX_SYS = `You read a student's notebook/worksheet photo for an English homework check. You get a list of exercises (id, skill, number of questions, answer type). Find answers the student wrote for ANY of these exercises and return them exactly as written (do not correct them). If the photo has no answers for these exercises, return an empty list. Never invent answers.`;
const BKX_SCHEMA = {type: "OBJECT", properties: {found: {type: "ARRAY", items: {type: "OBJECT", properties: {id: {type: "STRING"}, answers: {type: "ARRAY", items: {type: "OBJECT", properties: {n: {type: "INTEGER"}, a: {type: "STRING"}}, required: ["n", "a"]}}}, required: ["id", "answers"]}}}, required: ["found"]};
async function bkFind(env, g, s, msg, exPending){ // bu xabar kitob mashqi javobimi? → {it, hp, ans}
  const act = await bkActive(env, g.id, s.id);
  const open = []; for (const x of act) { const st = await J(env, bksK(s.id, x.it.id), null); if (!st || !st.done) open.push({...x, st}); }
  const txt = msg.text || msg.caption || "";
  if (msg.text) { const ids = bkIdsFrom(msg.text); const em0 = msg.text.match(BK_RX.exW) || msg.text.match(BK_RX.exN); const ans0 = bkParse(em0 ? msg.text.slice(em0.index + em0[0].length).replace(/^\s*[:\-–.]/, " ") : msg.text);
    if (ids.length === 1 && Object.keys(ans0).length >= 2 && !open.some(x => x.it.id === ids[0])) { const it = await bkGet(env, ids[0]); if (it) return {it, ans: ans0, st: await J(env, bksK(s.id, it.id), null), free: true}; } // matnda: «Master Reading part 2 ex 6: 1 G 2 I …»
    if (!Object.keys(bkParse(msg.text)).length || ids.length) { // avval rasm, keyin matn: «tekshir», «master kitobdan 9 va 10», «kitobda belgilab qo'ydim»
      const rl = (await J(env, "bklast:" + s.id, [])).filter(y => Date.now() - y.at < 45 * 60e3);
      if (rl.length && (BK_REQ.test(msg.text) || bkHasBook(msg.text) || BK_RX.L.test(msg.text) || BK_RX.R.test(msg.text) || /^\W*(ex\w*|mashq\w*)?\s*\d{1,2}(\s*(,|va|and|&|-)\s*\d{1,2})*\W*$/i.test(msg.text))) { const nums = (msg.text.match(/\d{1,2}/g) || []).map(Number); const out = [];
        if (!bkHasBook(msg.text) && !BK_RX.L.test(msg.text) && !BK_RX.R.test(msg.text) && !nums.length) { // shunchaki «tekshir» — rasm allaqachon ko'rilgan
          const pq = await J(env, "bkq:" + s.id, null); await toTopic(env, g.id, msg.message_thread_id || s.thread, pq ? `👆 ${H(first(s.name))}, yuqoridagi tugmalardan kitobni tanlang — keyin darrov tekshiraman.` : `✅ ${H(first(s.name))}, rasmingizni tekshirdim — natija yuqorida 👆\nBoshqa kitob yoki mashq bo'lsa, yozing: <code>Master Reading part 2 ex 9, 10</code>`); return {asked: true}; }
        for (const y of rl) { let bl = y.blocks; if (nums.length && bl.some(b => nums.includes(b.ex))) bl = bl.filter(b => nums.includes(b.ex)); else if (nums.length && bl.every(b => !b.ex)) bl = bl.map((b, i) => ({...b, ex: nums[i] || 0}));
          const c2 = ((bkHasBook(msg.text) ? "" : (y.cap || "")) + " " + msg.text).trim(); const pm0 = {...msg, text: undefined, photo: [{file_id: y.fid}], message_id: y.mid, message_thread_id: y.th, caption: c2}; const fs = await bkFreePhoto(env, g, s, pm0, c2, bl, {noSave: true, mids: y.mids}); if (fs.asked && !fs.length) return {asked: true}; for (const f of fs) if (!out.some(o => o.it.id === f.it.id) && !(f.st && f.st.last >= y.at - 5000)) out.push({...f, msg: pm0}); } // shu rasmdan allaqachon tekshirilgan mashq — qayta emas
        if (out.length) return out.map(f => ({...f, recheck: true}));
        await toTopic(env, g.id, msg.message_thread_id || s.thread, `✅ ${H(first(s.name))}, bu mashqlarni tekshirdim — natija yuqorida 👆`); return {asked: true}; }
      const lp = await J(env, "bkph:" + s.id, null);
      if (lp && Date.now() - lp.at < 15 * 60e3 && BK_REQ.test(msg.text)) { await env.KV.delete("bkph:" + s.id); const pm0 = {...msg, text: undefined, photo: [{file_id: lp.fid}], message_id: lp.mid, caption: msg.text}; const fs = await bkFreePhoto(env, g, s, pm0, msg.text); if (fs.asked && !fs.length) return {asked: true}; if (fs.length) return fs.map(f => ({...f, msg: pm0})); } } }
  if (!open.length && !msg.photo && !(msg.document && /^image\//.test(msg.document.mime_type || ""))) return null;
  if (!open.length && !g.book && !msg.text && !bkHasBook(txt) && !BK_RX.L.test(txt) && !BK_RX.R.test(txt) && !msg.media_group_id) { const hpX = await hpFor(env, g, s.id); if (hpX && hpX.st !== "done" && !hpX.items.some(i => i.type === "bk") && hpX.items.some(i => i.unit || i.type === "photo")) return {nb: true, skip: true, cap: txt}; } /* ⚡ tejash: kitobsiz guruhda daftar rasmi — kitob o'quvchisini chaqirmasdan to'g'ri daftar tekshiruviga */ const hint = BK_RX.L.test(txt) ? "L" : BK_RX.R.test(txt) ? "R" : null;
  if (msg.text) { if (!open.length) return null; const ans = bkParse(msg.text); const na = Object.keys(ans).length; if (!na) return null;
    const strict = na <= 3 && msg.text.length <= 60 && /^\s*\d{1,2}\s*(?:[).:\-–]|\s)/.test(msg.text) && !isQuestion(msg.text); // qisqa, faqat javobdan iborat xabar (ketma-ket yechish)
    let best = null, bs = -1; for (const x of open) { if (hint && x.it.skill !== hint) continue; const recent = x.st && x.st.last && Date.now() - x.st.last < 6 * 3600e3;
      if (na < 2 && !recent && !strict) continue; /* qayta urinishda yoki ketma-ket yechishda 1 ta javob ham bo'ladi */
      const isLx = x.it.q.every(q => /^[A-J]$/.test(bkKeys(q)[0])), ansLx = Object.values(ans).every(v => /^[A-Ja-j]$/.test(v.trim()));
      if (strict && na < 2 && (isLx !== ansLx || !Object.keys(ans).every(n => x.it.q.some(q => q.n === +n)) || Object.keys(ans).every(n => x.st && x.st.q && x.st.q[n] && x.st.q[n].ok))) continue;
      const sc = bkScore(x.it, ans) + (Object.keys(ans).length <= x.it.q.length ? 0.5 : 0) + (isLx === ansLx ? 1 : 0) + (recent ? 0.8 - Math.min(0.5, (Date.now() - x.st.last) / 3600e3 / 12) : 0); if (sc > bs) { bs = sc; best = x; } }
    if (!best) return null; const sc = bkScore(best.it, ans); const retry = best.st && best.st.att && Object.keys(ans).every(n => best.st.q[n] && !best.st.q[n].ok); const isL = best.it.q.every(q => /^[A-J]$/.test(bkKeys(q)[0])), ansL = Object.values(ans).every(v => /^[A-Ja-j]$/.test(v.trim()));
    if (exPending && !hint && sc < 2) return null; if (!hint && !retry && !strict && sc < 1 && !(Object.keys(ans).length >= Math.ceil(best.it.q.length * 0.6) && isL === ansL)) return null; return {...best, ans}; }
  const ph = msg.photo ? msg.photo[msg.photo.length - 1] : (msg.document && /^image\//.test(msg.document.mime_type || "") ? msg.document : null); if (!ph) return null;
  { const fk = `bkfu:${s.id}:${ph.file_unique_id || ph.file_id}`; if (ph.file_unique_id && !txt && !msg.media_group_id && await env.KV.get(fk)) { await react(env, g.id, msg.message_id, "👌").catch(() => {}); return {asked: true}; } } // aynan shu rasm yaqinda tekshirilgan
  let txt2 = txt, album = null; if (msg.media_group_id) { const mg = msg.media_group_id, mk = "mg:" + mg; if (txt) await PUT(env, mk, txt, {expirationTtl: 120});
    await PUT(env, `mgp:${mg}:${msg.message_id}`, {fid: ph.file_id, fu: ph.file_unique_id || ""}, {expirationTtl: 300}); await sleep(2500); // albomning qolgan rasmlari kelishini kutamiz
    const ids = (await env.KV.list({prefix: `mgp:${mg}:`})).keys.map(k => +k.name.split(":").pop()).filter(Boolean).sort((a, b) => a - b);
    if (ids.length && ids[0] !== msg.message_id) { await sleep(1500); if (await env.KV.get(`mgd:${msg.message_id}`)) return {asked: true}; } // birinchi rasm hammasini oldi
    else if (ids.length > 1) { album = []; for (const id of ids) { const v = await J(env, `mgp:${mg}:${id}`, null); if (v) album.push({...v, mid: id}); await PUT(env, `mgd:${id}`, "1", {expirationTtl: 300}); } }
    if (!txt) txt2 = (await env.KV.get(mk)) || ""; } // albom: izoh faqat bitta rasmda bo'ladi
  const wantFree = true; const hasBk = bkHasBook(txt2); // izohsiz rasm ham o'qiladi — javoblar topilsa tekshiramiz, yo'q bo'lsa oddiy vazifa sifatida qoladi
  const askLater = !hasBk && open.length; // kitob nomi yo'q: avval #Homework mashqlari bilan solishtiramiz, topilmasa — kitobni aniqlaymiz
  if (!askLater || !open.length || album) { const fs = await bkFreePhoto(env, g, s, msg, txt2, null, {photos: album || undefined}); if (fs.asked && !fs.length) return {asked: true}; if (fs.length) return fs; if (fs.nb) return {nb: true, album, cap: txt2}; if (album) return null;
    if (!open.length) { await PUT(env, "bkph:" + s.id, {fid: ph.file_id, mid: msg.message_id, at: Date.now()}, {expirationTtl: 3600}); return null; } }
  const fl = await tgFileB64(env, ph.file_id, 10e6); if (!fl) return null;
  let r; try { r = await gemini(env, BKX_SYS, [{text: open.map(x => `id: ${x.it.id} · ${x.it.skill === "L" ? "Listening" : "Reading"} Part ${x.it.part} Exercise ${x.it.ex} · ${x.it.q.length} questions · answers are ${x.it.q.every(q => /^[A-J]$/.test(bkKeys(q)[0])) ? "letters" : "words or numbers"}`).join("\n") + (txt ? "\nCaption: " + clean(txt, 200) : "")}, {inline_data: {mime_type: "image/jpeg", data: fl.data}}], BKX_SCHEMA, 0.1, true); } catch (e) { return null; }
  const hw = []; for (const f of (r.found || [])) { const x = open.find(y => y.it.id === f.id); if (x && !hw.some(h => h.it.id === x.it.id) && (f.answers || []).length >= 2) { const ans = {}; for (const a of f.answers) if (a.n >= 1 && a.n <= 40) ans[a.n] = clean(a.a, 40); hw.push({...x, ans}); } }
  if (hw.length) { // #Homework mashqlari topildi — rasmda boshqa mashqlar ham bo'lishi mumkin (masalan Ex 9 vazifada, Ex 10 ham yechilgan)
    let ex = []; try { ex = await bkFreePhoto(env, g, s, msg, txt2, null, {quiet: true, noAsk: true, skip: hw.map(h => h.it.id), archNone: true}); } catch (e) {}
    return [...hw, ...(Array.isArray(ex) ? ex : [])]; }
  if (askLater) { const fs = await bkFreePhoto(env, g, s, msg, txt2); if (fs.asked && !fs.length) return {asked: true}; if (fs.length) return fs; }
  await PUT(env, "bkph:" + s.id, {fid: ph.file_id, mid: msg.message_id, at: Date.now()}, {expirationTtl: 3600}); return null; }
async function bkArchive(env, g, s, msg, it, att, ans, archMids){ // yashirilgan javob — o'qituvchiga (jim); albom — barcha rasmlar bir marta
  const L0 = Object.entries(ans).map(([n, v]) => `${n}) ${v}`).join("  ");
  for (const id of await staffIds(env, g)) { try { if (archMids && archMids.length > 1) { for (const [i, mid] of archMids.entries()) await tg(env, "copyMessage", {chat_id: id, from_chat_id: g.id, message_id: mid, disable_notification: true, ...(i === 0 ? {caption: `🗂 ${s.name} · ${bkName(it)} · ${att}-urinish\n${L0}`.slice(0, 1000)} : {})}); }
      else if ((msg.photo || msg.document) && !(archMids && !archMids.length)) await tg(env, "copyMessage", {chat_id: id, from_chat_id: g.id, message_id: msg.message_id, disable_notification: true, caption: `🗂 ${s.name} · ${bkName(it)} · ${att}-urinish\n${L0}`.slice(0, 1000)});
    else await tg(env, "sendMessage", {chat_id: id, disable_notification: true, parse_mode: "HTML", text: `🗂 <b>${H(s.name)}</b> · ${H(bkName(it))} · ${att}-urinish\n<code>${H(L0).slice(0, 3000)}</code>`}); } catch (e) {} } }
async function bkCopy(env, g, s, it, att, ans, wrongMap){ // bir xil xatolar / bir xil to'plam
  const lk = `bka:${g.id}:${it.id}`; const L0 = await J(env, lk, []); const now = Date.now();
  for (const o of L0) { if (o.sid === s.id) continue;
    const same = Object.entries(wrongMap).filter(([n, v]) => o.w && o.w[n] === v).length;
    const all = JSON.stringify(ans) === JSON.stringify(o.a) && Object.keys(ans).length >= 4 && Math.abs(now - o.at) < 30 * 60e3;
    if (same >= 2) await copyAlert(env, g, s, o.sid, `${bkName(it)}: ${same} ta AYNAN bir xil xato javob (${Object.entries(wrongMap).filter(([n, v]) => o.w && o.w[n] === v).map(([n, v]) => n + "=" + v).join(", ")})`, same >= 3);
    else if (all) await copyAlert(env, g, s, o.sid, `${bkName(it)}: javoblar to'plami to'liq bir xil, ${Math.round(Math.abs(now - o.at) / 60e3)} daqiqa farq bilan`, false); }
  L0.push({sid: s.id, at: now, att, a: ans, w: wrongMap}); await PUT(env, lk, L0.slice(-80), {expirationTtl: 30 * 86400}); }
async function bkCheck(env, g, s, msg, f){
  const {it, ans} = f; if (f.msg) msg = f.msg; const th = msg.message_thread_id || s.thread; const now = Date.now();
  if (f.free) { const fk = "bkfr:" + s.id; const fr = (await J(env, fk, [])).filter(x => x !== it.id); fr.push(it.id); await PUT(env, fk, fr.slice(-12), {expirationTtl: 14 * 86400}); }
  const st = f.st || {att: 0, last: 0, q: {}, first: null};
  if (st.done && Object.keys(ans).length && Object.keys(ans).every(n => st.q[n] && st.q[n].ok)) { await react(env, g.id, msg.message_id, "👌").catch(() => {}); return; } // takror yuborilgan, hammasi to'g'ri — qayta yozmaymiz
  const hide = async () => { let del = false; for (const mid of (f.mids && f.mids.length ? f.mids : [msg.message_id])) { try { const d = await tg(env, "deleteMessage", {chat_id: g.id, message_id: mid}); del = del || !!(d && d.ok); } catch (e) {} } return del; };
  if (msg.photo) { const p0 = msg.photo[msg.photo.length - 1]; if (p0 && p0.file_unique_id) await PUT(env, `bkfu:${s.id}:${p0.file_unique_id}`, "1", {expirationTtl: 86400}); }
  const isNew = Object.keys(ans).every(n => !(st.q[n] && (st.q[n].f != null || st.q[n].ok))); // faqat yangi savollar (ketma-ket yechish)
  const cool = st.last && now - st.last < BK_COOL && !isNew; await bkArchive(env, g, s, msg, it, cool ? st.att + "+" : (isNew && st.att ? st.att : st.att + 1), ans, f.archMids); // avval arxiv (rasm nusxasi), keyin yashirish
  if (!f.keep && !(await hide())) { const wk = `bkdw:${g.id}`; if (!(await env.KV.get(wk))) { await PUT(env, wk, "1", {expirationTtl: 7 * 86400}); for (const id of await staffIds(env, g)) await pm(env, id, `⚠️ <b>${H(g.title)}</b>: o'quvchi javobini yashira olmadim — botga «Delete messages» huquqini bering (guruh → Adminlar → Support Teacher).`); } }
  if (cool) { const mn = Math.ceil((BK_COOL - (now - st.last)) / 60e3);
    return toTopic(env, g.id, th, `⏳ ${H(first(s.name))}, ${H(bkName(it))} — keyingi urinish <b>${mn} daqiqadan</b> keyin.`); }
  if (!isNew || !st.att) st.att++; st.last = now;
  const okN = [], bad = [], altN = [], miss = [], nearN = []; const wrongMap = {}; const L0 = [];
  for (const q of it.q) { const qs = st.q[q.n] = st.q[q.n] || {ok: false, e: 0, g: 0, c: 0};
    if (qs.ok) { okN.push(q.n); continue; } const a = ans[q.n]; if (a == null || a === "") { miss.push(q.n); continue; }
    const v = bkNorm(a); const isOk = bkKeys(q).includes(v), isAlt = !isOk && (q.alt || []).map(bkNorm).includes(v);
    if (qs.f == null) qs.f = (isOk || isAlt) ? 1 : 0; // birinchi javob — natijaga shu kiradi (ketma-ket yoki birdaniga — farqi yo'q)
    if (isOk) { qs.ok = true; okN.push(q.n); continue; }
    if (isAlt) { qs.ok = true; qs.alt = true; okN.push(q.n); altN.push(q.n); continue; }
    const nr = bkNear(v, bkKeys(q)); if (nr) { qs.ok = true; qs.near = true; nearN.push(q.n); const kk = H(nr.k.toLowerCase()), vv = H(v.toLowerCase()); // to'g'ri topgan — faqat yozilishi
      L0.push(`✍️ <b>${q.n}</b> — to'g'ri topdingiz! ${nr.t === "spell" ? `Faqat yozilishi: <s>${vv}</s> → <b>${kk}</b>` : nr.t === "s+" ? `Faqat «-s» ortiqcha: <s>${vv}</s> → <b>${kk}</b>` : nr.t === "s-" ? `Faqat «-s» kerak: <s>${vv}</s> → <b>${kk}</b>` : nr.t === "extra" ? `Faqat ortiqcha so'z bor: <s>${vv}</s> → <b>${kk}</b>` : `Bir so'z yetishmadi: <s>${vv}</s> → <b>${kk}</b>`}`); continue; }
    qs.e++; const w = (q.wrong || {})[v] || null; const t = w ? w.t : (q.default_wrong || "g"); if (t === "g") qs.g++; else qs.c++; wrongMap[q.n] = v;
    const lvl = t === "c" ? Math.min(qs.e, 3) : (qs.e <= 1 ? 0 : qs.e === 2 ? 2 : (qs.g >= 2 ? 3 : 2));
    bad.push(q.n); const hint = lvl === 1 ? "🧭 " + q.h1 : lvl === 2 ? "🔍 " + q.h2 : lvl === 3 ? "🧩 " + q.h3 : "";
    if (hint || t === "c") L0.push(`❌ <b>${q.n}</b> — ${t === "c" ? "yaqin! " + (w && lvl >= 1 ? H(w.why) + " " : "") : ""}${H(hint)}${it.skill === "L" && lvl >= 2 && q.audio ? ` 🎧 <i>${H(q.audio)}</i>` : ""}`.replace(/ — $/, " — yaqin, yana bir qarang.")); } // ixcham: umumiy "tavakkal" izohi yozilmaydi
  st.first = bkFirst(it, st);
  const done = it.q.every(q => st.q[q.n] && st.q[q.n].ok);
  const bkShort = `${it.skill === "L" ? "🎧" : "📖"} ${BK_TITLES[String(it.id).split(".")[0]] && !String(it.id).startsWith("MMF") ? BK_TITLES[String(it.id).split(".")[0]] : "Foundation " + (it.skill === "L" ? "Listening" : "Reading")} · P${String(it.part).replace(/B$/, " (2024)")} · Ex ${it.ex}`;
  const head = `<b>${H(bkShort)}</b> · ${st.att}-urinish\n✅ ${okN.length}/${it.q.length}${isKids(g) ? " " + kStars(okN.length / it.q.length) : ""}` + (nearN.length ? ` · ✍️ ${nearN.join(", ")}` : "") + (bad.length ? ` · ❌ ${bad.join(", ")}` : "");
  if (nearN.length) L0.push("<i>Imtihonda imlo, «-s» va ortiqcha so'z ham xato hisoblanadi — yozilishini eslab qoling 🙂</i>");
  const extra = altN.length ? `\n✅ ${altN.join(", ")} — fikr to'g'ri, kitob boshqa so'zni kutgan.` : "";
  let tail = "";
  if (done) { st.done = true; st.doneAt = now;
    const pool = it.q.filter(q => !(st.q[q.n] && (st.q[q.n].alt || st.q[q.n].near))); const pq = pool[Math.floor(Math.random() * pool.length)] || it.q[0];
    st.proof = {n: pq.n, at: now, ok: null};
    tail = `\n🏁 <b>Hammasi to'g'ri!</b> 1-urinishda ${st.first}%.\n🔐 ${pq.n}-savol javobini ${it.skill === "L" ? "audioda qaysi so'zlardan keyin eshitdingiz" : "matnning qaysi gapi isbotlaydi"}? Reply qilib yozing.`;
    const sk = await skGet(env, s.id); skPush(sk, it.skill === "L" ? "L" : "R", st.first, "bk"); await skPut(env, s.id, sk); }
  else { const unans = it.q.filter(q => !st.q[q.n] || (st.q[q.n].f == null && !st.q[q.n].ok)).map(q => q.n);
    const fix = it.q.filter(q => st.q[q.n] && st.q[q.n].f === 0 && !st.q[q.n].ok).map(q => q.n);
    tail = (unans.length ? `\n➡️ Qolganlari: ${unans.join(", ")} — yuboravering.` : "") +
      (fix.length ? `\n🔁 ${Math.round(BK_COOL / 60e3)} daqiqadan keyin faqat xatolarni yuboring: <code>${fix.slice(0, 2).map(n => n + ") …").join(" ")}</code>` : ""); }
  await PUT(env, bksK(s.id, it.id), st, {expirationTtl: 60 * 86400});
  await bkCopy(env, g, s, it, st.att, ans, wrongMap);
  const r = await toTopic(env, g.id, th, (head + extra + (L0.length ? "\n" + L0.join("\n") : "") + tail).slice(0, 4000));
  if (done && r && r.ok) { st.proof.mid = r.result.message_id; await PUT(env, bksK(s.id, it.id), st, {expirationTtl: 60 * 86400}); }
  return r; }
const BKP_SYS = `You check whether an English learner can PROVE their (correct) answer to one exercise question — a quick anti-copying check. You get: the exercise (skill, question number, correct answer, where the answer is in the text/audio and our hints) and the student's proof (a quoted sentence from the text for Reading, or the words they heard just before the answer for Listening; Uzbek or English). Decide "ok": true if the proof clearly points to the right place or shows real understanding (paraphrase is fine, small mistakes are fine); false if it is empty, unrelated, just repeats the answer, or points to a wrong place. "reply_uz": 1 short warm Uzbek sentence (if false — what to look for, without giving the answer). Uzbek in Latin script.`;
const BKP_SCHEMA = {type: "OBJECT", properties: {ok: {type: "BOOLEAN"}, reply_uz: {type: "STRING", description: "ONE short Uzbek sentence, max 12 words, never reveal the answer"}}, required: ["ok"]};
async function bkProofFind(env, g, s, msg){ // ochiq "isbotlang" savoli
  if (!msg.text || msg.text.length < 8) return null; const rpl = msg.reply_to_message && msg.reply_to_message.from && msg.reply_to_message.from.is_bot; if (!rpl && (isQuestion(msg.text) || isDone(msg.text) || BK_REQ.test(msg.text) || /tushun|nima|qaysi|bilmadim|qanaqa|asab|yaxshilab|tashladim/i.test(msg.text))) return null; /* isbotga reply qilinmagan oddiy gap — isbot emas */ const act = await bkActive(env, g.id, s.id);
  for (const x of act) { const st = await J(env, bksK(s.id, x.it.id), null); if (!st || !st.proof || st.proof.ok != null) continue;
    const rp = msg.reply_to_message && msg.reply_to_message.message_id === st.proof.mid; if (rp || Date.now() - st.proof.at < 30 * 60e3) return {...x, st}; }
  return null; }
async function bkProof(env, g, s, msg, f){
  const {it, st} = f; const q = it.q.find(z => z.n === st.proof.n) || it.q[0]; const th = msg.message_thread_id || s.thread;
  let r; try { r = await gemini(env, BKP_SYS, [{text: `SKILL: ${it.skill === "L" ? "Listening" : "Reading"} · ${bkName(it)} · question ${q.n}\nCORRECT ANSWER: ${bkKeys(q).join(" / ")}\nWHERE: ${q.audio || q.where || ""}\nOUR HINTS: ${q.h2} | ${q.h3}\n\nSTUDENT'S PROOF:\n${clean(msg.text, 600)}`}], BKP_SCHEMA, 0.1, true); } catch (e) { return say(env, g.id, "⏳ Biroz bandman — bir ozdan keyin qayta yozing 🙂", {message_thread_id: th, reply_to_message_id: msg.message_id}); }
  st.proof.tries = (st.proof.tries || 0) + 1;
  if (r.ok) st.proof.ok = true; else if (st.proof.tries >= 2) st.proof.ok = false;
  await PUT(env, bksK(s.id, it.id), st, {expirationTtl: 60 * 86400});
  if (st.proof.ok === false) for (const id of await staffIds(env, g)) await pm(env, id, `🔐 <b>Isbot yo'q</b> — ${H(g.title)}\n👤 ${H(s.name)} · ${H(bkName(it))}: ${q.n}-savolga javobini isbotlay olmadi (2 urinish).\n<i>Darsda 30 soniya so'rab ko'ring.</i>`);
  return say(env, g.id, r.ok ? `✅ Isbotladingiz!` : st.proof.ok === false ? `🤔 Mayli, buni darsda birga ko'ramiz.` : `🤔 ${H(clean(r.reply_uz || "Yana bir bor qarang.", 120))} Yana urinib ko'ring.`, {message_thread_id: th, reply_to_message_id: msg.message_id, allow_sending_without_reply: true}); }
async function bkImport(env, r, msg){ // o'qituvchi .json yuboradi → bazaga
  const fl = await tgFileB64(env, msg.document.file_id, 5e6); if (!fl) return pm(env, r.uid, "⚠️ Faylni ocholmadim.");
  let d; try { d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(fl.data), c => c.charCodeAt(0)))); } catch (e) { return pm(env, r.uid, "⚠️ JSON fayl noto'g'ri."); }
  const items = (d.items || []).filter(x => x && x.id && Array.isArray(x.q) && x.q.length); if (!items.length) return pm(env, r.uid, "⚠️ Faylda mashq topilmadi.");
  for (const x of items) await PUT(env, "bk:" + x.id, x);
  const idx = new Set(await J(env, "bkidx", [])); items.forEach(x => idx.add(x.id)); await PUT(env, "bkidx", [...idx].sort());
  return pm(env, r.uid, `📚 <b>${items.length} ta mashq bazaga saqlandi</b> (${items.reduce((a, x) => a + x.q.length, 0)} savol):\n${items.map(x => "• " + H(bkName(x)) + ` <code>${H(x.id)}</code>`).join("\n").slice(0, 3500)}\n\nBazada jami: ${idx.size} ta mashq.`); }

async function onGroupMessage(env, msg){
  const gid = String(msg.chat.id); const gs = await getGroups(env); let g = gs.find(x => x.id === gid);
  if (msg.migrate_to_chat_id) { if (g) { g.id = String(msg.migrate_to_chat_id); await PUT(env, "groups", gs); } return; }
  if (!g && msg.chat.title) { // guruh ID o'zgargan bo'lsa (supergroup'ga aylangan) — nomi bo'yicha qayta ulash
    const same = gs.filter(x => x.title === msg.chat.title);
    if (same.length === 1) { const old = same[0].id; same[0].id = gid; g = same[0]; await PUT(env, "groups", gs);
      const studs = await getStudents(env); studs.forEach(x => { if (x.gid === old) x.gid = gid; }); await PUT(env, "students", studs);
      const ts = await getTeachers(env); ts.forEach(t => t.groups = (t.groups || []).map(x => x === old ? gid : x)); await PUT(env, "teachers", ts);
      await owner(env, `🔄 <b>${H(g.title)}</b> guruhining ID si o'zgargan ekan — avtomatik qayta ulandi.`); }
  }
  if (!g) { await trace(env, "unknown", {chat: gid, title: msg.chat.title || "", why: "guruh ro'yxatda yo'q"}); return; }
  if (g.title !== msg.chat.title && msg.chat.title) { g.title = msg.chat.title; await PUT(env, "groups", gs); }
  if (msg.message_thread_id > 1 && !(msg.from && msg.from.is_bot)) await rmMark(env, gid, msg.message_thread_id, msg.message_id);
  const th = msg.message_thread_id; const tname = (msg.forum_topic_created || msg.forum_topic_edited || msg.reply_to_message?.forum_topic_created || {}).name;
  if (th && tname) {
    const topics = await J(env, "topics:" + gid, {});
    if (topics[th] !== tname) { topics[th] = tname; await PUT(env, "topics:" + gid, topics);
      if (/^\s*home\s*work/i.test(tname) && !g.hwt) { g.hwt = th; await PUT(env, "groups", gs); }
      const studs = await getStudents(env); const s = studs.find(x => x.gid === gid && !x.thread && nn(x.name) === nn(tname));
      if (s && ![g.kun, g.res, g.dav, g.hwt].includes(th)) { s.thread = th; await PUT(env, "students", studs); for (const id of await staffIds(env, g)) await pm(env, id, `🔗 <b>${H(s.name)}</b> topic'i avtomatik ulandi (${H(g.title)}).`); } }
  }
  const text = msg.text || msg.caption || "";
  const r = msg.from ? await roleOf(env, msg.from.id) : null;
  const staff = canG(r, g) || (msg.sender_chat && String(msg.sender_chat.id) === gid);
  if (!staff && th && !(await getStudents(env)).some(x => x.gid === gid && (x.thread === th || x.tg === String(msg.from?.id) || (x.tgs || []).map(String).includes(String(msg.from?.id))))) await trace(env, gid, {th, why: "yozgan odam o'qituvchi deb tanilmadi", from: msg.from ? msg.from.id + " " + (msg.from.first_name || "") : "?"});
  if (staff) {
    const pid = r ? r.uid : String(env.OWNER_ID);
    // dars vaqti / kunlari va o'qituvchi (davomat topic'ida yoki #attendance postida)
    if (th === g.dav || /#attendance/i.test(text)) {
      const te = text.match(/teacher\s*:\s*(.+)/i), ti = text.match(/time\s*:\s*([0-9:.\s–—-]+)/i), dy = parseDays(text);
      if (te || ti || dy) { if (te) g.teacher = te[1].trim().slice(0, 60); if (ti) g.time = ti[1].trim().slice(0, 40); if (dy) g.days = dy; await PUT(env, "groups", gs);
        await react(env, gid, msg.message_id, "👌"); }
      if (th === g.dav) return;
    }
    // #Homework posti
    if (/#\s*home\s*work/i.test(text)) {
      const ps = th && th !== g.hwt ? (await getStudents(env)).find(x => x.gid === gid && x.thread === th) : null; // o'quvchining o'z topic'i → shaxsiy vazifa
      if (th && !g.hwt && !ps) { g.hwt = th; await PUT(env, "groups", gs); }
      const hk = ps ? hpsK(gid, ps.id) : "hp:" + gid;
      // Tartib muhim (vaqt chegarasi 30s): avval 👀 + postni saqlash, keyin AI; eski postni yakunlash — oxirida yoki cron'da
      await react(env, gid, msg.message_id, "👀");
      const old = await J(env, hk, null); if (old && old.st !== "done" && old.mid !== msg.message_id) await PUT(env, ps ? `hpfs:${gid}:${ps.id}` : "hpf:" + gid, old, {expirationTtl: 7 * 86400});
      const hp = {id: old && old.mid === msg.message_id ? old.id : uid(), at: old && old.mid === msg.message_id ? old.at : Date.now(), by: pid, text: clean(text, 3000), items: [], refs: old && old.mid === msg.message_id ? old.refs || [] : [], st: "draft", mid: msg.message_id, retry: 1}; if (ps) { hp.sid = ps.id; hp.sname = ps.name; }
      await PUT(env, hk, hp, {expirationTtl: 30 * 86400}); // AI to'xtab qolsa ham cron 5 daqiqada o'qiydi
      if (ps) { const L = await hpsIdx(env, gid); if (!L.includes(ps.id)) await hpsIdxSet(env, gid, [...L, ps.id]); }
      hp.bk = bkIdsFrom(text, g.book);
      try { hp.items = await hpParse(env, g, text, hp.at); hp.retry = 0; delete hp.err; } catch (e) { hp.items = []; hp.err = String(e.message || e).slice(0, 200);
        await pm(env, pid, `⏳ Homework hali o'qilmadi — 5 daqiqada qayta urinaman.\n<i>Sabab: ${H(hp.err)}</i>`); }
      hp.bk = [...new Set([...(hp.bk || []), ...hp.items.flatMap(i => i.bk || [])])];
      await PUT(env, hk, hp, {expirationTtl: 30 * 86400}); if (hp.items.length) { await hpConfirm(env, g, hp); await react(env, gid, msg.message_id, "✍"); }
      await hpBookAsk(env, g, hp).catch(() => {}); return;
    }
    // Results topic: darsdagi test natijalari → har o'quvchiga maqtov / tanbeh
    if (th && th === g.res && text) { await onResultsPost(env, g, msg, pid, text); return; }
    // Homework ostidan tashlangan shadowing audiolari
    const au = msg.audio || msg.voice || (msg.document && /^audio\//.test(msg.document.mime_type || "") && msg.document);
    const psa = au && th && th !== g.hwt ? (await getStudents(env)).find(x => x.gid === gid && x.thread === th) : null; // shaxsiy vazifa ostidan tashlangan asl audio
    const psaHp = psa && (await hpsIdx(env, gid)).includes(psa.id) ? await J(env, hpsK(gid, psa.id), null) : null;
    if (au && th && (th === g.hwt || (psaHp && psaHp.st !== "done" && Date.now() - psaHp.at < 6 * 3600e3))) {
      const hp = th === g.hwt ? await J(env, "hp:" + gid, null) : psaHp;
      if (hp && hp.st !== "done" && Date.now() - hp.at < 6 * 3600e3) {
        const ref = {file_id: au.file_id, name: (msg.caption || au.title || au.file_name || "").replace(/\.(mp3|m4a|ogg|wav)$/i, "").slice(0, 60), mime: au.mime_type || "", fu: au.file_unique_id || "", dur: au.duration || 0};
        await PUT(env, `hpr:${gid}:${hp.id}:${String(msg.message_id).padStart(9, "0")}`, ref, {expirationTtl: 30 * 86400}); // manba — har audio alohida kalit, yo'qolmaydi
        hp.refs = await hpRefs(env, gid, hp); await PUT(env, hpKeyOf(gid, hp), hp, {expirationTtl: 30 * 86400}); // barcha asl audiolardan qayta yig'iladi (parallel yozuvda bir-birini buzmaydi)
        await react(env, gid, msg.message_id, "👌"); }
      return;
    }
    if (!th) { await trace(env, gid, {th: 0, why: "topic'siz xabar"}); return; }
    const s = (await getStudents(env)).find(x => x.gid === gid && x.thread === th);
    if (!s) { const tn = (await J(env, "topics:" + gid, {}))[th]; await trace(env, gid, {th, tn: tn || "", why: "bu topic hech bir o'quvchiga ulanmagan", txt: text.slice(0, 40)}); return; }
    if (!text) return;
    const pg = parseGrades(text); if (!pg.st && !Object.keys(pg.it).length) { await trace(env, gid, {th, why: "baho so'zi topilmadi", txt: text.slice(0, 40), s: s.name}); return; }
    const k = `gr:${gid}:${dayKey()}`; const day = await J(env, k, {});
    const rec = day[s.id] || {it: {}}; rec.prev = rec.prev || {};
    for (const [name, v] of Object.entries(pg.it)) { const old = rec.it[name]; if (old && old.l != null && v.l != null && v.l > old.l) rec.prev[name] = old.l; rec.it[name] = v; }
    if (pg.st) rec.st = pg.st; else if (Object.keys(pg.it).length) rec.st = null;
    rec.due = Date.now() + 10 * 60e3; rec.v = (rec.v || 0) + 1; day[s.id] = rec; await PUT(env, k, day, {expirationTtl: 120 * 86400});
    await react(env, gid, msg.message_id, "👀");
    if (!g.fbAuto) { const pk = `fbp:${gid}:${dayKey()}`; if (!(await env.KV.get(pk))) { await PUT(env, pk, "1", {expirationTtl: 2 * 86400});
      await pm(env, pid, `📝 <b>${H(g.title)}</b> — baholash boshlandi.\nHammani so'rab bo'lgach, shu tugmani bosing: har o'quvchiga barcha qismlar bo'yicha <b>bitta qisqa feedback</b> boradi.`, fbKb(g)); } }
    return;
  }
  // ---- o'quvchi xabari: uy vazifasini topshirish ----
  if (!msg.from || msg.from.is_bot) return;
  const studs = await getStudents(env); const fid = String(msg.from.id);
  let s = th ? studs.find(x => x.gid === gid && x.thread === th) : null;
  if (s) { s.tgs = s.tgs || (s.tg ? [s.tg] : []); if (!s.tgs.includes(fid)) { s.tgs = [...s.tgs, fid].slice(-6); s.tg = s.tg || fid; await PUT(env, "students", studs); } } // o'z topic'i: ikkinchi telefon ham shu o'quvchi
  else s = studs.find(x => x.gid === gid && (x.tg === fid || (x.tgs || []).includes(fid))); // Results yoki boshqa topic'da — Telegram ID orqali
  if (!s) return;
  if (th === s.thread) { // Support Teacher: kuzatish, «topshirib bo'ldim», mashq va suhbat
    const st = await J(env, "tsx:" + s.id, null); const hpN = await hpFor(env, g, s.id);
    if (msg.text && isDone(msg.text)) { await react(env, gid, msg.message_id, "👀"); if ((await J(env, tscL(gid, s.id), [])).length) { await listAdd(env, "tsrq", `${gid}|${s.id}|done`); return toTopic(env, gid, th, `👌 ${H(first(s.name))}, qabul qildim — hammasini ko'rib chiqib, bir necha daqiqada shu yerga yozaman.`); } return toTopic(env, gid, th, `🤔 ${H(first(s.name))}, bugun hali hech narsa yubormagansiz-ku. Vazifalarni shu yerga tashlab, keyin «topshirib bo'ldim» deb yozing.`); }
    const fresh = st && st.gid === gid && (!hpN || hpN.at < st.at);
    if (msg.text) { const pq = await J(env, "bkq:" + s.id, null); if (pq && Date.now() - pq.at < 60 * 60e3) { const c = msg.text.length <= 40 && !Object.keys(bkParse(msg.text)).length ? bkqText(msg.text, pq) : ""; if (c) return bkqRun(env, g, s, pq, c, msg.from); } } // bot «qaysi part?» deb so'ragan — o'quvchi yozib javob berdi
    const bkp = await bkProofFind(env, g, s, msg); if (bkp && !Object.keys(bkParse(msg.text)).length) return bkProof(env, g, s, msg, bkp); // 🔐 isbot
    const bkf = (msg.text || msg.photo || (msg.document && /^image\//.test(msg.document.mime_type || ""))) ? await bkFind(env, g, s, msg, fresh && st.stage === "ex") : null; if (bkf && bkf.asked) return;
    if (bkf && bkf.nb) { const nr0 = await nbCheck(env, g, s, {th, mid: msg.message_id, mids: bkf.album ? bkf.album.map(p => p.mid).filter(Boolean) : null, fids: bkf.album ? bkf.album.map(p => p.fid) : [(msg.photo ? msg.photo[msg.photo.length - 1] : msg.document).file_id], fus: bkf.album ? bkf.album.map(p => p.fu) : [(msg.photo ? msg.photo[msg.photo.length - 1] : msg.document).file_unique_id], cap: bkf.cap, mg: msg.media_group_id}).catch(e => (console.log("nb", e.message), null)); if (nr0 || !bkf.skip) return nr0; msg.__nb = 1; } /* daftar: o'z gaplari / tarjima; tejash yo'lida o'qilmasa — oddiy yig'ishga */ if (bkf) { const fs = Array.isArray(bkf) ? bkf : [bkf]; let r0; for (const [i, f] of fs.entries()) r0 = await bkCheck(env, g, s, msg, {...f, keep: i < fs.length - 1}); return r0; } // 📚 kitob mashqi javoblari (#Homework'da bo'lmasa ham)
    if (msg.text && msg.text.length < 200 && /tekshir|check|javob\w* (bor|tashladim|yubordim)|belgila/i.test(msg.text) && !Object.keys(bkParse(msg.text)).length && !(fresh && st.stage === "ex" && /^\s*\d/.test(msg.text)))
      return toTopic(env, gid, th, (await env.KV.get("bkmiss:" + s.id)) ? `🙁 ${H(first(s.name))}, rasmdan javoblarni aniq o'qiy olmadim. Javoblar yaxshi ko'rinadigan qilib qayta suratga oling yoki yozib yuboring: <code>Master Reading part 2 ex 9: 1 G 2 I 3 C …</code>` : `📷 ${H(first(s.name))}, javoblaringiz <b>rasmini</b> yuboring — daftar yoki kitob sahifasi bo'lsa ham bo'ladi. Izohga kitob va mashqni yozsangiz, darrov tekshiraman: <code>Master Reading part 2 ex 9, 10</code>`);
    const chf = await chFind(env, g, s, msg, fresh && st.stage === "ex"); if (chf) return chCheck(env, g, s, msg, chf); // kunlik challenge javobi
    const exMedia = msg.photo || msg.voice || msg.audio || msg.video_note || (msg.document && /^(image|audio)\//.test(msg.document.mime_type || ""));
    if (fresh && st.stage === "ex" && (msg.text || exMedia)) return tsTalk(env, g, s, msg, st); // mashq javoblari — matn, ovoz yoki daftar rasmi
    if (msg.text && fresh && st.stage === "chat" && msg.text.length < 150) return tsTalk(env, g, s, msg, st);
    const vAns = msg.voice || msg.video_note || msg.audio; // suhbat davomida yuborilgan ovoz — bot eshitib javob beradi (uy vazifa sifatida ham yig'iladi)
    if (vAns && fresh && st.stage === "chat" && (Date.now() - (st.lt || st.at) < 20 * 60e3 || (msg.reply_to_message && msg.reply_to_message.from && msg.reply_to_message.from.is_bot))) { await tcAdd(env, g, s, msg).catch(() => {}); return tsTalk(env, g, s, msg, st); }
    if (msg.text && isQuestion(msg.text)) return tsTalk(env, g, s, msg, {gid, th, ex: [], stage: "chat", hist: [], at: Date.now()});
  }
  { const ses = await J(env, spsK(s.id), null); // Speaking kuni suhbati davom etmoqda
    if (ses && ses.st !== "done" && ses.gid === gid && (!th || th === ses.th)) { const md = msg.voice || msg.audio || (msg.document && /^audio\//.test(msg.document.mime_type || "") && msg.document) || msg.video_note;
      if (md) { if (msg.video_note) msg = {...msg, document: {...msg.video_note, mime_type: "video/mp4"}}; return spkTurn(env, g, s, ses, msg); }
      if (msg.text) return toTopic(env, gid, ses.th, `🎤 ${H(first(s.name))}, suhbatda <b>ovozli xabar</b> bilan javob bering 🙂`); } }
  const hp = await hpFor(env, g, s.id);
  const shadowAudio = (msg.voice || msg.audio || (msg.document && /^audio\//.test(msg.document.mime_type || ""))) && hp && hp.st !== "done" && hp.items.some(i => i.type === "shadowing");
  if (th === s.thread && !shadowAudio) await tcAdd(env, g, s, msg); // kuzatib boradi (javob yozmaydi)
  if (!hp || hp.st === "done" || !hp.items.length) return;
  const media = msg.voice || msg.audio || (msg.document && /^audio\//.test(msg.document.mime_type || "") && msg.document);
  if (media && hp.items.some(i => i.type === "shadowing")) {
    const fo = msg.forward_origin; const fwdUid = fo && fo.type === "user" && fo.sender_user ? fo.sender_user.id : msg.forward_from ? msg.forward_from.id : null;
    const staffSet = await staffIds(env, g); hp.refs = await hpRefs(env, gid, hp);
    const isRef = (hp.refs || []).some(r => (r.fu && r.fu === media.file_unique_id) || (msg.audio && !msg.voice && ((r.dur && media.duration && Math.abs(r.dur - media.duration) <= 1) || (r.name && nn(media.title || media.file_name || "").includes(nn(r.name)) && nn(r.name).length > 3))))
      || (fwdUid && staffSet.map(String).includes(String(fwdUid)));
    if (isRef) return trace(env, gid, {th, s: s.name, why: "o'quvchi asl audioni o'z topic'iga tashladi — tekshirilmadi"});
    return shadowJob(env, g, hp, s, msg);
  }
  const kindOf = msg.voice || msg.audio ? "voice" : (msg.photo || (msg.document && /^image\//.test(msg.document.mime_type || ""))) ? "photo" : msg.video || msg.video_note ? "video" : (msg.text && msg.text.length >= 40) ? "text" : null;
  if (!kindOf) return;
  const it = hp.items.find(i => i.type === kindOf) || (kindOf === "photo" ? hp.items.find(i => i.type === "text") : kindOf === "text" ? hp.items.find(i => i.type === "photo") : null);
  if (!it) return;
  if ((kindOf === "photo" || kindOf === "text") && hp.items.some(i => i.unit) && !msg.__nb) { const ph = msg.photo ? msg.photo[msg.photo.length - 1] : msg.document; // «20 ta gap» — tekshirib, gaplar soni bo'yicha hisoblanadi
    const nr = await nbCheck(env, g, s, {th, mid: msg.message_id, fids: ph && kindOf === "photo" ? [ph.file_id] : [], fus: ph && kindOf === "photo" ? [ph.file_unique_id] : [], text: kindOf === "text" ? msg.text : "", cap: msg.caption || "", mg: msg.media_group_id}).catch(e => (console.log("nb", e.message), null)); if (nr) return; }
  const k = hsubKey(hp, s.id); const sub = await J(env, k, {it: {}}); const x = sub.it[it.id] = sub.it[it.id] || {n: 0};
  if (msg.media_group_id && x.mg === msg.media_group_id) return; // bitta albom — bitta topshirish
  x.mg = msg.media_group_id || null; x.n++; x.at = Date.now(); if (x.n >= it.count && !x.doneAt) x.doneAt = x.at; await PUT(env, k, sub, {expirationTtl: 30 * 86400});
  await react(env, gid, msg.message_id, "👍");
}
async function onMember(env, up){
  const chat = up.chat; if (!["group", "supergroup"].includes(chat.type)) return;
  const st = up.new_chat_member && up.new_chat_member.status; const gid = String(chat.id);
  const r = await roleOf(env, up.from.id);
  if (!r && ["member", "administrator"].includes(st)) { await say(env, gid, "📡 Bu bot faqat AOK English o'qituvchilari uchun."); return tg(env, "leaveChat", {chat_id: gid}); }
  const gs = await getGroups(env); let g = gs.find(x => x.id === gid);
  if (st === "administrator") {
    if (!g) { g = {id: gid, title: chat.title || "Guruh", at: Date.now(), active: true, by: r.uid}; gs.push(g); await PUT(env, "groups", gs);
      if (!r.admin) { const ts = await getTeachers(env); const t = ts.find(x => x.id === r.t.id); t.groups = [...new Set([...(t.groups || []), gid])]; await PUT(env, "teachers", ts);
        await pm(env, env.OWNER_ID, `📚 <b>${H(r.name)}</b> yangi guruh uladi: <b>${H(g.title)}</b>`); }
      if (!chat.is_forum) await pm(env, r.uid, `⚠️ <b>${H(g.title)}</b> guruhida Topics yoqilmagan. Guruh sozlamalarida <b>Topics</b>ni yoqing.`);
      return pm(env, r.uid, `📡 Yangi guruh ulandi: <b>${H(g.title)}</b>\n\nBu guruh yangi ochilganmi yoki eskimi?`,
        kb([[{text:"🆕 Yangi guruh", callback_data:"typ:new:" + gid}, {text:"📂 Eski guruh", callback_data:"typ:old:" + gid}]])); }
    g.active = true; await PUT(env, "groups", gs); return pm(env, r.uid, `✅ ${H(g.title)} qayta faol.`);
  }
  if (st === "member") return pm(env, r ? r.uid : env.OWNER_ID, `⚠️ <b>${H(chat.title)}</b>: botni <b>admin</b> qiling (Guruh → Administrators → Add admin), shunda guruh ulanadi.`);
  if (["left", "kicked"].includes(st) && g) { g.active = false; await PUT(env, "groups", gs); return pm(env, env.OWNER_ID, `ℹ️ Bot <b>${H(g.title)}</b> guruhidan chiqarildi.`); }
}
async function onUpdate(env, u){
  if (u.my_chat_member) return onMember(env, u.my_chat_member);
  if (u.callback_query) return onCallback(env, u.callback_query);
  const msg = u.message || u.edited_message; if (!msg) return;
  if (typeof msg.text === "string") msg.text = uzOld(msg.text); if (typeof msg.caption === "string") msg.caption = uzOld(msg.caption); // yangi alifboda yozilgan buyruq/javoblar ham tushunilsin
  if (msg.chat.type === "private") return onPrivate(env, msg);
  if (u.edited_message && (msg.voice || msg.audio || msg.photo || msg.video)) return; // tahrir — qayta hisoblanmaydi
  return onGroupMessage(env, msg);
}

/* ---------------- Homework yakuni ---------------- */
async function hpPct(env, g, hp, s){ const items = hp.items.filter(i => SUBMIT(i.type)); if (!items.length) return null; const pr = await hpProgress(env, g, hp, s);
  const val = it => it.type === "bk" ? (pr[it.id].fp || 0) / 100 : (pr[it.id].ok ? 1 : Math.min(1, pr[it.id].n / (pr[it.id].need || 1)));
  return {p: Math.round(items.reduce((a, it) => a + val(it), 0) / items.length * 100), late: items.some(it => pr[it.id].late), done: items.filter(it => pr[it.id].ok).length, total: items.length}; }
async function hpOwn(env, g, hp){ // umumiy vazifa yakunida: shaxsiy vazifadagi o'quvchilar ham o'z vazifasi bo'yicha (guruh bilan birga)
  if (hp.sid) return []; const out = [];
  for (const s of (await getStudents(env)).filter(x => x.gid === g.id)) { const x = await hpFor(env, g, s.id, hp); if (x && x.sid && x.id !== hp.id) out.push({s, hp: x}); } return out; }
async function hpFinalize(env, g, hp){
  if (hp.st === "done") return;
  const studs = await hpStuds(env, g, hp); const items = hp.items.filter(i => SUBMIT(i.type));
  if (items.length) {
    const L0 = []; for (const s of studs) { const pr = await hpProgress(env, g, hp, s); const val = it => it.type === "bk" ? (pr[it.id].fp || 0) / 100 : (pr[it.id].ok ? 1 : Math.min(1, pr[it.id].n / (pr[it.id].need || 1)));
      L0.push({name: s.name + (hp.sid ? " 👤" : ""), p: Math.round(items.reduce((a, it) => a + val(it), 0) / items.length * 100), late: items.some(it => pr[it.id].late)}); }
    const hasBk = items.some(it => it.type === "bk");
    for (const o of await hpOwn(env, g, hp)) { if (o.hp.st !== "done" && Date.now() < hpEnd(g, o.hp)) continue; const x = await hpPct(env, g, o.hp, o.s); if (!x) continue; // muddati tugamagan — o'z vaqtida alohida chiqadi L0.push({name: o.s.name + " 👤", p: x.p, late: x.late}); // shaxsiy vazifasi bo'yicha — guruh bilan birga
      if (!o.hp.rep) { o.hp.rep = Date.now(); await PUT(env, hpsK(g.id, o.s.id), o.hp, {expirationTtl: 30 * 86400}); } }
    const repOwn = hp.sid && !hp.rep; // shaxsiy vazifa umumiy natijaga kirmagan bo'lsa — o'zi chiqadi
    if (g.res && (!hp.sid || repOwn)) await toTopic(env, g.id, g.res, `📊 <b>UYGA VAZIFA — ${ddmmyyyy(hp.at)}</b>\n` + pctLines(L0) + (L0.some(x => /👤$/.test(x.name)) || hp.sid ? `\n<i>👤 — shaxsiy vazifa bo'yicha</i>` : "") + (hasBk ? `\n<i>📚 Kitob mashqlari — 1-urinish natijasi (keyingi tuzatishlar hisobga olinmaydi)</i>` : "")); // sodda: % va rangli kvadrat
    for (const id of await staffIds(env, g)) { try { await pm(env, id, await hpSummary(env, g, {...hp, st: "done"}, true)); } catch (e) {} } // o'qituvchiga batafsil jadval
    for (const s of studs) { const pr = await hpProgress(env, g, hp, s); const p = await getProfile(env, s.id);
      p.hwc = [...(p.hwc || []).filter(e => e.id !== hp.id), {id: hp.id, at: hp.at, done: items.filter(it => pr[it.id].ok).length, total: items.length}].slice(-60); await PUT(env, "p:" + s.id, p); }
  }
  hp.st = "done"; const cur = await J(env, hpKeyOf(g.id, hp), null); if (!cur || cur.id === hp.id) await PUT(env, hpKeyOf(g.id, hp), hp, {expirationTtl: 30 * 86400}); // yangi post ustiga yozilmaydi
}

/* ---------------- CRON: har 5 daqiqada ---------------- */
async function cron(env){
  const now = Date.now(); const gs = (await getGroups(env)).filter(g => g.active !== false); if (!gs.length) return;
  const studs = await getStudents(env); const quiet = isQuiet(now);
  // 1) darsdagi baholardan keyin maqtov / tanbeh (10 daqiqa kutib)
  if (!quiet) for (const g of gs) for (const d of [dayKey(now), dayKey(now - 864e5)]) {
    const day = await J(env, `gr:${g.id}:${d}`, null); if (!day) continue;
    const sk = `gs:${g.id}:${d}`; const sent = await J(env, sk, {}); let ch = false;
    for (const [sid, rec] of Object.entries(day)) {
      if (!g.fbAuto) continue; // feedback endi tugma orqali (📝 Darsdan keyin feedback)
      if (rec.st || !rec.due || rec.due > now || sent[sid] === rec.v) continue;
      const s = studs.find(x => x.id === sid); sent[sid] = rec.v; ch = true; if (!s || !s.thread || g.quiet) continue;
      const items = Object.entries(rec.it || {}); const ls = items.filter(([, v]) => v.l != null).map(([, v]) => Math.min(v.l, 5));
      const facts = items.map(([k, v]) => `${ITEM_UZ[k] || k}: ${v.l != null ? LV_NAME(v.l) : "topshirildi"}${rec.prev && rec.prev[k] != null ? ` (avval ${LV_NAME(rec.prev[k])} edi — qayta ishlab yaxshiladi)` : ""}${v.n ? ` [izoh: ${v.n}]` : ""}`).join("; ");
      const a = avg(ls); const type = a === null ? "praise" : a >= 4 ? "praise" : a <= 2 ? "scold" : "encourage";
      await toTopic(env, g.id, s.thread, await radarText(env, type, s.name, facts, true, g));
    }
    if (ch) await PUT(env, sk, sent, {expirationTtl: 7 * 86400});
  }
  // 1b) Results natijalari: 15 daqiqada tasdiqlanmasa — avtomatik yuborish
  if (!quiet) for (const k of await J(env, "rpl", [])) { const rp = await J(env, k, null); if (!rp || !["pending", "sending"].includes(rp.st)) { await PUT(env, "rpl", (await J(env, "rpl", [])).filter(x => x !== k)); continue; }
    if (rp.st === "pending" && rp.due > now) continue; const g = gs.find(x => x.id === rp.gid); if (!g) continue; const was = rp.st;
    const x = await rpSend(env, g, rp); await pm(env, rp.by, `✅ <b>${H(rp.title)}</b> — ${was === "sending" ? "qolganlari ham yuborildi" : "avtomatik yuborildi"} (${x.n} ta o'quvchi).`); }
  // 1c) "Hammaga feedback" — vaqt yetmay qolganlari
  if (!quiet) { const q = await J(env, "fbq", []); if (q.length) { await PUT(env, "fbq", []);
    for (const j of q) { const g = gs.find(x => x.id === j.gid); if (!g) continue; const x = await dayFeedback(env, g, j.d);
      if (x.done.length && j.by) await pm(env, j.by, `✅ <b>${H(g.title)}</b> — qolgan feedbacklar ham yuborildi:\n${x.done.map(n => "• " + H(n)).join("\n")}`); } } }
  // 2) #Homework posti: tasdiq, eslatma, maqtov, kechikish, yakun
  const hpAct = {};
  for (const g of gs) {
    if (!quiet) { const of = await J(env, "hpf:" + g.id, null); if (of) { await env.KV.delete("hpf:" + g.id); try { await hpFinalize(env, g, of); } catch (e) { console.log("hpf", e.message); } } } // oldingi Homework posti yakuni
    const sids = await hpsIdx(env, g.id); const keep = [];
    for (const sid of [null, ...sids]) { // umumiy + har o'quvchining shaxsiy vazifasi
      const key = sid ? hpsK(g.id, sid) : "hp:" + g.id;
      if (sid && !quiet) { const of = await J(env, `hpfs:${g.id}:${sid}`, null); if (of) { await env.KV.delete(`hpfs:${g.id}:${sid}`); try { await hpFinalize(env, g, of); } catch (e) { console.log("hpfs", e.message); } } }
      const hp = await J(env, key, null); if (sid && hp) keep.push(sid); if (!hp || hp.st === "done") continue;
      if (hp.fixq) { try { const fx = [hp.fix, hp.fixq].filter(Boolean).join("\n"); hp.items = await hpParse(env, g, hp.text, hp.at, fx); hp.fix = fx; delete hp.fixq; hp.st = "draft"; hp.at2 = now; await PUT(env, key, hp); await hpConfirm(env, g, hp); } catch (e) { console.log("hpfix", e.message); } continue; }
      if (hp.retry && !hp.items.length) {
        if (now - hp.at < 60e3) continue; // hozirgina tashlangan — webhook o'zi o'qiyapti
        if (hp.retry > 6) continue;
        try { hp.items = await hpParse(env, g, hp.text, hp.at); hp.retry = 0; await PUT(env, key, hp); if (hp.items.length) await hpConfirm(env, g, hp); await hpBookAsk(env, g, hp).catch(() => {}); }
        catch (e) { const er = String(e.message || e).slice(0, 300); const first = hp.err !== er; hp.retry++; hp.err = er; await PUT(env, key, hp);
          if (first || hp.retry > 6) await pm(env, hp.by, `❌ Homework postini o'qib bo'lmadi (urinish ${hp.retry - 1}).${hp.sid ? ` 👤 ${H(hp.sname || "")}` : ""}\n<i>Sabab: ${H(er)}</i>`, kb([[{text: "🗑 Bekor qilish", callback_data: hpCb("hpdel", g, hp)}]])); }
        continue; }
      if (!hp.items.length) continue;
      if (hp.st === "draft" && now - (hp.at2 || hp.at) > 15 * 60e3) { hp.st = "active"; await PUT(env, key, hp); await pm(env, hp.by, `✅ <b>${H(g.title)}</b> — Homework avtomatik nazoratga olindi.${hp.sid ? ` 👤 Shaxsiy: ${H(hp.sname || "")}` : ""}`); }
      if (now >= hpEnd(g, hp) + HP_RES_AFTER) { if (!quiet) await hpFinalize(env, g, hp); continue; } // natija: dars boshlangandan 30 daqiqa keyin
      hpAct[sid ? g.id + ":" + sid : g.id] = hp;
    }
    if (keep.length !== sids.length) await hpsIdxSet(env, g.id, keep); // muddati o'tib o'chgan shaxsiy vazifalar ro'yxatdan chiqadi
  }
  // 3) eslatmalar va talaffuz: har o'quvchiga bitta xabar
  try { await digestAll(env, gs, studs, hpAct, now, quiet); } catch (e) { console.log("digest", e.message); }
  // 5) yakshanba 11:00 — haftalik hisobot
  const lt = L(now);
  if (lt.getUTCDay() === 0 && lt.getUTCHours() === 11) {
    const last = await env.KV.get("wk:last"); const today = dayKey(now);
    if (last !== today) { await env.KV.put("wk:last", today); for (const g of gs) if (g.res) await weeklyReport(env, g); }
  }
  if (lt.getUTCDay() === 0 && lt.getUTCHours() === 12) { // yakshanba 12:00 — o'qituvchiga kuzatuv va takliflar (guruhga emas, shaxsiy)
    const k = "ins:last"; if ((await env.KV.get(k)) !== dayKey(now)) { await env.KV.put(k, dayKey(now)); for (const g of gs) if (g.active !== false) { try { await lvlWeek(env, g); } catch (e) { console.log("lvl", e.message); } try { await tInsights(env, g); } catch (e) { console.log("ins", e.message); } } }
  }
}


/* ---------------- Eslatmalar: har o'quvchiga BITTA xabar (Homework posti + saytdagi vazifa + talaffuz) ---------------- */
const pick = a => a[Math.floor(Math.random() * a.length)];
const DG = {
  r1: ["📡 {n}, vazifalar holati — muddatgacha {t} bor:", "📋 {n}, eslatib qo'yaman: muddatgacha {t} qoldi.", "🗓 {n}, bugungi vazifalaringiz — {t} vaqtingiz bor:", "☀️ {n}, vazifalarni rejalashtirib oling — {t} qoldi:"],
  r2: ["⏳ {n}, muddatga {t} qoldi!", "⚡️ {n}, {t} qoldi — ulgurib qoling!", "🔔 {n}, kutyapmiz: {t} qoldi.", "💪 {n}, oz qoldi — {t} ichida tugatib qo'ying!"],
  r3: ["🚨 {n}, oxirgi {t}!", "⏰ {n}, muddat tugashiga {t} qoldi!", "🔔 {n}, so'nggi eslatma — {t} qoldi!", "🏁 {n}, marraga {t} qoldi!"],
  late: ["⌛ {n}, muddat o'tdi.", "📭 {n}, vazifa muddatida kelmadi.", "⚠️ {n}, muddat tugadi."],
  lrem: ["📡 {n}, darsgacha {t} qoldi — muddati o'tgan vazifani hali topshirsa bo'ladi.", "⏳ {n}, dars boshlanishiga {t} qoldi — kech bo'lsa ham topshiring."],
  pron: ["🗣 {n}, talaffuz mashqini qilmadingiz.", "🎯 {n}, talaffuz mashqi qolib ketdi."]
};
function lessonAfter(g, t){ const days = g.days || []; if (!days.length) return null; const d0 = dayKey(t);
  for (let i = 0; i <= 8; i++) { const dk = addDays(d0, i); if (days.includes(wdOf(dk))) { const x = atLocal(dk, lessonStart(g)); if (x > t) return x; } } return null; }
function siteDue(g, hws, k){ const hw = hws[k]; if (hw.due) return hw.due; const o = hws[k === "writing" ? "speaking" : "writing"];
  if (o && o.due && Math.abs(o.at - hw.at) < 864e5) return o.due; return nextLesson(g, dayKey(hw.at)); }
async function digestTasks(env, g, s, hp, hws, now, pend){
  const T = []; const prof = await getProfile(env, s.id);
  if (hp) { const pr = await hpProgress(env, g, hp, s, prof);
    for (const it of hp.items.filter(i => SUBMIT(i.type) && i.due)) { const x = pr[it.id];
      const P = it.type === "shadowing" ? (pend || []).filter(t => t >= hp.at).sort((a, b) => a - b) : []; // kunduzi qabul qilingan, kechasi tekshiriladigan audiolar
      if (P.length && !x.ok) { const need = it.count - x.n; x.n = Math.min(it.count, x.n + P.length); x.ok = x.n >= it.count; if (x.ok) { const dAt = P[Math.min(need, P.length) - 1]; x.late = !!(it.due && dAt > it.due); } x.info = "⏳ kechasi tekshiriladi"; }
      T.push({key: "h" + hp.id + ":" + it.id, icon: HP_ICON[it.type], title: it.title, due: it.due, ok: x.ok, late: x.late, n: x.n, p: x.p, need: x.need, info: x.info, created: hp.at, ls: hpLessonStart(g, hp)}); } }
  const own = !hp && (await hpsIdx(env, g.id)).includes(s.id); // shaxsiy vazifali o'quvchi — guruhning sayt vazifasi unga tegishli emas
  for (const k of KINDS) { const hw = hws[k]; if (!hw || now - hw.at > 8 * 864e5) continue;
    if (own || (hp && (hp.sid || hp.st !== "done" || hp.items.some(i => i.type === "site_" + k)))) continue; // faol Homework bor — faqat undagilar so'raladi (sayt vazifasi postda bo'lsa, o'sha hisoblaydi)
    const due = siteDue(g, hws, k); if (now - due > 864e5) continue;
    const e = subOf(prof, k, hw, g);
    T.push({key: "w" + k + ":" + hwFrom(g, hw), icon: k === "writing" ? "✍️" : "🎤", title: (k === "writing" ? "Writing" : "Speaking") + (hw.title ? " — " + hw.title : ""), due, ok: !!e, late: !!(e && e.at > due), n: e ? 1 : 0, need: 1, info: e ? (e.q ? "⏳ kechasi tekshiriladi" : `${fmtN(e.tot)}/${e.max}`) : "", created: hw.at, ls: lessonAfter(g, due), site: k}); }
  return T;
}
function digestLine(x, now){
  const cnt = x.need > 1 ? ` — ${x.n}/${x.need}${x.unit ? (x.unit === "word" ? " so'z" : " gap") : ""}` : "";
  if (x.ok) return `${x.late ? "⏰" : "✅"} ${x.icon} ${H(x.title)}${cnt}${x.info ? ` (${H(x.info)})` : ""}`;
  return `${partOf(x) ? "🟡" : "❌"} ${x.icon} ${H(x.title)}${cnt}${partOf(x) && x.need <= 1 && x.p ? ` (${Math.round(x.p * 100)}%)` : ""}${x.info && partOf(x) ? ` <i>${H(x.info)}</i>` : ""} · ${x.due > now ? "⏳ <b>" + fmtLeft(Math.round((x.due - now) / 300e3) * 300e3 || 60e3) + "</b> (" + DAY_UZ[wdOf(dayKey(x.due))] + " " + hhmm(x.due) + ")" : "⌛ muddati o'tdi"}`;
}
// Eslatma xabari: o'zi yangilanadi (edit). Topic'da undan keyin yangi xabar bo'lsa — eskisi o'chiriladi va pastga qayta tashlanadi (≤ har 30 daqiqada)
const pctOf = T => Math.round(T.reduce((a, x) => a + (x.ok ? 1 : Math.min(1, x.p != null ? x.p : (x.n || 0) / (x.need || 1))), 0) / (T.length || 1) * 100);
const partOf = x => !x.ok && ((x.n || 0) > 0 || (x.p || 0) > 0); // qisman bajarilgan
const sqOf = p => p >= 100 ? "🟩" : p >= 50 ? "🟨" : p > 0 ? "🟧" : "🟥";
const pctLines = L0 => L0.slice().sort((a, b) => b.p - a.p).map(x => `${sqOf(x.p)} ${H(x.name)} — <b>${x.p}%</b>${x.late ? " ⏰" : ""}`).join("\n");
const kunTxt = (D, L0) => `📌 <b>KUN E'TIROZI — ${ddmmyyyy(D)} ${hhmm(D)}</b>\n` + pctLines(L0) + (L0.some(x => x.late) ? `\n<i>⏰ — kech topshirgan</i>` : "");
const hsh = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; };
function remStart(g, created){ const dk = dayKey(created); const end = atLocal(dk, lessonEnd(g)) + 3600e3; return (g.days || []).includes(wdOf(dk)) && created < end ? end : created; } // dars tugaganidan 1 soat keyin
// Har o'quvchida BITTA eslatma: joyida yangilanadi; topic'da undan keyin xabar bo'lsa — o'chib pastga qayta tushadi; umuman boshlamaganlarga har soatda yangidan (o'qilmagan bo'lib turadi)
async function remindSend(env, g, s, text, opt, now, hour){
  if (env.__kvfull) return "kvfull"; const k = `rmr:${g.id}:${s.thread}`; const o = await J(env, k, null); const day = hour >= 7 && hour < 23;
  const del = async ids => { const left = []; for (const m of ids) { const d = await tg(env, "deleteMessage", {chat_id: g.id, message_id: m}); if (!d.ok && !/not found|can't be deleted|MESSAGE_ID_INVALID/i.test(d.description || "")) left.push(m); await sleep(250); } return left; };
  let pend = o && o.del || []; if (pend.length) { const left = await del(pend); if (left.length !== pend.length) { await PUT(env, k, {...o, del: left}, {expirationTtl: 3 * 86400}); o.del = left; } pend = left; }
  if (o && o.pend && !o.mid2 && now - o.pend < 4 * 60e3) return "busy"; // boshqa jarayon hozir shu eslatmani tashlayapti
  const hourly = opt.zero && o && o.mid && now - (o.at || 0) >= 60 * 60e3 && day;
  if (o && o.mid && !o.moved && !hourly) { const e = await tg(env, "editMessageText", {chat_id: g.id, message_id: o.mid, text, parse_mode: "HTML", disable_web_page_preview: true});
    if (e.ok || /not modified/i.test(e.description || "")) return "edit";
    if (!/not found|can't be edited|MESSAGE_ID_INVALID/i.test(e.description || "")) return "wait"; } // vaqtinchalik xato (limit) — yangi xabar tashlamaymiz, keyingi safar tahrirlaymiz
  if (!day) return "wait"; // tunda yangi xabar tashlanmaydi (faqat tahrir)
  const olds = [...pend, ...(o && o.mid ? [o.mid] : [])];
  await PUT(env, k, {...(o || {}), pend: now, mid2: 0}, {expirationTtl: 3 * 86400}); if (env.__kvfull) return "kvfull";
  const left = await del(olds);
  const r = await toTopic(env, g.id, s.thread, text, {_rm: 1});
  if (r && r.ok) await PUT(env, k, {mid: r.result.message_id, mid2: 1, at: now, live: true, moved: false, done: !!opt.done, del: left}, {expirationTtl: 3 * 86400});
  return "post";
}
async function rmMark(env, gid, th, mid){ try { const k = `rmr:${gid}:${th}`; const o = await J(env, k, null); if (o && o.mid && !o.moved && mid > o.mid) await PUT(env, k, {...o, moved: true}, {expirationTtl: 3 * 86400}); } catch (e) {} }
async function digestAll(env, gs, studs, hpAct, now, quiet){
  if (quiet || env.__kvfull) return;
  const hour = L(now).getUTCHours();
  // talaffuz mashqi qilinmaganlar (pq:<at>) — o'quvchi bo'yicha
  const pqL = await env.KV.list({prefix: "pq:"}); const pq = {};
  for (const k of pqL.keys) { const at = +k.name.slice(3); if (now - at < 30 * 60e3) continue; const q = await J(env, k.name, null); if (!q) { await env.KV.delete(k.name); continue; }
    (pq[q.sid] = pq[q.sid] || []).push({k: k.name, at, words: q.words || []}); }
  const usedPq = new Set();
  for (const g of gs) {
    const hpG = hpAct[g.id] || null; const hws = await latestHw(env, g.id); const sids = await hpsIdx(env, g.id); const grpRaw = sids.length ? await J(env, "hp:" + g.id, null) : null;
    const hpOfS = async s => { if (!sids.includes(s.id)) return hpG; const x = await hpFor(env, g, s.id, grpRaw); return x && x.sid ? hpAct[g.id + ":" + s.id] || null : hpG; }; // shaxsiy vazifa bo'lsa — o'shani
    const hpAll = [hpG, ...sids.map(x => hpAct[g.id + ":" + x])].filter(Boolean); const hp = hpG;
    const sk = "rst:" + g.id; const st0 = await J(env, sk, null); const fresh = !st0; const st = st0 || {s: {}, posted: {}}; let ch = false; // fresh: birinchi ishga tushish — eski tizim yuborganlarini jim belgilab qo'yamiz
    const kun = [], lateK = [];
    const icOf = h => h ? h.items.filter(i => i.type === "in_class") : []; // darsda so'raladigan (yodlash) vazifalar
    const shH = hpAll.filter(h => h.items.some(i => i.type === "shadowing"));
    const pendSh = {}; if (shH.length) for (const j of await shjList(env, "shj:" + g.id + ":")) // shq'dan tushib qolgan audiolar ham hisobga olinsin (metadata'dan — har daqiqa o'qimasdan)
      if (j.st !== "done" && j.d && j.d * 1000 >= Math.min(...shH.map(h => h.at)) - 6 * 3600e3) (pendSh[j.s] = pendSh[j.s] || []).push(j.d * 1000);
    { const dk0 = dayKey(now); if ((g.days || []).includes(wdOf(dk0)) && now >= atLocal(dk0, lessonStart(g)) - 10 * 60e3 && now <= atLocal(dk0, lessonEnd(g))) continue; } // dars paytida eslatma yo'q
    st.kun = st.kun || {}; const rows = []; // KUN E'TIROZI uchun: har o'quvchining bajarilganlik %
    for (const s of studs.filter(x => x.gid === g.id)) {
      const hpS = await hpOfS(s); const ic = icOf(hpS);
      const T = await digestTasks(env, g, s, hpS, hws, now, pendSh[s.id]);
      if (!T.length) continue;
      rows.push({s, T});
      const start = Math.min(...T.map(x => remStart(g, x.created))), endAt = Math.max(...T.map(x => x.ls || x.due + 6 * 3600e3));
      if (now < start || now > endAt) continue; // eslatma: dars tugaganidan 1 soat keyin → keyingi dars boshlanguncha
      const pend = T.filter(x => !x.ok), zero = T.every(x => !x.ok && !x.n), nm = "<b>" + H(first(s.name)) + "</b>";
      let t;
      if (!pend.length) t = (T.some(x => x.late) ? `🏁 ${nm}, kech bo'lsa ham uy vazifasini yakunladingiz! 👍` : `🏁 ${nm}, siz uy vazifasini yakunladingiz! 👏`) + "\n\n" + T.map(x => digestLine(x, now)).join("\n")
        + (ic.length ? `\n\n📚 Endi yodlaydigan vazifalaringizga e'tiborli bo'ling — darsda so'raladi:\n${ic.map(i => "• " + H(i.title)).join("\n")}` : `\n\n📚 Yodlaydigan vazifalaringizga ham e'tiborli bo'ling!`);
      else t = `📋 ${nm}, uyga vazifalaringiz — ${pctOf(T)}% bajarildi\n\n` + T.map(x => digestLine(x, now)).join("\n") + `\n\n<i>✅ o'z vaqtida · ⏰ kech · ⏳ qolgan vaqt — xabar o'zi yangilanadi (${hhmm(now)})</i>`;
      if (fresh) { ch = true; continue; }
      if (s.thread && !g.quiet) { await remindSend(env, g, s, t, {zero, done: !pend.length}, now, hour); await sleep(400); }
    }
    // KUN E'TIROZI: muddat o'tishi bilan (3 soat ichida) BITTA ro'yxat; keyin kech topshirganlar bo'lsa — o'sha xabar joyida yangilanadi (o'quvchi topic'i bilan parallel)
    st.lv = st.lv || {};
    const kunL = D => rows.filter(r => r.T.some(x => x.due <= D)).map(r => { const due = r.T.filter(x => x.due <= D); return {name: r.s.name, p: pctOf(due), late: due.some(x => x.ok && x.late)}; });
    const dues = [...new Set(rows.flatMap(r => r.T.map(x => x.due)))].filter(d => d <= now && now - d < 864e5 && !st.kun[d]);
    if (dues.length && rows.length) { const D = Math.max(...dues); dues.forEach(d => st.kun[d] = now); ch = true;
      if (g.kun && !fresh && !env.__kvfull && now - D < 3 * 3600e3) { const t = kunTxt(D, kunL(D)); const r = await toTopic(env, g.id, g.kun, t);
        if (r && r.ok) st.lv["k" + D] = {mid: r.result.message_id, h: hsh(t), d: D, th: g.kun}; } } // muddatidan 3 soat o'tib ketgan bo'lsa — kechikib tashlanmaydi
    for (const [lk, v] of Object.entries(st.lv)) { if (now - v.d > 2 * 864e5) { delete st.lv[lk]; ch = true; continue; }
      if (lk[0] !== "k" || now - v.d > 864e5) continue; const t = kunTxt(v.d, kunL(v.d)); if (hsh(t) === v.h) continue;
      const e = await tg(env, "editMessageText", {chat_id: g.id, message_id: v.mid, text: t, parse_mode: "HTML"}); if (e.ok || /not modified/i.test(e.description || "")) { v.h = hsh(t); ch = true; } }
    // natijalar jadvali (saytdagi vazifa muddati o'tganda, Homework posti yo'q guruhlarda)
    if (!hp) for (const k of KINDS) { const hw = hws[k]; if (!hw || now - hw.at > 8 * 864e5) continue; const due = siteDue(g, hws, k), pk = k + ":" + hwFrom(g, hw);
      if (now >= due && now - due < 864e5 && !st.posted[pk]) { ch = true;
        for (const k2 of KINDS) if (hws[k2] && now >= siteDue(g, hws, k2)) st.posted[k2 + ":" + hwFrom(g, hws[k2])] = now; // bitta jadval — ikkala tur uchun
        if (g.res && !fresh && rows.length) await toTopic(env, g.id, g.res, `📊 <b>UYGA VAZIFA — ${ddmmyyyy(due)}</b>\n` + pctLines(rows.map(r => ({name: r.s.name, p: pctOf(r.T)})))); break; } }
    for (const [k, v] of Object.entries(st.kun)) if (v < now - 14 * 864e5) delete st.kun[k];
    // eski yozuvlarni tozalash (14 kun)
    const old = now - 14 * 864e5;
    for (const S of Object.values(st.s)) for (const m of ["rs", "late", "lr", "ok", "all"]) for (const [k, v] of Object.entries(S[m] || {})) if ((m === "rs" ? +k : v) < old) { delete S[m][k]; ch = true; }
    for (const [k, v] of Object.entries(st.posted)) if (v < old) { delete st.posted[k]; ch = true; }
    if (ch) await PUT(env, sk, st, {expirationTtl: 30 * 864e2});
  }
  for (const k of usedPq) await env.KV.delete(k);
  // guruhida eslatma bo'lmagan talaffuz yozuvlari — 6 soatdan keyin alohida (bitta) xabar
  for (const [sid, P] of Object.entries(pq)) { const rest = P.filter(p => !usedPq.has(p.k)); if (!rest.length || !rest.some(p => now - p.at > 6 * 3600e3)) continue;
    const s = studs.find(x => x.id === sid); const g = s && gs.find(x => x.id === s.gid); rest.forEach(p => env.KV.delete(p.k));
    if (!s || !s.thread || !g || g.quiet) continue; const w = [...new Set(rest.flatMap(p => p.words))].slice(0, 10);
    await toTopic(env, g.id, s.thread, pick(DG.pron).replace("{n}", "<b>" + H(first(s.name)) + "</b>") + `\nFeedbackdagi so'zlar: ${w.map(x => "<b>" + H(x) + "</b>").join(", ")}\n<i>🔊 To'g'ri → 🎤 Ayting tugmalari bilan mashq qilib, «📤 Talaffuz natijasini yuborish» ni bosing.</i>`);
    await addLog(env, sid, [{t: "pron_missed", n: w.length}]); }
}


/* ---------------- Takroriy topshirishdan himoya (bir xil ish ikki marta tekshirilmaydi) ---------------- */
async function idemStart(env, kind, stu, chunks){
  if (!stu) return {};
  let src = kind + "|" + stu.id; for (const c of chunks) { const x = String(c || ""); src += "|" + x.length + ":" + x.slice(0, 4000) + x.slice(-4000); }
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(src)); const k = "idm:" + [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
  const v = await J(env, k, null);
  if (v && v.key) { const raw = await env.KV.get(v.key); if (raw) { const r = JSON.parse(raw); r.saved = true; r.can_send = !!stu.thread; r.dup = true; return {k, hit: r}; } }
  return {k}; // (yozuvlarni tejash: "ishlayapti" belgisi yozilmaydi — faqat tayyor natija)
}
const idemDone = (env, idem, key) => idem.k ? PUT(env, idem.k, {key, t: Date.now()}, {expirationTtl: 6 * 3600}) : null;


async function nightFailNote(env, job){ // o'qituvchiga tushunarli xabar + (writing bo'lsa) o'quvchi yuborgan rasm
  const s = (await getStudents(env)).find(x => x.id === job.sid); const g = s && (await getGroups(env)).find(x => x.id === s.gid);
  await pm(env, env.OWNER_ID, `⚠️ <b>Kechki tekshiruv o'tmadi</b>\n👤 ${H(s ? s.name : job.sid)}${g ? ` (${H(g.title)})` : ""}\n${job.kind === "writing" ? "✍️ Writing" : "🎤 Speaking"} · topshirgan vaqti: ${ddmm(job.at)} ${hhmm(job.at)}\n❗ ${H(job.err || "")}\n\n<i>O'quvchiga bot hech narsa yozmadi — kerak bo'lsa o'zingiz ayting.</i>`);
  for (const im of ((job.b && job.b.images) || []).slice(0, 3)) { const raw = String(im.data || im || ""); const m = raw.match(/^data:([^;]+);base64,(.*)$/); const b64 = m ? m[2] : raw; if (!b64) continue;
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const fd = new FormData(); fd.append("chat_id", String(env.OWNER_ID)); fd.append("photo", new Blob([bin], {type: (m && m[1]) || im.mime || "image/jpeg"}), "page.jpg");
    await tgForm(env, "sendPhoto", fd); } }
/* ---------------- Kechki tekshiruv navbati (sayt: Uyga vazifa + Baza; Telegram: shadowing) ---------------- */
let NIGHT_KEY0 = null; const NIGHT_KEY_ = () => NIGHT_KEY0 || (NIGHT_KEY0 = crypto.randomUUID()); // shu jarayon ichidagi kechki so'rovlar uchun (global scope'da yaratib bo'lmaydi)
const QMSG = k => `✅ Javoblaringiz qabul qilindi! ${k === "speaking" ? "Speaking" : "Writing"} kechasi (00:00–05:00) tekshiriladi — natija va feedback Telegram topic'ingizga tushadi. Hech narsani qayta yuborish shart emas.`;
async function fpKey(kind, stu, chunks){ let src = kind + "|" + stu.id; for (const c of chunks) { const x = String(c || ""); src += "|" + x.length + ":" + x.slice(0, 4000) + x.slice(-4000); }
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(src)); return "gjf:" + [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join(""); }
const nightOK = now => { const h = L(now).getUTCHours(); return h < 8; }; // 00:00–05:00 asosiy oyna; qolganlari 08:00 gacha tugatiladi
async function nightPosted(env, id){ const job = await J(env, "gj:" + id, null); if (job) { job.st = "posted"; job.pt = Date.now(); await PUT(env, "gj:" + id, job, {expirationTtl: 5 * 86400}); }
  await PUT(env, "rnd", (await J(env, "rnd", [])).filter(x => x !== id)); }
function capOf(r){ // zaxira matn (render bo'lmasa): har Task/Part bitta qatorda
  const L0 = [`${r.kind === "speaking" ? "🎤 Speaking" : "✍️ Writing"} · ${r.mode === "hw" ? "Uyga vazifa" : "Baza"}${r.title ? " — " + H(r.title) : ""}`, `👤 ${H(r.student_name || "")}`];
  const tt = r.total ?? r.overall, mx = r.max || 5; L0.push(`📊 Jami: <b>${fmtN(tt)}</b> / ${mx}${r.s75 != null ? ` · <b>${r.s75}</b> / 75 (${r.level || ""})` : ""}`);
  if (r.kind === "speaking") (r.parts || []).forEach(p => L0.push(`• Part ${p.part} — <b>${fmtN(p.overall)}</b> / ${p.max || 5}`));
  else (r.tasks || []).forEach(t => L0.push(`• Task ${t.task} — ${t.missing ? "❌ yozilmagan (0)" : `<b>${fmtN(t.overall)}</b> / ${t.max || 5}`}`));
  if (r.late) L0.push("⏰ Muddatdan kech topshirildi"); L0.push("<i>To'liq feedback — saytda «Natijalarim» bo'limida.</i>"); return L0.join("\n"); }
async function nightFallback(env){ // 08:00 gacha render bo'lmagan natijalar — matn ko'rinishida
  if (L(Date.now()).getUTCHours() < 12 || env.__kvfull) return; const q = await J(env, "rnd", []); if (!q.length) return; const nowF = Date.now(); // render (GitHub jadvali) ulgurishi uchun 12:00 gacha kutamiz
  const studs = await getStudents(env); const gs = await getGroups(env);
  for (const id of q.slice(0, 15)) { const job = await J(env, "gj:" + id, null); if (!job) { await nightPosted(env, id); continue; }
    if (job.st !== "graded") { if (job.st === "posted") await nightPosted(env, id); continue; }
    if (nowF - (job.gt || 0) < 3 * 3600e3) continue; // render hali ulgurishi mumkin — qoldiramiz
    const r = JSON.parse(await env.KV.get(job.rkey) || "null"); const s0 = studs.find(x => x.id === job.sid); const g = s0 && gs.find(x => x.id === s0.gid);
    if (r && s0 && s0.thread && g) await say(env, g.id, capOf(r), {message_thread_id: s0.thread, ...(job.vmid ? {reply_to_message_id: job.vmid, allow_sending_without_reply: true} : {})});
    await nightPosted(env, id); } }
async function ghWarn(env, why){ const k = "ghwarn:" + dayKey(); if (await env.KV.get(k)) return; await PUT(env, k, "1", {expirationTtl: 2 * 86400});
  await pm(env, env.OWNER_ID, `🖼 <b>Feedback rasmlari kechikmoqda</b>\nTekshirilgan Writing/Speaking natijalarini rasmga aylantiradigan GitHub jarayonini bot ishga tushira olmayapti: <b>${H(why)}</b>.\nShu sabab rasmlar GitHub jadvali bilan (kech) chiqadi yoki o'rniga qisqa matn tushadi.\n\n🔧 Tuzatish: GitHub'da yangi token oling va uni Cloudflare'da <code>GH_PAT</code> nomli secret qilib qo'ying (yo'riqnoma chatda).`); }
async function ghDispatch(env){ // render workflow'ini darhol chaqirish (jadvalga bog'liq qolmaslik uchun)
  if (!env.GH_PAT) { await PUT(env, "ghst", {t: Date.now(), ok: false, why: "GH_PAT secret qo'yilmagan"}, {expirationTtl: 7 * 86400}); return ghWarn(env, "GH_PAT secret qo'yilmagan"); } const now = Date.now(); if (now - (await J(env, "ghdisp", 0)) < 4 * 60e3) return; // 4 daqiqada bir marta
  await PUT(env, "ghdisp", now, {expirationTtl: 3600});
  try { const r = await fetch(`https://api.github.com/repos/${env.GH_REPO || "AOK-ai97/aok-english"}/dispatches`, {method: "POST", headers: {Authorization: "Bearer " + env.GH_PAT, Accept: "application/vnd.github+json", "User-Agent": "aok-radar", "content-type": "application/json"}, body: JSON.stringify({event_type: "night-render"})}); await PUT(env, "ghst", {t: Date.now(), ok: r.ok, why: r.ok ? "" : "GitHub javobi " + r.status}, {expirationTtl: 7 * 86400}); if (!r.ok) await ghWarn(env, `GitHub ${r.status} — token eskirgan yoki huquqi yetmaydi`); if (!r.ok) console.log("ghd", r.status, (await r.text()).slice(0, 120)); } catch (e) { console.log("ghd", e.message); }
}
async function nightRun(env, W){ // har daqiqa (kechasi): navbatdagi ishlarni bittadan tekshiradi
  const now = Date.now(); const NN = env.NIGHT_NOW === "1"; // faqat SINOV worker: tungi tekshiruv kunduzi ham (asosiyda bu var YO'Q)
  if ((!NN && !nightOK(now)) || env.__kvfull) return;
  if ((await J(env, "rnd", [])).length && now - (await J(env, "ghdisp", 0)) > 10 * 60e3) await ghDispatch(env); // navbatda rasm kutayotgan natija bor — render'ni chaqirish (GitHub jadvali kechiksa ham)
  const lk = await J(env, "gjrun", null); if (lk && now - lk.t < 55e3) return;
  const q = await J(env, "gjl", []); if (!q.length) return;
  const mid0 = atLocal(dayKey(now), 0); let any = false; // tekshiradigan ish bormi? (yo'q bo'lsa — hech narsa yozmaymiz; avval har daqiqa 2 ta bekor yozuv bo'lardi)
  for (const id of q) { const jb = await J(env, "gj:" + id, null); if (!jb || jb.st !== "q") { any = true; break; } if ((jb.next || 0) > now) continue; if (!NN && L(now).getUTCHours() >= 5 && jb.at >= mid0) continue; any = true; break; }
  if (!any) return; await PUT(env, "gjrun", {t: now}, {expirationTtl: 300}); const t0 = Date.now(); const drop = []; let newGraded = false;
  for (const id of q) { if (Date.now() - t0 > 50e3) break;
    const job = await J(env, "gj:" + id, null); if (!job) { drop.push(id); continue; }
    if (job.st !== "q" || (job.next || 0) > Date.now()) { if (job.st !== "q") drop.push(id); continue; }
    if (!NN && L(now).getUTCHours() >= 5 && job.at >= mid0) continue; // 05:00 dan keyin topshirilganlar — keyingi kechada
    job.st = "run"; await PUT(env, "gj:" + id, job, {expirationTtl: 10 * 86400}); if (env.__kvfull) return;
    let d = null, err = "";
    try { const rs = await W.fetch(new Request("https://night/" + job.kind, {method: "POST", headers: {"content-type": "application/json", "x-night": NIGHT_KEY_()}, body: JSON.stringify(job.b)}), env, {waitUntil: () => {}}); d = await rs.json(); if (!rs.ok || d.error) err = d.error || ("HTTP " + rs.status); }
    catch (e) { err = String(e.message || e); }
    if (d && d.key && !err) { job.st = "graded"; job.rkey = d.key; job.gt = Date.now(); delete job.b; await PUT(env, "gj:" + id, job, {expirationTtl: 10 * 86400}); drop.push(id);
      const rq = await J(env, "rnd", []); rq.push(id); await PUT(env, "rnd", rq.slice(-300)); newGraded = true; }
    else { job.n = (job.n || 0) + 1; job.err = err.slice(0, 200);
      if (job.n >= 6 || /422|topilmadi|Rasm yuklang|Audio yo'q/i.test(err)) { job.st = "fail"; drop.push(id); await nightFailNote(env, job).catch(e => console.log("nfn", e.message)); }
      else { job.st = "q"; job.next = Date.now() + 5 * 60e3; }
      await PUT(env, "gj:" + id, job, {expirationTtl: 10 * 86400}); }
  }
  if (drop.length) await PUT(env, "gjl", (await J(env, "gjl", [])).filter(x => !drop.includes(x)));
  if (newGraded) await ghDispatch(env); // tekshirilgan ish bor — render darhol ishga tushsin
  // qulf 55 s da o'zi tugaydi (sikl 50 s dan oshmaydi) — bo'shatish uchun alohida yozuv shart emas
}

/* ---------------- Faoliyat jurnali (o'qituvchi uchun) ---------------- */
async function addLog(env, sid, evs){
  if (!sid || !evs || !evs.length) return; const k = `log:${sid}:${dayKey()}`;
  const L0 = await J(env, k, []); const L1 = [...L0, ...evs.map(e => ({...e, at: +e.at || Date.now()}))].slice(-400);
  await PUT(env, k, L1, {expirationTtl: 120 * 86400});
}
const cleanEv = e => { const o = {t: clean(e.t, 24), at: +e.at || Date.now()};
  for (const [k, v] of Object.entries(e || {})) if (!["t", "at"].includes(k) && Object.keys(o).length < 10) o[k] = typeof v === "number" ? v : clean(String(v), 160);
  return o; };
async function pronMissed(env, now, quiet){
  if (quiet) return; const l = await env.KV.list({prefix: "pq:"});
  for (const k of l.keys) {
    const at = +k.name.slice(3); if (now - at < 30 * 60e3) continue;
    const q = await J(env, k.name, null); await env.KV.delete(k.name); if (!q) continue;
    const stu = (await getStudents(env)).find(s => s.id === q.sid); const g = (await getGroups(env)).find(x => x.id === q.gid);
    if (!stu || !stu.thread || !g || g.quiet) continue;
    await toTopic(env, g.id, stu.thread, `🗣 <b>${H(first(stu.name))}, talaffuz mashqini qilmadingiz.</b>\nFeedbackdagi so'zlar: ${(q.words || []).slice(0, 10).map(w => "<b>" + H(w) + "</b>").join(", ")}\nKeyingi safar 🔊 To'g'ri → 🎤 Ayting tugmalari bilan mashq qilib, «📤 Talaffuz natijasini jo'natish»ni bosing 💪`);
    await addLog(env, q.sid, [{t: "pron_missed", n: (q.words || []).length}]);
  }
}

/* ---------------- Profil (natijalar tarixi) ---------------- */
function critAvg(list){ const m = {}; for (const t of list) for (const c of (t.criteria || [])) (m[c.name] = m[c.name] || []).push((+c.score || 0) * 5 / (t.max || 5)); // har xil shkala — 5 ga keltiriladi
  const o = {}; for (const k in m) o[k] = r1(avg(m[k])); return o; }
function ruleCounts(prof){ const c = {}; for (const e of (prof.h || [])) for (const r of (e.rules || [])) c[r] = (c[r] || 0) + 1; return c; }
function markRepeats(errLists, counts){
  let n = 0; for (const errs of errLists) for (const e of (errs || [])) { const r = String(e.rule || "").toLowerCase().trim(); if (r && counts[r]) { e.repeat = counts[r] + 1; n++; } } return n;
}
async function saveProfile(env, stu, entry){
  const p = await getProfile(env, stu.id); p.name = stu.name; p.h = [...(p.h || []).filter(e => !(e.q && e.k === entry.k && e.at === entry.at)), entry].slice(-200); await PUT(env, "p:" + stu.id, p); return p; // kechasi tekshirilgan natija vaqtinchalik "qabul qilindi" yozuvining o'rniga
}
/* ---- 📶 Daraja o'lchagichi: har natija → CEFR darajasi (0=A0 … 5=C1, 6=C2). Har qism o'z rasmiy shkalasi bo'yicha. ---- */
const LV_MAP = {w: {"1.1": [0, 1, 2, 2.7, 3.3, 4], "1.2": [0, 2, 3, 3.7, 4.3, 5, 6], "2": [0, 2, 3, 3.7, 4.3, 5, 6]},
  s: {"1.1": [0, .7, 1.3, 1.7, 2.3, 2.8], "1.2": [0, 1.7, 2.3, 2.7, 3.3, 3.8], "2": [0, 2.7, 3.3, 3.7, 4.3, 4.8], "3": [0, 2.7, 3.3, 3.7, 4.3, 5, 5.8]}};
const lvUnit = (k, u, v) => { const m = (LV_MAP[k === "writing" ? "w" : "s"] || {})[u]; if (!m || v == null) return null; const x = Math.max(0, Math.min(m.length - 1, +v || 0)), i = Math.floor(x); return i >= m.length - 1 ? m[m.length - 1] : m[i] + (m[i + 1] - m[i]) * (x - i); };
const lv75 = x => x >= 65 ? 5 + (x - 65) / 10 : x >= 51 ? 4 + (x - 51) / 14 : x >= 38 ? 3 + (x - 38) / 13 : x / 38 * 3;
function lvOf(e){ // natija → daraja (eng yuqori ko'rsatilgan daraja — har qism o'z darajasini o'lchaydi)
  if (e.u && Object.keys(e.u).length) { const L = Object.entries(e.u).map(([u, v]) => lvUnit(e.k, u, v)).filter(x => x != null); if (L.length) return Math.max(...L); }
  if (e.s75 != null) return lv75(+e.s75);
  const t = String(e.tasks || e.parts || "").split(",").filter(Boolean); if (t.length === 1 && e.tot != null) return lvUnit(e.k, t[0], +e.tot);
  return null; }
const prevTags = prof => { const c = ruleCounts(prof); return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 30); };

/* =====================================================================
   ASOSIY
   ===================================================================== */
// KV yozish limiti tugasa ham tizim yiqilmasin: yozuv xatosi yutiladi, env.__kvfull belgilanadi (yuborishlar shunga qarab to'xtaydi)
let KVFULL_UNTIL = 0;
const WST = {c: {}, n: 0, t: Date.now()}; // qaysi kalit turi qancha yozayotgani (diagnostika): xotirada yig'ilib, har 60 yozuvda / 20 daqiqada bitta yozuv
const wstPre = k => String(k).split(":")[0];
async function wstFlush(f, t){ if (!WST.n) return; const c = WST.c; const n = WST.n; WST.c = {}; WST.n = 0; WST.t = Date.now();
  try { await f.apply(t, ["wst:" + new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 13) + ":" + Math.random().toString(36).slice(2, 7), JSON.stringify({n, c}), {expirationTtl: 4 * 86400}]); } catch (_) {} }
function safeEnv(env){ if (env.__safe) return env; const kv = env.KV; const e = Object.create(env);
  e.__safe = true; e.__kvfull = Date.now() < KVFULL_UNTIL;
  e.KV = new Proxy(kv, {get(t, p){ const f = t[p]; if (typeof f !== "function") return f;
    if (p === "put" || p === "delete") return async (...a) => { if (e.__kvfull) return; const pk = wstPre(a[0]) + (p === "delete" ? "~del" : ""); if (!WST.n) WST.t = Date.now(); WST.c[pk] = (WST.c[pk] || 0) + 1; WST.n++;
      if (WST.n >= 50 || (WST.n >= 10 && Date.now() - WST.t > 30 * 60e3)) await wstFlush(t.put, t); // avval 1 ta yozuvdan keyin ham saqlanib, yozuvlarni ikki baravar oshirardi
      try { return await f.apply(t, a); } catch (x) { if (/limit exceeded|429|Too Many/i.test(String(x && x.message))) { e.__kvfull = true; const d = new Date(); KVFULL_UNTIL = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); console.log("KV FULL"); return; } throw x; } };
    return f.bind(t); }});
  return e; }
const WORKER = {
  async scheduled(ev, env, ctx){ env = safeEnv(env); ctx.waitUntil((ev.cron === "* * * * *" ? Promise.all([shRegrade(env).catch(e => console.log("shrg", e.message)), tsSweep(env).catch(e => console.log("tss", e.message)), chSweep(env).catch(e => console.log("chs", e.message)), shadowQueue(env), spkSweep(env), impSweep(env), nightRun(env, WORKER).catch(e => console.log("night", e.message))]) : Promise.all([nightFallback(env).catch(e => console.log("nfb", e.message)), cron(env), aiCount(env, null, null, true).then(() => limRefresh(env))])).catch(e => console.log("cron", e.stack || e.message))); },
  async fetch(req, env, ctx){ env = safeEnv(env);
    const url = new URL(req.url); const path = url.pathname;
    if (path === "/diag") { // diagnostika (faqat GitHub Actions token bilan; natija shifrlanib chiqariladi)
      if (!env.RENDER_TOKEN || url.searchParams.get("rt") !== env.RENDER_TOKEN) return new Response("no", {status: 403});
      const out0 = {now: Date.now(), kvfullUntil: KVFULL_UNTIL}; const keys = String(url.searchParams.get("k") || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 40);
      try { await env.KV.put("diag:w", String(Date.now()), {expirationTtl: 600}); out0.write = env.__kvfull ? "KV FULL" : "ok"; } catch (e) { out0.write = String(e.message || e); }
      for (const k of keys) { if (k.startsWith("meta:")) { const rv = await env.KV.getWithMetadata(k.slice(5)); out0[k] = {meta: rv.metadata, len: (rv.value || "").length}; continue; }
        if (k.endsWith("*")) { const L0 = await env.KV.list({prefix: k.slice(0, -1), limit: 60}); out0[k] = {}; for (const x of L0.keys) out0[k][x.name] = String(await env.KV.get(x.name) || "").slice(0, 4000); } else out0[k] = String(await env.KV.get(k) || "").slice(0, 20000); }
      return new Response(JSON.stringify(out0), {headers: {"content-type": "application/json"}}); }
    if (path === "/tts/list") { // GitHub tts workflow: ovozlanadigan barcha speaking matnlari
      if (!env.RENDER_TOKEN || url.searchParams.get("rt") !== env.RENDER_TOKEN) return new Response("no", {status: 403});
      const seen = new Set(), out1 = []; for (const p of ["1.1", "1.2", "2", "3"]) for (const it of await getBank(env, "speaking", p)) for (const t of ttsTexts({...it, part: p})) { const n = ttsNorm(t); if (!n) continue; const h = ttsHash(n); if (!seen.has(h)) { seen.add(h); out1.push({h, t: n}); } }
      return new Response(JSON.stringify(out1), {headers: {"content-type": "application/json"}}); }
    if (path === "/bk/import" && req.method === "POST") { // 📚 GitHub (shifrlangan fayldan ochilgan) kitob bazasi
      if (!env.RENDER_TOKEN || url.searchParams.get("rt") !== env.RENDER_TOKEN) return new Response("no", {status: 403});
      let d; try { d = await req.json(); } catch (e) { return new Response("bad json", {status: 400}); }
      const items = (d.items || []).filter(x => x && x.id && Array.isArray(x.q) && x.q.length); let ch = 0;
      for (const x of items) { const old = await env.KV.get("bk:" + x.id); const nw = JSON.stringify(x); if (old !== nw) { await env.KV.put("bk:" + x.id, nw); ch++; } }
      const idx = new Set(await J(env, "bkidx", [])); const n0 = idx.size; items.forEach(x => idx.add(x.id)); if (idx.size !== n0) await PUT(env, "bkidx", [...idx].sort());
      if (ch) await pm(env, env.OWNER_ID, `📚 <b>Kitob bazasi yangilandi</b>: ${ch} ta mashq (${d.title || d.book || ""}). Bazada jami ${idx.size} ta mashq.`);
      return new Response(JSON.stringify({ok: true, items: items.length, changed: ch, total: idx.size}), {headers: {"content-type": "application/json"}}); }
    if (path === "/audit/results") { // 🔍 baholash tahlili (faqat GitHub, shifrlab oladi): oxirgi natijalar — faqat matn: ballar, mezonlar, matn/transkript (rasm/video/audio YO'Q)
      if (!env.RENDER_TOKEN || url.searchParams.get("rt") !== env.RENDER_TOKEN) return new Response("no", {status: 403});
      const kind = url.searchParams.get("kind") === "speaking" ? "speaking" : "writing"; const N = Math.min(150, +url.searchParams.get("n") || 80);
      const ks = []; let cur; do { const l = await env.KV.list({prefix: "r:" + kind + ":", cursor: cur}); ks.push(...l.keys); cur = l.list_complete ? null : l.cursor; } while (cur);
      ks.sort((x, y) => +y.name.split(":")[2] - +x.name.split(":")[2]); const out1 = [];
      for (const k of ks.slice(0, N)) { const v = await env.KV.get(k.name); if (!v) continue; const r = JSON.parse(v); const its = await qItems(env, r).catch(() => []);
        out1.push({mk: r._mk, at: r.at, name: r.student_name, grp: (k.metadata || {}).grp, mode: r.mode, title: r.title, total: r.total, max: r.max, s75: r.s75, late: r.late,
          prompts: (its || []).map(i => ({part: i.part || i.wtype, q: i.q || i.question || i.questions || i.text || i.prompt, t11: i.t11, t12: i.t12, t2: i.t2 || i.task})),
          units: (r.tasks || r.parts || []).map(t => ({u: t.task || t.part, max: t.max, overall: t.overall, missing: t.missing, on_topic: t.on_topic, topic_check: t.topic_check, wc: t.word_count, question: t.question,
            transcript: t.transcript, unanswered: t.unanswered, crit: (t.criteria || []).map(c => ({n: c.name, s: c.score, c: c.comment})), pts: (t.points || []).map(x => x.status), nerr: (t.errors || []).length, errors: (t.errors || []).slice(0, 25).map(e => ({w: e.wrong, c: e.correct, r: e.rule}))}))}); }
      return new Response(JSON.stringify(out1), {headers: {"content-type": "application/json"}}); }
    if (path === "/audit/level") { // 🔍 daraja darvozasi sinovi (faqat GitHub): eski Writing natijalarining matni bo'yicha daraja — hech narsa yozilmaydi
      if (!env.RENDER_TOKEN || url.searchParams.get("rt") !== env.RENDER_TOKEN) return new Response("no", {status: 403});
      const off = +url.searchParams.get("off") || 0, N = Math.min(10, +url.searchParams.get("n") || 5);
      const ks = []; let cur; do { const l = await env.KV.list({prefix: "r:writing:", cursor: cur}); ks.push(...l.keys); cur = l.list_complete ? null : l.cursor; } while (cur);
      ks.sort((x, y) => +y.name.split(":")[2] - +x.name.split(":")[2]); const units = [];
      for (const k of ks.slice(off, off + N)) { const v = await env.KV.get(k.name); if (!v) continue; const r = JSON.parse(v);
        for (const t of r.tasks || []) if (t.transcript && !t.missing) units.push({id: r.at + "|" + t.task, task: t.task, text: String(t.transcript).slice(0, 3000)}); }
      if (!units.length) return new Response("[]", {headers: {"content-type": "application/json"}});
      const SYS = `You are a CEFR Multilevel (Uzbekistan) writing examiner. For EACH numbered student text (Task 1.1 informal letter, 1.2 formal letter, 2 essay) give:\n` + W_LEVEL + `Crossed-out ~~text~~ and (bracketed) text are the student's cancelled words — ignore them. Answer ONLY with JSON: items with the same id.`;
      const SCH = {type: "OBJECT", properties: {items: {type: "ARRAY", items: {type: "OBJECT", properties: {id: STR, cefr_level: {type: "STRING", enum: LVLS}, level_evidence: STR}, required: ["id", "cefr_level", "level_evidence"]}}}, required: ["items"]};
      const parts = [{text: units.map((u, i) => `### id: T${i + 1} (Task ${u.task})\n${u.text}`).join("\n\n")}];
      env.__aiTO = 100e3; const rs = await Promise.allSettled([gemini(env, SYS, parts, SCH), gemini(env, SYS, parts, SCH)]); const errs = rs.filter(x => x.status === "rejected").map(x => String(x.reason && x.reason.message || x.reason).slice(0, 160));
      const idOk = (z, i) => String(z.id || "").replace(/[^0-9]/g, "") === String(i + 1);
      const out2 = units.map((u, i) => { const L = rs.filter(x => x.status === "fulfilled").map(x => ((x.value.items || []).find(z => idOk(z, i)) || (x.value.items || [])[i] || {})).filter(z => cefrOf(z.cefr_level));
        L.sort((a, b) => LVLS.indexOf(cefrOf(a.cefr_level)) - LVLS.indexOf(cefrOf(b.cefr_level))); return {id: u.id, l: L[0] ? cefrOf(L[0].cefr_level) : null, all: L.map(z => cefrOf(z.cefr_level)), ev: L[0] ? L[0].level_evidence : "", err: errs}; });
      return new Response(JSON.stringify(out2), {headers: {"content-type": "application/json"}}); }
    if (path === "/night/next") { // GitHub render: navbatdagi tekshirilgan natija
      if (!env.RENDER_TOKEN || url.searchParams.get("rt") !== env.RENDER_TOKEN) return new Response("no", {status: 403});
      for (const id of await J(env, "rnd", [])) { const job = await J(env, "gj:" + id, null); if (!job || job.st !== "graded") { await nightPosted(env, id); continue; }
        const r = await env.KV.get(job.rkey); if (!r) { await nightPosted(env, id); continue; }
        const rr = JSON.parse(r); rr._items = await qItems(env, rr); return new Response(JSON.stringify({id, sid: job.sid, r: rr}), {headers: {"content-type": "application/json"}}); }
      return new Response("{}", {headers: {"content-type": "application/json"}}); }
    /* ---------- Telegram webhook ---------- */
    if (path === "/tg" && req.method === "POST") {
      if (!env.TG_TOKEN || req.headers.get("x-telegram-bot-api-secret-token") !== await secretOf(env)) return new Response("no", {status: 403});
      const upd = await req.json();
      const job = onUpdate(env, upd).catch(async e => { console.log("upd", e.stack || e.message);
        try { await env.KV.put("lasterr", JSON.stringify({t: Date.now(), m: String(e.stack || e.message).slice(0, 500)}), {expirationTtl: 3 * 86400}); } catch (x) {} });
      if (ctx && ctx.waitUntil) ctx.waitUntil(job); else await job; // Telegram'ga darhol javob — uzoq AI tekshiruvi timeout bermasin
      return new Response("ok");
    }
    if (path === "/bot/setup" && req.method === "GET") {
      if (!env.TG_TOKEN) return new Response("TG_TOKEN qo'yilmagan.", {status: 500});
      const me = await tg(env, "getMe", {});
      const wh = await tg(env, "setWebhook", {url: url.origin + "/tg", secret_token: await secretOf(env), allowed_updates: ["message", "edited_message", "callback_query", "my_chat_member"], drop_pending_updates: false});
      const cmds = [["start","📡 Bosh menyu"],["guruhlar","📚 Guruhlarim"],["natijalar","📊 Oxirgi vazifa natijalari"],["limit","🤖 AI limit (tepaga pin)"],["davomat","📋 Bugungi davomat"],["holat","🔎 Kim topshirdi / kim topshirmadi"],["pinlar","🔑 O'quvchilar PIN kodlari"],["hisobot","📈 Haftalik hisobotni hozir yuborish"],["kitob","📚 Guruhning asosiy kitobi"],["jim","🔕 Eslatmalarni vaqtincha o'chirish"],["yoq","🔔 Eslatmalarni yoqish"]];
      await tg(env, "setMyCommands", {commands: cmds.map(([command, description]) => ({command, description})), scope: {type: "chat", chat_id: +env.OWNER_ID}});
      if (wh.ok && env.OWNER_ID) await owner(env, "👩‍🏫 <b>Support Teacher ishga tushdi!</b>\n\nEndi botni guruhlaringizga qo'shing va <b>admin</b> qiling. Menyu: /start");
      return new Response(`<meta charset=utf-8><body style="font:18px system-ui;padding:30px"><h2>${wh.ok ? "✅ Bot ulandi" : "❌ Xato"}</h2><p>Bot: @${H(me.result && me.result.username)}</p><p>${H(wh.description || "")}</p><p>${wh.ok ? "Telegram'da botga qarang — xabar yubordi." : ""}</p>`, {headers: {"content-type": "text/html; charset=utf-8"}});
    }

    const origin = req.headers.get("Origin") || "";
    const allow = (env.ALLOWED_ORIGIN || "https://aok-ai97.github.io").split(",").map(s => s.trim());
    const cors = {"Access-Control-Allow-Origin": allow.includes(origin) ? origin : allow[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin"};
    const out = (o, s = 200) => { if (o && typeof o === "object") { if (typeof o.error === "string") o.error = uzNew(o.error); if (typeof o.msg === "string") o.msg = uzNew(o.msg); } if (env.__kvfull && s < 300 && o && o.ok && /^\/teacher\//.test(path)) { o = {error: "⏳ Bugun xotiraning kunlik yozuv limiti tugadi — o'zgarish SAQLANMADI. Ertalab 05:00 dan keyin qayta saqlang."}; s = 507; } // jim "saqlandi" demasin
      return new Response(JSON.stringify(o), {status: s, headers: {...cors, "content-type": "application/json; charset=utf-8"}}); };
    if (path.startsWith("/lr/")) return lrRoute(req, env, url, path, cors); // 🎧 Listening xona
    if (req.method === "OPTIONS") return new Response(null, {headers: cors});
    if (req.method !== "POST") return out({ok: true, service: "AOK checker + Support Teacher", version: 8, kv: !!env.KV, bot: !!env.TG_TOKEN});
    if (!allow.includes(origin) && (!NIGHT_KEY0 || req.headers.get("x-night") !== NIGHT_KEY0) && !(env.RENDER_TOKEN && url.searchParams.get("rt") === env.RENDER_TOKEN)) return out({error: "Ruxsat yo'q (origin)."}, 403); // kechki ichki tekshiruv / render
    if (!env.KV) return out({error: "KV ulanmagan (Cloudflare → Bindings → KV namespace, nomi: KV)."}, 500);

    /* ---------- 📤 Jo'nat (multipart: video + A4 sahifalar) ---------- */
    if (path === "/send") {
      try {
        const fd = await req.formData(); let stu = await studentByPin(env, fd.get("code"));
        if (!stu && env.RENDER_TOKEN && fd.get("rt") === env.RENDER_TOKEN) stu = (await getStudents(env)).find(x => x.id === fd.get("sid")); // kechki render (GitHub) — o'quvchi nomidan
        if (!stu) return out({error: "PIN noto'g'ri."}, 401);
        // talabgor — natija uni qo'shgan o'qituvchining shaxsiy chatiga (topic yo'q)
        const g = stu.cand ? {id: await candTg(env, stu.cand), cand: 1} : (await getGroups(env)).find(x => x.id === stu.gid);
        if (stu.cand) stu.thread = undefined; if (!stu.cand && stu.lang && fd.get("caption")) fd.set("caption", await trText(env, String(fd.get("caption")), langOf(stu.lang))); // o'quvchi tilida
        if (!g || (!stu.thread && !stu.cand)) return out({error: "Sizning topic'ingiz hali ulanmagan — o'qituvchiga ayting."}, 400);
        if (stu.cand) { const c = stu.cand; fd.set("caption", `👤 <b>TALABGOR</b> · ${H(c.name)}${c.phone ? " · 📞 " + H(c.phone) : ""} · kod <code>${c.code}</code>\n` + String(fd.get("caption") || "")); }
        const key = String(fd.get("key") || "");
        if (key.startsWith("gj:")) { // navbatdagi Speaking — video darhol topic'ga, natija kechasi
          const job = await J(env, key, null); if (!job || job.sid !== stu.id) return out({error: "Topilmadi."}, 404); if (job.vsent) return out({ok: true, dup: true});
          let vmid = null;
          for (const video of fd.getAll("video").slice(0, 4)) if (video && video.size > 1000 && video.size <= 49e6) { const vf = new FormData(); vf.append("chat_id", g.id); if (stu.thread) vf.append("message_thread_id", String(stu.thread)); vf.append("supports_streaming", "true");
            const ext = /mp4/.test(video.type) ? "mp4" : "webm"; vf.append("video", video, `speaking.${ext}`); vf.append("caption", String(fd.get("caption") || "").slice(0, 1000));
            let rv2 = await tgForm(env, "sendVideo", vf); if (!rv2.ok) { const df = new FormData(); df.append("chat_id", g.id); if (stu.thread) df.append("message_thread_id", String(stu.thread)); df.append("document", video, `speaking.${ext}`); df.append("caption", String(fd.get("caption") || "").slice(0, 1000)); rv2 = await tgForm(env, "sendDocument", df); }
            if (rv2.ok && !vmid) vmid = rv2.result.message_id; }
          job.vsent = Date.now(); if (vmid) job.vmid = vmid; await PUT(env, key, job, {expirationTtl: 10 * 86400}); return out({ok: true}); }
        const rv = await env.KV.getWithMetadata(key);
        if (key.startsWith("r:") && !rv.value && fd.get("title")) { rv.value = "{}"; rv.metadata = {sid: stu.id, title: String(fd.get("title")).slice(0, 100), total: +fd.get("total") || 0, max: +fd.get("max") || 0, nokv: 1}; } // kunlik KV limiti tugagan kunda saqlanmagan natija — o'quvchining o'zidagi nusxa yuboriladi
        if (!key.startsWith("r:") || !rv.metadata || rv.metadata.sid !== stu.id) return out({error: "Natija topilmadi."}, 404);
        if (fd.get("extra") === "pron") { // talaffuz mashqi natijasi — qo'shimcha xabar (bir xili qayta yuborilmaydi)
          const cap = String(fd.get("caption") || "").slice(0, 3500); const hsh = String(cap.length) + ":" + [...cap].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
          if (rv.metadata.pronHash === hsh) return out({ok: true, dup: true});
          const rr = await toTopic(env, g.id, stu.thread, cap); if (!rr.ok) return out({error: "Telegram: " + rr.description}, 502);
          await env.KV.put(key, rv.value, {metadata: {...rv.metadata, pronHash: hsh}}); await env.KV.delete("pq:" + key.split(":").pop());
          await addLog(env, stu.id, [{t: "pron_sent", n: +(fd.get("n") || 0), avg: +(fd.get("avg") || 0)}]);
          return out({ok: true}); }
        if (rv.metadata.sent) return out({ok: true, dup: true}); // allaqachon yuborilgan — qayta tashlanmaydi
        // (takroriy yuborish: bir xil ish idempotent kalit bilan bitta natijaga tushadi — alohida yozuv kerak emas)
        const base = {chat_id: g.id, message_thread_id: stu.thread};
        const nj = fd.get("nid") ? await J(env, "gj:" + fd.get("nid"), null) : null; // kechki natija — qabul qilingan videoga javob sifatida
        const r0 = await say(env, g.id, String(fd.get("caption") || "").slice(0, 3500), {message_thread_id: stu.thread, ...(nj && nj.vmid ? {reply_to_message_id: nj.vmid, allow_sending_without_reply: true} : {})});
        if (!r0.ok) return out({error: "Telegram: " + r0.description}, 502); if (!stu.cand) await rmMark(env, g.id, stu.thread, r0.result.message_id);
        for (const video of fd.getAll("video").slice(0, 4)) if (video && video.size > 1000) {
          if (video.size > 49e6) await say(env, g.id, "⚠️ Video juda katta bo'lgani uchun yuborilmadi (50 MB dan ortiq).", {message_thread_id: stu.thread});
          else { const vf = new FormData(); vf.append("chat_id", g.id); if (stu.thread) vf.append("message_thread_id", String(stu.thread)); vf.append("supports_streaming", "true");
            const ext = /mp4/.test(video.type) ? "mp4" : "webm"; vf.append("video", video, `speaking.${ext}`); vf.append("caption", `🎥 ${stu.name} — ${rv.metadata.title || "Speaking"}`);
            const rv2 = await tgForm(env, "sendVideo", vf);
            if (!rv2.ok) { const df = new FormData(); df.append("chat_id", g.id); if (stu.thread) df.append("message_thread_id", String(stu.thread)); df.append("document", video, `speaking.${ext}`); const rv3 = await tgForm(env, "sendDocument", df);
              if (!rv3.ok) { await say(env, g.id, `⚠️ Video yuborilmadi (${H(String(rv3.description || rv2.description || "Telegram xatosi").slice(0, 120))}).`, {message_thread_id: stu.thread}); await addLog(env, stu.id, [{t: "video_fail", msg: String(rv3.description || "").slice(0, 120), mb: Math.round(video.size / 1e5) / 10}]); } } }
        }
        const pages = fd.getAll("page").filter(f => f && f.size).slice(0, 20);
        for (let i = 0; i < pages.length; i += 10) {
          const ch = pages.slice(i, i + 10); const pf = new FormData(); pf.append("chat_id", g.id); if (stu.thread) pf.append("message_thread_id", String(stu.thread));
          if (ch.length === 1) { pf.append("photo", ch[0], "page.png"); await tgForm(env, "sendPhoto", pf); }
          else { pf.append("media", JSON.stringify(ch.map((_, j) => ({type: "photo", media: `attach://p${j}`})))); ch.forEach((f, j) => pf.append(`p${j}`, f, `p${j}.png`)); await tgForm(env, "sendMediaGroup", pf); }
        }
        await env.KV.put(key, rv.value, {metadata: {...rv.metadata, sent: Date.now()}});
        if (fd.get("nid")) await nightPosted(env, String(fd.get("nid")));
        await addLog(env, stu.id, [{t: "sent", kind: key.split(":")[1], videos: fd.getAll("video").length, pages: pages.length, auto: fd.get("auto") ? 1 : 0}]);
        return out({ok: true});
      } catch (e) { return out({error: "Yuborilmadi: " + e.message}, 500); }
    }

    let b; try { b = await req.json(); } catch { return out({error: "Noto'g'ri so'rov."}, 400); }
    const kind = b.kind === "writing" ? "writing" : "speaking"; let IDK = null; env.__aiTO = 110e3; // uzun Speaking (Part 2/3) 30–120 s oladi
    try {
      /* ---------- O'QITUVCHI ---------- */
      if (path.startsWith("/teacher/")) {
        const tc = (b.tcode || "").trim(); const TR = env.TEACHER_CODE && tc === env.TEACHER_CODE ? {admin: true, name: "Bosh admin"} : (() => null)();
        const TT = TR || await (async () => { const t = /^\d{6}$/.test(tc) && (await getTeachers(env)).find(x => x.code === tc); return t ? {admin: false, t, name: t.name} : null; })();
        if (!TT) return out({error: "O'qituvchi kodi noto'g'ri."}, 401);
        const myG = (await getGroups(env)).filter(g => g.active !== false && (TT.admin || (TT.t.groups || []).includes(g.id))).map(g => ({id: g.id, title: g.title}));
        const myGid = myG.map(g => g.id);
        const CG = "cand:" + (TT.admin ? "admin" : TT.t.id), myGidC = [...myGid, CG]; // o'qituvchining talabgorlari — imtihonlar uchun "guruh"
        const writeHw = async (k, mk) => { const tgt = (b.groups || []).map(String).filter(x => myGid.includes(x)); const list = tgt.length ? tgt : (myGid.length ? myGid : ["*"]); let n = 0;
          for (const gid of list) { const key = gid === "*" ? "hw:" + k : `hw:${k}:${gid}`; const old = await J(env, key, null); const v = mk(old, gid); if (v && !v.due && gid !== "*") { const g0 = (await getGroups(env)).find(x => String(x.id) === gid); if (g0) v.due = nextLesson(g0, dayKey()); } /* muddat yozilmasa — keyingi dars boshlanishi */ if (v) { await PUT(env, key, v); await hwRec(env, k, gid, v); n = v.ids ? v.ids.length : n; } } return n; };
        if (path === "/teacher/race/get") return out({ok: true, sets: await J(env, "race:sets", []), me: TT.name}); // Question Race — savol to'plamlari (hamma o'qituvchilarga umumiy)
        if (path === "/teacher/race/set" || path === "/teacher/race/del") { const sets = await J(env, "race:sets", []); let nx, e = null;
          if (path === "/teacher/race/del") nx = sets.filter(x => x.id !== b.id);
          else { const st = b.set || {}; const id = /^[a-z0-9]{4,24}$/i.test(st.id || "") ? st.id : uid(); const old = sets.find(x => x.id === id);
            const qs = (Array.isArray(st.qs) ? st.qs : []).slice(0, 500).map(q => ({t: clean(q.t, 40).trim() || "Savol", q: clean(q.q, 300).trim(), a: clean(q.a, 200).trim(), p: Math.min(3, Math.max(1, Math.round(+q.p) || 1)), h: clean(q.h, 80).trim(), x: clean(q.x, 80).trim()})).filter(q => q.q && q.a);
            e = {id, name: clean(st.name, 60).trim() || "Yangi to'plam", by: (old && old.by) || TT.name, at: Date.now(), qs}; nx = [e, ...sets.filter(x => x.id !== id)].slice(0, 60); }
          await PUT(env, "race:sets", nx);
          if (env.__kvfull) return out({error: "Server bugungi limitga yetdi — savollar shu qurilmada saqlandi. 05:00 dan keyin yana «Saqlash»ni bosing.", kvfull: true}, 503);
          return out({ok: true, set: e}); }
        if (path === "/teacher/login") { const sv = await env.KV.get("seed:v1"); return out({ok: true, seeded: !!sv, seedv: +(sv || 0), name: TT.name, admin: TT.admin}); }
        if (path === "/teacher/inbox" || path === "/teacher/inbox/read") { const key = TT.admin ? "owner" : TT.t.id; const sk0 = "tins:" + key;
          if (path === "/teacher/inbox/read") { await PUT(env, sk0, Date.now()); return out({ok: true}); }
          const items = await J(env, "tin:" + key, []), seen = +(await J(env, sk0, 0)) || 0; return out({ok: true, items, unread: items.filter(x => x.at > seen).length, seen}); }
        if (path === "/teacher/groups") return out({groups: myG, students: (await getStudents(env)).filter(s => myGid.includes(s.gid) || (s.lgid && myGid.includes(s.lgid)))});
        if (path === "/teacher/ai") { await aiCount(env, null, null, true); const days = [];
          for (let i = 0; i < 7; i++) { const d = qDay(Date.now() - i * 864e5); days.push({d, ...aiUsageView(await J(env, "aiu:" + d, {}))}); }
          return out({keys: gKeys(env).length, days, cap: aiCapacity(env, days[0])}); }
        if (path === "/teacher/log") {
          const day = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") ? b.date : dayKey(); const q = nn(b.q || "");
          const studs = (await getStudents(env)).filter(s => myGid.includes(s.gid) && (!q || nn(s.name).includes(q)) && (!b.gid || s.gid === b.gid));
          const res = []; for (const st of studs) { const L0 = await J(env, `log:${st.id}:${day}`, []); if (L0.length || q) res.push({sid: st.id, name: st.name, grp: (myG.find(g => g.id === st.gid) || {}).title || "", events: L0}); }
          return out({date: day, students: res});
        }
        if (path === "/teacher/bank") {
          const bank = await allBank(env, kind);
          if (kind === "speaking") for (const p of ["1.2", "2"]) bank[p] = await withImages(env, bank[p] || []);
          const homeworks = {}; for (const g of myG) { const h = await hwOf(env, kind, g.id); if (h) homeworks[g.id] = h; }
          const legacy = myG.length ? null : await J(env, "hw:" + kind, null);
          const exams = JSON.parse(await env.KV.get("exams") || "[]").filter(e => e.kind === kind && (TT.admin || !e.gids || !e.gids.length || e.gids.some(g => myGidC.includes(g)) || e.by === TT.name));
          const hist = {}; for (const g of myG) { const L0 = await J(env, `hwh:${kind}:${g.id}`, []); const cur = homeworks[g.id]; if (cur && !L0.some(x => x.at === cur.at)) L0.unshift({at: cur.at, title: cur.title, ids: cur.ids, due: cur.due || null}); hist[g.id] = L0; }
          return out({bank, homeworks, homework: legacy, exams, hist, groups: myG, cg: {id: CG, title: "👤 Talabgorlar"}, me: {name: TT.name, admin: TT.admin}});
        }
        if (path === "/teacher/import") {
          const items = b.items || []; let added = 0, skipped = 0, updated = 0;
          for (const k of ["writing", "speaking"]) for (const p of (k === "writing" ? WPARTS : SPARTS)) {
            const arr = await getBank(env, k, p); const have = new Map(arr.map(x => [norm(keyText(x)), x])); let ch = false;
            for (const it of items.filter(x => x.kind === k && (x.part || x.wtype) === p)) {
              const key = norm(keyText(it)); const ex = have.get(key);
              if (ex) { skipped++; if (it.qtype && !ex.qtype) { ex.qtype = it.qtype; ch = true; updated++; } if (it.pics && !ex.pics) { ex.pics = it.pics; ch = true; }
                if ((it.images || []).length && !(ex.images || []).length) { ex.images = it.images; ch = true; updated++; } continue; }
              have.set(key, it); arr.push(it); added++; ch = true;
            }
            if (ch) await putBank(env, k, p, arr);
          }
          await env.KV.put("seed:v1", String(b.version || 1));
          return out({ok: true, added, skipped, updated});
        }
        if (path === "/teacher/item/save") {
          const it = b.item || {}; const k = it.kind === "writing" ? "writing" : "speaking";
          const part = k === "writing" ? (it.wtype === "T2" ? "T2" : "T1") : (SPARTS.includes(it.part) ? it.part : "1.1");
          const clean_it = {id: it.id || uid(), kind: k, topic: clean(it.topic, 60) || "Boshqa", created: it.created || Date.now()};
          if (it.qtype) clean_it.qtype = clean(it.qtype, 20); if (it.struct) clean_it.struct = +it.struct || undefined; if (Array.isArray(it.pics)) clean_it.pics = it.pics.map(x => clean(x, 120)).slice(0, 2);
          if (k === "writing") { clean_it.wtype = part;
            if (part === "T1") Object.assign(clean_it, {sender: clean(it.sender, 150) || "The manager sent you an email.", email: clean(it.email), t11: clean(it.t11, 600), t12: clean(it.t12, 600)});
            else clean_it.essay = clean(it.essay, 1200);
          } else { clean_it.part = part; clean_it.q = (it.q || []).map(x => clean(x, 600)).filter(Boolean).slice(0, 3);
            if (part === "3") { clean_it.for = (it.for || []).map(x => clean(x, 150)).filter(Boolean).slice(0, 3); clean_it.against = (it.against || []).map(x => clean(x, 150)).filter(Boolean).slice(0, 3); }
          }
          if (!norm(keyText(clean_it))) return out({error: "Savol matni bo'sh."}, 400);
          const arr = await getBank(env, k, part);
          const key = norm(keyText(clean_it));
          const dup = arr.find(x => x.id !== clean_it.id && norm(keyText(x)) === key);
          if (dup) return out({error: `Bu savol bazada BOR (mavzu: ${dup.topic}). Takrorlanmagan savol kiriting.`, duplicate: dup.id}, 409);
          const old = arr.find(x => x.id === clean_it.id);
          const imgs = [];
          for (let im of (it.images || []).slice(0, part === "1.2" ? 2 : 1)) { if (typeof im === "string") im = {url: im};
            if (im.url || im.k) imgs.push(im.url ? {url: im.url} : {k: im.k});
            else if (im.data) { const ik = "img:" + uid(); await env.KV.put(ik, im.data); imgs.push({k: ik}); }
          }
          if (k === "speaking" && (part === "1.2" || part === "2")) clean_it.images = imgs;
          if (old) for (const im of (old.images || [])) if (im.k && !imgs.some(x => x.k === im.k)) await env.KV.delete(im.k);
          const i = arr.findIndex(x => x.id === clean_it.id);
          if (i >= 0) arr[i] = clean_it; else arr.push(clean_it);
          await putBank(env, k, part, arr);
          if (b.homework) { const at = Date.now(); await writeHw(k, (old, gid) => ({title: clean(b.homework, 120) || clean_it.topic, ids: [clean_it.id], at, due: +b.due || null, groups: gid === "*" ? [] : [gid]})); }
          return out({ok: true, item: clean_it});
        }
        if (path === "/teacher/item/delete") {
          for (const p of (kind === "writing" ? WPARTS : SPARTS)) { const arr = await getBank(env, kind, p); const it = arr.find(x => x.id === b.id);
            if (it) { for (const im of (it.images || [])) if (im.k) await env.KV.delete(im.k); await putBank(env, kind, p, arr.filter(x => x.id !== b.id)); } }
          return out({ok: true});
        }
        if (path === "/teacher/homework") {
          const at = Date.now();
          const n = await writeHw(kind, (old, gid) => {
            if (old && (!old.ids || !old.ids.length)) old = null;
            if (b.onlyDue) return old ? {...old, due: +b.due || null} : null;
            const keep = b.append && old; const ids = keep ? [...new Set([...old.ids, ...(b.ids || [])])] : (b.ids || []);
            return {title: clean(b.title, 120) || (keep ? old.title : "") || "Uyga vazifa", ids: ids.slice(0, 20), at: keep ? old.at : at, due: b.due !== undefined ? (+b.due || null) : (keep ? old.due : null), groups: gid === "*" ? [] : [gid]};
          });
          return out({ok: true, count: n});
        }
        if (path === "/teacher/audio") { const v = await env.KV.get(clean(b.key, 60)); return v ? out({clips: JSON.parse(v)}) : out({error: "Ovoz o'chirilgan (1 kundan keyin avtomatik o'chadi)."}, 404); }
        if (path === "/teacher/exam/save") {
          const exams = JSON.parse(await env.KV.get("exams") || "[]");
          const prev = exams.find(x => x.id === b.id); // yangi imtihon YOPIQ yaratiladi; o'qituvchi "Ochish" bilan yoqadi
          const act = b.active !== undefined ? !!b.active : (prev ? prev.active : false);
          const tm = v => { const x = +v; return x > 1.6e12 && x < 4e12 ? x : null; };
          const gids = b.gids !== undefined ? (b.gids || []).map(String).filter(x => TT.admin || myGidC.includes(x)) : ((prev && prev.gids) || []);
          const from = b.from !== undefined ? tm(b.from) : ((prev && prev.from) || null), due = b.due !== undefined ? tm(b.due) : ((prev && prev.due) || null);
          if (from && due && due <= from) return out({error: "Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak."}, 400);
          const e = {id: b.id || uid(), kind, name: clean(b.name, 80) || "Exam", ids: (b.ids || (prev && prev.ids) || []).slice(0, 500), active: act, at: (prev && prev.at) || Date.now(), gids, from, due, by: (prev && prev.by) || TT.name};
          const i = exams.findIndex(x => x.id === e.id); if (i >= 0) exams[i] = {...exams[i], ...e}; else exams.push(e);
          await env.KV.put("exams", JSON.stringify(exams)); return out({ok: true, exam: e});
        }
        if (path === "/teacher/exam/delete") { const exams = JSON.parse(await env.KV.get("exams") || "[]"); await env.KV.put("exams", JSON.stringify(exams.filter(x => x.id !== b.id))); return out({ok: true}); }
        if (path === "/teacher/results") {
          const res = []; let cursor;
          do { const l = await env.KV.list({prefix: "r:" + kind + ":", cursor}); res.push(...l.keys.map(k => ({key: k.name, ...(k.metadata || {})}))); cursor = l.list_complete ? null : l.cursor; } while (cursor);
          const sids = TT.admin ? null : new Set((await getStudents(env)).filter(s => myGid.includes(s.gid)).map(s => s.id));
          return out({results: res.filter(r => !sids || sids.has(r.sid) || r.gid === CG).sort((x, y) => (y.at || 0) - (x.at || 0))});
        }
        if (path === "/teacher/result") { const v = await env.KV.get(b.key); if (!v) return out({error: "Topilmadi."}, 404); let r = JSON.parse(v); if (b.lang && langOf(b.lang) !== langOf(r.lang)) { const sv = env.__aiTO; env.__aiTO = 25e3; try { r = await trResult(env, r, langOf(b.lang)); } finally { env.__aiTO = sv; } } r._items = await qItems(env, r); return out(r); }
        /* --- talabgorlar va muzlatish --- */
        if (path === "/teacher/cands") { const cs = await getCands(env); return out({cands: cs.filter(c => TT.admin || c.by === TT.t.id).sort((a, b) => b.at - a.at), groups: myG, def: CAND_DEF, cg: CG}); }
        if (path === "/teacher/cand/save") { const cs = await getCands(env); let c = b.id ? cs.find(x => x.id === b.id && (TT.admin || x.by === TT.t.id)) : null;
          if (b.id && !c) return out({error: "Talabgor topilmadi."}, 404);
          if (!c) { if (!String(b.name || "").trim()) return out({error: "Ismini yozing."}, 400); c = candMake(cs, TT.admin ? "admin" : TT.t.id, b.name, b); cs.push(c); }
          else { if (b.name !== undefined && String(b.name).trim()) c.name = clean(b.name, 60).trim(); if (b.phone !== undefined) c.phone = clean(b.phone, 30).trim();
            if (+b.days) c.until = Date.now() + Math.max(1, Math.min(90, +b.days)) * 864e5;
            if (b.lw !== undefined) c.lw = Math.max(0, Math.min(50, +b.lw || 0)); if (b.ls !== undefined) c.ls = Math.max(0, Math.min(50, +b.ls || 0));
            if (b.exam !== undefined) c.perms.exam = !!b.exam; if (b.baza !== undefined) c.perms.baza = !!b.baza; if (b.frozen !== undefined) c.frozen = !!b.frozen;
            if (b.reset) { c.uw = 0; c.us = 0; } if (b.newcode) c.code = newCCode(cs); }
          await PUT(env, "cands", cs); return out({ok: true, cand: c}); }
        if (path === "/teacher/cand/del") { const cs = await getCands(env); await PUT(env, "cands", cs.filter(c => !(c.id === b.id && (TT.admin || c.by === TT.t.id)))); return out({ok: true}); }
        if (path === "/teacher/cand/move") { // guruhga o'tkazish: oddiy o'quvchi bo'ladi (natijalar tarixi saqlanadi)
          const cs = await getCands(env); const c = cs.find(x => x.id === b.id && (TT.admin || x.by === TT.t.id)); if (!c) return out({error: "Talabgor topilmadi."}, 404);
          if (!myGid.includes(String(b.gid))) return out({error: "Guruhni tanlang."}, 400);
          const studs = await getStudents(env); const st = {id: c.id, name: c.name, gid: String(b.gid), pin: newPin(studs)}; studs.push(st); await PUT(env, "students", studs);
          await PUT(env, "cands", cs.filter(x => x.id !== c.id)); return out({ok: true, student: st}); }
        if (path === "/teacher/stu/leave") { const studs = await getStudents(env); const st = studs.find(x => x.id === b.id && (myGid.includes(x.gid) || (x.lgid && myGid.includes(x.lgid)))); if (!st) return out({error: "O'quvchi topilmadi."}, 404);
          if (b.back) stuBack(st); else if (!st.left) stuLeave(st); await PUT(env, "students", studs); return out({ok: true, left: !!st.left}); }
        if (path === "/teacher/stu/freeze") { const studs = await getStudents(env); const st = studs.find(x => x.id === b.id && myGid.includes(x.gid)); if (!st) return out({error: "O'quvchi topilmadi."}, 404);
          st.frozen = !!b.frozen; if (!st.frozen) delete st.frozen; await PUT(env, "students", studs); return out({ok: true, frozen: !!st.frozen}); }
        if (path === "/teacher/delresult") { await env.KV.delete(b.key); return out({ok: true}); }
        return out({error: "Noma'lum manzil."}, 404);
      }

      if (path.startsWith("/run/")) { const [o, st] = await runApi(env, path, b); return out(o, st || 200); } // 🏃 Speaking Run
      /* ---------- O'QUVCHI (PIN yoki umumiy sinf kodi) ---------- */
      const stu = await studentByPin(env, b.code);
      const LG = langOf(b.lang);
      if (stu && !stu.cand && b.lang && langOf(stu.lang) !== LG) { try { const ss = await getStudents(env); const x = ss.find(z => z.id === stu.id); if (x) { if (LG === "uz") delete x.lang; else x.lang = LG; await PUT(env, "students", ss); } stu.lang = LG === "uz" ? undefined : LG; } catch (e) {} } // til o'zgardi — bot ham shu tilda yozadi
      if (!stu && (!env.CLASS_CODE || (b.code || "").trim() !== env.CLASS_CODE)) return out({error: "PIN kod noto'g'ri."}, 401);
      if (stu && !stu.cand && stu.left) return out({error: "🚪 Siz guruhdan chiqarilgansiz — saytdan foydalana olmaysiz. O'qituvchingizga murojaat qiling.", frozen: true}, 403);
      if (stu && !stu.cand && stu.frozen) return out({error: "❄️ Siz muzlatilgansiz — hozircha saytdan foydalana olmaysiz. O'qituvchingizga murojaat qiling.", frozen: true}, 403);
      const CAND = stu && stu.cand; if (CAND && path !== "/log") { const why = candBlock(CAND); if (why) return out({error: why, frozen: true}, 403); }
      const gName = async () => CAND ? "Talabgor" : stu ? ((await getGroups(env)).find(g => g.id === stu.gid) || {}).title || "" : "";

      if (path === "/log") { if (stu) await addLog(env, stu.id, (b.events || []).slice(0, 80).map(cleanEv)); return out({ok: true}); }
      if (path === "/home") {
        const bank = await allBank(env, kind);
        const hw = CAND ? null : stu ? await hwOf(env, kind, stu.gid) : JSON.parse(await env.KV.get("hw:" + kind) || "null");
        const nowE = Date.now(); const exams = CAND && !CAND.perms.exam ? [] : JSON.parse(await env.KV.get("exams") || "[]").filter(e => e.kind === kind && examOpen(e, nowE) && (CAND ? (e.gids || []).includes(stu.gid) : examFor(e, stu ? stu.gid : null))).map(e => ({id: e.id, name: e.name, at: e.at, due: e.due || null}));
        const counts = {}, topics = {};
        if (!CAND || CAND.perms.baza) for (const p in bank) { counts[p] = bank[p].length; for (const it of bank[p]) topics[it.topic] = (topics[it.topic] || 0) + 1; }
        let homework = null;
        if (hw && hw.ids && hw.ids.length) {
          homework = {title: hw.title, at: hw.at, due: hw.due || null, items: await withImages(env, await findItems(env, kind, hw.ids))};
          if (stu) { const e = subOf(await getProfile(env, stu.id), kind, hw, (await getGroups(env)).find(x => x.id === stu.gid)); if (e) homework.done = {at: e.at, tot: e.tot, max: e.max, q: !!e.q}; }
        }
        // Talaffuz darvozasi: oxirgi tekshirilgan Speaking'dagi talaffuz mashqi bajarilmagan bo'lsa — avval o'sha
        let pron = null;
        if (stu) { const P = await getProfile(env, stu.id); const last = (P.h || []).filter(e => e.k === "speaking" && !e.q && ["hw", "baza"].includes(e.m) && Date.now() - e.at < 7 * 864e5).slice(-1)[0];
          if (last) { const rv = await env.KV.getWithMetadata("r:speaking:" + last.at); if (rv.value && !(rv.metadata && rv.metadata.pronHash)) { const r = JSON.parse(rv.value); if ((r.pron || []).length) pron = {key: r.key, at: r.at, title: r.title, student_name: r.student_name, pron: r.pron, kind: "speaking"};
            const pct = {}, left = {}; for (const p of r.pron.slice(0, 30)) { const v = String(await env.KV.get(`pa:${clean(r.key || "", 80)}:${norm(p.word).slice(0, 40)}`) || "0").split("|"); left[p.word] = Math.max(0, 3 - (+v[0] || 0)); if (v[1] !== undefined && v[1] !== "") pct[p.word] = +v[1]; } pron.pct = pct; pron.left = left; } } }
        let lvh = []; if (stu) { const P0 = await getProfile(env, stu.id); lvh = (P0.h || []).filter(e => e.k === kind && !e.q && !BAD_SP(e)).map(e => ({at: e.at, L: lvOf(e), t: e.t || ''})).filter(x => x.L != null).slice(-40); }
        return out({homework, exams, counts, topics, pron, lvh, me: stu ? {name: stu.name, group: await gName(), linked: !!(stu.thread || CAND), ...(CAND ? {cand: {until: CAND.until, exam: !!CAND.perms.exam, baza: !!CAND.perms.baza, left: Math.max(0, kind === "writing" ? CAND.lw - (CAND.uw || 0) : CAND.ls - (CAND.us || 0))}} : {})} : null});
      }
      if (path === "/me") {
        if (!stu) return out({error: "Natijalaringizni ko'rish uchun shaxsiy PIN kod bilan kiring."}, 401);
        const p = await getProfile(env, stu.id); const days = [];
        for (let i = 0; i < 28; i++) { const t = Date.now() - i * 864e5; const d = await env.KV.get(`gr:${stu.gid}:${dayKey(t)}`); if (d) { const r = JSON.parse(d)[stu.id]; if (r) days.push({d: dayKey(t), m: dayMark(r), it: Object.fromEntries(Object.entries(r.it || {}).map(([k, v]) => [ITEM_UZ[k] || k, v.l != null ? LV_NAME(v.l) : "bor"]))}); } }
        return out({name: stu.name, group: await gName(), h: (p.h || []).filter(e => !BAD_SP(e) && !e.q), days, rules: ruleCounts(p)});
      }
      if (path === "/start") {
        const bank = await allBank(env, kind);
        const order = kind === "writing" ? WPARTS : SPARTS;
        let items;
        if (CAND) { if (b.mode === "exam" ? !CAND.perms.exam : !CAND.perms.baza) return out({error: "Bu bo'lim sizning kodingiz uchun ochilmagan."}, 403);
          const why = candBlock(CAND, kind); if (why) return out({error: why}, 403); }
        if (b.mode === "exam") {
          const e = JSON.parse(await env.KV.get("exams") || "[]").find(x => x.id === b.exam && x.kind === kind);
          if (!e) return out({error: "Imtihon topilmadi."}, 404);
          if (CAND ? !(e.gids || []).includes(stu.gid) : !examFor(e, stu ? stu.gid : null)) return out({error: "Bu imtihon sizning guruhingiz uchun emas."}, 403);
          if (!e.active) return out({error: "Imtihon yopilgan."}, 403);
          if (e.from && Date.now() < e.from) return out({error: "Imtihon hali ochilmagan."}, 403);
          if (e.due && Date.now() > e.due) return out({error: "Imtihon muddati tugagan."}, 403);
          items = compose(kind, bank, order, e.ids);
          if (!items.length) return out({error: "Bu imtihonda savol yo'q."}, 400);
          return out({title: e.name, items: await withImages(env, items)});
        }
        const secs = (b.sections || []).filter(s => order.includes(s)); if (!secs.length) return out({error: "Bo'lim tanlang."}, 400);
        items = compose(kind, bank, order.filter(s => secs.includes(s)), null, b.topic || "");
        if (!items.length) return out({error: "Bu bo'limda hali savol yo'q."}, 400);
        return out({title: "Baza" + (b.topic ? " · " + b.topic : ""), items: await withImages(env, items)});
      }

      // vazifa bo'yicha topshirishmi? (muddat, kechikish)
      const hwInfo = async () => { if (b.mode !== "hw") return null; const hw = stu ? await hwOf(env, kind, stu.gid) : JSON.parse(await env.KV.get("hw:" + kind) || "null"); if (!hw) return null;
        return {at: hw.at, late: !!(hw.due && (b.__night || Date.now()) > hw.due)}; }; // kechasi tekshirilsa — topshirilgan vaqti
      const away = b.away && typeof b.away === "object" ? {n: Math.min(99, +b.away.n || 0), s: Math.min(99999, Math.round(+b.away.s || 0))} : null;
      const prof = stu ? await getProfile(env, stu.id) : {h: []};
      const tagLine = () => { const t = prevTags(prof); return t.length ? `\nTags already used for this student's earlier mistakes (reuse EXACTLY the same tag text when a mistake is of the same kind): ${t.join(" | ")}` : ""; };

      // Uyga vazifa va Baza — kechasi (00:00–05:00) tekshiriladi: hozir faqat qabul qilinadi
      if (CAND && (path === "/writing" || path === "/speaking")) { const why = candBlock(CAND, path.slice(1)); if (why) return out({error: why}, 403); if (b.mode === "hw" || (b.mode === "exam" ? !CAND.perms.exam : !CAND.perms.baza)) return out({error: "Bu bo'lim sizning kodingiz uchun ochilmagan."}, 403); }
      if ((path === "/writing" || path === "/speaking") && ["hw", "baza"].includes(b.mode) && !b.__night && !CAND) { // talabgor — darhol tekshiriladi
        if (!stu) return out({error: "Avval kodingiz bilan kiring."}, 401); const kind = path === "/writing" ? "writing" : "speaking";
        if (L(Date.now()).getUTCHours() < 5) return out({error: "⏰ Ertaroq topshirish kerak edi — endi 05:00 dan keyin topshirasiz.", pause: true}, 423);
        if (path === "/writing" && !(b.images || []).length && !b.text) return out({error: "Rasm yuklang."}, 400);
        const clips = path === "/speaking" ? (b.clips || []).filter(c => c.audio) : []; if (path === "/speaking" && !clips.length) return out({error: "Audio yo'q."}, 400);
        const fp = await fpKey(kind, stu, path === "/writing" ? [...(b.images || []).map(i => i.data), b.text || "", (b.ids || []).join(",")] : clips.map(c => c.audio));
        const old = await J(env, fp, null); if (old && old.id) return out({queued: true, id: old.id, dup: true, msg: QMSG(kind)});
        const at = Date.now(), id = `${kind}:${stu.id}:${at}`; const hi = await hwInfo();
        let exp = ""; if (kind === "writing") { const its = await findItems(env, "writing", b.ids || []); exp = [...new Set(its.flatMap(it => it.wtype === "T1" ? ["1.1", "1.2"] : ["2"]))].join(","); } else exp = [...new Set(clips.map(c => c.part))].join(",");
        await env.KV.put("gj:" + id, JSON.stringify({id, kind, sid: stu.id, gid: stu.gid, at, late: !!(hi && hi.late), st: "q", n: 0, b: {...b, __night: at}}), {expirationTtl: 10 * 86400});
        if (env.__kvfull) return out({error: "📦 Server bugungi limitga yetdi — javoblaringiz telefoningizda saqlangan. Soat 05:00 dan keyin shu sahifani oching — o'zi yuboriladi.", kvfull: true}, 503);
        const q = await J(env, "gjl", []); q.push(id); await PUT(env, "gjl", q.slice(-300)); await PUT(env, fp, {id}, {expirationTtl: 3 * 86400});
        await saveProfile(env, stu, {at, k: kind, m: b.mode, t: clean(b.title, 120), tot: 0, max: kind === "writing" ? 0 : 5, q: 1, hw: hi ? hi.at : undefined, [kind === "writing" ? "tasks" : "parts"]: exp});
        await addLog(env, stu.id, [{t: "queued", kind, mode: b.mode, title: clean(b.title, 80)}]);
        return out({queued: true, id, kind, at, msg: QMSG(kind), can_send: !!stu.thread});
      }
      if (path === "/writing") {
        const items = await findItems(env, "writing", b.ids || []);
        const ctx = items.map(it => it.wtype === "T1"
          ? `TASK 1 — ${it.sender}\nEmail:\n${it.email}${it.t11 ? `\nTask 1.1: ${it.t11}` : ""}${it.t12 ? `\nTask 1.2: ${it.t12}` : ""}${it.t11 && it.t12 ? "" : `\n(Only Task ${it.t11 ? "1.1" : "1.2"} is assigned — grade only that task.)`}`
          : `TASK 2 — Essay question: ${it.essay}`).join("\n\n") || "(no question given)";
        const imgs = (b.images || []).slice(0, 8);
        if (!imgs.length && !b.text) return out({error: "Rasm yuklang."}, 400);
        const idem = await idemStart(env, "writing", stu, [...imgs.map(i => i.data), b.text || "", (b.ids || []).join(",")]); if (idem.hit) return out(idem.hit); IDK = idem.k;
        const parts = [{text: ctx}];
        imgs.forEach((im, i) => { parts.push({text: `Photo ${i + 1}:`}); parts.push({inline_data: {mime_type: im.mime || "image/jpeg", data: im.data}}); });
        if (b.text) parts.push({text: "Typed answer:\n" + clean(b.text, 6000)});
        const r = await gemMulti(env, WRITING_SYS + tagLine() + langLine(LG), parts, W_SCHEMA, "tasks"); r.lang = LG; if (LG === "uz") uzResult(r);
        if (!r.tasks || !r.tasks.length) return out({error: "Rasmda javob topilmadi. Yorug' joyda, tekis qilib qayta rasmga oling."}, 422);
        r.tasks.forEach(t => fixTask(t, "writing"));
        { const t1 = items.filter(it => it.wtype === "T1"); // faqat bitta Task berilgan bo'lsa — AI boshqa raqam qo'ysa ham o'shanga yozamiz
          if (t1.length && t1.every(it => !it.t11 && it.t12)) r.tasks.forEach(t => { if (t.task === "1.1") t.task = "1.2"; });
          else if (t1.length && t1.every(it => it.t11 && !it.t12)) r.tasks.forEach(t => { if (t.task === "1.2") t.task = "1.1"; }); }
        r.tasks.forEach(t => fixTask(t, "writing")); // Task raqami almashgan bo'lsa — shkalasi (5/6) qayta qo'yiladi
        { const seen = {}; r.tasks = r.tasks.filter(t => { if (seen[t.task]) { if (t.overall > seen[t.task].overall) Object.assign(seen[t.task], t); return false; } seen[t.task] = t; return true; }); } // bir Task ikki marta kelsa — bittasi
        const expected = items.flatMap(it => it.wtype === "T1" ? (it.t11 || it.t12 ? [it.t11 && "1.1", it.t12 && "1.2"].filter(Boolean) : ["1.1", "1.2"]) : ["2"]); // faqat berilgan Task'lar (masalan, faqat 1.2 — rasmiy xat)
        for (const t of [...new Set(expected)]) if (!r.tasks.some(x => x.task === t))
          r.tasks.push({task: t, max: WMAX[t] || 5, missing: true, on_topic: true, topic_check: "", transcript: "", word_count: 0, errors: [], overall: 0, ideal: "", max_tips: ["Bu Task'ni ham yozing — yozilmagan Task 0 ball oladi."],
            criteria: ["Task Response", "Coherence & Cohesion", "Lexical Resource", "Grammatical Range & Accuracy", "Imlo xato"].map(n => ({name: n, score: 0, comment: "Javob berilmagan."}))});
        r.tasks.sort((a, b) => ["1.1", "1.2", "2"].indexOf(a.task) - ["1.1", "1.2", "2"].indexOf(b.task));
        const v = await verifyIdeals(env, r.tasks.map((t, i) => ({id: String(i), label: "Task " + t.task, max: t.max, context: ctx, text: t.missing ? "" : t.ideal})), W_CRIT);
        v.forEach((x, i) => { r.tasks[i].ideal = x.text; r.tasks[i].ideal_verified = !!x.verified; });
        skillTotal(r, r.tasks, WMAX, "task");
        if (stu) { r.student_name = stu.name; r.repeats = markRepeats(r.tasks.map(t => t.errors), ruleCounts(prof)); }
        r.kind = "writing"; r.ids = (b.ids || []).slice(0, 12).map(String); r.mode = clean(b.mode, 10); r.title = clean(b.title, 120); r.at = +b.__night || Date.now(); r.away = away;
        const hi = await hwInfo(); if (hi) r.late = hi.late;
        const prevW = (prof.h || []).filter(e => e.k === "writing" && !e.q && e.at < r.at).slice(-1)[0]; if (prevW) r.prev = {tot: prevW.tot, max: prevW.max, at: prevW.at};
        const sc = {}; r.tasks.forEach(t => sc["t" + t.task.replace(".", "")] = t.overall);
        r.key = `r:writing:${r.at}`;
        await env.KV.put(r.key, JSON.stringify(r), {metadata: {name: r.student_name, sid: stu ? stu.id : null, gid: stu ? stu.gid : null, grp: await gName(), mode: r.mode, title: r.title, total: r.total, max: r.max, s75: r.s75, off: r.tasks.some(t => t.on_topic === false), miss: r.tasks.some(t => t.missing), late: !!r.late, away, at: r.at, ...sc}});
        if (stu) await saveProfile(env, stu, {at: r.at, k: "writing", m: r.mode, t: r.title, tot: r.total, max: r.max, s75: r.s75, u: Object.fromEntries(r.tasks.filter(t => !t.missing).map(t => [t.task, t.overall])), tasks: r.tasks.filter(t => !t.missing).map(t => t.task).join(","), cr: critAvg(r.tasks.filter(t => !t.missing)), rules: [...new Set(r.tasks.flatMap(t => (t.errors || []).map(e => String(e.rule || "").toLowerCase().trim()).filter(Boolean)))].slice(0, 20), ...(hi ? {hw: hi.at, late: hi.late} : {})});
        r.saved = true; r.can_send = !!(stu && (stu.thread || CAND)); if (CAND) { r.cand = 1; await candUse(env, CAND.id, "writing"); }
        if (stu) await addLog(env, stu.id, [{t: "graded", kind: "writing", mode: r.mode, title: r.title, score: r.total, max: r.max}]);
        await idemDone(env, idem, r.key); IDK = null;
        return out(r);
      }

      if (path === "/speaking") {
        const clips = (b.clips || []).slice(0, 12).filter(c => c.audio);
        if (!clips.length) return out({error: "Audio yo'q."}, 400);
        const idem = await idemStart(env, "speaking", stu, clips.map(c => c.audio)); if (idem.hit) return out(idem.hit); IDK = idem.k;
        const parts = [];
        clips.forEach((c, i) => { parts.push({text: `Clip ${i + 1} — Part ${c.part} — Question: ${clean(c.question, 800)}${c.empty ? " (the recording is almost empty)" : ""}`}); parts.push({inline_data: {mime_type: (c.mime || "audio/webm").split(";")[0], data: c.audio}}); });
        const r = await gemMulti(env, SPEAKING_SYS + tagLine() + langLine(LG), parts, S_SCHEMA, "parts"); r.lang = LG; if (LG === "uz") uzResult(r);
        r.parts = r.parts || [];
        r.parts.forEach(p => { const m = String(p.part || "").match(/1\s*[.,]\s*([12])|\b([23])\b/); p.part = m ? (m[1] ? "1." + m[1] : m[2]) : String(p.part || "").replace(/part/ig, "").trim(); }); // "Part 1.1" → "1.1"
        { const seen = {}; r.parts = r.parts.filter(p => { if (seen[p.part]) { const a = seen[p.part]; a.transcript = [a.transcript, p.transcript].filter(Boolean).join(" / "); a.errors = [...(a.errors || []), ...(p.errors || [])]; a.unanswered = [...(a.unanswered || []), ...(p.unanswered || [])]; return false; } seen[p.part] = p; return true; }); } // bir Part ikki marta kelsa — birlashtiriladi
        const nq = {}; clips.forEach(c => nq[c.part] = (nq[c.part] || 0) + 1);
        const emptyQ = {}; clips.forEach(c => { if (c.empty) (emptyQ[c.part] = emptyQ[c.part] || []).push(c.question); });
        for (const pt of Object.keys(nq)) if (!r.parts.some(x => x.part === pt))
          r.parts.push({part: pt, question: clips.filter(c => c.part === pt).map(c => c.question).join(" / "), transcript: "[javob yo'q]", unanswered: clips.filter(c => c.part === pt).map(c => c.question), max: SMAX[pt] || 5, errors: [], criteria: ["Fluency & Coherence", "Lexical Resource", "Grammatical Range & Accuracy", "Pronunciation", "Task Response"].map(n => ({name: n, score: 0, comment: "Javob berilmagan."})), overall: 0, ideal: "", max_tips: ["Har bir savolga javob bering — jim qolgan savol 0 ball oladi."]});
        r.parts.sort((a, b) => SPARTS.indexOf(a.part) - SPARTS.indexOf(b.part));
        for (const p of r.parts) {
          fixTask(p, "speaking"); const M = p.max;
          const un = [...new Set([...(p.unanswered || []), ...(emptyQ[p.part] || [])])]; p.unanswered = un;
          const tot = Math.max(nq[p.part] || 1, p.part === "2" ? 3 : 1), ans = Math.max(0, tot - un.length);
          if (un.length) {
            const tr = p.criteria.find(c => /task/i.test(c.name));
            // rasmiy mezon: 3 ta savoldan 2 tasiga javob — ko'pi bilan 3 ball, 1 tasiga — 1 ball; Part 3 da javob yo'q — 0
            const cap = ans <= 0 ? 0 : tot >= 3 ? (ans >= 3 ? M : ans === 2 ? 3 : 1) : half(M * ans / tot, M);
            if (cap <= 0) { p.criteria.forEach(c => { c.score = 0; c.comment = "Javob berilmagan. " + c.comment; }); p.overall = 0; }
            else { if (tr) { tr.score = Math.min(tr.score, cap); tr.comment = `${un.length} ta savolga javob bermadingiz — har bir savolga javob bering. ` + tr.comment; }
                   p.overall = Math.min(p.overall, cap); }
          }
        }
        const v = await verifyIdeals(env, (r.parts || []).map((p, i) => ({id: String(i), label: "Part " + p.part, max: p.max, context: p.question, text: p.overall > 0 ? p.ideal : ""})), S_CRIT.replace(/"Pronunciation"[^,]*,/, ""));
        v.forEach((x, i) => { r.parts[i].ideal = x.text; r.parts[i].ideal_verified = !!x.verified; });
        { // so'ralgan, lekin natijada yo'q qism (javob berilmagan) — 0 ball bilan qo'shiladi, jami 21 dan hisoblanadi
          const asked = [...new Set((b.clips || []).map(c => String(c.part || "")).filter(x => SMAX[x]))];
          for (const pt of asked) if (!r.parts.some(x => x.part === pt))
            r.parts.push({part: pt, max: SMAX[pt], missing: true, question: "", transcript: "", unanswered: [], errors: [], overall: 0, ideal: "", max_tips: ["Bu qismga ham javob bering — javobsiz qism 0 ball oladi."],
              criteria: ["Fluency & Coherence", "Lexical Resource", "Grammatical Range & Accuracy", "Pronunciation", "Task Response"].map(n => ({name: n, score: 0, comment: "Javob berilmagan."}))});
          r.parts.sort((x, y) => ["1.1", "1.2", "2", "3"].indexOf(x.part) - ["1.1", "1.2", "2", "3"].indexOf(y.part)); }
        skillTotal(r, r.parts, SMAX, "part"); r.overall = r.total; // overall = qismlar yig'indisi
        r.kind = "speaking"; r.ids = (b.ids || []).slice(0, 12).map(String); r.student_name = stu ? stu.name : (clean(b.name, 80) || "Noma'lum"); r.mode = clean(b.mode, 10); r.title = clean(b.title, 120); r.at = +b.__night || Date.now(); r.away = away;
        if (stu) r.repeats = markRepeats(r.parts.map(p => p.errors), ruleCounts(prof));
        const hi = await hwInfo(); if (hi) r.late = hi.late;
        const prevS = (prof.h || []).filter(e => e.k === "speaking" && !BAD_SP(e) && !e.q && e.at < r.at).slice(-1)[0]; if (prevS) r.prev = {tot: prevS.tot, max: prevS.max, at: prevS.at};
        r.audio_key = `aud:${r.at}`; r.audio_until = r.at + 86400000; r.key = `r:speaking:${r.at}`;
        await env.KV.put(r.audio_key, JSON.stringify(clips.map(c => ({mime: c.mime, audio: c.audio}))), {expirationTtl: 86400});
        await env.KV.put(r.key, JSON.stringify(r), {metadata: {name: r.student_name, sid: stu ? stu.id : null, gid: stu ? stu.gid : null, grp: await gName(), mode: r.mode, title: r.title, total: r.total, max: r.max, s75: r.s75, ...Object.fromEntries((r.parts || []).map(p => ["p" + p.part.replace(".", ""), p.overall])), parts: (r.parts || []).map(p => p.part).join(","), miss: (r.parts || []).some(p => (p.unanswered || []).length), late: !!r.late, away, at: r.at}});
        if (stu) await saveProfile(env, stu, {at: r.at, k: "speaking", m: r.mode, t: r.title, tot: r.total, max: r.max, s75: r.s75, u: Object.fromEntries((r.parts || []).filter(p => !p.missing).map(p => [p.part, p.overall])), parts: (r.parts || []).map(p => p.part).join(","), cr: critAvg(r.parts), rules: [...new Set(r.parts.flatMap(p => (p.errors || []).map(e => String(e.rule || "").toLowerCase().trim()).filter(Boolean)))].slice(0, 20), ...(hi ? {hw: hi.at, late: hi.late} : {})});
        r.saved = true; r.can_send = !!(stu && (stu.thread || CAND)); if (CAND) { r.cand = 1; await candUse(env, CAND.id, "speaking"); } await idemDone(env, idem, r.key); IDK = null;
        if (stu) { await addLog(env, stu.id, [{t: "graded", kind: "speaking", mode: r.mode, title: r.title, score: r.total, max: r.max, pron: (r.pron || []).length}]);
          if (stu.thread && r.mode === "exam" && (r.pron || []).length) await PUT(env, "pq:" + r.at, {sid: stu.id, gid: stu.gid, words: r.pron.map(p => p.word)}, {expirationTtl: 2 * 86400}); }
        return out(r);
      }

      if (path === "/pron") {
        if (!b.audio || !b.word) return out({error: "So'z yoki audio yo'q."}, 400);
        const pk = `pa:${clean(b.rk || ((stu ? stu.id : "x") + ":" + dayKey()), 80)}:${norm(b.word).slice(0, 40)}`; const pv = String(await env.KV.get(pk) || "0").split("|"); const used = +pv[0] || 0, best = pv[1] !== undefined && pv[1] !== "" ? +pv[1] : null;
        if (used >= 3) return out({error: "Bu so'z uchun 3 ta urinish tugadi.", left: 0, limit: true, best}, 403);
        const r = await gemini(env, PRON_SYS, [{text: `Target word: "${clean(b.word, 60)}"`}, {inline_data: {mime_type: (b.mime || "audio/webm").split(";")[0], data: b.audio}}], P_SCHEMA, 0.1, true); // AI xato bersa — urinish sarflanmaydi
        r.score = Math.max(0, Math.min(100, Math.round(+r.score || 0))); r.left = 2 - used; const nb = best == null ? r.score : Math.max(best, r.score);
        await env.KV.put(pk, (used + 1) + "|" + nb, {expirationTtl: 7 * 86400}); r.best = nb;
        return out(r);
      }
      return out({error: "Noma'lum manzil."}, 404);
    } catch (e) { if (IDK) try { await env.KV.delete(IDK); } catch (_) {}
      return out({error: (e.busy ? "BUSY: " : "AI xatosi: ") + e.message.replace(/^BUSY: /, ""), busy: !!e.busy}, e.busy ? 503 : 502); }
  }
};

/* ================= 🎧 LISTENING XONA (quloqchinlar bilan sinf) =================
   Har xona — bitta Durable Object (kod: 6 raqam). Audio xona ichida bo'laklab saqlanadi (8 soatda o'chadi).
   O'qituvchi: /lr/new (tcode) → tkey; audio yuklaydi; WebSocket orqali Play/Pauza beradi.
   O'quvchi: kod (QR) → ism → audio oldindan yuklanadi → ovoz tekshiruvi → «Tayyorman» → hammasi bir vaqtda eshitadi. */
const LR_TTL = 8 * 3600e3, LR_CH = 1 << 20, LR_KCH = 4 << 20, LR_MAXT = 12;
const lrMeta = t => t ? {id: t.id, name: t.name, size: t.size, v: t.v} : null;
async function lrRoute(req, env, url, path, cors){
  const H0 = {...cors, "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "content-type, x-k"};
  const js = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {...H0, "content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});
  if (req.method === "OPTIONS") return new Response(null, {headers: H0});
  if (!env.LROOM) return js({error: "Listening xona hali yoqilmagan."}, 503);
  if (path === "/lr/new" && req.method === "POST") {
    let b = {}; try { b = await req.json(); } catch {}
    const tc = String(b.tcode || "").trim(); const ts = await getTeachers(env);
    const TT = env.TEACHER_CODE && tc === env.TEACHER_CODE ? {admin: true, name: "Bosh admin"} : (() => { const t = /^\d{6}$/.test(tc) && ts.find(x => x.code === tc); return t ? {admin: false, t, name: t.name} : null; })();
    if (!TT) return js({error: "O'qituvchi kodi noto'g'ri."}, 401);
    const myGid = (await getGroups(env)).filter(g => g.active !== false && (TT.admin || (TT.t.groups || []).includes(g.id))).map(g => g.id);
    const gids = (b.gids || []).map(String).filter(x => myGid.includes(x));
    const gs = await getGroups(env); const roster = (await getStudents(env)).filter(s => gids.includes(s.gid) && !s.frozen && !s.left).map(s => ({n: s.name, g: (gs.find(x => x.id === s.gid) || {}).title || ""})).sort((x, y) => x.n.localeCompare(y.n));
    for (let i = 0; i < 6; i++) { const code = String(100000 + Math.floor(Math.random() * 900000)); const stub = env.LROOM.get(env.LROOM.idFromName(code));
      const tkey = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join("");
      const r = await stub.fetch("https://lr/init", {method: "POST", body: JSON.stringify({code, tkey, title: clean(b.title || "Listening", 80), by: TT.name, roster})});
      if (r.status === 200) return js({ok: true, code, tkey}); }
    return js({error: "Xona ochib bo'lmadi, qayta urinib ko'ring."}, 500);
  }
  const m = path.match(/^\/lr\/(\d{6})\/(info|audio|ws|close|poll|log|track)$/); if (!m) return js({error: "Topilmadi."}, 404);
  if (m[2] === "audio" && req.method === "GET") { // 🚀 audio KV'dan (Cloudflare chekkasida keshlanadi) — 100+ o'quvchi bir vaqtda yuklasa ham xona serveri bo'g'ilmaydi
    const t = (url.searchParams.get("t") || "").replace(/\D/g, ""); const meta = t ? await env.KV.get(`lram:${m[1]}:${t}`, {type: "json"}).catch(() => null) : null;
    if (meta && meta.n) { const kv = env.KV; let i = 0;
      const body = new ReadableStream({async pull(c){ if (i >= meta.n) return c.close(); const b = await kv.get(`lra:${m[1]}:${t}:${meta.v}:${i}`, {type: "arrayBuffer", cacheTtl: 3600}); if (!b) return c.error(new Error("chunk")); c.enqueue(new Uint8Array(b)); i++; }});
      return new Response(body, {headers: {...H0, "content-type": meta.type || "audio/mpeg", "content-length": String(meta.size), "cache-control": "public, max-age=28800"}}); } }
  const stub = env.LROOM.get(env.LROOM.idFromName(m[1]));
  const r = await stub.fetch(new Request("https://lr/" + m[2] + url.search, req));
  if (m[2] === "ws") return r;
  const h = new Headers(r.headers); for (const [k, v] of Object.entries(H0)) h.set(k, v); return new Response(r.body, {status: r.status, headers: h});
}
export class LRoom {
  constructor(ctx, env){ this.ctx = ctx; this.env = env; this.S = ctx.storage; }
  async st(){ if (!this._st) { this._st = await this.S.get("st") || null; const s = this._st; if (s && !s.tracks) { s.tracks = s.audio ? [{...s.audio, id: 1, old: 1}] : []; s.cur = s.tracks.length ? 1 : 0; s.tn = s.tracks.length; s.logs = []; } } return this._st; }
  async save(){ await this.S.put("st", this._st); }
  pub(st){ return {tracks: st.tracks.map(lrMeta), cur: st.cur, audio: lrMeta(st.tracks.find(t => t.id === st.cur))}; }
  async fetch(req){
    const url = new URL(req.url); const p = url.pathname.slice(1); const js = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {"content-type": "application/json; charset=utf-8"}});
    if (p === "init") { const st = await this.st(); if (st && Date.now() - st.at < LR_TTL) return js({error: "band"}, 409);
      await this.S.deleteAll(); const b = await req.json(); this._st = {code: b.code, tkey: b.tkey, title: b.title, by: b.by, roster: b.roster || [], at: Date.now(), tracks: [], cur: 0, tn: 0, play: {on: false, pos: 0, at: 0, tr: 0}, stu: {}, logs: []};
      await this.save(); await this.S.setAlarm(Date.now() + LR_TTL); return js({ok: true}); }
    const st = await this.st(); if (!st || Date.now() - st.at > LR_TTL) return js({error: "Bunday xona yo'q yoki yopilgan."}, 404);
    const isT = (req.headers.get("x-k") || url.searchParams.get("k")) === st.tkey, now = Date.now();
    if (p === "info") return js({ok: true, title: st.title, by: st.by, roster: st.roster, ...this.pub(st), play: st.play, now});
    if (p === "audio" && req.method === "PUT") { if (!isT) return js({error: "Ruxsat yo'q."}, 403);
      const buf = new Uint8Array(await req.arrayBuffer()); if (!buf.length || buf.length > 60e6) return js({error: "Bitta audio 60 MB dan oshmasin."}, 400);
      const rep = +url.searchParams.get("rep") || 0; if (!rep && st.tracks.length >= LR_MAXT) return js({error: `Ko'pi bilan ${LR_MAXT} ta audio.`}, 400);
      const old = rep ? st.tracks.find(t => t.id === rep) : null; const id = old ? old.id : ++st.tn, v = now;
      const n = Math.ceil(buf.length / LR_CH); for (let i = 0; i < n; i++) await this.S.put(`t${id}_${i}`, buf.slice(i * LR_CH, (i + 1) * LR_CH));
      const tr = {id, name: clean(url.searchParams.get("name") || "audio", 80), type: req.headers.get("content-type") || "audio/mpeg", size: buf.length, n, v};
      if (old) Object.assign(old, tr); else st.tracks.push(tr); if (!st.cur) { st.cur = id; st.play = {on: false, pos: 0, at: 0, tr: id}; }
      try { const kn = Math.ceil(buf.length / LR_KCH); for (let i = 0; i < kn; i++) await this.env.KV.put(`lra:${st.code}:${id}:${v}:${i}`, buf.slice(i * LR_KCH, (i + 1) * LR_KCH), {expirationTtl: 9 * 3600});
        await this.env.KV.put(`lram:${st.code}:${id}`, JSON.stringify({n: kn, v, size: buf.length, type: tr.type}), {expirationTtl: 9 * 3600}); } catch (e) { console.log("lr kv", e.message); } // KV ishlamasa — xona serveri o'zi beradi
      await this.save(); this.cast({t: "tracks", ...this.pub(st), play: st.play}); this.tcast(); return js({ok: true, id}); }
    if (p === "audio" && req.method === "DELETE") { if (!isT) return js({error: "Ruxsat yo'q."}, 403); const id = +url.searchParams.get("t") || 0; const t = st.tracks.find(x => x.id === id); if (!t) return js({error: "Topilmadi."}, 404);
      st.tracks = st.tracks.filter(x => x.id !== id); for (let i = 0; i < t.n; i++) await this.S.delete(`t${id}_${i}`); try { await this.env.KV.delete(`lram:${st.code}:${id}`); } catch (e) {}
      if (st.cur === id) { st.cur = st.tracks.length ? st.tracks[0].id : 0; st.play = {on: false, pos: 0, at: 0, tr: st.cur}; }
      await this.save(); this.cast({t: "tracks", ...this.pub(st), play: st.play}); this.cast({t: "play", play: st.play, now}); this.tcast(); return js({ok: true}); }
    if (p === "audio") { const id = +url.searchParams.get("t") || st.cur; const a = st.tracks.find(x => x.id === id); if (!a) return js({error: "Audio hali yuklanmagan."}, 404); const S = this.S, pre = a.old ? "a" : `t${id}_`;
      let i = 0; const body = new ReadableStream({async pull(c){ if (i >= a.n) return c.close(); c.enqueue(await S.get(pre + i)); i++; }});
      return new Response(body, {headers: {"content-type": a.type, "content-length": String(a.size), "cache-control": "private, max-age=28800"}}); }
    if (p === "close") { if (!isT) return js({error: "Ruxsat yo'q."}, 403); this.cast({t: "close"}); for (const w of this.ctx.getWebSockets()) try { w.close(1000, "closed"); } catch {}
      for (const t of st.tracks) try { await this.env.KV.delete(`lram:${st.code}:${t.id}`); } catch (e) {} await this.S.deleteAll(); this._st = null; return js({ok: true}); }
    if (p === "log" && req.method === "POST") { let b = {}; try { b = await req.json(); } catch {} // 📋 o'quvchi telefonidagi xato — o'qituvchi ko'radi
      st.logs = [{at: now, n: clean(b.n || "?", 60), e: clean(b.e || "", 200), ua: clean(b.ua || "", 160)}, ...(st.logs || [])].slice(0, 40); await this.save(); this.tcast(); return js({ok: true}); }
    if (p === "poll") { const id = clean(url.searchParams.get("id") || "", 40); if (!id) return js({error: "id"}, 400); // 🔁 WebSocket o'tmaydigan tarmoqlar uchun zaxira yo'l
      const q = url.searchParams; const nw = !st.stu[id]; const x = st.stu[id] = st.stu[id] || {n: clean(q.get("n") || "?", 60), g: clean(q.get("g") || "", 60), at: now};
      const before = JSON.stringify([x.ld, x.snd, x.rdy, x.on]); if (q.has("ld")) x.ld = Math.max(0, Math.min(100, +q.get("ld") || 0)); if (q.has("snd")) x.snd = +q.get("snd") ? 1 : 0; if (q.has("rdy")) x.rdy = +q.get("rdy") ? 1 : 0;
      x.pa = now; x.seen = now; if (!this.ctx.getWebSockets("s").some(w => (w.deserializeAttachment() || {}).id === id)) x.via = "poll"; x.on = 1; if (nw || before !== JSON.stringify([x.ld, x.snd, x.rdy, x.on])) { await this.save(); this.tcast(); }
      if (x.kick) return js({t: "kick"}); return js({ok: true, play: st.play, now, ...this.pub(st)}); }
    if (p === "ws") { if (req.headers.get("Upgrade") !== "websocket") return js({error: "WebSocket kerak."}, 426);
      const role = isT ? "t" : "s"; const pair = new WebSocketPair(); const id = role === "t" ? "t" : (clean(url.searchParams.get("id") || "", 40) || crypto.randomUUID());
      this.ctx.acceptWebSocket(pair[1], [role]); pair[1].serializeAttachment({role, id});
      if (role === "s") { const x = st.stu[id] = st.stu[id] || {n: clean(url.searchParams.get("n") || "?", 60), g: clean(url.searchParams.get("g") || "", 60), at: now}; x.on = 1; x.seen = now; x.via = "ws"; delete x.kick; await this.save(); }
      pair[1].send(JSON.stringify({t: "hello", role, id, title: st.title, play: st.play, now, ...this.pub(st), ...(role === "t" ? {stu: st.stu, logs: st.logs || []} : {})}));
      this.tcast(); return new Response(null, {status: 101, webSocket: pair[0]}); }
    return js({error: "?"}, 404);
  }
  cast(o, tag){ const s = JSON.stringify(o); for (const w of this.ctx.getWebSockets(tag)) try { w.send(s); } catch {} }
  tcast(){ if (this._tc) return; this._tc = setTimeout(() => { this._tc = 0; const st = this._st; if (!st) return; const now = Date.now(); // 100 kishi — o'qituvchiga yangilanish 0,6 s da bir marta
    const on = new Set(this.ctx.getWebSockets("s").map(w => (w.deserializeAttachment() || {}).id)); for (const [k, x] of Object.entries(st.stu)) x.on = on.has(k) || (x.pa && now - x.pa < 9000) ? 1 : 0;
    this.cast({t: "stu", stu: st.stu, logs: st.logs || []}, "t"); }, 600); }
  async webSocketMessage(ws, raw){
    let m; try { m = JSON.parse(raw); } catch { return; } const a = ws.deserializeAttachment() || {}; const st = await this.st(); if (!st) return;
    if (m.t === "ping") return ws.send(JSON.stringify({t: "pong", c: m.c, s: Date.now()}));
    if (a.role === "s") { const x = st.stu[a.id]; if (!x) return; if ("ld" in m) x.ld = Math.max(0, Math.min(100, +m.ld || 0)); if ("snd" in m) x.snd = m.snd ? 1 : 0; if ("rdy" in m) x.rdy = m.rdy ? 1 : 0; if ("lag" in m) x.lag = Math.round(+m.lag || 0); x.seen = Date.now(); await this.save(); return this.tcast(); }
    if (a.role !== "t") return; const now = Date.now(), P = st.play, cur = () => P.on ? P.pos + Math.max(0, now - P.at) / 1000 : P.pos;
    if (m.t === "play") { st.play = {on: true, pos: Math.max(0, +(m.pos ?? cur()) || 0), at: now + 1500, tr: st.cur}; }
    else if (m.t === "pause") { st.play = {on: false, pos: Math.max(0, cur()), at: 0, tr: st.cur}; }
    else if (m.t === "seek") { const pos = Math.max(0, (m.abs != null ? +m.abs : cur() + (+m.d || 0))); st.play = P.on ? {on: true, pos, at: now + 1200, tr: st.cur} : {on: false, pos, at: 0, tr: st.cur}; }
    else if (m.t === "track") { const id = +m.id || 0; if (!st.tracks.some(t => t.id === id)) return; st.cur = id; st.play = {on: false, pos: 0, at: 0, tr: id}; this.cast({t: "tracks", ...this.pub(st), play: st.play}); }
    else if (m.t === "kick") { const x = st.stu[m.id]; if (x && x.via === "poll") x.kick = 1; else delete st.stu[m.id]; for (const w of this.ctx.getWebSockets("s")) if ((w.deserializeAttachment() || {}).id === m.id) try { w.send(JSON.stringify({t: "kick"})); w.close(1000, "kick"); } catch {} await this.save(); return this.tcast(); }
    else return;
    await this.save(); this.cast({t: "play", play: st.play, now});
  }
  async webSocketClose(ws){ try { ws.close(); } catch {} await this.st(); this.tcast(); }
  async webSocketError(ws){ await this.st(); this.tcast(); }
  async alarm(){ this.cast({t: "close"}); await this.S.deleteAll(); this._st = null; }
}
export default WORKER;
