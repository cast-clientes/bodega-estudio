"""Alinea la transcripción con tiempos por palabra (vo/tNN.json, lista de
{text, start, end}) con el texto exacto del guion y escribe <out>/tutorial/vo/captions.json:
por sección, palabras con inicio/fin y si se resaltan. Así los subtítulos dicen
lo que dice el guion aunque el ASR se equivoque ("Effix" -> "Fix"), con los tiempos del ASR.
Uso (desde la raíz del repo): python -I <skill>/scripts/captions.py [video.config.json]
"""
import difflib
import json
import re
import sys
from pathlib import Path

CFG = json.loads(Path(sys.argv[1] if len(sys.argv) > 1 else "video.config.json").read_text(encoding="utf-8"))
VO = Path(CFG.get("out", "tools/video")) / "tutorial" / "vo"
# guion.json: {"texts": ["narración sección 0", ...], "key": ["palabra", ...]}
# texts = texto EXACTO enviado al TTS (con su puntuación); key = palabras que se resaltan.
G = json.loads((VO.parent / "guion.json").read_text(encoding="utf-8"))
TEXTS = G["texts"]
KEY = {k.lower() for k in G.get("key", [])}


def norm(w: str) -> str:
    return re.sub(r"[^\wáéíóúñü]", "", w.lower())


out = []
for i, text in enumerate(TEXTS):
    script = text.split()
    asr = json.loads((VO / f"t{i:02d}.json").read_text(encoding="utf-8"))
    a = [norm(w["text"]) for w in asr]
    s = [norm(w) for w in script]
    sm = difflib.SequenceMatcher(a=s, b=a, autojunk=False)
    times = [None] * len(script)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                times[i1 + k] = (asr[j1 + k]["start"], asr[j1 + k]["end"])
        elif j2 > j1:
            # Reparte el intervalo del tramo distinto entre las palabras del guion.
            t0, t1 = asr[j1]["start"], asr[j2 - 1]["end"]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = (t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n)
    # Huecos sin tiempo: interpola entre vecinos.
    for k, t in enumerate(times):
        if t is None:
            prev = next((times[j][1] for j in range(k - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(k + 1, len(times)) if times[j]), prev + 0.3)
            times[k] = (prev, max(prev + 0.05, nxt))
    out.append([
        {"w": w, "s": round(t[0], 3), "e": round(t[1], 3), "k": norm(w) in KEY}
        for w, t in zip(script, times)
    ])

(VO / "captions.json").write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
print("ok", sum(len(x) for x in out), "palabras")
