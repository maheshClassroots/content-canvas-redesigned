#!/usr/bin/env python3
"""Build guide/index.html, the creator's guide to Content Canvas redesigned.

Every table on the page is read from the system's own files (base/*.json,
components/*/card.json, widgets/*/widget.json), so the guide cannot drift from
what the checks enforce. Pictures in guide/img are drawn by the runtime.

    python3 guide/build.py
"""
import glob
import html
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(p):
    with open(os.path.join(ROOT, p)) as f:
        return json.load(f)


def e(s):
    return html.escape(str(s if s is not None else ""))


tokens = load("base/tokens.json")
ty = load("base/type.json")
bands = load("base/bands.json")["bands"]
states = load("base/states.json")
moves = load("base/moves.json")["moves"]
verbs = load("base/verbs.json")["verbs"]
hints = load("base/hints.json")["acts"]
design = load("base/design.json")
vrules = load("base/rules.json")["rules"]
patterns = load("base/patterns.json")
use = load("base/use.json")

cards = []
for f in sorted(glob.glob(os.path.join(ROOT, "components/*/card.json"))):
    with open(f) as fh:
        cards.append(json.load(fh))
widgets = []
for f in sorted(glob.glob(os.path.join(ROOT, "widgets/*/widget.json"))):
    with open(f) as fh:
        w = json.load(fh)
    w["_id"] = os.path.basename(os.path.dirname(f))
    widgets.append(w)

TIER_ORDER = {"basic": 0, "domain": 1, "open": 2}
TIER_NAME = {"basic": "Building block", "domain": "Maths model", "open": "Draw your own"}

# ---------- sections ----------

def page_template():
    """guide/template.html with its text colours read from base/tokens.json, so the guide is inked like the boards."""
    t = open(os.path.join(ROOT, "guide", "template.html")).read()
    gold = tokens["attention"]["highlight"]
    for k, v in {"INK": tokens["neutrals"]["light"]["ink"], "INK_DARK": tokens["neutrals"]["dark"]["ink"],
                 "GOLD_INK": gold["light"]["ink"], "GOLD_INK_DARK": gold["dark"]["ink"]}.items():
        t = t.replace("{{%s}}" % k, v)
    return t


def text_rows():
    """The text colours in both themes, each written on that theme's surface."""
    gold = tokens["attention"]["highlight"]

    def cell(theme, colour, tint=None):
        words = "3 rows of 4"
        if tint:
            words = '<mark style="background:%s;color:%s">%s</mark>' % (tint, colour, words)
        return '<div class="txt" style="background:%s;color:%s">%s<code>%s</code></div>' % (
            tokens["neutrals"][theme]["surface"], colour, words, colour)

    def row(name, use, cells):
        return '<div class="hue"><div class="hname"><b>%s</b><small>%s</small></div>%s</div>' % (e(name), e(use), "".join(cells))

    themes = ("light", "dark")
    out = [row(n, use, [cell(t, tokens["neutrals"][t][n]) for t in themes]) for n, use in (
        ("ink", "titles, maths, main text"), ("body", "supporting sentences"), ("muted", "captions, finished lines"))]
    out.append(row("gold text", "only on the gold highlight", [cell(t, gold[t]["ink"], gold[t]["tint"]) for t in themes]))
    return "\n".join(out)


def hue_rows():
    out = []
    roles = {v["hue"]: k for k, v in tokens["roles"].items()}
    fam = {}
    for k, v in tokens["families"].items():
        if isinstance(v, list):
            for h in v:
                fam[h] = k.replace("-family", "")
    for name in tokens["hueOrder"]:
        h = tokens["hues"][name]
        role = roles.get(name)
        tag = ""
        if role:
            tag = '<span class="tag">role: %s</span>' % e(role)
        elif name == "gold":
            tag = '<span class="tag gold">look now only</span>'
        sw = "".join(
            '<i style="background:%s" title="%s %s"></i>' % (h["light"][s], s, h["light"][s])
            for s in ("tint1", "fill", "fill2", "base", "edge")
        )
        swd = "".join(
            '<i style="background:%s" title="dark %s %s"></i>' % (h["dark"][s], s, h["dark"][s])
            for s in ("fill", "fill2", "base", "edge") if s in h["dark"]
        )
        out.append(
            '<div class="hue"><div class="hname"><b>%s</b>%s<small>%s family</small></div>'
            '<div class="ramp">%s</div><div class="ramp dark">%s</div></div>'
            % (e(name), tag, e(fam.get(name, "own")), sw, swd)
        )
    return "\n".join(out)


def type_rows():
    out = []
    order = ["hero", "figure", "title", "statement", "body", "action", "numeral", "label", "micro"]
    samples = {
        "hero": "Equal parts", "figure": "3/4", "title": "Which is bigger?",
        "statement": "A roti is cut into four.", "body": "Each part is one quarter of the roti.",
        "action": "Show me", "numeral": "12", "label": "one whole", "micro": "x2",
    }
    L = ty["ladder"]
    for k in order:
        r = L.get(k)
        if not r:
            continue
        maths = ' <span class="tag">maths only</span>' if r.get("maths") else ""
        out.append(
            '<tr><td class="spec" style="font-size:%dpx;font-weight:%d;line-height:%s;letter-spacing:%s;color:var(--%s)">%s</td>'
            "<td><b>%s</b>%s<br><small>%d / %d &middot; %s</small></td></tr>"
            % (min(r["size"], 48), r["weight"], r.get("line", 1.3), r.get("track", "0") if r.get("track") != "0" else "0",
               "ink" if r.get("ink") == "ink" else ("muted" if r.get("ink") == "muted" else "body"),
               e(samples[k]), e(k), maths, r["size"], r["weight"], e(r.get("for", "")))
        )
    return "\n".join(out)


def band_rows():
    out = []
    for k, b in bands.items():
        d = b.get("density", {})
        out.append(
            "<tr><td><b>%s</b></td><td>%s</td><td>%s px</td><td>%s/%s</td><td>%s</td><td>%s</td><td>%s</td></tr>"
            % (e(k), e(b["grades"]), b["hit"], b["sentence"]["size"], b["sentence"]["line"],
               d.get("words", ""), d.get("items", ""), d.get("steps", ""))
        )
    return "\n".join(out)


def state_rows():
    out = []
    for k, v in states["states"].items():
        out.append('<li><span class="st st-%s">%s</span>%s</li>' % (e(k), e(k), e(v["means"])))
    for k, v in states["overlays"].items():
        out.append('<li><span class="st st-%s">%s</span>%s <small>(overlay)</small></li>' % (e(k), e(k), e(v["means"])))
    return "\n".join(out)


def move_rows():
    prim = [m for m in moves if m["kind"] == "primitive"]
    sysm = [m for m in moves if m["kind"] != "primitive"]

    def li(m):
        return '<li><b>%s</b><span>%s</span></li>' % (e(m["id"].split(":")[1].replace("-", " ")), e(plain(m["says"])))

    def clip(m):
        k = m["id"].split(":")[1]
        demo = os.path.exists(os.path.join(ROOT, "guide/motion", k + ".json"))
        frame = ('<div class="stage"><iframe loading="lazy" title="%s, played by the runtime" data-src="motion/demo.html?board=motion-%s&amp;play&amp;bare"></iframe></div>'
                 '<button type="button" class="replay">Play again</button>' % (e(k), e(k))) if demo else ""
        return '<figure class="mv">%s<div><b>%s</b><span>%s</span></div></figure>' % (frame, e(k.replace("-", " ")), e(plain(m["says"])))

    return "".join(clip(m) for m in prim), "".join(li(m) for m in sysm)


def verb_rows():
    return "".join(
        '<li><b>%s</b><span>%s</span></li>' % (e(k), e(v.get("means", ""))) for k, v in verbs.items()
    )


def hint_rows():
    out = []
    names = {
        "choose": "tap to choose", "fold": "drag to fold", "slide-open": "slide to open",
        "button-open": "tap a button", "line": "draw a line", "dot-grid": "line on a dot grid",
        "place": "place a point", "area": "drag into an area", "turn": "turn a shape",
        "arm": "turn about a point", "drag": "drag into a blank", "shade": "tap to shade",
        "cut": "pick, then cut", "lay": "lay one on another", "stretch": "stretch to a length",
    }
    for k, n in names.items():
        if os.path.exists(os.path.join(ROOT, "review/img/hints/%s-light.gif" % k)):
            out.append(
                '<figure class="hint"><img loading="lazy" src="../review/img/hints/%s-light.gif" alt="%s hint">'
                "<figcaption>%s</figcaption></figure>" % (k, e(n), e(n))
            )
    return "\n".join(out)


cat = load("guide/catalogue.json")
STRANDS = cat["strands"]
TAG2STRAND = {t: st["id"] for st in STRANDS for t in st["tags"]}
BASIC_OF = {c: g["id"] for g in cat["basicGroups"] for c in g["components"]}


def bare(t):
    return str(t).split(":")[-1]


def strand_of(c):
    """The strand of a maths model: its first maths-model tag that a strand lists (catalogue.json)."""
    for tag in (c.get("serves") or {}).get("maths-model") or []:
        if tag in TAG2STRAND:
            return TAG2STRAND[tag]
    return "other"


def pic(name, alt):
    img = "img/%s-light.png" % name
    if os.path.exists(os.path.join(ROOT, "guide", img)):
        return '<img loading="lazy" src="%s" alt="%s">' % (img, e(alt))
    return '<div class="nopic">Picture coming soon</div>'


def verbs_of(c):
    vs = set()
    for v in c.get("variants", {}).values():
        vs.update(v.get("verbs", []) or [])
    return sorted(vs)


def moves_of(c):
    m = c.get("moves") or []
    return list(m.keys()) if isinstance(m, dict) else [bare(x.get("id", x)) if isinstance(x, dict) else bare(x) for x in m]


NAMES = cat.get("names", {})


def nice(t):
    """A creator's name for a component: catalogue.json names, else its id in words."""
    return NAMES.get(t) or t.replace("-", " ").capitalize()


import re as _re


def plain(x):
    """Words only: drop data shapes ({ id, line }), file names and dotted ids from text read out of the system's files."""
    x = str(x or "")
    x = _re.sub(r"\s*\((?:guide/)?[\w/-]*\.json(?: \w+)?\)", "", x)
    x = _re.sub(r"\s*\b(?:cell|dot|facelet) data \{[^{}]*\}", "", x)
    for _ in range(3):
        x = _re.sub(r",?\s*each \{[^{}]*\}", "", x)
        x = _re.sub(r":?\s*\{[^{}]*\}", "", x)
    x = _re.sub(r"\[\]", "nothing", x)
    x = x.replace("`", "").replace("each expect.on", "each part a step asks for").replace("the expect.on of", "the part asked for by")
    x = _re.sub(r"\b([a-z][a-z-]{2,})\.([a-z][a-z-]{2,})\b", lambda m: (m.group(1) + " " + m.group(2)).replace("-", " "), x)
    x = _re.sub(r"\b([vec])([1-4])\b", lambda m: {"v": "visual ", "e": "explanation ", "c": "control "}[m.group(1)] + m.group(2), x)
    x = _re.sub(r"\s+([,;.)])", r"\1", x)
    x = _re.sub(r"\(\s*\)", "", x)
    return _re.sub(r"\s{2,}", " ", x).strip()


