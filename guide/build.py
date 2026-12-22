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
            out.append('<text class="ls" x="%d" y="%d">%s</text>' % (x + 50, y + 34, e(b["slot"])))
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
             "vis": "Visual slots v1 to v4 (the model, the focus), their explanations e1 to e4, a control under each (c1 to c4), and the relation between two compared visuals.",
             "footer": "What supports the explanation now: a cue, a printed question as a phrase, choices, a pad, recall cards, Check."}
    z_rows = "".join('<tr><td><b>%s</b><br><small>%s</small></td><td>%s</td><td>%s</td><td>%s</td></tr>' % (
        e(k), e(v["info"]), e(v["means"]), e(holds.get(k, "")), e(share.get(k, ""))) for k, v in zones.items())
    sk = LAY["skeletons"]
    fig = lambda L, cap: '<figure class="lay">%s<figcaption><b>%s</b><span>Reading order: %s.</span></figcaption></figure>' % (layout_svg(L, cap), e(cap), e(reading(L)))
    skel = "".join(fig(L, L["caption"]) for L in sk if L["flow"] == "one" and L["frame"] == "stack" and not L["frameSettings"])
    beside = "".join(fig(L, L["caption"]) for L in sk if L["frame"] == "beside" or L["frameSettings"].get("header") or L["frameSettings"].get("mirror"))
    flows = "".join(fig(L, L["caption"]) for L in sk if L["flow"] != "one")
    pres = "".join(
        '<figure class="lay">%s<figcaption><b>%s</b> <code>preset: "%s"</code><span>%s</span><span>%s, %s. Reading order: %s.%s</span></figcaption></figure>' % (
            layout_svg(L, L["id"]), e(L["id"]), e(L["id"]), e(L["intent"]), e(L["frame"]), e(L["flow"]), e(reading(L)),
            (" Covers %d older layout ids." % L["aliases"]) if L.get("aliases") else "") for L in LAY["presets"])
    kinds = LJ["kinds"]
    fill_rows = "".join('<tr><td><b>%s</b></td><td>%s to %s%%</td><td>%s</td></tr>' % (
        e(k), round(v["fill"][0] * 100), round(v["fill"][1] * 100),
        e(", ".join("%s %d%%" % (m, round(f * 100)) for m, f in (v.get("flat") or {}).items()) or "-")) for k, v in kinds.items())
    legend = '<div class="lleg"><span class="lk lk-h"></span>Header context<span class="lk lk-v"></span>Visualisation and explanation<span class="lk lk-f"></span>Footer and controls<span class="lnum">1</span>Reading order</div>'
    return """
  <span class="eyebrow">Layout &amp; fit</span>
  <h2>A fixed board. A measured fit.</h2>
  <p class="lede">Every board is drawn in one coordinate space, %d x %s board units, and scaled whole to its frame. You never place a box: you name a frame, a flow and a slot for each component, and <code>runtime/layout.js</code> solves every box. Every diagram below is that solver's own answer.</p>
  <h3>Three zones: header context, visualisation and explanation, footer</h3>
  <p>A board is built top to bottom in three zones, read in this order. The zones are roles, not panels: they are drawn by position and spacing, with no frames between them. A zone exists only when something belongs in it, and a dropped zone gives its room to the visualisation.</p>
  <table class="dt"><tr><th>Zone</th><th>Job</th><th>Holds</th><th>Share of the height</th></tr>%s</table>
  %s
  <h3>Two skeletons</h3>
  <p>The frame is the board's skeleton. <b>stack</b> puts the header on top, the visualisation in the middle band and the footer at the bottom. <b>beside</b> gives the model a full-height column (<code>split: "major"</code> 60%%, or <code>"half"</code>), its explanation the other. <code>mirror: true</code> swaps the sides; <code>header: "column"</code> turns the header into a persistent anchor column on the left.</p>
  <div class="lays">%s%s</div>
  <h3>Flows: how the visualisation holds its items</h3>
  <p><b>one</b> model with its explanation (under, or beside with <code>flowSettings.explain: "beside"</code>); <b>across</b> 2 to 4 items in a row at one unit size, a relation between two, a control under each; <b>down</b> 2 to 4 cases read from one start line, each explanation beside its visual.</p>
  <div class="lays">%s</div>
  <h3>Slots, from board to part</h3>
  <ol class="hier">
    <li><b>Board</b><span>One screen of a lesson, drawn at 988 x 555 and 776 x 437, checked on a phone at 667 x 375. One idea, one claim.</span></li>
    <li><b>Frame</b><span>The skeleton: stack or beside.</span></li>
    <li><b>Zone</b><span>Header, visualisation, footer: one job each.</span></li>
    <li><b>Flow</b><span>one, across or down: how the visualisation holds its items.</span></li>
    <li><b>Slot</b><span><code>header</code>, <code>v1</code>-<code>v4</code> (visuals), <code>e1</code>-<code>e4</code> (their explanations), <code>c1</code>-<code>c4</code> (controls), <code>relation</code>, <code>footer</code>. Each vK, eK, cK and relation holds one component; header and footer hold several.</span></li>
    <li><b>Component</b><span>The piece itself. Mark the one the board is about <code>focus: true</code>.</span></li>
    <li><b>Part</b><span>A named piece inside a component. Steps, states and moves point at parts.</span></li>
  </ol>
  <h3>Zones over the narration</h3>
  <p>The zones arrive in reading order as Max speaks, on one board with no cuts: the header first, so the learner knows what the visual is about; then the visualisation, built step by step; the footer only when its cue is spoken. A later state arrives by a move, never by a new board. An anchor (<code>anchor: true</code>) keeps its place, size and colour until its beat ends, and nothing glides after a step comes to rest.</p>
  <h3>Layout catalogue</h3>
  <p>A preset names a whole layout in one word: frame, flow, settings and which slot each role takes. Write <code>"preset": "pair"</code> and the slots follow. Each preset also maps the older layout ids (S01, D03, M04 and the rest), so an older board loads unchanged.</p>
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
    "emphasis": ("Functional", "Enabled, and the one to use now", "Brighter: the face steps up one stop, its border takes the colour stop", '<code>state: "emphasis"</code>'),
    "muted": ("Functional", "Enabled, not the one now", "Grey face and edge, dark label, still readable and pressable", '<code>state: "muted"</code>'),
    "selected": ("Functional", "You chose this", "The selection blue border; the edge is spent", "the learner, or <code>state</code>"),
    "disabled": ("Functional", "Not available now", "Pale neutral face, faint label; no hover or press", '<code>state: "disabled"</code>'),
    "attention": ("Learning", "Look here, do this next", "The element as it rests, a gold ring a uniform gap out, pulsing twice; one per step", '<code>state: "attention"</code>, a hint'),
    "complete": ("Learning", "Done, seen, counted", "Its light tint, a border and a tick in its own colour stop; inert", '<code>state: "complete"</code>'),
    "correct": ("Learning", "Right", "Light green tint, green border, a tick; no edge", "the verdict (judge)"),
    "wrong": ("Learning", "Not yet", "Light red tint, red border, a cross; kept until solved", "the verdict (judge)"),
    "revealed": ("Learning", "This was the answer", "Correct with a dashed edge, on the answer the learner did not pick", "show-it, at the end of the ladder"),
    "highlight": ("Learning", "This one is the idea, now", "The gold tint as its own fill (a face keeps its border and edge); bare words get the tint behind them. Released when Max moves on", '<code>move: "highlight"</code> (a move, not a state)'),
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
        els.append('<div class="elrow"><div class="elhead"><h4>%s</h4><p>%s</p><small>Drawn with <code>%s</code>. It is %s.%s</small></div>'
                   '<div class="fold"><span class="foldname">Functional</span><div class="strip">%s</div></div>'
                   '<div class="fold"><span class="foldname">Learning</span><div class="strip">%s</div></div></div>' % (
                       e(EL_NAME.get(el, el)), e(m["about"]), e(m["comp"]), e(judged),
                       (" Conditions: %s." % e("; ".join(conds))) if conds else "", "".join(func), "".join(learn)))
    return """
  <span class="eyebrow">States</span>
  <h2>Eleven names. No improvised treatments.</h2>
  <p class="lede">Components never paint their own states. A step sets a state on a part, and the runtime paints it the same way on every element, in both themes. An element takes only the states chapter 06 lists for it; any other is refused by the check before a board is drawn.</p>
  <h3>The states playbook: two folds</h3>
  <p>Functional states say what the learner can do with an element. Learning states pair an element with a mark to carry a teaching moment: a ring, a tick or cross on its corner, a border in a judged hue, a gold tint. A functional state never carries a learning meaning, and a learning state never changes what the learner can do, except that a judged answer is settled. Interaction conditions (hover, pressed, dragged) are drawn by the runtime as the learner acts, only on the component a learner step is asking for.</p>
  <table class="dt"><tr><th>Fold</th><th>State</th><th>Says</th><th>Drawn as</th><th>Set by</th></tr>%s</table>
  <h3>States by element</h3>
  <p>Every picture below is the runtime drawing one component with one state set on it (<code>board.setState</code>), cropped. The attention ring is held still here; on a board it pulses twice.</p>
  <div class="els">%s</div>
