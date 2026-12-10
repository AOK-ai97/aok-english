# Baholash tahlili — FAQAT umumiy raqamlar (ism, matn, transkript chiqmaydi)
import json, statistics as st, collections as C
W75={0:0,0.5:10,1:11,1.5:13,2:15,2.5:18,3:21,3.5:23,4:26,4.5:29,5:32,5.5:35,6:38,6.5:40,7:42,7.5:43,8:45,8.5:47,9:49,9.5:50,10:51,10.5:53,11:54,11.5:56,12:57,12.5:59,13:61,13.5:62,14:63,14.5:65,15:67,15.5:69,16:72,16.5:74,17:75}
S75={0:0,0.5:10,1:11,1.5:13,2:15,2.5:17,3:19,3.5:21,4:23,4.5:24,5:26,5.5:27,6:29,6.5:30,7:32,7.5:33,8:35,8.5:37,9:38,9.5:39,10:40,10.5:42,11:43,11.5:45,12:46,12.5:47,13:49,13.5:50,14:51,14.5:52,15:54,15.5:56,16:57,16.5:59,17:61,17.5:63,18:64,18.5:65,19:67,19.5:69,20:71,20.5:73,21:75}
lvl=lambda x:"C1" if x>=65 else "B2" if x>=51 else "B1" if x>=38 else "<B1"
fl=lambda x:int(x*2)/2
TARGET={"1.1":50,"1.2":120,"2":180}
MX={"writing":{"1.1":5,"1.2":6,"2":6},"speaking":{"1.1":5,"1.2":5,"2":5,"3":6}}
def crit(u,key):
    for c in u.get("crit",[]):
        if key in c["n"].lower(): return c["s"]
    return None
def alt(u,kind):
    """Muqobil (yaxlit) bal: til darajasi (Lexis/Grammar) bandni belgilaydi, Task Response cheklaydi; o'rtacha emas"""
    cs=[c["s"] for c in u.get("crit",[])]
    if not cs: return u["overall"]
    lex,gr,tr=crit(u,"lexical"),crit(u,"gramm"),crit(u,"task")
    base=min(x for x in [lex,gr] if x is not None) if (lex is not None or gr is not None) else st.median(cs)
    if tr is not None: base=min(base,tr+0.5)
    return min(u["max"],fl(base))