def sentence(x):
    x = plain(x).strip()
    return x[:1].upper() + x[1:] if x else x


def snippet(c, t):
    x = (c.get("examples") or [{}])[0]
    d = {"type": t}
    if x.get("variant"): d["variant"] = x["variant"]
    if x.get("preset"): d["preset"] = x["preset"]
    if x.get("values"): d["values"] = x["values"]
    return json.dumps(d, ensure_ascii=False)


def card_html(c, group_name):
    t = bare(c["type"])
    variants = c.get("variants", {})
    vs = verbs_of(c)
    mv = c.get("moves") or {}
    rows = []
    for vid, v in variants.items():
        vimg = "img/c-%s--%s-light.png" % (t, vid)
        thumb = ('<img loading="lazy" src="%s" alt="%s, %s">' % (vimg, e(nice(t)), e(vid))) if os.path.exists(os.path.join(ROOT, "guide", vimg)) else ""
        u = use["variants"].get("%s.%s" % (t, vid), {})
        tap = "takes a tap" if v.get("verbs") else "read-only"
        if v.get("actsWhen") and v.get("verbs"):
            aw = v["actsWhen"] if isinstance(v["actsWhen"], str) else "; ".join("%s when %s" % (k, x) for k, x in v["actsWhen"].items())
            tap = "takes a tap only when " + aw.replace("'", "").replace("==", "is").replace("||", "or")
        elif v.get("verbs") and c["tier"] != "basic":
            tap = "the learner acts on its parts"
        rows.append('<li>%s<div><b>%s</b><span>%s</span>%s<span class="aff">%s</span></div></li>' % (
            thumb, e(sentence(vid.replace("-", " "))), e(sentence(v.get("purpose", ""))),
            ('<span class="when"><i>Use it when</i> %s</span>' % e(plain(u["useWhen"]))) if u.get("useWhen") else "", e(tap)))
    uses = [x.get("title") for x in c.get("examples", []) if x.get("title")]
    does = [sentence(verbs[v]["means"]) for v in vs if v in verbs and verbs[v].get("means")]
    anims = ["<b>%s</b>: %s" % (e(k.replace("-", " ")), e(plain(m.get("means", "")))) for k, m in (mv.items() if isinstance(mv, dict) else [])]
    olds = sorted({bare(a) for v in variants.values() for a in v.get("aliases", []) if not bare(a).startswith(t + ".")}
                  | {bare(a) for a in c.get("aliases", []) if a.startswith("variant:")})
    nf = c.get("notFor") or []
    ask = uses[0] if uses else (list(variants)[0] if variants else t)
    li = lambda xs: "".join("<li>%s</li>" % x for x in xs)
    detail = (
        '<details><summary>Ways to use it</summary>'
        '%s<h5>Kinds</h5><ul class="vars">%s</ul>%s%s%s%s</details>'
        % (('<h5>Use it for</h5><ul class="uses">%s</ul>' % li(e(sentence(u)) for u in uses)) if uses else "",
           "".join(rows),
           ('<h5>The learner can</h5><ul class="uses">%s</ul>' % li(e(d) for d in does)) if does else "",
           ('<h5>Moves it can play</h5><ul class="uses">%s</ul>' % li(anims)) if anims else "",
           ('<h5>Not the right choice for</h5><ul class="uses">%s</ul>' % li(e(sentence(x)) for x in nf)) if nf else "",
           "")
    )
    search = " ".join([t, nice(t), c.get("purpose", ""), group_name, " ".join(variants), " ".join(uses), " ".join(does), " ".join(olds)]).lower()
    status = c.get("status")
    return (
        '<article class="comp" data-tier="%s" data-name="%s"><div class="pic">%s</div><div class="body">'
        '<div class="tagrow"><span class="nametag" data-id="%s">%s</span><span class="tier t-%s">%s</span>%s</div>'
        '<p class="teaches">%s</p><p>%s</p>%s</div></article>'
        % (e(c["tier"]), e(search), pic("c-" + t, nice(t)), e(t), e(nice(t)), e(c["tier"]), e(TIER_NAME.get(c["tier"], c["tier"])),
           ('<span class="chip">%s</span>' % e(status)) if status and status != "core" else "",
           e(group_name), e(sentence(c.get("purpose", ""))), detail)
    )


def section_html(gid, name, about, items):
    return ('<div class="group" id="g-%s"><h3>%s <small>%d</small></h3><p class="gabout">%s</p><div class="comps">%s</div></div>'
            % (e(gid), e(name), len(items), e(about), "\n".join(items)))


def models_by_strand():
    out, toc = [], []
    names = {s["id"]: s for s in STRANDS}
    order = [s["id"] for s in STRANDS] + ["other"]
    by = {}
    for c in cards:
        if c["tier"] == "domain":
            by.setdefault(strand_of(c), []).append(c)
    for sid in order:
        if sid not in by:
            continue
        s = names.get(sid, {"name": "Other maths models", "about": "Models no strand lists yet."})
        items = [card_html(c, s["name"]) for c in sorted(by[sid], key=lambda c: c["type"])]
        out.append(section_html("s-" + sid, s["name"], s["about"], items))
        toc.append('<a href="#g-s-%s">%s <small>%d</small></a>' % (e(sid), e(s["name"]), len(items)))
    return "\n".join(out), "".join(toc)


def blocks_by_group():
    out = []
    by = {}
    for c in cards:
        if c["tier"] == "basic":
            by.setdefault(BASIC_OF.get(bare(c["type"]), "other"), []).append(c)
        elif c["tier"] != "domain":
            by.setdefault("open", []).append(c)
    groups = cat["basicGroups"] + [{"id": "open", "name": "Open slot", "about": "Compose your own model from shapes, checked like the rest."},
                                   {"id": "other", "name": "Other building blocks", "about": "Building blocks no group lists yet."}]
    for g in groups:
        if g["id"] in by:
            items = [card_html(c, g["name"]) for c in sorted(by[g["id"]], key=lambda c: c["type"])]
            out.append(section_html("b-" + g["id"], g["name"], g["about"], items))
    return "\n".join(out)


def widget_types(w):
    found = set()
    def walk(x):
        if isinstance(x, dict):
            if isinstance(x.get("type"), str):
                found.add(bare(x["type"]))
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    walk(w.get("template"))
    return found


TYPE_STRAND = {bare(c["type"]): strand_of(c) for c in cards if c["tier"] == "domain"}


def widget_html(w, ctx):
    types = sorted(widget_types(w))
    holes = w.get("holes") or {}
    need = [h for h, d in holes.items() if not (isinstance(d, dict) and d.get("optional"))]
    opt = [h for h, d in holes.items() if isinstance(d, dict) and d.get("optional")]
    m = lambda h: e(sentence((holes[h] or {}).get("means", h)) if isinstance(holes[h], dict) else h)
    li = lambda xs: "".join("<li>%s</li>" % m(h) for h in xs)
    search = " ".join([w["_id"], nice(w["_id"]), w.get("purpose", ""), " ".join(types), " ".join(holes), ctx]).lower()
    nf = w.get("notFor") or []
    return (
        '<article class="comp wid" data-tier="widget" data-name="%s"><div class="pic">%s</div><div class="body">'
        '<div class="tagrow"><span class="nametag" data-id="%s">%s</span><span class="tier t-widget">General</span></div><p>%s</p>'
        '<p class="meta">Built from %s</p><details><summary>What you provide</summary>'
        '<ul class="uses">%s</ul>%s%s</details></div></article>'
        % (e(search), pic("w-" + w["_id"], nice(w["_id"])), e(w["_id"]), e(nice(w["_id"])), e(sentence(w.get("purpose", ""))),
           e(", ".join(nice(x).lower() for x in types)), li(need),
           ('<h5>If you like</h5><ul class="uses">%s</ul>' % li(opt)) if opt else "",
           ('<h5>Not the right choice for</h5><ul class="uses">%s</ul>' % "".join("<li>%s</li>" % e(sentence(x)) for x in nf)) if nf else "")
    )


INTENTS = load("widgets/intents.json")
KITREG = load("kits/registry.json")["chapters"]


def kit_widgets():
    out = []
    for code, ch in KITREG.items():
        for name, info in ch["widgets"].items():
            w = load("kits/%s/%s/widget.json" % (code, name))
            w["_id"] = "kit:%s/%s" % (code, name)
            w["_code"], w["_name"], w["_chapter"] = code, name, ch.get("title", code)
            w["_from"] = info.get("from", "")
            w["_presets"] = info.get("presets") or []
            out.append(w)
    return out


def words(x):
    return str(x or "").replace("-", " ")


def board_intent(w, preset):
    t = INTENTS["widgets"][w["_id"]]
    return (t.get("boards") or {}).get(preset, t["intent"])


def intent_name(i):
    return INTENT_NAMES.get(i, i)


def kit_widget_html(w, intent):
    code, name = w["_code"], w["_name"]
    mine = [p for p in w["_presets"] if board_intent(w, p) == intent]
    order = mine + [p for p in w["_presets"] if p not in mine]
    img = next((("k-%s-%s-%s" % (code, name, p)) for p in order
                if os.path.exists(os.path.join(ROOT, "guide", "img", "k-%s-%s-%s-light.png" % (code, name, p)))), None)
    holes = w.get("holes") or {}
    t = INTENTS["widgets"][w["_id"]]
    old = w["_from"].startswith("Content Canvas") or w["_from"].startswith("content-kit")
    same = t.get("sameAs")
    search = " ".join([w["_id"], nice(name), w.get("purpose", ""), " ".join(holes), w["_chapter"], " ".join(mine)]).lower()
    tags = '<span class="tier t-kit">Chapter: %s</span>' % e(code)
    if old:
        tags += '<span class="tier t-open">Old look</span>'
    link = lambda p: '<a href="kits.html#%s">%s</a>' % (e("kits-%s-%s-presets-%s" % (code, name, p)), e(words(p)))
    meta = ""
    if t.get("boards"):
        meta = '<p class="meta">Boards for this: %s</p>' % ", ".join(link(p) for p in mine)
        others = {}
        for p in w["_presets"]:
            bi = board_intent(w, p)
            if bi != intent:
                others.setdefault(bi, []).append(p)
        if others:
            meta += '<p class="meta">Its other boards: %s</p>' % "; ".join(
                "%s %s" % (e(intent_name(i)), ", ".join(link(p) for p in ps)) for i, ps in others.items())
    return (
        '<article class="comp wid" data-tier="kit" data-name="%s"><div class="pic">%s</div><div class="body">'
        '<div class="tagrow"><span class="nametag" data-id="%s">%s</span>%s</div><p>%s</p>%s%s'
        '<p class="meta">%d board%s · <a href="kits.html#%s">Play them on Chapter kits</a></p></div></article>'
        % (e(search), pic(img, nice(name)) if img else '<div class="nopic">Picture coming soon</div>',
           e(w["_id"]), e(nice(name)), tags, e(sentence(w.get("purpose", ""))),
           ('<p class="meta">Same lesson shape as <b>%s</b>: use that one first.</p>' % e(nice(same))) if same else "",
           meta, len(w["_presets"]), "" if len(w["_presets"]) == 1 else "s", e(code))
    )


ALL_WIDGETS = widgets + kit_widgets()
INTENT_NAMES = {i["id"]: i["name"] for i in INTENTS["intents"]}
INTENT_NAMES["part"] = INTENTS["part"]["name"]


