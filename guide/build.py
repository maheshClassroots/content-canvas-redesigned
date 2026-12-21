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
TIER_NAME = {"basic": "Basic", "domain": "Maths model", "open": "Open slot"}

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

    return "".join(li(m) for m in prim), "".join(li(m) for m in sysm)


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


def component_cards():
    out = []
    for c in sorted(cards, key=lambda c: (TIER_ORDER.get(c["tier"], 9), c["type"])):
        t = c["type"]
        variants = ", ".join(c.get("variants", {}).keys())
        vs = set()
        for v in c.get("variants", {}).values():
            vs.update(v.get("verbs", []) or [])
        img = "img/c-%s-light.png" % t
        pic = ('<img loading="lazy" src="%s" alt="%s example">' % (img, e(t))) if os.path.exists(os.path.join(ROOT, "guide", img)) else ""
        notfor = c.get("notFor") or []
        nf = ('<p class="nf"><b>Not for</b> %s</p>' % e("; ".join(notfor))) if notfor else ""
        out.append(
            '<article class="comp" data-tier="%s" data-name="%s"><div class="pic">%s</div>'
            '<div class="body"><h4>%s <span class="tier t-%s">%s</span></h4><p>%s</p>%s'
            '<p class="meta"><b>Variants</b> %s%s</p></div></article>'
            % (e(c["tier"]), e(t + " " + c.get("purpose", "")).lower(), pic, e(t), e(c["tier"]),
               e(TIER_NAME.get(c["tier"], c["tier"])), e(c.get("purpose", "")), nf, e(variants),
               (" &middot; <b>Learner can</b> " + e(", ".join(sorted(vs)))) if vs else "")
        )
    return "\n".join(out)


def widget_cards():
    out = []
    for w in widgets:
        img = "img/w-%s-light.png" % w["_id"]
        pic = ('<img loading="lazy" src="%s" alt="%s">' % (img, e(w["_id"]))) if os.path.exists(os.path.join(ROOT, "guide", img)) else '<div class="nopic">kit sequence</div>'
        holes = ", ".join(list((w.get("holes") or {}).keys()))
        out.append(
            '<article class="comp wid"><div class="pic">%s</div><div class="body"><h4>%s</h4><p>%s</p>'
            '<p class="meta"><b>You fill</b> %s</p></div></article>'
            % (pic, e(w["_id"]), e(w.get("purpose", "")), e(holes))
        )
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


prim, sysm = move_rows()
n_basic = sum(1 for c in cards if c["tier"] == "basic")
n_domain = sum(1 for c in cards if c["tier"] == "domain")
v = tokens["hues"]["violet"]["light"]

PAGE = open(os.path.join(ROOT, "guide", "template.html")).read()
for k, val in {
    "HUES": hue_rows(), "TYPE": type_rows(), "BANDS": band_rows(), "STATES": state_rows(),
    "MOVES_PRIM": prim, "MOVES_SYS": sysm, "VERBS": verb_rows(), "HINTS": hint_rows(),
    "COMPONENTS": component_cards(), "WIDGETS": widget_cards(), "BOARDS": boards(),
    "N_COMP": str(len(cards)), "N_BASIC": str(n_basic), "N_DOMAIN": str(n_domain),
    "N_WIDGETS": str(len(widgets)), "N_MOVES": str(len(moves)), "N_VERBS": str(len(verbs)),
    "VERSION": e(tokens.get("version", "")),
}.items():
    PAGE = PAGE.replace("{{%s}}" % k, val)
with open(os.path.join(ROOT, "guide", "index.html"), "w") as f:
    f.write(PAGE)
print("guide/index.html written:", len(PAGE), "bytes")