def pct(a,b): return f"{100*a/b:.0f}%" if b else "-"
for kind,T in (("writing",W75),("speaking",S75)):
    try: R=json.load(open(kind+".json"))
    except Exception as e: print(kind,"o'qilmadi",e); continue
    R=[r for r in R if r.get("units")]
    for r in R:
        for u in r["units"]:
            u["max"]=u.get("max") or MX[kind].get(str(u.get("u")),5); u["overall"]=u.get("overall") or 0; u["crit"]=[c for c in (u.get("crit") or []) if c.get("s") is not None]
    print(f"\n===== {kind.upper()} — {len(R)} ta natija =====")
    full=[r for r in R if r.get("s75") is not None]
    if full:
        print("To'liq ishlar (75 ballik):",len(full),"· o'rtacha",round(st.mean(r["s75"] for r in full),1),"· mediana",st.median(r["s75"] for r in full))
        print("Daraja taqsimoti (AI):",dict(C.Counter(lvl(r["s75"]) for r in full)))
        a=[T.get(fl(sum(alt(u,kind) for u in r["units"])),0) for r in full]
        print("Daraja taqsimoti (muqobil yaxlit hisob):",dict(C.Counter(lvl(x) for x in a)),"· o'rtacha",round(st.mean(a),1))
    print("Rejimlar:",dict(C.Counter(r.get("mode") or "-" for r in R)))
    by=C.defaultdict(list)
    for r in R:
        for u in r["units"]:
            if not u.get("missing"): by[u["u"]].append(u)
    for k in sorted(by):
        U=by[k]; M=U[0]["max"]; ov=[u["overall"] for u in U]; al=[alt(u,kind) for u in U]
        print(f"\n-- {k} (max {M}) · {len(U)} ta")
        print("  AI bal taqsimoti:",dict(sorted(C.Counter(ov).items())),"· o'rtacha",round(st.mean(ov),2))
        print("  Muqobil yaxlit:",dict(sorted(C.Counter(al).items())),"· o'rtacha",round(st.mean(al),2),"· farq",round(st.mean(ov)-st.mean(al),2))
        names=C.OrderedDict()
        for u in U:
            for c in u.get("crit",[]): names.setdefault(c["n"],[]).append(c["s"])
        print("  Mezonlar o'rtachasi:",{n:round(st.mean(v),2) for n,v in names.items()})
        diff=[max(c["s"] for c in u["crit"])-min(c["s"] for c in u["crit"]) for u in U if u.get("crit")]
        if diff: print("  Mezonlar orasidagi tarqoqlik (max-min) o'rtacha:",round(st.mean(diff),2))
        if kind=="writing":
            tg=TARGET.get(k,0); short=[u for u in U if u.get("wc") and u["wc"]<0.8*tg]
            print("  Hajmi 80% dan kam:",len(short),"ta · ulardan AI bali ≥",round(M*0.6,1),":",sum(1 for u in short if u["overall"]>=M*0.6))
            e100=[(u["nerr"]/max(u["wc"],1)*100,u["overall"]) for u in U if u.get("wc")]
            for lo,hi in ((0,5),(5,10),(10,20),(20,999)):
                g=[o for e,o in e100 if lo<=e<hi]
                if g: print(f"  Xato/100 so'z {lo}-{hi if hi<999 else '∞'}: {len(g)} ta, AI o'rtacha bal {round(st.mean(g),2)}")
            np=[u for u in U if any(s and s.lower() not in ("answered","yes","full","done") for s in u.get("pts",[]))]
            print("  Kamida 1 ta talab javobsiz/qisman:",len(np),"ta · ularning AI o'rtacha bali",round(st.mean([u["overall"] for u in np]),2) if np else "-")
            print("  Talab statuslari:",dict(C.Counter(s for u in U for s in u.get("pts",[]))))
        else:
            un=[u for u in U if u.get("unanswered")]
            print("  Javobsiz savolli:",len(un),"ta · AI o'rtacha",round(st.mean([u["overall"] for u in un]),2) if un else "-")
            wl=[len(str(u.get("transcript","")).split()) for u in U]
            print("  Transkript uzunligi (so'z) mediana:",st.median(wl))
            for lo,hi in ((0,30),(30,60),(60,120),(120,9999)):
                g=[u["overall"] for u,w in zip(U,wl) if lo<=w<hi]
                if g: print(f"  {lo}-{hi if hi<9999 else '∞'} so'z: {len(g)} ta, AI o'rtacha {round(st.mean(g),2)}")
    # o'quvchilar bo'yicha (anonim): eng past va eng yuqori o'rtacha
    ps=C.defaultdict(list)
    for r in full: ps[r.get("name")].append(r["s75"])
    m=sorted(round(st.mean(v)) for v in ps.values())
    if m: print("\nO'quvchilar soni (to'liq ish):",len(m),"· o'quvchi o'rtachalari (anonim, o'sish tartibida):",m)
# qo'shimcha: rejim bo'yicha (uyda/imtihon) va 1.1 da talab javobsiz bo'lsa ham 3 dan yuqori
for kind in ("writing","speaking"):
    try: R=[r for r in json.load(open(kind+".json")) if r.get("units")]
    except Exception: continue
    print(f"\n##### {kind.upper()} — rejim bo'yicha (0 ballar chiqarilgan)")
    for md in sorted(set(r.get("mode") or "-" for r in R)):
        by=C.defaultdict(list)
        for r in R:
            if (r.get("mode") or "-")!=md: continue
            for u in r["units"]:
                if not u.get("missing") and (u.get("overall") or 0)>0: by[str(u["u"])].append(u["overall"])
        print(" ",md,{k:(len(v),round(st.mean(v),2)) for k,v in sorted(by.items()) if v})
    if kind=="writing":
        U=[u for r in R for u in r["units"] if str(u.get("u"))=="1.1" and any(s in("miss","partial") for s in (u.get("pts") or []))]
        print("  1.1: talab javobsiz/qisman, lekin bal >3:",sum(1 for u in U if (u.get("overall") or 0)>3),"/",len(U))
        U=[u for r in R for u in r["units"] if str(u.get("u")) in("1.2","2") and (u.get("overall") or 0)>=3.5]
        print("  1.2/2 da ≥3.5 (B2 band) olganlar:",len(U),"· ularning xato/100 so'z mediana:",round(st.median([u["nerr"]/max(u.get("wc") or 1,1)*100 for u in U]),1) if U else "-","· so'zlar mediana:",st.median([u.get("wc") or 0 for u in U]) if U else "-")