def widgets_by_intent():
    known = {w["_id"] for w in ALL_WIDGETS}
    tagged = set(INTENTS["widgets"])
    bad = []
    if known - tagged or tagged - known:
        bad.append("no entry for %s; no widget for %s" % (sorted(known - tagged), sorted(tagged - known)))
    for w in ALL_WIDGETS:
        t = INTENTS["widgets"].get(w["_id"]) or {}
        for i in [t.get("intent")] + (t.get("also") or []) + list((t.get("boards") or {}).values()):
            if i not in INTENT_NAMES:
                bad.append("%s: unknown intent %s" % (w["_id"], i))
        for p in (t.get("boards") or {}):
            if p not in (w.get("_presets") or []):
                bad.append("%s: no preset named %s" % (w["_id"], p))
    if bad:
        raise SystemExit("widgets/intents.json is out of step: " + "; ".join(bad))
    out = []
    for it in INTENTS["intents"]:
        iid = it["id"]
        main = [w for w in ALL_WIDGETS if INTENTS["widgets"][w["_id"]]["intent"] == iid]
        main.sort(key=lambda w: (w["_id"].startswith("kit:"), bool(INTENTS["widgets"][w["_id"]].get("sameAs")), w["_id"]))
        via = [w for w in ALL_WIDGETS if w not in main and w["_id"].startswith("kit:")
               and any(board_intent(w, p) == iid for p in w["_presets"])]
        also = [w for w in ALL_WIDGETS if iid in (INTENTS["widgets"][w["_id"]].get("also") or [])]
        listed = main + via
        items = [kit_widget_html(w, iid) if w["_id"].startswith("kit:") else widget_html(w, it["name"]) for w in listed]
        about = it["line"]
        if also:
            about += " Also fits here: " + ", ".join(nice(w.get("_name") or w["_id"]) for w in also) + "."
        if not items:
            out.append('<div class="group" id="g-i-%s"><h3>%s <small>0</small></h3><p class="gabout">%s</p>'
                       '<div class="nowidget">%s</div></div>'
                       % (e(iid), e(it["name"]), e(about),
                          "No widget of its own yet: a gap to build. Until then, use one that also fits." if also else
                          "No widget yet: a gap to build. Until then, compose the board from components."))
            continue
        out.append(section_html("i-" + iid, it["name"], about, items))
    return "\n".join(out)


def boards():
    # five beats of a real journey, G07P1C08ST5J1 Finding the whole, each played whole in a ccr card (guide/applets.js)
    J = "../vendor/journeys/G07P1C08ST5J1/"
    items = [
        ("1-3", "", "Recall", 10, "A fraction of a number, told as known: 12 sweets shared into fourths, then sixths, each ending in a times sentence."),
        ("1-5", "", "Spark's trap", 7, "Spark's claim sits under the sweet box. The learner judges it, then the trap is shown on the claim itself."),
        ("2-1", "Word problem pattern", "A part is known, find the whole", 20, "One-third of a distance is 120 km. The clue is tapped, the road splits into thirds, and the working flips the fraction to reach 360 km."),
        ("3-2", "Word problem pattern", "The whole is a time", 23, "A tap fills seven-tenths of a tank in an hour. Tenths of the tank become tenths of the time, and 1 3/7 hours lands in the model."),
        ("4-1", "Word problem pattern", "Find the whole, then what is left", 30, "One-fifth, then 40 more pages, makes seven-tenths of a book. Fraction bars find the whole from the 40 pages, then the pages still left: 24."),
    ]
    out = []
    for k, tag, t, n, d in items:
        out.append(
            '<article class="playcard" data-applet="%s%s/index.html" data-steps="%d" id="board-%s">'
            '<div class="stagebox ccr-page"><div class="ccr-panel"></div><p class="ccr-line" aria-live="polite"></p></div>'
            '<div class="playbar ccr-page"></div>'
            '<figcaption>%s<b>%s</b><span>%s</span></figcaption></article>'
            % (J, k, n, k, ('<span class="tag">%s</span>' % e(tag)) if tag else "", e(t), e(d))
        )
    return "\n".join(out)


def design_html():
    # concise: one row per stage; the decisions sit behind a fold
    rows, folds = [], []
    for st in design["stages"]:
        ds = [x for x in design["decisions"] if x["stage"] == st["id"]]
        nchk = sum(1 for d in ds if d["check"].startswith("check:"))
        rows.append('<tr><td><a href="#d-%s">%s</a></td><td>%s</td><td>%d decisions, %d checked</td></tr>' % (
            e(st["id"]), e(st["name"]), e(st["about"].split(". CC chapter")[0].rstrip(".") + "."), len(ds), nchk))
        items = "".join('<div class="box dec"><h4>%s</h4><p>%s</p><p class="why">%s</p></div>'
                        % (e(plain(d["ask"])), e(plain(d["rule"])), e(plain(d["why"]))) for d in ds)
        extra = ""
        if st["id"] == "layout":
            extra = ('<h4>Presets: when to use each</h4><table><tr><th>Preset</th><th>Use it when</th></tr>%s</table>'
                     % "".join('<tr><td>%s</td><td>%s</td></tr>' % (e(k.replace("-", " ").capitalize()), e(sentence(u["useWhen"]))) for k, u in use["presets"].items()))
        folds.append('<details class="stage-d" id="d-%s"><summary>%s: the %d decisions</summary>%s<div class="grid2">%s</div></details>' % (e(st["id"]), e(st["name"]), len(ds), extra, items))
    return ('<table class="stage-t"><tr><th>Stage</th><th>What ccr decides</th><th>How</th></tr>%s</table>'
            '<p class="note">An agent reads the same decisions with <code>ccr design &lt;stage&gt;</code>; the checked ones fail <code>ccr check</code> with a fix.</p>%s'
            % ("".join(rows), "".join(folds)))


def rules_status_html():
    label = {"construction": "Cannot be broken", "checked": "Checked", "partly": "Partly checked: look too", "by-eye": "By eye", "pending": "By eye (a check is planned)"}
    rows = []
    for r in vrules:
        k = r["status"].split(":")[0]
        rows.append('<tr class="st-%s"><td>%s</td><td><b>%s</b> %s</td><td>%s</td></tr>' % (
            e(k), e(r["id"].split(":")[1]), e(r["title"]), e(r["rule"]), e(label[k])))
    return '<table><tr><th>#</th><th>Rule</th><th>Status</th></tr>%s</table>' % "".join(rows)



# ---------- the three chapters drawn from the runtime: layout, states, building blocks ----------

LAY = load("guide/layouts.json") if os.path.exists(os.path.join(ROOT, "guide/layouts.json")) else {"presets": [], "skeletons": []}
DEM = load("guide/demos.json") if os.path.exists(os.path.join(ROOT, "guide/demos.json")) else {"stateMeta": {}, "demos": []}
LJ = load("base/layout.json")
ZONE_OF = lambda slot: "h" if slot == "header" else ("f" if slot == "footer" or slot[0] == "c" else "v")
SLOT_WORD = {"header": "header context", "footer": "footer", "relation": "relation"}


def slot_word(s):
    if s in SLOT_WORD:
        return SLOT_WORD[s]
    return {"v": "visual", "e": "explanation", "c": "control"}[s[0]] + (" " + s[1:] if s[1:] != "1" else "")


def layout_svg(L, title):
    W, H = L["board"]
    out = ['<svg viewBox="0 0 %d %d" role="img" aria-label="%s">' % (W, round(H), e(title)),
           '<rect class="lb" x="1" y="1" width="%d" height="%d" rx="18"/>' % (W - 2, round(H) - 2)]
    for b in L["boxes"]:
        x, y, w, h = b["box"]
        z = ZONE_OF(b["slot"])
        out.append('<rect class="lz lz-%s" x="%d" y="%d" width="%d" height="%d" rx="10"/>' % (z, x, y, w, h))
        if b["slot"][0] == "v":
            out.append('<rect class="lp" x="%d" y="%d" width="%d" height="%d" rx="8"/>' % (x + w * .14, y + h * .2, w * .72, h * .6))
        else:
            for i in range(2 if h > 60 else 1):
                ww = w * (.7 if i == 0 else .45)
                out.append('<rect class="lp" x="%d" y="%d" width="%d" height="11" rx="5"/>' % (x + (w - ww) / 2, y + h / 2 - 14 + i * 20 + (7 if h <= 60 else 0), ww))
        if w >= 120:
            out.append('<text class="ls" x="%d" y="%d">%s</text>' % (x + 50, y + 34, e(slot_word(b["slot"]) if w >= 260 else plain(b["slot"]).split(" ")[0])))
        out.append('<circle class="ln" cx="%d" cy="%d" r="20"/><text class="lnn" x="%d" y="%d">%d</text>' % (x + 24, y + 24, x + 24, y + 32, b["n"]))
    out.append("</svg>")
    return "".join(out)


def reading(L):
    return ", ".join(slot_word(b["slot"]) for b in L["boxes"])


