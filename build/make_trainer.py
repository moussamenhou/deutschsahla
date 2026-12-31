# -*- coding: utf-8 -*-
"""
DeutschSahla — build data/trainer.json (the part-by-part trainer).

Sources
  data/exam-format.json  the real telc structure per level (parts, Teile, items, minutes, points)
  data/exams.json        the four full mocks: their items are reused as drill items
  data/trainer-new.json  items written for the trainer where a part has too few mock items

Nothing is copied from telc: the structure comes from the official pages, every item is ours.
Run from the repo root:  python3 build/make_trainer.py
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)

AR = {"hoeren": "السمع", "lesen": "القراءة", "sprachbausteine": "القواعد والمفردات",
      "schreiben": "الكتابة", "sprechen": "المحادثة"}
TYPE = {"listen": "listen", "mcq": "mcq", "write": "write", "speak": "speak"}

# seconds per item, taken from the exam-format minutes (the trainer keeps the real pace).
# b1 Lesen + Sprachbausteine share one 90-minute block, so it is split 60/30 there.
PACE = {
    ("a1", "hoeren"): 80, ("a1", "lesen"): 100, ("a1", "schreiben"): 600, ("a1", "sprechen"): 300,
    ("a2", "hoeren"): 80, ("a2", "lesen"): 120, ("a2", "schreiben"): 600, ("a2", "sprechen"): 300,
    ("b1", "lesen"): 180, ("b1", "sprachbausteine"): 90, ("b1", "hoeren"): 90,
    ("b1", "schreiben"): 1800, ("b1", "sprechen"): 300,
    ("b2", "lesen"): 150, ("b2", "sprachbausteine"): 120, ("b2", "hoeren"): 60,
    ("b2", "schreiben"): 1800, ("b2", "sprechen"): 300,
}
# A1/A2 have no Sprachbausteine in the official structure: the trainer offers grammar
# drills there as clearly marked extra practice, not as an exam part.
EXTRA = {("a1", "sprachbausteine"), ("a2", "sprachbausteine")}

INTRO = {
 ("a1", "hoeren"): "3 أجزاء و15 سؤال، حوالي 20 دقيقة. فـtelc كتسمع كل جملة جوج مرات؛ هنا كل سؤال عندو زر السمع وتقدر تعاود بلا حدود.",
 ("a1", "lesen"): "3 أجزاء و15 سؤال، 25 دقيقة. نصوص قصيرة وإعلانات، والجواب غالباً كيكون فجملة وحدة فالنص.",
 ("a1", "sprachbausteine"): "تمارين على القواعد والمفردات ديال A1: الأفعال، أدوات التعريف، حروف الجر، والسؤال. ماشي جزء من امتحان A1 الرسمي.",
 ("a1", "schreiben"): "جزءين: استمارة + رسالة قصيرة (حوالي 30 كلمة). فالامتحان 20 دقيقة؛ هنا كل مهمة عندها الوقت ديالها وتقدر تقارن مع النموذج.",
 ("a1", "sprechen"): "3 أجزاء مع زميل، حوالي 15 دقيقة: تعرف على راسك، بطاقة موضوع، وطلب فمقهى.",
 ("a2", "hoeren"): "3 أجزاء و15 سؤال، حوالي 20 دقيقة: مكالمات، معلومات من الراديو، وحوار.",
 ("a2", "lesen"): "3 أجزاء و15 سؤال، 30 دقيقة: إعلانات قصيرة، نصوص، ومواقف مع إعلانات.",
 ("a2", "sprachbausteine"): "تمارين على القواعد والمفردات ديال A2: حروف الجر، الجمل الفرعية، والأزمنة. ماشي جزء من امتحان A2 الرسمي.",
 ("a2", "schreiben"): "جزءين: استمارة + خطاب قصير (حوالي 40 كلمة). 20 دقيقة فالامتحان.",
 ("a2", "sprechen"): "3 أجزاء: تعرف على راسك، حوار فالحياة اليومية، والاتفاق على حاجة.",
 ("b1", "lesen"): "3 أجزاء و20 سؤال. فـtelc القراءة والقواعد فبلوك واحد ديال 90 دقيقة بلا پوز؛ هنا 3 دقايق للسؤال.",
 ("b1", "sprachbausteine"): "جزءين و20 سؤال (قواعد + مفردات). كيجي مع القراءة فنفس البلوك، ونصيبو هنا دقيقة ونص للسؤال.",
 ("b1", "hoeren"): "3 أجزاء و20 سؤال richtig/falsch، حوالي 30 دقيقة. كل سؤال عندو المقطع ديالو.",
 ("b1", "schreiben"): "إيميل واحد بأربع نقط، 30 دقيقة، 45 نقطة. فـtelc كيتقيم على تغطية النقط، التنظيم، والصحة اللغوية.",
 ("b1", "sprechen"): "3 أجزاء، حوالي 15 دقيقة مع زميل: تعرف، عرض قصير، وتخطيط مشترك.",
 ("b2", "lesen"): "3 أجزاء و20 سؤال، 50 دقيقة. نصوص أطول ولغة أدق: 2.5 دقيقة للسؤال.",
 ("b2", "sprachbausteine"): "جزءين و20 سؤال، 40 دقيقة: قواعد (10) ومفردات فراغات (10).",
 ("b2", "hoeren"): "3 أجزاء و20 سؤال، حوالي 20 دقيقة. الإيقاع سريع: دقيقة للسؤال.",
 ("b2", "schreiben"): "إيميل نصف رسمي، 150 كلمة، 30 دقيقة، 45 نقطة.",
 ("b2", "sprechen"): "3 أجزاء، حوالي 15 دقيقة + تحضير: تجربة، تلخيص نص ومناقشة، وتخطيط مشترك.",
}

DEFAULT_CHECK = {
 "write": ["غطيت جميع النقاط المطلوبة فالمهمة", "كتبت التحية والختام بحال ما كاين فالنموذج", "عدد الكلمات قريب من المطلوب"],
 "speak": ["جاوبت على الأسئلة كاملة بجمل", "استعملت Redemittel من النموذج", "الوقت والوضوح كانو مناسبين"],
}

def norm(t):
    return re.sub(r"\s+", " ", re.sub(r"[.,!?;:„“\"'’()\[\]]", "", str(t or "").lower())).strip()

def main():
    fmt = json.load(open(P("data", "exam-format.json"), encoding="utf-8"))
    exams = json.load(open(P("data", "exams.json"), encoding="utf-8"))["exams"]
    new = json.load(open(P("data", "trainer-new.json"), encoding="utf-8"))
    audio = {}
    try:
        audio = json.load(open(P("data", "audio.json"), encoding="utf-8"))
    except Exception:
        pass
    audio_keys = set(audio.keys())

    by_level = {e["level"]: e for e in exams}
    out = {"notice": new["notice"],
           "source": "البنية من exam-format.json (telc الرسمي) · الأسئلة من exams.json ومن trainer-new.json، كلها ديالنا.",
           "runSizes": {"mcq": [5, 8, 10], "listen": [5, 8, 10], "write": [1, 2, 3], "speak": [1, 2, 3]},
           "levels": {}}
    problems = []

    for lid, lv in fmt["levels"].items():
        exam = by_level.get(lid)
        if not exam:
            continue
        # mock parts keyed by id, keeping the exam's own item order
        mock = {p["id"]: p for p in exam["parts"]}
        parts = []
        order = [p["id"] for p in lv["parts"]]
        if ("a1", "sprachbausteine") in EXTRA or (lid, "sprachbausteine") in EXTRA:
            order = order + ["sprachbausteine"] if "sprachbausteine" not in order else order
        for pid in order:
            spec = next((p for p in lv["parts"] if p["id"] == pid), None)
            mp = mock.get(pid)
            extra = (lid, pid) in EXTRA
            if spec is None and not extra:
                continue
            ptype = TYPE.get((spec or {}).get("type", "mcq"), "mcq")
            if mp and mp.get("type") in ("write", "speak"):
                ptype = mp["type"]
            pace = PACE.get((lid, pid)) or (60 if extra else 90)
            items, tasks = [], []

            if ptype in ("mcq", "listen"):
                for i, q in enumerate((mp or {}).get("questions", [])):
                    it = dict(q)
                    it.update(id=f"m-{lid}-{pid}-{i+1}", src="mock", mock=exam["id"], hasAudio=bool(q.get("say")) and norm(q["say"]) in audio_keys)
                    items.append(it)
                for i, q in enumerate(new["levels"].get(lid, {}).get(pid, [])):
                    it = dict(q)
                    it.update(id=f"n-{lid}-{pid}-{i+1}", src="new", mock=None, hasAudio=False)
                    items.append(it)
            else:
                for i, t in enumerate((mp or {}).get("tasks", [])):
                    it = dict(t)
                    it.update(id=f"m-{lid}-{pid}-{i+1}", src="mock", mock=exam["id"], checklist=t.get("checklist") or DEFAULT_CHECK[ptype])
                    tasks.append(it)
                for i, t in enumerate(new["levels"].get(lid, {}).get(pid, [])):
                    it = dict(t)
                    it.update(id=f"n-{lid}-{pid}-{i+1}", src="new", mock=None, checklist=t.get("checklist") or DEFAULT_CHECK[ptype])
                    tasks.append(it)

            meta = mp or spec or {"name": "Sprachbausteine — القواعد والمفردات", "minutes": 0, "points": None,
                                  "teile": 1, "items": None}
            nm = meta.get("name") or pid
            has_ar = any("\u0600" <= ch <= "\u06FF" for ch in nm)
            part = {"id": pid, "name": nm, "nameDe": nm.split("—")[0].strip() if has_ar else nm,
                    "nameAr": AR.get(pid, pid),
                    "type": ptype, "paceSec": pace,
                    "examMinutes": meta.get("minutes", 0), "points": meta.get("points"),
                    "teile": meta.get("teile"), "examItems": meta.get("items"),
                    "intro": INTRO.get((lid, pid), ""), "extra": extra}
            if ptype in ("mcq", "listen"):
                part["items"] = items
            else:
                part["tasks"] = tasks
            parts.append(part)

        ORDER = ["hoeren", "lesen", "sprachbausteine", "schreiben", "sprechen"]
        parts.sort(key=lambda p: ORDER.index(p["id"]) if p["id"] in ORDER else 99)
        out["levels"][lid] = {"name": lv["name"], "examId": exam["id"],
                              "written": lv.get("written"), "oral": lv.get("oral"),
                              "total": lv.get("total"), "pass": lv.get("pass"),
                              "parts": parts}

    # ---- validation ----
    ids = set()
    for lid, lv in out["levels"].items():
        for p in lv["parts"]:
            pool = p.get("items") or p.get("tasks") or []
            if not pool:
                problems.append(f"{lid}/{p['id']}: pool فارغ")
            for it in pool:
                if it["id"] in ids:
                    problems.append(f"id مكرر: {it['id']}")
                ids.add(it["id"])
                if "opts" in it:
                    if not (0 <= it["a"] < len(it["opts"])):
                        problems.append(f"{it['id']}: a خارج المجال")
                    if len(it["opts"]) < 2:
                        problems.append(f"{it['id']}: أقل من جوج اختيارات")
                    if not it.get("q") or not it.get("why"):
                        problems.append(f"{it['id']}: ناقص q/why")
                    if p["type"] == "listen" and not it.get("say"):
                        problems.append(f"{it['id']}: سؤال سمع بلا say")
                else:
                    for k in ("title", "prompt", "model"):
                        if not it.get(k):
                            problems.append(f"{it['id']}: ناقص {k}")

    json.dump(out, open(P("data", "trainer.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    size = os.path.getsize(P("data", "trainer.json"))
    print(f"data/trainer.json · {size/1024:.1f} KB")
    for lid, lv in out["levels"].items():
        row = []
        for p in lv["parts"]:
            n = len(p.get("items") or p.get("tasks") or [])
            row.append(f"{p['id']}={n}{'*' if p['extra'] else ''}")
        print(f"  {lid}: " + " · ".join(row))
    print(f"  أسئلة/مهام: {len(ids)}")
    if problems:
        print("مشاكل:", *problems, sep="\n  ")
        sys.exit(1)
    print("validation ok")

if __name__ == "__main__":
    main()
