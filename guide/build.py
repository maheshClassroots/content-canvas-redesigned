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
        return '<li><code>%s</code><span>%s</span></li>' % (e(m["id"].split(":")[1]), e(m["says"]))

    def clip(m):
        k = m["id"].split(":")[1]
        demo = os.path.exists(os.path.join(ROOT, "guide/motion", k + ".json"))
        frame = ('<div class="stage"><iframe loading="lazy" title="%s, played by the runtime" data-src="motion/demo.html?board=motion-%s&amp;play&amp;bare"></iframe></div>'
                 '<button type="button" class="replay">Play again</button>' % (e(k), e(k))) if demo else ""
        return '<figure class="mv">%s<div><code>%s</code><span>%s</span></div></figure>' % (frame, e(k), e(m["says"]))

    return "".join(clip(m) for m in prim), "".join(li(m) for m in sysm)


def verb_rows():
    return "".join(
        '<li><code>%s</code><span>%s</span></li>' % (e(k), e(v.get("means", ""))) for k, v in verbs.items()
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


def sentence(x):
    x = str(x or "").strip()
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
            ('<span class="when"><i>Use it when</i> %s</span>' % e(u["useWhen"])) if u.get("useWhen") else "", e(tap)))
    uses = [x.get("title") for x in c.get("examples", []) if x.get("title")]
    does = [sentence(verbs[v]["means"]) for v in vs if v in verbs and verbs[v].get("means")]
    anims = ["<b>%s</b>: %s" % (e(k), e(m.get("means", ""))) for k, m in (mv.items() if isinstance(mv, dict) else [])]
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
           ('<p class="old">In the old catalogue: %s</p>' % e(", ".join(olds))) if olds else "")
    )
    search = " ".join([t, nice(t), c.get("purpose", ""), group_name, " ".join(variants), " ".join(uses), " ".join(does), " ".join(olds)]).lower()
    status = c.get("status")
    return (
        '<article class="comp" data-tier="%s" data-name="%s"><div class="pic">%s</div><div class="body">'
        '<div class="tagrow"><span class="nametag" data-id="%s">%s</span><code class="cid">%s</code><span class="tier t-%s">%s</span>%s</div>'
        '<p class="teaches">%s</p><p>%s</p>'
        '<p class="ask"><span>Ask for it</span>&ldquo;a %s %s&rdquo;</p>%s</div></article>'
        % (e(c["tier"]), e(search), pic("c-" + t, nice(t)), e(t), e(nice(t)), e(t), e(c["tier"]), e(TIER_NAME.get(c["tier"], c["tier"])),
           ('<span class="chip">%s</span>' % e(status)) if status and status != "core" else "",
           e(group_name), e(c.get("purpose", "")), e(nice(t).lower()), e("showing " + ask if uses else ""), detail)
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
        s = names.get(sid, {"name": "Other maths models", "about": "Models whose tags no strand lists yet (guide/catalogue.json)."})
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
                                   {"id": "other", "name": "Other building blocks", "about": "Basic components no group lists yet (guide/catalogue.json)."}]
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
        '<div class="tagrow"><span class="nametag" data-id="%s">%s</span><code class="cid">%s</code><span class="tier t-widget">Ready-made lesson</span></div><p>%s</p>'
        '<p class="meta">Built from %s</p><details><summary>What you provide</summary>'
        '<ul class="uses">%s</ul>%s%s</details></div></article>'
        % (e(search), pic("w-" + w["_id"], nice(w["_id"])), e(w["_id"]), e(nice(w["_id"])), e(w["_id"]), e(w.get("purpose", "")),
           e(", ".join(nice(x).lower() for x in types)), li(need),
           ('<h5>If you like</h5><ul class="uses">%s</ul>' % li(opt)) if opt else "",
           ('<h5>Not the right choice for</h5><ul class="uses">%s</ul>' % "".join("<li>%s</li>" % e(sentence(x)) for x in nf)) if nf else "")
    )


