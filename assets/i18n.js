(()=>{ // faqat tarjima (sayt menyusi yo'q sahifalar: o'yinlar) — til site.js bilan bir xil (localStorage 'aok-lang')
try{const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const html=document.documentElement;const I={lang:LS.get('aok-lang')||'uz',d:{},orig:new WeakMap()};window.AOK_I18N=I;
// ---- tarjima: lug'at (assets/i18n/en.json, ru.json) — matn tugunlari va placeholder/title; dinamik matn ham (MutationObserver) ----
const base=(document.querySelector('script[src*="i18n.js"]')||{}).src||'';const I18N_URL=l=>base.replace(/i18n\.js(\?.*)?$/,'i18n/'+l+'.json$1');
const norm=s=>s.replace(/\s+/g,' ').trim();
let busy=false,PRX=null;const UZT=/[oOgG]['ʻ’`][a-z]|\b(va|bilan|uchun|ta|yoki|hali|kerak|emas|savol\w*|javob\w*|natija\w*|vazifa\w*|tekshir\w*|qiling|bering|yozing|toping|tanlang|qoldi|bor|yo'q)\b/i;
function partial(k){if(!UZT.test(k))return null;if(PRX===null){const ks=Object.keys(I.d).filter(x=>x.length>=4).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));PRX=ks.length?new RegExp("(?<![\\p{L}'ʻ’])(?:"+ks.join('|')+")(?![\\p{L}'ʻ’])","gu"):false}
  if(!PRX)return null;let hit=false;const out=k.replace(PRX,m=>{hit=true;return I.d[m]});return hit?out:null}
function trNode(n){if(n.nodeType===3){const p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(p.tagName)||p.closest('[data-noi18n],.bnav,.drw'))return;
   let o=I.orig.get(n);const curv=n.nodeValue;if(o!=null&&curv!==o&&curv!==n._tv){o=curv;I.orig.set(n,o)}if(o==null)o=curv; // JS matnni o'zgartirgan bo'lsa — yangi asl matn
   if(I.lang==='uz'){if(curv!==o)n.nodeValue=o;return}
   const k=norm(o);if(!k||!/[a-zA-Z]/.test(k))return;const v=I.d[k];
   const v2=v!=null?v:partial(k);
   if(v2!=null){I.orig.set(n,o);const nv=o.match(/^\s*/)[0]+v2+o.match(/\s*$/)[0];n._tv=nv;if(curv!==nv)n.nodeValue=nv}else if(curv!==o)n.nodeValue=o}
 else if(n.nodeType===1){if(/^(SCRIPT|STYLE)$/.test(n.tagName))return;for(const a of ['placeholder','title','aria-label']){if(!n.hasAttribute(a))continue;const ka='data-i18n-'+a;const o=n.getAttribute(ka)??n.getAttribute(a);const v=I.lang==='uz'?null:I.d[norm(o)];
   if(v!=null){if(!n.hasAttribute(ka))n.setAttribute(ka,o);n.setAttribute(a,v)}else if(n.hasAttribute(ka)&&I.lang==='uz'){n.setAttribute(a,o)}}
   for(const c of n.childNodes)trNode(c)}}
const trAll=()=>{busy=true;try{trNode(document.body);const tt=document.querySelector('title');if(tt)trNode(tt)}finally{busy=false}};
async function setLang(l){I.lang=l;LS.set('aok-lang',l==='uz'?null:l);html.lang=l;
  PRX=null;if(l!=='uz'){try{const r=await fetch(I18N_URL(l));I.d=r.ok?await r.json():{}}catch(e){I.d={}}}else I.d={};
  trAll();document.dispatchEvent(new CustomEvent('aok-lang',{detail:l}))}
new MutationObserver(ms=>{if(busy||I.lang==='uz')return;busy=true;try{for(const m of ms){if(m.type==='characterData')trNode(m.target);else m.addedNodes.forEach(trNode)}}finally{busy=false}}).observe(document.body,{subtree:true,childList:true,characterData:true});
if(I.lang!=='uz')setLang(I.lang);
}catch(e){console.log('i18n',e)}})();