def layout_page():
    zones = LJ["zones"]
    share = {"header": "At most %d units, about a fifth of the board" % LJ["headerMax"],
             "vis": "The main region: at least %d%% of the usable height on a content board" % round(LJ["visMin"] * 100),
             "footer": "One line, two at most; never the spoken line"}
    holds = {"header": "A title, a statement, the step, or an anchor that stays (anchor: true).",
             "vis": "Up to four visuals (the model, the focus), an explanation for each, a control under each, and the relation between two compared visuals.",
             "footer": "What supports the explanation now: a cue, a printed question as a phrase, choices, a pad, recall cards, Check."}
    z_rows = "".join('<tr><td><b>%s</b><br><small>%s</small></td><td>%s</td><td>%s</td><td>%s</td></tr>' % (
        e(k.capitalize()), e(plain(v["info"])), e(sentence(v["means"])), e(holds.get(k, "")), e(share.get(k, ""))) for k, v in zones.items())
    sk = LAY["skeletons"]
    fig = lambda L, cap: '<figure class="lay">%s<figcaption><b>%s</b><span>Reading order: %s.</span></figcaption></figure>' % (layout_svg(L, cap), e(cap), e(reading(L)))
    skel = "".join(fig(L, L["caption"]) for L in sk if L["flow"] == "one" and L["frame"] == "stack" and not L["frameSettings"])
    beside = "".join(fig(L, L["caption"]) for L in sk if L["frame"] == "beside" or L["frameSettings"].get("header") or L["frameSettings"].get("mirror"))
    flows = "".join(fig(L, L["caption"]) for L in sk if L["flow"] != "one")
    pres = "".join(
        '<figure class="lay">%s<figcaption><b>%s</b><span>%s</span><span>%s, %s. Reading order: %s.%s</span></figcaption></figure>' % (
            layout_svg(L, L["id"]), e(L["id"].replace("-", " ").capitalize()), e(sentence(L["intent"])), e(L["frame"].capitalize()), e(L["flow"]), e(reading(L)),
            (" Covers %d older layout ids." % L["aliases"]) if L.get("aliases") else "") for L in LAY["presets"])
    kinds = LJ["kinds"]
    fill_rows = "".join('<tr><td><b>%s</b></td><td>%s to %s%%</td><td>%s</td></tr>' % (
        e(k), round(v["fill"][0] * 100), round(v["fill"][1] * 100),
        e(", ".join("%s %d%%" % (plain(m).replace("-", " "), round(f * 100)) for m, f in (v.get("flat") or {}).items()) or "-")) for k, v in kinds.items())
    legend = '<div class="lleg"><span class="lk lk-h"></span>Header context<span class="lk lk-v"></span>Visualisation and explanation<span class="lk lk-f"></span>Footer and controls<span class="lnum">1</span>Reading order</div>'
    return """
  <span class="kicker">09 · Layout &amp; fit</span>
  <h2>A fixed board. A measured fit.</h2>
  <p class="lede">Every board is drawn in one coordinate space, %d x %s board units, and scaled whole to its frame. Nobody places a box: a board names a frame, a flow and a slot for each component, and the runtime solves every box. Every diagram below is the solver's own answer.</p>
  <h3>Three zones: header context, visualisation and explanation, footer</h3>
  <p>A board is built top to bottom in three zones, read in this order. The zones are roles, not panels: they are drawn by position and spacing, with no frames between them. A zone exists only when something belongs in it, and a dropped zone gives its room to the visualisation.</p>
  <table class="dt"><tr><th>Zone</th><th>Job</th><th>Holds</th><th>Share of the height</th></tr>%s</table>
  %s
  <h3>Two skeletons</h3>
  <p>The frame is the board's skeleton. <b>stack</b> puts the header on top, the visualisation in the middle band and the footer at the bottom. <b>beside</b> gives the model a full-height column (60%% of the width, or half), its explanation the other. A mirrored board swaps the sides; a column header turns the header into a persistent anchor column on the left.</p>
  <div class="lays">%s%s</div>
  <h3>Flows: how the visualisation holds its items</h3>
  <p><b>one</b> model with its explanation (under it, or beside it); <b>across</b> 2 to 4 items in a row at one unit size, a relation between two, a control under each; <b>down</b> 2 to 4 cases read from one start line, each explanation beside its visual.</p>
  <div class="lays">%s</div>
  <h3>Slots, from board to part</h3>
  <ol class="hier">
    <li><b>Board</b><span>One screen of a lesson, drawn at 988 x 555 and 776 x 437, checked on a phone at 667 x 375. One idea, one claim.</span></li>
    <li><b>Frame</b><span>The skeleton: stack or beside.</span></li>
    <li><b>Zone</b><span>Header, visualisation, footer: one job each.</span></li>
    <li><b>Flow</b><span>one, across or down: how the visualisation holds its items.</span></li>
    <li><b>Slot</b><span>The header, up to four visuals, an explanation and a control for each, a relation between two, and the footer. Each visual, explanation, control and relation holds one component; header and footer hold several.</span></li>
    <li><b>Component</b><span>The piece itself. The one the board is about is its focus.</span></li>
    <li><b>Part</b><span>A named piece inside a component. Steps, states and moves point at parts.</span></li>
  </ol>
  <h3>Zones over the narration</h3>
  <p>The zones arrive in reading order as Max speaks, on one board with no cuts: the header first, so the learner knows what the visual is about; then the visualisation, built step by step; the footer only when its cue is spoken. A later state arrives by a move, never by a new board. An anchor keeps its place, size and colour until its beat ends, and nothing glides after a step comes to rest.</p>
  <h3>Layout catalogue</h3>
  <p>A preset names a whole layout in one word: frame, flow, settings and which slot each role takes. Name the preset, such as pair, and the slots follow. Each preset also maps the older layout ids (S01, D03, M04 and the rest), so an older board loads unchanged.</p>
  <div class="lays">%s</div>
  <h3>Fill and reading load</h3>
  <p>The focus model fills its room: a content board's fullest step uses at least the share of the usable height below, so a model never floats small in an empty board. A one-line model (a number line, a strip, an expression) has a lower floor: it cannot fill a tall room honestly. Words per board, items and steps in view are set by the band.</p>
  <table class="dt"><tr><th>Board kind</th><th>Fill of the usable height</th><th>One-line models</th></tr>%s</table>
  <h3>Fit without shrinking the rules</h3>
  <div class="grid3">
    <div class="box"><h4>Type never steps down</h4><p>Each component is drawn at its least box, the one it gets when everything it shares the board with is in view, so type never shrinks as zones come and go. Numbers may shrink to fit a cell, down to 12; words never shrink.</p></div>
    <div class="box"><h4>A model always fits its slot</h4><p>A maths model that runs past its slot is scaled whole until it fits; its words shrink with it, and the text floor and hit size are still measured on the result.</p></div>
    <div class="box"><h4>Touch is sized on screen</h4><p>Hit areas are set by the band in screen pixels after the board's scale, so a tap target never falls below the band's size on a phone.</p></div>
  </div>
""" % (LJ["board"]["width"], LJ["board"]["height"], z_rows, legend, skel, beside, flows, pres, fill_rows)


ST_SAYS = {
    "default": ("Functional", "You can use this", "Its tint, border and edge", "nothing (the rest state)"),
    "emphasis": ("Functional", "Enabled, and the one to use now", "Brighter: the face steps up one stop, its border takes the colour stop", 'a step'),
    "muted": ("Functional", "Enabled, not the one now", "Grey face and edge, dark label, still readable and pressable", 'a step'),
    "selected": ("Functional", "You chose this", "The selection blue border; the edge is spent", "the learner, or a step"),
    "disabled": ("Functional", "Not available now", "Pale neutral face, faint label; no hover or press", 'a step'),
    "attention": ("Learning", "Look here, do this next", "The element as it rests, a gold ring a uniform gap out, pulsing twice; one per step", 'a step, or a hint'),
    "complete": ("Learning", "Done, seen, counted", "Its light tint, a border and a tick in its own colour stop; inert", 'a step'),
    "correct": ("Learning", "Right", "Light green tint, green border, a tick; no edge", "the verdict (judge)"),
    "wrong": ("Learning", "Not yet", "Light red tint, red border, a cross; kept until solved", "the verdict (judge)"),
    "revealed": ("Learning", "This was the answer", "Correct with a dashed edge, on the answer the learner did not pick", "show-it, at the end of the ladder"),
    "highlight": ("Learning", "This one is the idea, now", "The gold tint as its own fill (a face keeps its border and edge); bare words get the tint behind them. Released when Max moves on", 'the highlight move (a move, not a state)'),
}
EL_NAME = {"group": "Container · group", "surface": "Surface", "card": "Card", "figure": "Image · figure", "tap-pill": "Tap pill", "option": "Answer option",
           "field": "Field · blank", "pad": "Pad", "button": "Button", "slider": "Slider", "counter": "Counter", "text": "Text"}


def dimg(d, w=None):
    return '<img loading="lazy" src="img/d-%s-light.png" alt="%s"%s>' % (e(d["id"]), e(d["caption"]), ' style="max-width:%dpx"' % w if w else "")


def states_page():
    rows = "".join('<tr><td>%s</td><td><span class="st st-%s">%s</span></td><td>%s</td><td>%s</td><td>%s</td></tr>' % (
        e(v[0]), e(k), e(k), e(v[1]), e(v[2]), v[3]) for k, v in ST_SAYS.items())
    by = {}
    for d in DEM["demos"]:
        by.setdefault(d["set"], []).append(d)
    els = []
    for el, m in DEM["stateMeta"].items():
        ds = {d["caption"].split(" ")[0]: d for d in by.get("state-" + el, [])}
        cell = lambda name, d: '<figure class="sc">%s<figcaption>%s</figcaption></figure>' % (dimg(d), e(name))
        func = [cell(s, ds[s]) for s in dict.fromkeys(["default"] + m["functional"]) if s in ds]
        if "tappable" in ds:
            func.append(cell("tappable (border + edge)", ds["tappable"]))
        learn = [cell(s, ds[s]) for s in m["learning"] if s in ds] + ([cell("highlight (move)", ds["highlight"])] if "highlight" in ds else [])
        conds = [c for c in m["conditions"] if not c.startswith("tappable")]
        judged = {"self": "judged on itself (tick or cross on its corner)", "slot": "judged in its outcome slot, never painted green or red itself", "none": "never judged"}[m["judged"]]
        els.append('<div class="elrow"><div class="elhead"><h4>%s</h4><p>%s</p><small>It is %s.%s</small></div>'
                   '<div class="fold"><span class="foldname">Functional</span><div class="strip">%s</div></div>'
                   '<div class="fold"><span class="foldname">Learning</span><div class="strip">%s</div></div></div>' % (
                       e(EL_NAME.get(el, el)), e(sentence(m["about"])), e(judged),
                       (" Conditions: %s." % e("; ".join(conds))) if conds else "", "".join(func), "".join(learn)))
    return """
  <span class="kicker">11 · States</span>
  <h2>Eleven names. No improvised treatments.</h2>
  <p class="lede">Components never paint their own states. A step sets a state on a part, and the runtime paints it the same way on every element, in both themes. An element takes only the states chapter 06 lists for it; any other is refused by the check before a board is drawn.</p>
  <h3>The states playbook: two folds</h3>
  <p>Functional states say what the learner can do with an element. Learning states pair an element with a mark to carry a teaching moment: a ring, a tick or cross on its corner, a border in a judged hue, a gold tint. A functional state never carries a learning meaning, and a learning state never changes what the learner can do, except that a judged answer is settled. Interaction conditions (hover, pressed, dragged) are drawn by the runtime as the learner acts, only on the component a learner step is asking for.</p>
  <table class="dt"><tr><th>Fold</th><th>State</th><th>Says</th><th>Drawn as</th><th>Set by</th></tr>%s</table>
  <h3>States by element</h3>
  <p>Every picture below is the runtime drawing one component with one state set on it, cropped. The attention ring is held still here; on a board it pulses twice.</p>
  <div class="els">%s</div>
""" % (rows, "".join(els))