def widgets_by_chapter():
    out = []
    placed = set()
    for ch in sorted(cat["chapters"], key=lambda c: (c["grade"], c["code"])):
        items = []
        for w in widgets:
            pack = str(w.get("pack") or "")
            strands = {TYPE_STRAND.get(t) for t in widget_types(w)} - {None}
            if (pack and ch["code"] in pack) or (not pack and strands & set(ch["strands"])):
                items.append(widget_html(w, ch["title"]))
                placed.add(w["_id"])
        if items:
            name = "Grade %d: %s" % (ch["grade"], ch["title"])
            out.append(section_html("c-" + ch["code"], name, ch["code"] + " · " + ", ".join(ch["strands"]), items))
    rest = [widget_html(w, "any chapter") for w in widgets if w["_id"] not in placed]
    if rest:
        out.append(section_html("c-any", "Any chapter", "Widgets that fit any lesson: they hold no maths model of their own.", rest))
    return "\n".join(out)


def boards():
    items = [
        ("ask-pick", "Question with options", "A statement, a button and an answer set in the footer."),
        ("fraction-compare", "Two fractions compared", "One scale for things compared: a rule the check enforces."),
        ("number-line-hops", "Hops on a number line", "Moves carry the meaning; nothing jumps between steps."),
        ("tape-missing-part", "Bar model with an unknown", "The picture never shows the answer it asks for."),
        ("story-tank", "Story scene", "A word problem's own object, drawn to carry the maths."),
        ("compose-balance-tip", "Composed: a tipping balance", "Built in the open slot from shapes and named parts."),
    ]
    out = []
    for k, t, d in items:
        out.append(
            '<figure class="board"><div class="pair"><img loading="lazy" src="img/b-%s-light.png" alt="%s, light">'
            '<img loading="lazy" src="img/b-%s-dark.png" alt="%s, dark"></div><figcaption><b>%s</b> %s</figcaption></figure>'
            % (k, e(t), k, e(t), e(t), e(d))
        )
    return "\n".join(out)


def design_html():
    out = []
    for st in design["stages"]:
        items = []
        for d in [x for x in design["decisions"] if x["stage"] == st["id"]]:
            chk = d["check"]
            items.append('<div class="box dec"><h4>%s</h4><p>%s</p><p class="why">%s</p><p class="src">%s &middot; %s</p></div>'
                         % (e(d["ask"]), e(d["rule"]), e(d["why"]), e("Checked by " + chk if chk.startswith("check:") else ("Look for it on the drawn board" if "by-eye" in chk else chk)), e(d["source"])))
        extra = ""
        if st["id"] == "layout":
            rows = "".join('<tr><td><b>%s</b></td><td>%s</td><td>%s</td><td><code>%s</code></td><td>%s</td></tr>' % (
                e(k), e(u["useWhen"]), e(u["readingOrder"]), e(k), "") for k, u in use["presets"].items())
            prow = "".join('<tr><td><b>%s</b> %s</td><td>%s</td><td><code>%s</code></td><td>%s</td></tr>' % (
                e(p["id"]), e(p["name"]), e(p["readingOrder"]), e(p["preset"]), e((p["fit"] + ": " + p["note"]) if p.get("note") else p["fit"])) for p in patterns["patterns"])
            extra = ('<h4 class="sub">Presets: when to use each</h4><table class="dt"><tr><th>Preset</th><th>Use it when</th><th>Reading order</th><th>id</th><th></th></tr>%s</table>'
                     '<details><summary>All %d Content Canvas layout patterns and the preset that builds each (voice-led first: %s)</summary>'
                     '<table class="dt"><tr><th>Pattern</th><th>Reading order</th><th>Preset</th><th>Fit</th></tr>%s</table></details>'
                     % (rows, len(patterns["patterns"]), e(", ".join(patterns["voiceLedFirst"])), prow))
        out.append('<div class="stage" id="d-%s"><h3>%s</h3><p>%s</p>%s<div class="grid2">%s</div></div>' % (e(st["id"]), e(st["name"]), e(st["about"]), extra, "".join(items)))
    return "\n".join(out)


def rules_status_html():
    label = {"construction": "Cannot be broken", "checked": "Checked", "partly": "Partly checked: look too", "by-eye": "By eye", "pending": "By eye (a check is planned)"}
    rows = []
    for r in vrules:
        k = r["status"].split(":")[0]
        rows.append('<tr class="st-%s"><td>%s</td><td><b>%s</b> %s</td><td>%s</td><td>%s</td></tr>' % (
            e(k), e(r["id"].split(":")[1]), e(r["title"]), e(r["rule"]), e(label[k]), e(", ".join(r["checks"]) + ((" (" + r["note"] + ")") if r["note"] else ""))))
    return '<table class="dt"><tr><th>#</th><th>Rule</th><th>Status</th><th>Checks</th></tr>%s</table>' % "".join(rows)