""" % (rows, "".join(els))


BLOCK_SETS = [
    ("b-surfaces", "Surfaces", "A tint layered under visual elements: the foundation layer for highlight, structure and grouping. Read-only on its own; a surface that can be tapped (<code>kind: \"tappable\"</code>) gains a border and an edge. A group (<code>kind: \"group\"</code>) takes a lighter tint, close to the background, so it reads as a grouping and not an object. A group that <b>holds</b> components (<code>holds: [ids]</code>) is drawn behind them and takes no room of its own. The focus frame is a surface too: violet behind the work, gold among groups, a ring when it asks for an action now."),
    ("b-pills", "Text pills and tap pills", "A text pill names a word, term or value on a tint: read-only. A tap pill adds a border and an edge: tap it to choose, move or open it. An expression's terms become tap pills with <code>tappable: true</code>. Tap pill states keep one language everywhere: selected is a blue border with the edge spent; correct and wrong tint it green or red with a tick or cross, and the edge goes."),
    ("b-options", "Multiple choice", "An answer option is a tap pill with a white face: the same border, the same deep bottom edge and the same states, so it reads as pressable without competing with the question. Selecting gives it the blue selection border and spends its edge; feedback tints it green with a tick or red with a cross; a wrong choice stays marked until the question is solved, and the answer is revealed with a dashed edge when the learner runs out of tries. Max asks the question: the stem is not printed on the board."),
    ("b-cards", "Cards and callouts", "A card is a self-contained surface on one subject that the learner acts on as a whole: a tint with a clear border and a deeper edge. Selected takes the selection blue; emphasis brightens it; disabled turns neutral and fades its contents. Callouts put a fact, a pointer or someone's claim on the board; a card-turn hides an answer behind a flip."),
    ("b-buttons", "Buttons", "The most visually focused block, for learning actions: check, fold, flip, reveal, replay, retry, a maths operation. A solid face and always a darker bottom edge; a square for a single symbol. Primary is the solid colour; secondary its light tint. Violet by default; another hue only where the board anchors it (<code>hue</code>), as when a + belongs to a coloured quantity. Muted and disabled are the same grey in every hue. A button is judged in its outcome slot, never painted green or red."),
    ("b-textforms", "Text forms", "A piece of text can rise through these forms as the teaching needs it, without changing its words. Each step adds one building block: weight in the hue (<code>{{anchor}}</code>), the gold highlight (<code>[[highlight]]</code>), a tint (text pill), a border and edge (tap pill), a definition. The attention ring can sit around any of them."),
    ("b-blanks", "Blanks and fields", "An expression with its answer as a blank sets the context, written large at the figure step. A blank waits in a line with a lead, takes a whole number, a fraction or a mixed number, and is judged on itself. Two blanks in one line fill in order from one pad: the first not yet right takes emphasis."),
    ("b-pads", "Pads", "The keys that fill a blank, a field or their own box. Modes for whole numbers, decimals, fractions and mixed numbers. A pad takes keys only while its question is open: before and after, its keys rest disabled."),
    ("b-sliders", "Sliders, counters and switches", "Controls that set a value. A slider drags along a track, with markers, labels or a counter readout; a counter steps up and down, and at a limit only that key rests; a switch turns one thing on or off. Each is judged in its outcome slot."),
    ("b-lists", "Lists and tables", "Words in rows: bullets, steps, a checklist with done items ticked, a grid with a missing value, key and value pairs."),
]
BLOCK_TABLE = [
    ("Surface", "surface.block", "Structure, grouping, a highlight behind elements", "A tint: read-only. Border and edge: the whole surface can be tapped"),
    ("Group", "surface.block kind group", "Holding a set of controls or content as one block", "A lighter tint, close to the background; holds: [ids] draws it behind them"),
    ("Text pill", "pill.text", "A word, term or value named on the board", "A tint behind the text: read-only"),
    ("Tap pill", "pill.tap", "Choices, draggable options, expanding terms, scaffolds", "Tint, border and edge: tap it"),
    ("Answer option", "option.set", "One choice in a multiple-choice set", "A tap pill with a white face: border and edge"),
    ("Card", "surface.block kind card", "A self-contained subject acted on as a whole", "Tint, clear border, deeper edge"),
    ("Button", "button.action", "Learning actions; a maths operation", "A solid face and a deeper edge: do this now"),
    ("Field", "blank.slot, input.box", "A box the learner fills", "A white box with a dashed edge while it waits"),
    ("Pad", "pad.keys", "The keys that fill a box", "Raised keys; a put key and a remove key"),
    ("Slider, counter, switch", "slider, counter.step, toggle.switch", "Setting a value", "A track and a thumb; two keys and a value; a switch"),
    ("Text", "text.line, maths-text, list, table", "Words and notation on the board", "Its role on the type ladder; never a panel"),
]


def icons_html():
    ic = load("base/icons.json")
    g, sw = ic.get("grid", 20), ic.get("stroke", 2.6)
    cards = "".join(
        '<figure class="ico"><svg viewBox="0 0 %d %d" aria-hidden="true"><path d="%s" fill="none" stroke="currentColor" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        '<figcaption><b>%s</b><code>data-icon="%s"</code><span>%s</span></figcaption></figure>' % (g, g, e(v["d"]), sw, e(k), e(k), e(v.get("use", ""))) for k, v in ic["icons"].items())
    return """<h3 id="b-icons">Icons</h3>
  <p>Every icon ccr draws lives in one file, <code>base/icons.json</code>: a single round-capped stroke of one thickness (%s on a %d grid), drawn in the colour of the text around it. Components never draw their own. The tick on the pad's put-in key is the same tick as the verdict badge, the outcome slot, a checklist and a completed line: there is only one tick. In a component, name it: <code>&lt;span class="ccr-icon" data-icon="tick"&gt;</code>.</p>
  <div class="icos">%s</div>""" % (sw, g, cards)


def blocks_page():
    by = {}
    for d in DEM["demos"]:
        by.setdefault(d["set"], []).append(d)
    secs = []
    for sid, name, about in BLOCK_SETS:
        figs = []
        for d in by.get(sid, []):
            spec = {k: v for k, v in (d["spec"] if isinstance(d["spec"], dict) else {"components": d["spec"]}).items() if k not in ("id", "slot")}
            extra = []
            if d.get("states"):
                extra.append("states: " + ", ".join("%s%s %s" % (r.get("part", "whole"), ("[%s]" % r["index"]) if "index" in r else "", st) for r, st in d["states"]))
            if d.get("moves"):
                extra.append("move: " + ", ".join(m.get("move", "") for m in d["moves"]))
            wide = ""
            try:
                with open(os.path.join(ROOT, "guide/img/d-%s-light.png" % d["id"]), "rb") as fh:
                    hd = fh.read(24)
                pw, ph = int.from_bytes(hd[16:20], "big"), int.from_bytes(hd[20:24], "big")
                wide = " w3" if pw / ph > 4.2 else (" w2" if pw / ph > 2.4 else "")
            except OSError:
                pass
            figs.append('<figure class="dm%s">%s<figcaption><b>%s</b><details><summary>spec</summary><pre class="snip">%s%s</pre></details></figcaption></figure>' % (
                wide, dimg(d), e(d["caption"]), e(json.dumps(spec, ensure_ascii=False)), ("\n" + e("; ".join(extra))) if extra else ""))
        secs.append('<h3 id="%s">%s</h3><p>%s</p><div class="dms">%s</div>' % (e(sid), e(name), about, "".join(figs)))
    table = "".join("<tr><td><b>%s</b></td><td><code>%s</code></td><td>%s</td><td>%s</td></tr>" % tuple(map(e, r)) for r in BLOCK_TABLE)
    toc = "".join('<a href="#%s">%s</a>' % (e(sid), e(n)) for sid, n, _ in BLOCK_SETS)
    return """
  <span class="eyebrow">Components</span>
  <h2>The vocabulary, already built.</h2>
  <p class="lede">The everyday pieces every board is made from. Each demonstration below is the runtime drawing a one-line spec: open <b>spec</b> under any picture to copy it. They are a workbench, not one teaching board; the one-focus and density rules apply within a board.</p>
  <h3>Building blocks: surfaces, pills, options, cards, buttons</h3>
  <p>Each block is a tint, a border, an edge and a ring, used for one job each. Every block is violet by default; another hue only where the board anchors one (<code>hue</code>), and gold only to highlight one element now.</p>
  <table class="dt"><tr><th>Block</th><th>In a spec</th><th>Use it for</th><th>Reads as</th></tr>%s</table>
  <div class="grid3" style="margin-top:18px">
    <div class="box"><h4>1 · Name the block</h4><p>A component is <code>type</code> and <code>variant</code>, in a <code>slot</code>: <code>{"type": "option", "variant": "set", "slot": "footer"}</code>. The look comes with it.</p></div>
    <div class="box"><h4>2 · Fill its values</h4><p>Only the values on its menu, each with bounds the check enforces: the options, the label, the mode. No CSS, colours or sizes.</p></div>
    <div class="box"><h4>3 · Let steps drive it</h4><p>A learner step names the verb and the part (<code>choose</code> on <code>choice</code>); states and verdicts are painted by the runtime. Run <code>ccr check --render</code> to see it drawn.</p></div>
  </div>
  <div class="strandtoc" style="margin-top:22px">%s</div>
  %s
  %s
  <h3>All building blocks</h3>
  <p>Every building block in the library, with its kinds, what the learner can do with it and a spec to paste.</p>
""" % (table, toc + '<a href="#b-icons">Icons</a>', "".join(secs), icons_html())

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
