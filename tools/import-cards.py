"""Convert an exported cards.json (hkdse-physics-flashcards) into public/js/content/cards.js.

Usage: python3 -I tools/import-cards.py content-src/cards.json content-src/wave-cards.json content-src/cards-radioactivity.json
(any number of files in the cards.json format; cards are merged by unit)

Every card is checked; plain text is HTML-escaped, formula HTML may only use
<span class="frac">, <span>, <sub>, <sup>, <br>, and SVGs may not contain
scripts, event handlers, external links or embedded documents.
Card ids are kept exactly: they are the keys for students' saved progress.
"""
import html
import json
import pathlib
import re
import sys

UNITS = [
    # (id prefix, unit name in cards.json, label, blurb)
    ("heat", "Heat and Gases", "Compulsory part · Topic I",
     "Temperature, internal energy, specific heat capacity, change of state, heat transfer and gases."),
    ("mech", "Mechanics", "Compulsory part · Topic II",
     "Motion, forces, moments, work and energy, momentum, projectiles, circular motion and gravitation."),
    ("wave", "Wave Motion", "Compulsory part · Topic III",
     "Wave properties, reflection, refraction, diffraction, interference, stationary waves, light, lenses and sound."),
    ("em", "Electricity and Magnetism", "Compulsory part · Topic IV",
     "Electrostatics, circuits, domestic electricity, magnetism, induction, a.c. and transformers."),
    ("nuc", "Radioactivity and Nuclear Energy", "Compulsory part · Topic V",
     "Atoms and radiation, radioactive decay and half-life, uses and safety, and nuclear energy."),
]

SVG_BAD = re.compile(r"<script|\son\w+\s*=|javascript:|<foreignObject|<iframe|<image|<use\b|href\s*=|<style|@import", re.I)
SVG_URL = re.compile(r"url\(([^)]*)\)")
FORMULA_TAGS = re.compile(r"<(/?)([a-zA-Z]+)([^>]*)>")


def text(s):
    return html.escape(str(s), quote=True)


def clean_formula(s, cid):
    def check(m):
        closing, tag, attrs = m.group(1), m.group(2).lower(), m.group(3).strip().rstrip("/").strip()
        if tag not in ("span", "sub", "sup", "br"):
            raise ValueError(f"{cid}: tag <{tag}> not allowed in formula_html")
        if attrs and attrs != 'class="frac"':
            raise ValueError(f"{cid}: attributes {attrs!r} not allowed in formula_html")
        return m.group(0)
    FORMULA_TAGS.sub(check, s)
    return s


def clean_svg(s, cid):
    s = s.strip()
    if not s.startswith("<svg") or not s.endswith("</svg>"):
        raise ValueError(f"{cid}: svg is not a single <svg> element")
    if SVG_BAD.search(s):
        raise ValueError(f"{cid}: svg contains something not allowed: {SVG_BAD.search(s).group(0)!r}")
    for target in SVG_URL.findall(s):
        if not re.fullmatch(r"#[\w-]+", target.strip()):
            raise ValueError(f"{cid}: svg url({target}) must point inside the svg")
    return s


def convert(cards):
    seen = set()
    units = {name: {"id": uid, "title": name, "label": label, "blurb": blurb, "sections": [], "cards": []}
             for uid, name, label, blurb in UNITS}
    for c in cards:
        cid = c["id"]
        if not re.fullmatch(r"[a-z]+-\d{3}", cid):
            raise ValueError(f"bad id {cid!r}")
        if cid in seen:
            raise ValueError(f"duplicate id {cid}")
        seen.add(cid)
        u = units.get(c["unit"])
        if u is None:
            raise ValueError(f"{cid}: unknown unit {c['unit']!r}")
        if not cid.startswith(u["id"] + "-"):
            raise ValueError(f"{cid}: id prefix does not match unit {c['unit']}")
        if c["topic"] not in u["sections"]:
            u["sections"].append(c["topic"])
        qc = c["quick_check"]
        if qc["answer"] not in qc["options"]:
            raise ValueError(f"{cid}: quick_check answer is not one of the options")
        card = {
            "id": cid,
            "unit": text(c["unit"]),
            "section": c["topic"],
            "kind": c["kind"],
            "title": text(c["question"]),
            "question": text(c["question"]),
            "answer": text(c["answer"]),
            "zh": text(c.get("term_zh", "")),
            "svg": clean_svg(c["svg"], cid) if c.get("svg") else "",
            "qc": {
                "prompt": text(qc["prompt"]),
                "options": [text(o) for o in qc["options"]],
                "answer": qc["options"].index(qc["answer"]),
                "explanation": text(qc["explanation"]),
            },
        }
        if c["kind"] == "formula":
            card["formula"] = clean_formula(c["formula_html"], cid)
            card["formulaText"] = text(c.get("formula_text", ""))
            card["given"] = bool(c["given_on_formula_sheet"])
            card["symbols"] = [[text(s["symbol"]), text(s["meaning"]), text(s["unit"])] for s in c["symbols"]]
        elif c["kind"] != "concept":
            raise ValueError(f"{cid}: unknown kind {c['kind']!r}")
        u["cards"].append(card)
    out = [u for u in units.values() if u["cards"]]
    for u in out:
        # section titles are plain text too
        u["sections"] = [text(s) for s in u["sections"]]
        for card in u["cards"]:
            card["section"] = text(card["section"])
    return out


def main():
    cards = []
    for arg in sys.argv[1:]:
        cards += json.loads(pathlib.Path(arg).read_text(encoding="utf-8"))
    topics = convert(cards)
    dest = pathlib.Path(__file__).resolve().parent.parent / "public/js/content/cards.js"
    body = json.dumps(topics, ensure_ascii=False, separators=(",", ":"))
    dest.write_text(
        "// Generated by tools/import-cards.py from cards.json. Do not edit by hand: edit cards.json and re-run.\n"
        "// Card ids are the keys for saved progress; never change an id once students use it.\n"
        f"window.TOPICS = {body};\n",
        encoding="utf-8",
    )
    for t in topics:
        print(f"{t['title']}: {len(t['cards'])} cards, {len(t['sections'])} topics, "
              f"{sum(1 for c in t['cards'] if c['kind'] == 'formula')} formula cards")
    print("wrote", dest, dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