prim, sysm = move_rows()
MODELS, STRAND_TOC = models_by_strand()
n_basic = sum(1 for c in cards if c["tier"] == "basic")
n_domain = sum(1 for c in cards if c["tier"] == "domain")
v = tokens["hues"]["violet"]["light"]

PAGE = open(os.path.join(ROOT, "guide", "template.html")).read()
for k, val in {
    "HUES": hue_rows(), "DESIGN": design_html(), "RULES_STATUS": rules_status_html(), "N_BYEYE": str(sum(1 for r in vrules if r["status"] not in ("construction", "checked"))), "TYPE": type_rows(), "BANDS": band_rows(), "STATES": state_rows(),
    "MOVES_PRIM": prim, "MOVES_SYS": sysm, "VERBS": verb_rows(), "HINTS": hint_rows(),
    "MODELS": MODELS, "STRAND_TOC": STRAND_TOC, "BLOCKS": blocks_by_group(), "WIDGETS": widgets_by_chapter(), "BOARDS": boards(),
    "N_COMP": str(len(cards)), "N_BASIC": str(n_basic), "N_DOMAIN": str(n_domain),
    "N_WIDGETS": str(len(widgets)), "N_MOVES": str(len(moves)), "N_VERBS": str(len(verbs)),
    "VERSION": e(tokens.get("version", "")),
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
    chs = sorted(reg["chapters"].items(), key=lambda kv: (str(kv[1].get("curriculum")), str(kv[1].get("grade")), kv[0]))

    def kpic(name, alt):
        img = "img/%s-light.png" % name
        if os.path.exists(os.path.join(ROOT, "guide", img)):
            return ('<img loading="lazy" data-pic="%s" src="%s" alt="%s">' % (e(name), img, e(alt)))
        return '<div class="nopic">Picture coming soon</div>'

    def play(path):
        return '<a class="play" href="../player.html?spec=%s">Play</a>' % e(path)

    def holes_html(w):
        holes = w.get("holes") or {}
        rows = []
        for h, d in holes.items():
            d = d if isinstance(d, dict) else {}
            rows.append("<tr><td><code>%s</code></td><td>%s</td><td>%s</td></tr>" % (
                e(h), e(sentence(d.get("means", ""))), "if you like" if d.get("optional") else "needed"))
        return '<table class="holes"><thead><tr><th>Hole</th><th>What it is</th><th></th></tr></thead><tbody>%s</tbody></table>' % "".join(rows)

    nav, body = [], []
    for code, ch in chs:
        k = load("kits/%s/kit.json" % code)
        nav.append('<a href="#%s"><code>%s</code> %s<small>%s · %s</small></a>' % (
            e(code), e(code), e(ch.get("title", "")), e(str(ch.get("grade", ""))), e(", ".join(x for x in [ch.get("thread"), ch.get("strand")] if x))))
        cards = []
        for name, info in ch["widgets"].items():
            w = load("kits/%s/%s/widget.json" % (code, name))
            presets = []
            for p in info["presets"]:
                path = "kits/%s/%s/presets/%s.json" % (code, name, p)
                presets.append('<figure class="kp">%s<figcaption><b>%s</b> %s</figcaption></figure>' % (
                    kpic("k-%s-%s-%s" % (code, name, p), "%s, %s" % (name, p)), e(p), play(path)))
            cards.append(
                '<article class="kit" id="%s"><div class="tagrow"><span class="nametag" data-id="%s">%s</span>'
                '<code class="cid">%s</code><span class="tier t-%s">%s · version %s</span>%s</div>'
                '<p>%s</p>%s<div class="kps">%s</div>'
                '<details><summary>What you provide</summary>%s</details></article>'
                % (e(code + "-" + name), e(code + "/" + name), e(nice(name)), e(info["id"]), e(info["status"]),
                   e("Ready" if info["status"] == "core" else "In the lab"), e(info["version"]),
                   '<span class="own">draws its own picture</span>' if info.get("picture") else "",
                   e(w.get("purpose", "")),
                   ('<p class="meta">From %s</p>' % e(info["from"])) if info.get("from") else "",
                   "".join(presets), holes_html(w)))
        boards = []
        for b, bi in (ch.get("boards") or {}).items():
            path = "kits/%s/presets/%s.json" % (code, b)
            boards.append('<figure class="kp">%s<figcaption><b>%s</b> on <code>%s</code> %s</figcaption></figure>' % (
                kpic("k-%s-%s" % (code, b), b), e(nice(b)), e(bi["widget"]), play(path)))
        body.append(
            '<section class="chapter" id="%s"><span class="eyebrow">%s · %s · %s</span><h2>%s</h2>'
            '<p class="lede">%s</p><h3>Kit widgets</h3>%s%s</section>'
            % (e(code), e(str(ch.get("curriculum", "")).upper()), e(str(ch.get("grade", ""))), e(code), e(ch.get("title", "")),
               e(k.get("about", "")), "".join(cards),
               ('<h3>Boards on shared widgets</h3><div class="kps">%s</div>' % "".join(boards)) if boards else ""))

    extra = """
.chapter{padding:28px 0 36px;border-bottom:1px solid var(--line)}
.eyebrow{display:block;color:var(--v-base);font-weight:800;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:8px}
.lede{max-width:820px}
.kit{background:var(--surface);border-radius:20px;box-shadow:var(--shadow);padding:22px 24px;margin:18px 0}
.kit .tagrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.nametag{font-weight:800;color:var(--ink);font-size:20px}
.cid{font-size:13px}
.tier{font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;background:var(--v-tint);color:var(--v-edge)}
.tier.t-lab{background:var(--gold-tint);color:var(--ink)}
.own{font-size:12px;font-weight:700;color:var(--muted)}
.meta{color:var(--muted);font-size:14px}
.kps{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;margin:12px 0}
.kp{margin:0}
.kp img{width:100%;border-radius:12px;border:1px solid var(--line);display:block}
.kp figcaption{display:flex;gap:10px;align-items:center;margin-top:6px;font-size:15px}
.play{margin-left:auto;font-weight:800;text-decoration:none;background:var(--v-base);color:var(--surface);padding:4px 14px;border-radius:999px}
table.holes{border-collapse:collapse;width:100%;font-size:15px;margin-top:8px}
table.holes td,table.holes th{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
nav.side a small{display:block;color:var(--muted);font-size:12px}
.nopic{padding:40px;text-align:center;color:var(--muted);border:1px dashed var(--line2);border-radius:12px}
"""
    n_w = sum(len(ch["widgets"]) for _, ch in chs)
    return ("""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Content Canvas - chapter kits</title>
<style>%s%s</style>
</head>
<body>
<div class="layout">
<nav class="side" aria-label="Chapters">
  <div class="brand"><span>Content Canvas</span>Chapter kits</div>
  <button class="tool" id="theme" type="button">Dark theme</button>
  <a href="index.html">&larr; Guide for creators</a>
  <div class="grp">Chapters</div>
  %s
</nav>
<main>
<section class="chapter" id="about"><span class="eyebrow">Chapter kits</span><h2>Widgets named for a chapter</h2>
<p class="lede">%d chapter%s, %d kit widget%s. A chapter kit is a set of ready-made boards for one chapter. Name one by its id in a board spec,
<code>"widget": "kit:CHAPTER/name"</code>, and fill its holes; or start from a preset. Kits are never picked automatically.
Each shipped applet records the kit versions it used. Made from <code>kits/registry.json</code> by <code>node bin/ccr.mjs guide</code>.</p></section>
%s
</main>
</div>
<script>
const b = document.getElementById('theme');
const set = (t) => { document.documentElement.dataset.theme = t; b.textContent = t === 'dark' ? 'Light theme' : 'Dark theme';
  document.querySelectorAll('img[data-pic]').forEach((i) => { i.src = 'img/' + i.dataset.pic + '-' + t + '.png'; });
  document.querySelectorAll('a.play').forEach((a) => { a.href = a.href.replace(/&theme=dark$/, '') + (t === 'dark' ? '&theme=dark' : ''); }); };
b.onclick = () => set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
if (matchMedia('(prefers-color-scheme: dark)').matches) set('dark');
</script>
</body>
</html>
""" % (style, extra, "\n  ".join(nav), len(chs), "" if len(chs) == 1 else "s", n_w, "" if n_w == 1 else "s", "\n".join(body)))


PAGE_TEMPLATE = open(os.path.join(ROOT, "guide", "template.html")).read()
KITS = kits_page()
with open(os.path.join(ROOT, "guide", "kits.html"), "w") as f:
    f.write(KITS)
print("guide/kits.html written:", len(KITS), "bytes")