BLOCK_SETS = [
    ("b-surfaces", "Surfaces", "A tint layered under visual elements: the foundation layer for highlight, structure and grouping. Read-only on its own; a surface that can be tapped gains a border and an edge. A group takes a lighter tint, close to the background, so it reads as a grouping and not an object. A group that <b>holds</b> components is drawn behind them and takes no room of its own. The focus frame is a surface too: violet behind the work, gold among groups, a ring when it asks for an action now."),
    ("b-pills", "Text pills and tap pills", "A text pill names a word, term or value on a tint: read-only. A tap pill adds a border and an edge: tap it to choose, move or open it. An expression's terms can become tap pills. Tap pill states keep one language everywhere: selected is a blue border with the edge spent; correct and wrong tint it green or red with a tick or cross, and the edge goes."),
    ("b-options", "Multiple choice", "An answer option is a tap pill with a white face: the same border, the same deep bottom edge and the same states, so it reads as pressable without competing with the question. Selecting gives it the blue selection border and spends its edge; feedback tints it green with a tick or red with a cross; a wrong choice stays marked until the question is solved, and the answer is revealed with a dashed edge when the learner runs out of tries. Max asks the question: the stem is not printed on the board."),
    ("b-cards", "Cards and callouts", "A card is a self-contained surface on one subject that the learner acts on as a whole: a tint with a clear border and a deeper edge. Selected takes the selection blue; emphasis brightens it; disabled turns neutral and fades its contents. Callouts put a fact, a pointer or someone's claim on the board; a card-turn hides an answer behind a flip."),
    ("b-buttons", "Buttons", "The most visually focused block, for learning actions: check, fold, flip, reveal, replay, retry, a maths operation. A solid face and always a darker bottom edge; a square for a single symbol. Primary is the solid colour; secondary its light tint. Violet by default; another hue only where the board anchors it, as when a + belongs to a coloured quantity. Muted and disabled are the same grey in every hue. A button is judged in its outcome slot, never painted green or red."),
    ("b-textforms", "Text forms", "A piece of text can rise through these forms as the teaching needs it, without changing its words. Each step adds one building block: weight in the hue (an anchor), the gold highlight, a tint (text pill), a border and edge (tap pill), a definition. The attention ring can sit around any of them."),
    ("b-blanks", "Blanks and fields", "An expression with its answer as a blank sets the context, written large at the figure step. A blank waits in a line with a lead, takes a whole number, a fraction or a mixed number, and is judged on itself. Two blanks in one line fill in order from one pad: the first not yet right takes emphasis."),
    ("b-pads", "Pads", "The keys that fill a blank, a field or their own box. Modes for whole numbers, decimals, fractions and mixed numbers. A pad takes keys only while its question is open: before and after, its keys rest disabled."),
    ("b-sliders", "Sliders, counters and switches", "Controls that set a value. A slider drags along a track, with markers, labels or a counter readout; a counter steps up and down, and at a limit only that key rests; a switch turns one thing on or off. Each is judged in its outcome slot."),
    ("b-lists", "Lists and tables", "Words in rows: bullets, steps, a checklist with done items ticked, a grid with a missing value, key and value pairs."),
]
BLOCK_TABLE = [
    ("Surface", "Structure, grouping, a highlight behind elements", "A tint: read-only. Border and edge: the whole surface can be tapped"),
    ("Group", "Holding a set of controls or content as one block", "A lighter tint, close to the background, drawn behind what it holds"),
    ("Text pill", "A word, term or value named on the board", "A tint behind the text: read-only"),
    ("Tap pill", "Choices, draggable options, expanding terms, scaffolds", "Tint, border and edge: tap it"),
    ("Answer option", "One choice in a multiple-choice set", "A tap pill with a white face: border and edge"),
    ("Card", "A self-contained subject acted on as a whole", "Tint, clear border, deeper edge"),
    ("Button", "Learning actions; a maths operation", "A solid face and a deeper edge: do this now"),
    ("Field", "A box the learner fills", "A white box with a dashed edge while it waits"),
    ("Pad", "The keys that fill a box", "Raised keys; a put key and a remove key"),
    ("Slider, counter, switch", "Setting a value", "A track and a thumb; two keys and a value; a switch"),
    ("Text", "Words and notation on the board", "Its role on the type ladder; never a panel"),
]


# the building-block approach (the four marks): drawn on the components page and in Foundations on the main page
APPROACH_ABOUT = "Every building block is a tint, a border, an edge and a ring, each with one job. A tint says this belongs together or this is named; a border and an edge say this can be pressed; a ring says act now. Each block adds one of these to the one before it, so a learner reads what a piece does before touching it. Violet is the default; another hue only where the board anchors one, and gold only to highlight one element now."
APPROACH_LADDER = [("Surface", "A tint behind words or things: read-only. Structure, grouping, a highlight behind elements."),
    ("Group", "A lighter tint, close to the background, drawn behind a set of controls or content it holds."),
    ("Text pill", "A word, term or value named on a tint: read-only."),
    ("Tap pill", "The text pill with a border and an edge: tap it to choose, move or open it."),
    ("Card", "A tint with a clear border and a deeper edge: one subject, acted on as a whole."),
    ("Button", "A solid face and a deeper edge: do this now.")]

def approach_html(wrap_id, heading):
    figs = "".join('<figure class="dm">%s<figcaption>%s</figcaption></figure>' % (dimg(d), e(sentence(d["caption"]))) for d in DEM["demos"] if d["set"] == "b-textforms")
    return ('<div class="cgroup" id="%s">%s<p class="gabout">%s</p>'
            '<ol class="marks">%s</ol>'
            '<h3>One piece of text, rising through the forms</h3><div class="dms">%s</div>'
            '<table><tr><th>Block</th><th>Use it for</th><th>Reads as</th></tr>%s</table></div>'
            % (wrap_id, heading, APPROACH_ABOUT, "".join('<li><b>%s</b><span>%s</span></li>' % (e(a), e(b)) for a, b in APPROACH_LADDER), figs,
               "".join("<tr><td>%s</td><td>%s</td><td>%s</td></tr>" % tuple(map(e, r)) for r in BLOCK_TABLE)))


