import json, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
b = json.load(open('work/bytes.json'))
rows = [l.rstrip('\n').split('\t') for l in open('work/log.tsv')]


def cmds(t, notes):
    out = []
    for k, (ret, rd) in b.items():
        if k.startswith(t + '-'):
            l = k.split('-', 1)[1]
            e = {'step': l, 'cmd': [r[4] for r in rows if r[0] == t and r[1] == l][0], 'bytesReturned': ret, 'bytesRead': rd}
            if l in notes:
                e['result'] = notes[l]
            out.append(e)
    return out


def tot(t):
    ks = [k for k in b if k.startswith(t + '-')]
    return sum(b[k][0] for k in ks), sum(b[k][1] for k in ks)


T = ['U1', 'U2', 'U3', 'U4']
log = {
    "date": "2026-12-17",
    "note": "Seat trial 2, after the tooling fixes. Same rules as trial 1: only node bin/ccr.mjs (pointer, find, route, schema, check, expand, bundle) and mcp/server.mjs (tools/list, resources/list, prompts/list, resources/read canvas://card/<type>) through a one-call stdio client (work/mcp.mjs). No source, spec or study read. bytesReturned = wc -c of each command's full output (work/<task>-<step>.out); bytesRead = what entered the seat's context (some answers were filtered to ok/errors/warnings or to one key; the bundle stdout of U2 to U4 was not read). Renders are the builder tool check/render.mjs (not counted as reading).",
    "orientation": {"commands": ["ccr pointer", "ccr (usage)", "mcp tools/list", "mcp resources/list", "mcp prompts/list"], "bytesReturned": tot('O')[0], "bytesRead": tot('O')[1]},
    "tasks": {
        "U1": {
            "need": "Grade 5: A hundred grid shows 0.45 shaded; learner types the fraction in hundredths.",
            "route": "widget question-and-answer + fraction.grid, entry fraction 45/100",
            "commands": cmds('U1', {
                'r1': 'refused: unknown need field(s): need (still no free-text field; fields listed without meanings)',
                'r2': 'skeleton + hole meanings',
                'c1': '1 error: $.holes.label is not on the menu of fraction.grid; the fix lists the menu (exact)',
                'c2': 'ok',
                'b1': 'stdout is still the full byte table (3.3 KB)'}),
            "bytesReturned": tot('U1')[0], "bytesRead": tot('U1')[1], "iterations": 2,
            "errors": [{"error": "check:param-bounds $.holes.label '\"label\" is not on the menu of fraction.grid', fix 'Use: numerator, denominator, ...'", "fixExact": True}],
            "renderErrors": 0, "bundleBytes": 185678,
            "teaches": "yes: 45 of 100 squares shaded (4 columns and 5), 0.45 = [45/100] keyed and judged. But the grid draws about 96 px square in the ask layout, small for counting 100 squares, and check:focus-fills did not warn.",
            "confusions": ["route has no free-text need field and no meanings for asks/form/whole/given/moment",
                           "the grid has no label param (the entry hole 'label' fits only some models); readout was the only place for 0.45"]},
        "U2": {
            "need": "Grade 6: Subtract 5/8 - 2/8 on a number line in eighths with hops; learner picks the answer from options.",
            "route": "widget question-and-answer + number-line (parts, then wide), acts set the hops, options",
            "commands": cmds('U2', {
                'c1': '2 errors: working/worked must be a list (exact)',
                'c2': '2 errors: count 1 is below 2 (exact, but only after the first fix: a hidden iteration)',
                'c3': '2 errors: use the minus sign U+2212; the fix gives the exact rewritten string (exact)',
                'c4': 'ok',
                'probe': 'probe: a hyphen-minus in holes.worked passes check (the notation check skips worked)',
                'c5': 'ok (hops via set instead of the hop move)',
                'c6': 'ok (variant wide, no point label)'}),
            "bytesReturned": tot('U2')[0], "bytesRead": tot('U2')[1], "iterations": 6,
            "errors": [{"error": "check:hole working must be a list", "fixExact": True},
                       {"error": "check:hole working: count 1 is below 2", "fixExact": True, "why": "reported only after the list fix"},
                       {"error": "check:notation minus U+2212 in working[1] and lines.ask", "fixExact": True, "why": "the same hyphen in worked[1] is not reported"}],
            "renderErrors": 0, "renderRounds": 3, "bundleBytes": 204274,
            "teaches": "yes after two look rounds: two -1/8 hops back from 5/8 on a wide eighths line, options 7/8, 3/8, 2/8. Round 1 (hop move with args {from: 5/8, to: 3/8}) passed check and render with 0 errors but drew ONE hop labelled -1/4 and moved the point onto 3/8 before the ask (wrong unit, answer given away). Round 2 (parts variant, point label on) drew '-1/8 -1/8' over '5/8' as one smudge, and the line was about 240 px wide. 0 render errors in every round.",
            "confusions": ["hop move args are undocumented; a guess passed every check and drew a misleading picture",
                           "route gave parts (440 x 300), which draws small in the 760-wide model slot; wide was the right variant",
                           "working and worked need at least 2 lines; the hole text does not say so",
                           "no check sees text colliding inside a model (point label x hop label)"]},
        "U3": {
            "need": "Grade 4: Fifteen counters dealt into 5 equal groups; learner counts one group.",
            "route": "raw route gave counting.groups + verb count; check refused its answer; then widget question-and-answer + counting.groups (entry, then options)",
            "commands": cmds('U3', {
                'r1': 'refused: object needs a widget; name a model, visual or idea',
                'r2': 'refused: no component serves model counting + idea equal groups',
                'f1': 'multi-word find works: counting',
                'r3': 'NEW: a learner step skeleton with the answer shape, numbers bound (groups 5, perGroup 3); but the answer is {count: 3}',
                'c1': 'check:answer-shape refuses the answer route itself proposed: count is every thing; the fix example is {count: 7}, not the value (15)',
                'r4': 'widget route: values {} (numbers are not bound on the widget path)',
                'c2': 'ok (entry)',
                'c3r': '2 errors: working[0] is 27 characters, at most 24 (exact, names the hole)',
                'c4r': 'ok: true, but render: {skipped: check/render.mjs exports no render()}'}),
            "bytesReturned": tot('U3')[0], "bytesRead": tot('U3')[1], "iterations": 4,
            "errors": [{"error": "check:answer-shape count on counting.groups", "fixExact": False, "why": "route proposed {count: 3}; the fix gives a generic {count: 7}, not the number (15), and does not say count cannot mean one group"},
                       {"error": "check:param-bounds holes.working[0] 27 characters, at most 24", "fixExact": True}],
            "renderErrors": 7, "bundleBytes": 203901,
            "teaches": "no: counting.groups draws 5 groups of 3 in one row, about 1150 to 1530 units wide, in a 760-wide model slot. At 988 only 4 groups show and the 5th is cut at the board edge (check:inside-slot at every frame). Static check and check --render both say ok. The learner cannot see the 5 equal groups.",
            "confusions": ["route's learner skeleton and check disagree on what count means",
                           "no way to ask 'count one group' with the count verb; fell back to a pad, then options",
                           "check --render is silently skipped yet returns ok: true",
                           "inside-slot is still render-only (trial-1 lesser fix not done); counting.groups does not scale its things to the slot"]},
        "U4": {
            "need": "Grade 7: A sequence 3, 7, 11, 15, ...; learner fills the next term.",
            "route": "widget sequence-strip, then expanded to a raw board with moment try and choices",
            "commands": cmds('U4', {
                'r1': 'skeleton + hole meanings',
                'c1': 'check:moment-acts: a model board asks nothing; fix: set moment to try',
                'c2': '"moment" is not a field of a widget instance (the fix cannot be applied)',
                'c3': 'profile practice: the same moment-acts error',
                'e1': 'expand to the raw board',
                'c4': 'ok on the raw board with moment try and choices'}),
            "bytesReturned": tot('U4')[0], "bytesRead": tot('U4')[1], "iterations": 4,
            "errors": [{"error": "check:moment-acts $.holes.asks[0].by", "fixExact": False, "why": "the widget expands to moment model and an instance cannot set moment, so the sequence-strip asks hole can never pass"}],
            "renderErrors": 0, "bundleBytes": 167018,
            "teaches": "yes: 3, 7, 11, 15 with +4 arcs; the learner picks 19 from 4, 18, 19, 23 and the arc and box fill. 15 stays gold at the end (the expanded result step has no release).",
            "confusions": ["the sequence-strip asks hole is offered but unusable",
                           "how the learner enters the blank was unclear; choices made it a pick"]}
    }
}
log["totals"] = {
    "bytesReturned": tot('O')[0] + sum(tot(t)[0] for t in T),
    "bytesRead": tot('O')[1] + sum(tot(t)[1] for t in T),
    "checkIterations": sum(log['tasks'][t]['iterations'] for t in T),
    "renderErrors": sum(log['tasks'][t]['renderErrors'] for t in T),
    "perTaskReadAvg": round(sum(tot(t)[1] for t in T) / 4),
}
json.dump(log, open('log.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps(log['totals']))