def icons_html():
    ic = load("base/icons.json")
    g, sw = ic.get("grid", 20), ic.get("stroke", 2.6)
    cards = "".join(
        '<figure class="ico"><svg viewBox="0 0 %d %d" aria-hidden="true"><path d="%s" fill="none" stroke="currentColor" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        '<figcaption><b>%s</b>%s</figcaption></figure>' % (g, g, e(v["d"]), sw, e(k), e(sentence(v.get("use", "")))) for k, v in ic["icons"].items())
    return """<h3 id="b-icons">Icons</h3>
  <p>Every icon is one round-capped stroke of a single thickness, drawn in the colour of the text around it, and all of them live in one icon set. Components never draw their own. The tick on the pad's put-in key is the same tick as the verdict badge, the outcome slot, a checklist and a completed line: there is only one tick.</p>
  <div class="icos">%s</div>""" % cards


def blocks_page():
    by = {}
    for d in DEM["demos"]:
        by.setdefault(d["set"], []).append(d)
    secs = []
    for sid, name, about in BLOCK_SETS:
        figs = []
        for d in by.get(sid, []):
            wide = ""
            try:
                with open(os.path.join(ROOT, "guide/img/d-%s-light.png" % d["id"]), "rb") as fh:
                    hd = fh.read(24)
                pw, ph = int.from_bytes(hd[16:20], "big"), int.from_bytes(hd[20:24], "big")
                wide = " w3" if pw / ph > 4.2 else (" w2" if pw / ph > 2.4 else "")
            except OSError:
                pass
            figs.append('<figure class="dm%s">%s<figcaption>%s</figcaption></figure>' % (wide, dimg(d), e(sentence(d["caption"]))))
        secs.append('<h3 id="%s">%s</h3><p>%s</p><div class="dms">%s</div>' % (e(sid), e(name), about, "".join(figs)))
    table = "".join("<tr><td>%s</td><td>%s</td><td>%s</td></tr>" % tuple(map(e, r)) for r in BLOCK_TABLE)
    toc = "".join('<a href="#%s">%s</a>' % (e(sid), e(n)) for sid, n, _ in BLOCK_SETS)
    return """
  <span class="kicker">15 · Components</span>
  <h2>The vocabulary, already built.</h2>
  <p class="lede">The everyday pieces every board is made from. Every picture below is the runtime drawing the block, in the theme you are reading in. They are a workbench, not one teaching board; the one-focus and density rules apply within a board.</p>
  <h3>Building blocks: surfaces, pills, options, cards, buttons</h3>
  <p>Each block is a tint, a border, an edge and a ring, used for one job each. Every block is violet by default; another hue only where the board anchors one, and gold only to highlight one element now.</p>
  <table><tr><th>Block</th><th>Use it for</th><th>Reads as</th></tr>%s</table>
  <div class="strandtoc" style="margin-top:22px">%s</div>
  %s
  %s
  <h3>All building blocks</h3>
  <p>Every building block in the library, with its kinds and what the learner can do with it.</p>
""" % (table, toc + '<a href="#b-icons">Icons</a>', "".join(secs), icons_html())

prim, sysm = move_rows()
MODELS, STRAND_TOC = models_by_strand()
n_basic = sum(1 for c in cards if c["tier"] == "basic")
n_domain = sum(1 for c in cards if c["tier"] == "domain")
v = tokens["hues"]["violet"]["light"]

# Building blocks, regrouped for browsing (the old Content Canvas catalogue's "Asking and answering" and
# "Text and surfaces", folded into ccr's own pieces). Each group: id, name, about, components, the
# state pictures it shows (guide/demos.json sets), and what each old catalogue item is now.
BB_GROUPS = [
    ("surfaces", "Surfaces and groups", "A surface is a tint layered under words or things: read-only on its own, tappable with a border and an edge. A group is a lighter tint that holds a set of controls or content as one block, drawn behind what it holds. The focus frame is a surface too: violet behind the work, gold among groups, a ring when it asks for an action now.",
     ["surface", "focus-frame"], ["b-surfaces"],
     [("ui-shape · surface", "surface, kind plain or tappable"), ("surface states (default to wrong)", "surface: states set by the board"),
      ("group of controls, group of content", "surface, kind group (holds)"), ("focus frame", "focus-frame: tint, gold or ring")]),
    ("text", "Text pills and text forms", "Every kind of words on the board is built from the same blocks: the type ladder, a tint, the gold highlight and the attention ring. A text pill names a word, term or value on a tint and is read-only. A piece of text can rise through the forms as the teaching needs it, without changing its words.",
     ["text", "maths-text", "callout"], ["b-textforms"],
     [("content · prose, lead, quote, caption, footnote, heading, cue, numeral", "text, its role"),
      ("content · definition, note, key-idea, warning", "text, an aside"), ("content · highlighted", "text with the gold highlight"),
      ("content · expression, formula, fraction, digits", "maths-text: expression, fraction, digits"),
      ("content · fact", "callout: fact (teal, dotted)"), ("content · claim", "callout: claim"),
      ("content · eyebrow", "pill, text with eyebrow"), ("content · status, popup", "not in ccr yet")]),
    ("tap", "Tap pills", "A tap pill is a text pill with a border and an edge: tap it to choose, move or open it. An expression's terms can be tap pills. Its states keep one language everywhere: selected is a blue border with the edge spent; right and wrong tint it green or red with a tick or a cross, and the edge goes.",
     ["pill"], ["b-pills"],
     [("text pill, tap pill (.cc-chip)", "pill: text or tap"), ("tap pills in an expression", "maths-text: expression, a term tapped")]),
    ("answer", "Answering: choose, drag and drop, tap", "How the learner answers on the board. Choose one of up to four options; drag things into places, bins, an order or onto partners; tap a point, line, zone or thing on a drawing. Each is judged in place, with the same hints and the same right and wrong marks.",
     ["option", "arrange", "tool-dial", "target"], ["b-options"],
     [("control · option", "option: set"), ("option · stacked fractions", "option with fraction answers (drawn stacked)"),
      ("option · badge", "option, badge: letter"), ("control · media-option", "option with pictures"),
      ("control · drag-drop", "arrange, kind place"), ("drag-drop · drop onto slots on a line", "arrange, kind place, layout line"),
      ("drag-drop · drop onto sectors of a circle", "arrange, kind place, layout circle"), ("drag-drop · stacked fraction tile", "arrange with fraction things"),
      ("control · bins", "arrange, kind sort"), ("control · reorder, check", "arrange, kind reorder (a list, then Check)"), ("control · match", "arrange, kind match"),
      ("control · match, link", "arrange, kind link (partners: words or bars)"),
      ("control · hotspot", "target"), ("target · zone, point, line, thing", "target, its kind"), ("control · tool-dial, open, pick, close", "tool-dial")]),
    ("cards", "Cards", "A card is a self-contained surface on one subject that the learner acts on as a whole: a tint with a clear border and a deeper edge. A card the learner turns shows two faces of one idea, or keeps an answer under a cover until it is lifted.",
     ["card-turn"], ["b-cards"],
     [("card · flip", "card-turn: flip"), ("card · reveal", "card-turn: reveal"), ("surface with data-card", "surface, kind card")]),
    ("buttons", "Buttons", "The most visually focused block, for learning actions: check, fold, flip, reveal, replay, retry, a maths operation. A solid face and always a darker bottom edge; a square for a single symbol. A button is judged in its outcome slot, never painted green or red.",
     ["button"], ["b-buttons"],
     [("control · button, ui-shape · button", "button: primary, secondary, a symbol")]),
    ("fields", "Fields and blanks", "A box the learner fills. A blank is the ? in a line, filled by a pad, a key or a dropped pill; a field is a typed box with an optional unit. Each waits muted until its turn, takes emphasis when it is the one to fill now, and is judged on itself.",
     ["blank", "input"], ["b-blanks"],
     [("content · blank, blanks", "blank"), ("fill in the blank", "blank with a pad"), ("control · input", "input: box")]),
    ("pads", "Pads", "The keys that fill a blank, a field or their own box, in modes for whole numbers, decimals, fractions and mixed numbers. A pad takes keys only while its question is open.",
     ["pad"], ["b-pads"],
     [("control · numpad NP-a to NP-l", "pad: mode and where its box sits"), ("control · fraction-pad", "pad, mode fraction")]),
    ("sliders", "Sliders", "A value the learner drags along a track. It snaps to steps, arrow keys step it, and its readout can be a bubble, labels, a counter or an object.",
     ["slider"], ["b-sliders"],
     [("slider · plain, markers, labels, counter, markers-counter", "slider: the same kinds, plus track")]),
    ("counters", "Counters", "A whole-number value the learner steps up and down with minus and plus. At a limit only the key that still works rests.",
     ["counter"], [],
     [("counter · bare, held", "counter (held: true)")]),
    ("switches", "Switches", "A switch the learner turns on or off; the on or off it rests at is judged.",
     ["toggle"], [],
     [("control · toggle", "toggle: switch")]),
    ("lists", "Lists and tables", "Words in rows: bullets, steps, a checklist with done items ticked; a small grid of values or key and value pairs.",
     ["list", "table"], ["b-lists"],
     [("content · bulleted, numbered, checklist, stepped", "list, its kind"), ("content · table, key-value", "table: grid or key-value"),
      ("table · fill, sort, find, missing", "not in ccr yet: a table is read-only")]),
    ("pictures", "Pictures", "A picture in a fixed box that keeps its information, with a one-sentence description.",
     ["media"], [],
     [("content · media", "media: picture")]),
]


PAGE = page_template()
for k, val in {
    "HUES": hue_rows(), "TEXTS": text_rows(), "DESIGN": design_html(), "RULES_STATUS": rules_status_html(), "N_BYEYE": str(sum(1 for r in vrules if r["status"] not in ("construction", "checked"))), "TYPE": type_rows(), "BANDS": band_rows(), "STATES": state_rows(),
    "MOVES_PRIM": prim, "MOVES_SYS": sysm, "VERBS": verb_rows(), "HINTS": hint_rows(),
    "MODELS": MODELS, "STRAND_TOC": STRAND_TOC, "STRAND_LINKS": STRAND_TOC.replace('href="#g-s-', 'href="components.html#s-'), "BLOCK_LINKS": "".join('<a href="components.html#b-%s">%s</a>' % (e(g[0]), e(g[1])) for g in BB_GROUPS), "BLOCKS": blocks_by_group(), "WIDGETS": widgets_by_intent(), "BOARDS": boards(),
    "N_COMP": str(len(cards)), "N_BASIC": str(n_basic), "N_DOMAIN": str(n_domain),
    "N_WIDGETS": str(len(ALL_WIDGETS)), "N_GEN_WIDGETS": str(len(widgets)), "N_KIT_WIDGETS": str(len(ALL_WIDGETS) - len(widgets)), "N_INTENTS": str(len(INTENTS["intents"])), "N_MOVES": str(len(moves)), "N_VERBS": str(len(verbs)),
    "VERSION": e(tokens.get("version", "")),
    "APPROACH": approach_html("approach-body", ""),
    "INTENT_WORDS": ", ".join(e(i["id"]) for i in INTENTS["intents"]), "VERB_WORDS": ", ".join(e(v) for v in verbs),
    "LAYOUT_PAGE": layout_page(), "STATES_PAGE": states_page(), "BLOCKS_PAGE": blocks_page(),
    "FRAMES": " ".join("<b>%s</b>: %s." % (e(k), e(v["means"])) for k, v in load("base/layout.json")["frames"].items()),
    "ZONES": " ".join("<b>%s</b>: %s." % (e(k), e(v["means"])) for k, v in load("base/layout.json")["zones"].items()),
    "FLOWS": " ".join("<b>%s</b>: %s." % (e(k), e(v["means"])) for k, v in load("base/layout.json")["flows"].items()),
}.items():
    PAGE = PAGE.replace("{{%s}}" % k, val)
with open(os.path.join(ROOT, "guide", "index.html"), "w") as f:
    f.write(PAGE)
print("guide/index.html written:", len(PAGE), "bytes")


# ---------- guide/kits.html: the chapter kits, from kits/registry.json and the kit folders ----------

def kits_page():
    reg_path = os.path.join(ROOT, "kits", "registry.json")
    reg = load("kits/registry.json") if os.path.exists(reg_path) else {"chapters": {}}
    style = PAGE_TEMPLATE.split("<style>", 1)[1].split("</style>", 1)[0]
    chs = sorted(reg["chapters"].items(), key=lambda kv: (str(kv[1].get("grade")) == "mixed", str(kv[1].get("grade")), kv[0]))

    def words(x):
        return str(x or "").replace("-", " ")

    def ch_title(ch):
        return str(ch.get("title", "")).split(" (")[0]

    def grade(ch):
        g = str(ch.get("grade", ""))
        return "Grade " + g[1:] if g[:1] == "G" and g[1:].isdigit() else ("Mixed grades" if g == "mixed" else g)

    def caption(path):
        try:
            h = load(path).get("holes") or {}
        except (OSError, ValueError):
            h = {}
        for k in ("title", "claim", "line"):
            if isinstance(h.get(k), str) and h[k].strip():
                return sentence(h[k].strip())
        return ""

    def card(path, n, name, sub, intent=None):
        cap = caption(path)
        ref = path[len("kits/"):-len(".json")].replace("/presets/", "/")  # the board's id: chapter/widget/board, or chapter/board on a shared widget
        itag = ('<span class="itag%s">%s</span>' % (" part" if intent == "part" else "", e(intent_name(intent)))) if intent else ""
        return ('<article class="playcard" data-spec="../%s" id="%s"><div class="stagebox ccr-page"><div class="ccr-panel"></div>'
                '<p class="ccr-line" aria-live="polite"></p></div><div class="playbar ccr-page"></div><div class="playerr"></div>'
                '<figcaption><span class="num">%s</span>%s<b>%s</b><span>%s</span><button type="button" class="ref" data-ref="%s" title="Copy this board&#39;s id" aria-label="Copy board id %s">%s</button></figcaption></article>'
                % (e(path), e(path.replace("/", "-").replace(".json", "")), e(n), itag, e(name), e(" · ".join(x for x in [sub, cap] if x)), e(ref), e(ref), e(ref)))

    nav, body = [], []
    total = 0
    for code, ch in chs:
        title = ch_title(ch)
        n_here = sum(len(i["presets"]) for i in ch["widgets"].values()) + len(ch.get("boards") or {})
        total += n_here
        nav.append('<a href="#%s"><span>%02d</span><div><b>%s</b><code>%s</code><small>%s · %d board%s</small></div></a>' % (e(code), len(nav) + 1, e(title), e(code), e(grade(ch)), n_here, "" if n_here == 1 else "s"))
        parts = []
        for wi, (name, info) in enumerate(ch["widgets"].items(), 1):
            w = load("kits/%s/%s/widget.json" % (code, name))
            items = [card("kits/%s/%s/presets/%s.json" % (code, name, p), "%d.%d" % (wi, pi), sentence(words(p)), nice(name),
                          board_intent({"_id": "kit:%s/%s" % (code, name)}, p))
                     for pi, p in enumerate(info["presets"], 1)]
            parts.append('<div class="kitw"><h3><span class="num">%d</span> <span class="nametag" data-id="%s">%s</span> %s</h3><p>%s</p><div class="playlist">%s</div></div>' % (
                wi, e(code + "/" + name), e(nice(name)), '<span class="tier t-open">In the lab</span>' if info.get("status") == "lab" else "",
                e(sentence(w.get("purpose", "") or info.get("line", ""))), "".join(items)))
        bs = list((ch.get("boards") or {}).items())
        if bs:
            items = [card("kits/%s/presets/%s.json" % (code, b), "%d" % (i + 1), sentence(words(b)), nice(bare(bi["widget"])),
                          (INTENTS["widgets"].get(bare(bi["widget"])) or {}).get("intent"))
                     for i, (b, bi) in enumerate(bs)]
            parts.append('<div class="kitw"><h3>Boards on shared widgets</h3><p>Boards for this chapter made on widgets every chapter can use.</p><div class="playlist">%s</div></div>' % "".join(items))
        body.append(
            '<section class="chapter" id="%s"><span class="kicker">%s · %s · %s%s</span><h2>%s</h2>'
            '<p class="lede">%d kit widget%s, %d board%s to play. Each board below plays on its own: step through it, start it over or play it to the end.</p>%s</section>'
            % (e(code), e(code), e(str(ch.get("curriculum", "")).upper()), e(grade(ch)),
               e("".join(" · " + words(x).capitalize() for x in [ch.get("thread"), ch.get("strand")] if x)), e(title),
               len(ch["widgets"]), "" if len(ch["widgets"]) == 1 else "s", n_here, "" if n_here == 1 else "s", "".join(parts)))

    extra = """
.side nav a div{display:flex;flex-direction:column;line-height:1.35}
.side nav a b{font-weight:700;color:inherit}
.side nav a small{font-size:10px;color:var(--faint);font-weight:600}
.side nav a code{font-size:10px;font-weight:600;color:var(--muted);background:none;padding:0;margin:1px 0}
.playcard .ref{margin-left:auto;font:600 11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--muted);background:var(--soft);border:0;border-radius:5px;padding:3px 8px;cursor:pointer;text-align:left;overflow-wrap:anywhere;user-select:text}
.playcard .ref:hover,.playcard .ref:focus-visible{color:var(--accent)}
.kitw{margin:30px 0 10px}
.kitw h3{display:flex;gap:10px;align-items:center;margin:0 0 4px}
.kitw h3 .num{font-size:12px}
.kitw>p{margin:4px 0 16px!important}
"""
    return ("""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Content Canvas redesigned - chapter kits</title>
<style>%s%s</style>
</head>
<body>
<aside class="side">
  <a href="index.html" class="wordmark"><span class="brand-mark">c<span>c</span></span><span>Content<br>Canvas</span></a>
  <div class="version">Chapter kits <b>%d boards</b></div>
  <div class="segment" role="group" aria-label="Theme"><button type="button" data-theme-set="light" aria-pressed="true">Light</button><button type="button" data-theme-set="dark" aria-pressed="false">Dark</button></div>
  <nav aria-label="Chapters">
  <a href="index.html"><span>&larr;</span>Design system</a>
  <div class="grp">Chapters</div>
  %s
  </nav>
  <div class="side-foot">Every board plays here<br>Light &amp; dark<br>Drawn by the ccr runtime</div>
</aside>
<main>
<section class="chapter hero" id="about"><span class="kicker">Chapter kits</span>
<h1>Boards made for a chapter.<br><span>Play every one.</span></h1>
<p class="hero-copy">%d chapter%s, %d kit widget%s and %d boards. A chapter kit is a set of ready-made boards for one chapter, named for it and never picked automatically. Every board below is live: scroll the list and play any one of them on its own.</p>
</section>
%s
</main>
<script>
const root = document.documentElement;
const setTheme = (t) => { root.dataset.theme = t; document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === t))); if (window.guideSetTheme) window.guideSetTheme(t); };
document.querySelectorAll('[data-theme-set]').forEach((b) => { b.onclick = () => setTheme(b.dataset.themeSet); });
setTheme('light'); // light is the default; the Light/Dark switch changes it
const links = [...document.querySelectorAll('.side nav a')];
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-30%% 0px -65%% 0px' });
document.querySelectorAll('main section').forEach((s) => io.observe(s));
document.querySelectorAll('.ref').forEach((b) => { b.onclick = async () => { // copy the board's id
  let ok = true; try { await navigator.clipboard.writeText(b.dataset.ref); } catch { ok = false; }
  b.textContent = ok ? 'Copied' : b.dataset.ref; if (ok) setTimeout(() => { b.textContent = b.dataset.ref; }, 1200);
}; });
</script>
<script type="module" src="play.js"></script>
</body>
</html>
""" % (style, extra, total, "\n  ".join(nav), len(chs), "" if len(chs) == 1 else "s",
       sum(len(ch["widgets"]) for _, ch in chs), "" if sum(len(ch["widgets"]) for _, ch in chs) == 1 else "s", total, "\n".join(body)))


PAGE_TEMPLATE = page_template()
KITS = kits_page()
with open(os.path.join(ROOT, "guide", "kits.html"), "w") as f:
    f.write(KITS)
print("guide/kits.html written:", len(KITS), "bytes")


# ---------- guide/components.html: every component, playable, grouped for browsing ----------

LAYOUT_ONLY = ("variation-", "kind-", "hint-", "stage-")


def component_boards():
    """Every example board, assigned to the component it shows: the one its first learner step acts on,
    else the maths model on it, else its focus. Layout, kind and hint demos stay on their own chapters."""
    by = {}
    tiers = {bare(c["type"]): c["tier"] for c in cards}
    files = sorted(glob.glob(os.path.join(ROOT, "check/examples/*.json"))) + sorted(glob.glob(os.path.join(ROOT, "guide/boards/*.json")))
    for f in files:
        name = os.path.basename(f)[:-5]
        if name.startswith(LAYOUT_ONLY):
            continue
        d = load(os.path.relpath(f, ROOT))
        comps = {c["id"]: c for c in d.get("components", []) if "type" in c}
        prim, learner = None, False
        for s in d.get("steps", []):
            ex = s.get("expect")
            if s.get("by") == "learner" and isinstance(ex, dict):
                on = ex.get("on")
                on = on.get("id") if isinstance(on, dict) else on
                if on in comps:
                    prim, learner = bare(comps[on]["type"]), True
                    break
        if not prim:
            dom = [c for c in comps.values() if tiers.get(bare(c["type"])) == "domain"]
            pool = dom or [c for c in comps.values() if bare(c["type"]) in ("media", "list", "table", "callout", "maths-text", "focus-frame", "pill")] \
                or [c for c in comps.values() if c.get("focus")] or list(comps.values())
            prim = bare(pool[0]["type"]) if pool else None
        if prim:
            by.setdefault(prim, []).append({"path": os.path.relpath(f, ROOT), "name": name, "learner": learner,
                                            "title": (d.get("header") or {}).get("title") or d.get("claim") or words(name)})
    for v in by.values():
        v.sort(key=lambda b: (not b["learner"], b["name"]))
    return by


BOARDS_OF = component_boards()

def playcards(t, label):
    out = []
    for b in BOARDS_OF.get(t, []):
        start = ' data-start="ask"' if b["learner"] else ""
        out.append('<article class="playcard"%s data-spec="../%s" id="p-%s"><div class="stagebox ccr-page"><div class="ccr-panel"></div>'
                   '<p class="ccr-line" aria-live="polite"></p></div><div class="playbar ccr-page"></div><div class="playerr"></div>'
                   '<figcaption>%s<b>%s</b><span>%s</span></figcaption></article>'
                   % (start, e(b["path"]), e(b["name"]), '<span class="itag">Try it</span>' if b["learner"] else '<span class="itag part">Watch</span>',
                      e(sentence(b["title"])), e(b["path"])))
    return out


def comp_item(c, group_name):
    t = bare(c["type"])
    pcs = playcards(t, nice(t))
    play = ('<div class="playlist two">%s</div>' % "".join(pcs)) if pcs else '<p class="noplay">No board plays this one yet: the pictures above show it at rest.</p>'
    return ('<div class="citem" id="m-%s" data-name="%s"><div class="citem-card">%s</div><div class="citem-play"><h4>Play it <small>%d</small></h4>%s</div></div>'
            % (e(t), e(" ".join([t, nice(t), c.get("purpose", ""), group_name]).lower()), card_html(c, group_name), len(pcs), play))


def components_page():
    style = PAGE_TEMPLATE.split("<style>", 1)[1].split("</style>", 1)[0]
    byid = {bare(c["type"]): c for c in cards}
    # maths models by strand
    names = {s["id"]: s for s in STRANDS}
    order = [s["id"] for s in STRANDS] + ["other"]
    by = {}
    for c in cards:
        if c["tier"] == "domain":
            by.setdefault(strand_of(c), []).append(c)
    nav_m, body_m, nm = [], [], 0
    for sid in order:
        if sid not in by:
            continue
        s = names.get(sid, {"name": "Other maths models", "about": "Models no strand lists yet."})
        cs = sorted(by[sid], key=lambda c: c["type"])
        nm += len(cs)
        nav_m.append('<details><summary>%s <small>%d</small></summary>%s</details>' % (
            e(s["name"]), len(cs), "".join('<a href="#m-%s">%s</a>' % (e(bare(c["type"])), e(nice(bare(c["type"])))) for c in cs)))
        body_m.append('<div class="cgroup" id="s-%s"><h2>%s <small>%d</small></h2><p class="gabout">%s</p>%s</div>' % (
            e(sid), e(s["name"]), len(cs), e(s["about"]), "".join(comp_item(c, s["name"]) for c in cs)))
    opens = [c for c in cards if c["tier"] not in ("domain", "basic")]
    if opens:
        nav_m.append('<details><summary>Draw your own <small>%d</small></summary>%s</details>' % (
            len(opens), "".join('<a href="#m-%s">%s</a>' % (e(bare(c["type"])), e(nice(bare(c["type"])))) for c in opens)))
        body_m.append('<div class="cgroup" id="s-open"><h2>Draw your own <small>%d</small></h2><p class="gabout">%s</p>%s</div>' % (
            len(opens), e("The open slot: a model the library lacks, written as shapes in a box with named parts, checked like the rest."),
            "".join(comp_item(c, "Draw your own") for c in opens)))
    # building blocks
    dem = {}
    for d in DEM["demos"]:
        dem.setdefault(d["set"], []).append(d)
    nav_b = ['<a href="#b-intro">The approach</a>']
    body_b = []
    placed = set()
    for gid, name, about, comps, sets, old in BB_GROUPS:
        cs = [byid[t] for t in comps if t in byid]
        placed.update(comps)
        figs = "".join('<figure class="dm">%s<figcaption>%s</figcaption></figure>' % (dimg(d), e(sentence(d["caption"]))) for st in sets for d in dem.get(st, []))
        oldrows = "".join('<tr><td>%s</td><td>%s</td></tr>' % (e(a), ('<span class="gap">%s</span>' % e(b)) if b.startswith("not in ccr") else e(b)) for a, b in old)
        multi = len(cs) > 1
        if multi:  # an accordion like a strand: the group's overview, then one link per component
            nav_b.append('<details><summary>%s <small>%d</small></summary><a href="#b-%s">Overview</a>%s</details>' % (
                e(name), len(cs), e(gid), "".join('<a href="#m-%s">%s</a>' % (e(bare(c["type"])), e(nice(bare(c["type"])))) for c in cs)))
        else:
            nav_b.append('<a href="#b-%s">%s</a>' % (e(gid), e(name)))
        chips = ('<div class="home-links gcomps">%s</div>' % "".join('<a href="#m-%s">%s<small>%s</small></a>' % (e(bare(c["type"])), e(nice(bare(c["type"]))), e(c.get("purpose", ""))) for c in cs)) if multi else ""
        body_b.append(
            '<div class="cgroup%s" id="b-%s"><h2>%s</h2><p class="gabout">%s</p>%s%s%s%s</div>' % (
                " multi" if multi else "", e(gid), e(name), e(about), chips, "".join(comp_item(c, name) for c in cs),
                ('<details class="states" open><summary>States at a glance</summary><div class="dms">%s</div></details>' % figs) if figs else "",
                '<details class="oldmap" open><summary>From the old Content Canvas catalogue</summary><table><tr><th>Old catalogue item</th><th>In ccr</th></tr>%s</table></details>' % oldrows))
    nav_b.append('<a href="#b-icons">Icons</a>')
    body_b.append('<div class="cgroup" id="b-icons-g">%s</div>' % icons_html())
    rest = [c for c in cards if c["tier"] == "basic" and bare(c["type"]) not in placed]
    if rest:
        nav_b.append('<a href="#b-other">Other</a>')
        body_b.append('<div class="cgroup" id="b-other"><h2>Other building blocks</h2>%s</div>' % "".join(comp_item(c, "Other") for c in rest))
    nb = sum(1 for c in cards if c["tier"] == "basic")
    intro = approach_html('b-intro', '<h2>The approach</h2>')
    nplay = sum(len(v) for v in BOARDS_OF.values())
    extra = """
.side nav details{margin:2px 0}
.side nav summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;font-weight:700;font-size:13px;color:var(--ink)}
.side nav summary::-webkit-details-marker{display:none}
.side nav summary::before{content:'';width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s;flex:none;opacity:.6}
.side nav details[open]>summary::before{transform:rotate(45deg)}
.side nav summary small{margin-left:auto;font-size:10px;color:var(--faint)}
.side nav summary:hover{background:var(--soft)}
.side nav details details{margin-left:12px}
.side nav details details summary{font-weight:600;font-size:12.5px}
.side nav details a{padding:5px 10px 5px 26px;font-size:12.5px}
.side nav .top>summary{font-size:14px;text-transform:none}
main .cgroup{margin:0 0 56px}
main .cgroup>h2{font-size:28px;margin:0 0 6px}
main .cgroup>h2 small{font-size:14px;color:var(--faint);font-weight:700}
.bigpart{padding-top:20px}
.bigpart>h1{font-size:40px;margin:0 0 6px}
.citem{margin:22px 0 40px;padding-top:24px;border-top:1px solid var(--rule)}
.citem-card .comp{flex-direction:row;align-items:stretch}
.citem-card .comp .pic{flex:0 0 300px;aspect-ratio:auto;min-height:190px;border-bottom:0;border-right:1px solid var(--rule)}
.citem-card .comp .body{flex:1}
.citem-play{margin-top:16px}
.citem-play h4{margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.citem-play h4 small{color:var(--faint)}
.playlist.two{grid-template-columns:repeat(auto-fill,minmax(760px,1fr));margin-top:0}
.playlist.two .playcard:not(.ready) .ccr-panel{aspect-ratio:988/620}
.noplay{color:var(--muted);font-weight:600;font-size:14px;border:1.5px dashed var(--line);border-radius:12px;padding:14px 16px}
.playcard .itag{font-size:10px;font-weight:700;color:var(--accent);background:var(--soft);border-radius:4px;padding:1px 6px;margin-right:6px}
.playcard .itag.part{color:var(--muted)}
details.states,details.oldmap{margin:10px 0;border:1px solid var(--rule);border-radius:12px;padding:10px 14px;background:var(--panel)}
details.states summary,details.oldmap summary{cursor:pointer;font-weight:700}
.oldmap .gap{color:var(--o-base);font-weight:700}
.marks{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;padding:0;list-style:none;counter-reset:l}
.marks li{background:var(--panel);border:1px solid var(--rule);border-radius:12px;padding:12px 14px;counter-increment:l}
.marks li b{display:block;margin-bottom:4px}
.marks li b::before{content:counter(l) ' · ';color:var(--accent)}
.marks li span{font-size:13px;color:var(--muted)}
/* one item at a time: the sidebar picks what the page shows (a model, a block group, the approach) */
body:not(.searching) main :is(.hero,.bigpart,.cgroup,.citem):not(.view-on):not(.view-pick .citem){display:none}
body:not(.searching) .bigpart.view-on>:is(.kicker,h1,.lede){display:none}
body:not(.searching) .cgroup.view-on:not(.view-pick)>:is(h2,.gabout){display:none}
body:not(.searching) .citem.view-pick{margin-top:0;padding-top:0;border-top:0}
body:not(.searching) .cgroup.multi.view-pick>.citem{display:none}
body:not(.searching) .cgroup.view-on:not(.view-pick)>:is(details.states,details.oldmap,.gcomps){display:none}
body.searching .gcomps{display:none}
.gcomps{margin:14px 0 18px}
body.searching main .hero{display:none}
main [hidden]{display:none}
body.searching #pager{display:none}
.crumb{font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin:4px 0 10px;min-height:16px}
.crumb b{color:var(--accent)}
#pager{display:flex;justify-content:space-between;gap:12px;margin:28px 0 8px;padding-top:18px;border-top:1px solid var(--rule)}
#pager a{display:flex;flex-direction:column;gap:2px;max-width:48%;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--panel);color:var(--ink);text-decoration:none;font-weight:700;font-size:14px}
#pager a small{font-size:11px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.06em}
#pager a:hover{border-color:var(--accent)}
#pager a.next{margin-left:auto;text-align:right}
.home-links{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-top:22px}
.home-links a{display:block;padding:12px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--panel);color:var(--ink);text-decoration:none;font-weight:700;font-size:14px}
.home-links a small{display:block;font-size:12px;color:var(--muted);font-weight:600;margin-top:2px}
.home-links a:hover{border-color:var(--accent)}
.home-h{margin:26px 0 0;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.csearch{position:sticky;top:0;z-index:5;background:var(--bg);padding:12px 0;margin-bottom:10px}
.csearch input{width:100%;font:inherit;font-size:15px;padding:11px 14px;border:1.5px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink)}
@media (max-width:900px){.citem-card .comp{flex-direction:column}.citem-card .comp .pic{flex:none;border-right:0;border-bottom:1px solid var(--rule)}.playlist.two{grid-template-columns:1fr}}
"""
    return ("""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Content Canvas redesigned - components</title>
<style>%s%s</style>
</head>
<body>
<aside class="side">
  <a href="index.html" class="wordmark"><span class="brand-mark">c<span>c</span></span><span>Content<br>Canvas</span></a>
  <div class="version">Components <b>%d boards</b></div>
  <div class="segment" role="group" aria-label="Theme"><button type="button" data-theme-set="light" aria-pressed="true">Light</button><button type="button" data-theme-set="dark" aria-pressed="false">Dark</button></div>
  <nav aria-label="Components">
  <a href="index.html"><span>&larr;</span>Design system</a>
  <div class="grp">Components</div>
  <details class="top" open><summary>Maths models <small>%d</small></summary>%s</details>
  <details class="top" open><summary>Building blocks <small>%d</small></summary>%s</details>
  <a href="kits.html"><span>&rarr;</span>Chapter kits</a>
  </nav>
  <div class="side-foot">Every board plays here<br>Light &amp; dark<br>Drawn by the ccr runtime</div>
</aside>
<main>
<section class="chapter hero" id="about"><span class="kicker">Components</span>
<h1>Every piece, in one place.<br><span>Play each one.</span></h1>
<p class="hero-copy">%d maths models in %d strands and %d building blocks. Each comes with what it is for, its kinds, and the boards that use it, live: where a board asks the learner to act, it opens on that question, so you can drag, tap, key or slide right away. <b>Try it</b> boards wait for you; <b>Watch</b> boards play with Next. Pick one in the sidebar: the page shows that one alone.</p>
<h3 class="home-h">Maths models by strand</h3><div class="home-links">%s</div>
<h3 class="home-h">Building blocks</h3><div class="home-links">%s</div>
</section>
<div class="csearch"><input id="cq" type="search" placeholder="Search all components: fraction, drag, slider, fact, pad..." aria-label="Search components"></div>
<div class="crumb" id="crumb"></div>
<section class="chapter bigpart" id="models"><span class="kicker">Components</span><h1>Maths models</h1>
<p class="lede">The pictures that carry the maths, grouped by the strand they teach. Each is tuned from a menu of values.</p>
%s</section>
<section class="chapter bigpart" id="blocks"><span class="kicker">Components</span><h1>Building blocks</h1>
<p class="lede">The everyday pieces every board is made from: surfaces, pills, answers, cards, buttons, fields, pads and controls.</p>
%s%s</section>
<nav id="pager" aria-label="Previous and next"></nav>
</main>
<script>
const root = document.documentElement;
const setTheme = (t) => { root.dataset.theme = t; document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === t))); if (window.guideSetTheme) window.guideSetTheme(t); };
document.querySelectorAll('[data-theme-set]').forEach((b) => { b.onclick = () => setTheme(b.dataset.themeSet); });
setTheme('light'); // light is the default; the Light/Dark switch changes it
const links = [...document.querySelectorAll('.side nav a[href^="#"]')];
const body = document.body, crumb = document.getElementById('crumb'), pager = document.getElementById('pager');
// the view a hash names: a model (citem), a block group or the approach (cgroup); a part or strand opens its first item
const viewOf = (id) => {
  let el = id && document.getElementById(id);
  if (!el) return document.getElementById('about');
  el = el.closest('.citem, .cgroup, .bigpart, .hero') || el;
  if (el.classList.contains('bigpart')) el = el.querySelector('.cgroup') || el;
  if (el.classList.contains('cgroup') && el.id.startsWith('s-')) el = el.querySelector('.citem') || el;
  return el;
};
const linkFor = (el) => links.find((a) => { const t = document.getElementById(a.getAttribute('href').slice(1)); return t && (t === el || (t.closest('.citem, .cgroup') === el)); });
const show = (id, jump = true) => {
  const el = viewOf(id);
  document.querySelectorAll('main .view-on, main .view-pick').forEach((x) => x.classList.remove('view-on', 'view-pick'));
  el.classList.add('view-pick');
  for (let n = el; n && n.tagName !== 'MAIN'; n = n.parentElement) n.classList.add('view-on');
  const a = linkFor(el);
  links.forEach((x) => x.classList.toggle('on', x === a));
  // the sidebar opens the picked one's branch and closes the other strands (unless pinned open)
  const mine = new Set();
  for (let d = a && a.closest('details'); d; d = d.parentElement.closest('details')) { d.open = true; mine.add(d); }
  document.querySelectorAll('.side nav details:not(.top)').forEach((x) => { if (!mine.has(x) && !x.dataset.pinned) x.open = false; });
  if (a) { const sc = a.closest('.side'), r = a.getBoundingClientRect(), R = sc.getBoundingClientRect(); if (r.top < R.top + 60 || r.bottom > R.bottom - 40) sc.scrollTop += r.top - R.top - R.height / 3; }
  // where it sits, and the one before and after it in the sidebar's order
  const trail = [];
  for (let d = a && a.closest('details'); d; d = d.parentElement.closest('details')) trail.unshift(d.querySelector(':scope > summary').firstChild.textContent.trim());
  crumb.innerHTML = el.id === 'about' ? '' : trail.map((t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join(' &rsaquo; ') + (a ? ' &rsaquo; <b>' + a.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b>' : '');
  const k = links.indexOf(a), prev = k > 0 ? links[k - 1] : null, next = k >= 0 && k < links.length - 1 ? links[k + 1] : (k < 0 ? links[0] : null);
  const pl = (x, cls, word) => x ? `<a class="${cls}" href="${x.getAttribute('href')}"><small>${word}</small>${x.textContent.replace(/</g, '&lt;')}</a>` : '';
  pager.innerHTML = pl(prev, 'prev', '&larr; Previous') + pl(next, 'next', 'Next &rarr;');
  if (jump) scrollTo(0, 0);
};
document.querySelectorAll('.side nav details:not(.top) > summary').forEach((sm) => sm.addEventListener('click', () => { const d = sm.parentElement; if (d.open) delete d.dataset.pinned; else d.dataset.pinned = '1'; }));
addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1));
// search looks across everything; clearing it returns to the picked one
const q = document.getElementById('cq');
q.addEventListener('input', () => { const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  body.classList.toggle('searching', w.length > 0);
  document.querySelectorAll('.citem').forEach((c) => { c.hidden = !!w.length && !w.every((x) => c.dataset.name.includes(x)); });
  document.querySelectorAll('.cgroup').forEach((g) => { const items = g.querySelectorAll('.citem'); g.hidden = !!w.length && (!items.length || [...items].every((c) => c.hidden)); });
  document.querySelectorAll('.bigpart').forEach((p) => { p.hidden = !!w.length && [...p.querySelectorAll('.cgroup')].every((g) => g.hidden); });
  if (!w.length) show(location.hash.slice(1), false); });
</script>
<script type="module" src="play.js"></script>
</body>
</html>
""" % (style, extra, nplay, nm + len(opens), "".join(nav_m), nb, "".join(nav_b),
       nm, len([s for s in order if s in by]), nb,
       "".join('<a href="#s-%s">%s<small>%d models</small></a>' % (e(sid), e(names.get(sid, {"name": "Other maths models"})["name"]), len(by[sid])) for sid in order if sid in by) + ('<a href="#s-open">Draw your own<small>%d open slot</small></a>' % len(opens) if opens else ''),
       '<a href="#b-intro">The approach<small>surface, group, pill, card, button</small></a>' + "".join('<a href="#b-%s">%s<small>%d blocks</small></a>' % (e(g[0]), e(g[1]), len([t for t in g[3] if t in byid])) for g in BB_GROUPS),
       "".join(body_m), intro, "".join(body_b)))


COMPONENTS = components_page()
with open(os.path.join(ROOT, "guide", "components.html"), "w") as f:
    f.write(COMPONENTS)
print("guide/components.html written:", len(COMPONENTS), "bytes")
