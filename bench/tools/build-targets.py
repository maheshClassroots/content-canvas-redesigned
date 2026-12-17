#!/usr/bin/env python3
"""Builds content-canvas-redesigned/bench/targets.json: the bench targets as neutral content data, the kit steps as the
status-quo kit page reports them (measures.json), and which status-quo screenshots exist. Hyphens only."""
import json, os

ROOT = '/Users/mahesh/Documents/mahesh/build Journey'
BENCH = ROOT + '/content-canvas-redesigned/bench'
SQ = BENCH + '/status-quo'
measures = json.load(open(SQ + '/measures.json')) if os.path.exists(SQ + '/measures.json') else {'targets': {}}

LADDER = {
    'wrong-1': 'reply: the after-wrong line is said, nothing moves (unless the step says moves)',
    'wrong-2': 'demonstrate: the tutor shows the answer (on options, the right option is revealed)',
    'right': 'the after-right line, then the closing moves',
}

def step(id, by, line, happens, **kw):
    s = {'id': id, 'by': by, 'line': line, 'happens': happens}
    s.update(kw)
    return s

T = []

# ---------------------------------------------------------------- base
T.append({
    'key': 'target-option-states', 'tier': 'base', 'statusQuoKey': 'target-option-states', 'opens': 'board-player',
    'teaches': 'One of three equal parts is one third; the board also shows every state an option target can take.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'three pictures in a row, one option under each (S04)',
    'claim': 'One of three equal parts is one third.',
    'components': [
        {'id': 'pic-a', 'slot': 'model 1', 'is': 'fraction bar', 'values': {'parts': 2, 'shaded': 1, 'countShown': False}},
        {'id': 'pic-b', 'slot': 'model 2', 'is': 'fraction bar', 'values': {'parts': 3, 'shaded': 1, 'countShown': False}},
        {'id': 'pic-c', 'slot': 'model 3', 'is': 'fraction bar', 'values': {'parts': 4, 'shaded': 1, 'countShown': False}},
        {'id': 'opt-a', 'slot': 'control 1', 'is': 'option (box surface)', 'values': {'label': 'Picture A', 'letter': 'A'}},
        {'id': 'opt-b', 'slot': 'control 2', 'is': 'option (box surface)', 'values': {'label': 'Picture B', 'letter': 'B'}},
        {'id': 'opt-c', 'slot': 'control 3', 'is': 'option (box surface)', 'values': {'label': 'Picture C', 'letter': 'C'}},
        {'id': 'result', 'slot': 'label', 'is': 'text', 'values': {'text': ''}},
    ],
    'steps': [
        step('selected', 'app', 'The first option is picked: selected.', 'opt-a takes the selected state'),
        step('correct', 'app', 'The second option is right: correct.', 'opt-b takes the correct state'),
        step('wrong', 'app', 'The third option is wrong: wrong.', 'opt-c takes the wrong state'),
        step('revealed', 'app', 'The right option is shown as the answer: revealed.', 'opt-b takes the revealed state'),
        step('muted', 'app', 'The first option steps back: muted.', 'opt-a takes the muted state'),
        step('disabled', 'app', 'The third option is out of play: disabled.', 'opt-c takes the disabled state'),
        step('reset', 'app', 'Every option goes back to its default state.', 'all three options return to default'),
        step('pick', 'learner', 'Which picture has one third of its bar shaded?', 'the learner picks an option',
             expect={'kind': 'choose', 'right': 'opt-b'},
             afterWrong={'kind': 'reply', 'line': 'Find the bar cut into three equal parts.'},
             demonstrate={'line': 'Watch: picture B is cut into three equal parts, and one is shaded.', 'does': 'opt-b revealed'},
             afterRight={'line': 'Picture B: one of three equal parts, one third.', 'does': 'the label reads "one third"'}),
    ],
    'acceptance': [
        'Seven option states (selected, correct, wrong, revealed, muted, disabled, default after reset) each look different from the others in both themes.',
        'Each option sits under its own picture; the letters A, B, C are shown.',
        'Verdict colours: correct green, wrong red; revealed is distinct from correct.',
        'Each option meets the minimum hit size.',
        'After reset all three options look identical to the board at rest.',
        'Picking B ends with "one third" written in the label slot; picking A or C says the reply and nothing moves.',
    ],
})

T.append({
    'key': 'target-zone-states', 'tier': 'base', 'statusQuoKey': 'target-zone-states', 'opens': 'board-player',
    'teaches': 'The third piece from the left is the third quarter; the board also shows every state of a zone target and how a zone opens.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'one model, full stage (S01)',
    'claim': 'The third piece from the left is the third quarter.',
    'components': [
        {'id': 'bar', 'slot': 'model', 'is': 'fraction bar', 'values': {'parts': 4, 'shaded': 0, 'countShown': False}},
        {'id': 'zones', 'slot': 'model (laid over the bar)', 'is': 'zone targets', 'values': {
            'zones': [{'x': 20, 'y': 95, 'w': 100, 'h': 80}, {'x': 120, 'y': 95, 'w': 100, 'h': 80}, {'x': 220, 'y': 95, 'w': 100, 'h': 80}, {'x': 320, 'y': 95, 'w': 100, 'h': 80}],
            'labels': ['first quarter', 'second quarter', 'third quarter', 'fourth quarter']}},
        {'id': 'result', 'slot': 'label', 'is': 'text', 'values': {'text': ''}},
    ],
    'steps': [
        step('selected', 'app', 'The first zone is picked: selected.', 'zone 1 selected'),
        step('correct', 'app', 'The second zone is right: correct.', 'zone 2 judged correct'),
        step('wrong', 'app', 'The third zone is wrong: a cross on a red disc at its corner, one wiggle, then still.', 'zone 3 judged wrong'),
        step('revealed', 'app', 'The first zone is shown as the answer: revealed.', 'zone 1 revealed'),
        step('muted', 'app', 'The second zone steps back: muted.', 'zone 2 muted'),
        step('disabled', 'app', 'The third zone is out of play: disabled.', 'zone 3 disabled'),
        step('reset', 'app', 'Every zone goes back to its default state.', 'all verdicts cleared, all zones default'),
        step('open', 'app', 'A zone opens from the edge it is given: base, top, start, end.', 'zone 1 fills from the base, zone 2 from the top, zone 3 from the start, zone 4 from the end'),
        step('close', 'app', 'And closes again.', 'all four zone fills withdraw'),
        step('right', 'app', 'A right zone takes the right hue, with no tick.', 'zone 4 filled in the right hue, no tick'),
        step('unright', 'app', 'Back to its default.', 'zone 4 back to default'),
        step('tap', 'learner', 'Tap the third quarter from the left.', 'the learner taps a zone',
             expect={'kind': 'on-model tap', 'right': 'zone 3 (index 2)', 'hint': 'Count the pieces from the left: one, two, three.'},
             afterWrong={'kind': 'reply', 'line': 'Count the pieces from the left: one, two, three.'},
             afterRight={'line': 'third quarter', 'does': 'the label reads "third quarter"'}),
    ],
    'acceptance': [
        'Every zone is at least 28 units each way.',
        'Each state (selected, correct, wrong, revealed, muted, disabled, default) is visibly distinct.',
        'Wrong shows a cross on a red disc at the zone corner, wiggles once, then stays still.',
        'A zone opens from the named edge: base, top, start, end, each visibly growing from that edge.',
        'A right zone takes the right hue and shows no tick.',
        'A tap on the third quarter writes "third quarter" in the label; any other tap says the reply.',
    ],
})

# ---------------------------------------------------------------- basic
T.append({
    'key': 'three-quarters-keyed', 'tier': 'basic', 'statusQuoKey': 'three-quarters-keyed', 'opens': 'board-player',
    'teaches': 'Three of four equal parts shaded is three quarters, written as a fraction.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'model above, the answer under it (P03)',
    'claim': 'Three of four equal parts is three quarters.',
    'components': [
        {'id': 'model', 'slot': 'model', 'is': 'fraction bar', 'values': {'parts': 4, 'shaded': 3}},
        {'id': 'answer', 'slot': 'stem', 'is': 'fraction pad (top over bottom)', 'values': {'digitsPerBox': 2}},
    ],
    'steps': [
        step('look', 'app', 'The bar is cut into four equal parts. Three are shaded.', 'the bar is emphasised, then back to default'),
        step('write', 'learner', 'What fraction is shaded? Key the top number, then the bottom.', 'the learner keys the top and bottom on the pad',
             expect={'kind': 'fraction', 'right': {'top': 3, 'bottom': 4}, 'judged': 'as the boxes fill, no Check'},
             afterWrong={'kind': 'reply', 'line': 'Count the shaded parts for the top, all the parts for the bottom.'},
             afterRight={'line': 'Three of four equal parts: three quarters.'}),
    ],
    'acceptance': [
        'The pad stacks the top box over the bottom box with a fraction bar between.',
        'Tapping either box opens the keypad for it.',
        'The answer is judged as the boxes fill: 3 over 4 is right with no Check button.',
        'A wrong fill says the reply; nothing else moves.',
    ],
})

# ---------------------------------------------------------------- domain
T.append({
    'key': 'roti-in-quarters', 'tier': 'domain', 'statusQuoKey': 'roti-in-quarters', 'opens': 'board-player',
    'teaches': 'One of four equal parts of a round whole is one quarter.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'one model, full stage (S01)',
    'claim': 'One of four equal parts is one quarter.',
    'components': [
        {'id': 'roti', 'slot': 'model', 'is': 'fraction circle (food look: a roti drawn as the pizza material)', 'values': {'parts': 4, 'shaded': 0, 'startsWhole': True}},
        {'id': 'result', 'slot': 'label', 'is': 'text', 'values': {'text': ''}},
    ],
    'steps': [
        step('cut', 'app', 'Watch: we cut the roti into four equal parts.', 'a wheel cutter slices the whole into 4 equal parts'),
        step('take', 'learner', 'Shade one part.', 'the parts become tappable; the learner shades a part',
             expect={'kind': 'on-model shade', 'right': 'any one part shaded'},
             afterWrong={'kind': 'reply', 'line': 'Tap one of the four parts.'},
             afterRight={'line': 'One of four equal parts: one quarter.', 'does': 'the label reads "1 of 4 equal parts"'}),
    ],
    'acceptance': [
        'The whole is drawn uncut at rest and slices into 4 equal parts on the cut step.',
        'A tap shades exactly the part tapped.',
        'Wrong says the reply only.',
        'On right the label "1 of 4 equal parts" is written under the model.',
    ],
})

T.append({
    'key': 'cookies-one-dealt-group', 'tier': 'domain', 'statusQuoKey': 'cookies-one-dealt-group', 'opens': 'board-player',
    'teaches': 'Twelve things dealt into 3 equal groups: one whole group is one third of the collection.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'one model, full stage (S01)',
    'claim': 'One of 3 equal groups is one third of the cookies.',
    'components': [
        {'id': 'set', 'slot': 'model', 'is': 'collection of things in groups', 'values': {'thing': 'cookie', 'total': 12, 'groups': 3, 'perGroup': 4, 'arrange': 'columns', 'startsAs': 'scatter', 'shadeable': True, 'countsShown': False, 'sentenceShown': False}},
        {'id': 'result', 'slot': 'label', 'is': 'text', 'values': {'text': ''}},
    ],
    'steps': [
        step('deal', 'app', 'Deal the 12 cookies into 3 equal groups.', 'the scattered cookies are dealt one at a time into 3 columns'),
        step('count', 'app', 'Each group has 4 cookies.', 'a count badge on group 1 shows 4'),
        step('take', 'learner', 'Shade the cookies of one group.', 'the learner taps cookies to shade them',
             expect={'kind': 'on-model tap (set)', 'right': 'the shaded cookies lie within one dealt group', 'until': 'the shaded cookies are exactly one whole dealt group', 'hint': 'Tap the cookies of one group.'},
             afterWrong={'kind': 'moves', 'line': 'Keep to one group: the cookies dealt together.', 'does': 'the wrongly tapped cookie is unshaded'},
             demonstrate={'line': 'Watch: these four were dealt together: one group.', 'does': 'cookies 0, 3, 6, 9 shaded (one dealt group); label "4 of 12 = 1/3"'},
             afterRight={'line': 'One whole group: one third of the cookies.', 'does': 'the label reads "4 of 12 = 1/3"'}),
    ],
    'acceptance': [
        'Twelve cookies start scattered and end in 3 columns of 4 after the deal.',
        'The groups judged are the deal\'s own groups (which cookie went to which group), not screen columns.',
        'A tap outside the group being built is undone (wrong plays a move), with the reply line.',
        'The step is complete only when one whole group of 4 is shaded; the label then reads "4 of 12 = 1/3".',
    ],
})

T.append({
    'key': 'mo-12-hundred-grid', 'tier': 'domain', 'statusQuoKey': 'mo-12-hundred-grid', 'opens': 'board-player',
    'note': 'Found at reference/boards/visual-models/mo-12-hundred-grid.board.json; the key is the same.',
    'teaches': '0.37 is 3 tenths and 7 hundredths: 37 hundredths of one whole.',
    'boardKind': 'explore', 'band': 'upper', 'form': 'see (app only)', 'layout': 'one model, full stage (S01)',
    'claim': '0.37 is 37 hundredths, 37 out of 100.',
    'components': [
        {'id': 'grid', 'slot': 'model', 'is': 'hundred grid (one whole as a 10 by 10 square)', 'values': {'cells': 100, 'shaded': 0, 'ruled': 'none at rest', 'legend': False}},
        {'id': 'result', 'slot': 'label', 'is': 'text', 'values': {'text': ''}},
    ],
    'steps': [
        step('tenths', 'app', 'Rule the whole into tenths.', 'tenth lines are ruled across the whole'),
        step('three', 'app', 'Shade three tenths.', '30 cells shaded in hue A (orange)'),
        step('hundredths', 'app', 'Rule hundredths, and shade seven more.', 'hundredth lines ruled; 7 more cells shaded in hue B (pink); the label reads "0.37 = 37/100 = 37%"'),
    ],
    'acceptance': [
        'At rest the grid is one unruled whole.',
        'Tenths are ruled before any shade; hundredths are ruled only in the last step.',
        'Three tenths (30 cells) and seven hundredths (7 cells) are in two different hues.',
        'The end label reads "0.37 = 37/100 = 37%".',
    ],
})

# ---------------------------------------------------------------- widgets
T.append({
    'key': 'question-and-answer-number-line', 'tier': 'widget', 'widget': 'question-and-answer', 'statusQuoKey': 'question-and-answer-number-line', 'opens': 'board-player',
    'teaches': '6/7 - 4/7 = 2/7: four hops of one seventh back from 6/7 on a sevenths line.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'wide model, working stem, option row (P05)',
    'claim': 'Six sevenths take away four sevenths is two sevenths: four hops of one seventh back from 6/7.',
    'components': [
        {'id': 'line', 'slot': 'model', 'is': 'number line with a point', 'values': {'from': 0, 'to': 1, 'parts': 7, 'pointAt': '6/7', 'tickLabels': 'fractions under the line, 0 and 1 over it', 'frame': 'wide', 'hue': 'teal', 'pointLabel': False}},
        {'id': 'work', 'slot': 'stem', 'is': 'expression', 'values': {'items': ['6/7', '-', '4/7', '=', '?']}},
        {'id': 'opt-1', 'slot': 'option row', 'is': 'option (unlettered)', 'values': {'label': '10/7'}},
        {'id': 'opt-2', 'slot': 'option row', 'is': 'option (unlettered)', 'values': {'label': '2/7'}},
        {'id': 'opt-3', 'slot': 'option row', 'is': 'option (unlettered)', 'values': {'label': '2/0'}},
    ],
    'steps': [
        step('start', 'app', 'The point stands on six sevenths.', 'the 6/7 tick label is tinted teal'),
        step('back', 'app', 'Take away four sevenths: four hops of one seventh, back.', 'the point hops back 4 times by 1/7 to 2/7, each hop drawn'),
        step('pick', 'learner', 'Where did the point land? Pick the card that shows what is left.', 'the learner picks a card',
             expect={'kind': 'choose', 'right': 'opt-2 (2/7)'},
             afterWrong={'kind': 'reply', 'line': 'Read the fraction under the point.'},
             demonstrate={'line': 'The point landed on two sevenths.', 'does': 'opt-2 revealed'},
             afterRight={'line': 'Two sevenths are left.', 'does': '2/7 travels into the ? of the working; all three cards leave'}),
    ],
    'acceptance': [
        'Wide frame: the line spans the model slot; fractions are under the line, 0 and 1 over it.',
        'The four hops are visible as hops, ending on 2/7.',
        'Option cards are unlettered, with no badge and no panel behind them; no Check.',
        'The working always shows "?" until the right pick; on right 2/7 flies into it and the option cards leave.',
        'The board ends on the complete working 6/7 - 4/7 = 2/7.',
    ],
})

T.append({
    'key': 'story-scene', 'tier': 'widget', 'widget': 'story-scene', 'statusQuoKey': 'story-scene', 'opens': 'board-player',
    'teaches': 'A quarter of the sweets is 12, so the whole box holds 12 x 4 = 48.',
    'boardKind': 'word-problem', 'band': 'middle', 'form': 'steps', 'layout': 'story object left, callout and working right (W01)',
    'header': 'A box of sweets',
    'claim': 'A quarter of the sweets is 12, so the box holds 12 x 4 = 48 sweets.',
    'referents': {'part': 'orange'},
    'components': [
        {'id': 'box', 'slot': 'model', 'is': 'box of things in 4 holders (quarters)', 'values': {'thing': 'laddoo (sweet)', 'container': 'box', 'holders': 4, 'perHolder': 12, 'hue': 'part', 'thingsHiddenAtRest': True}, 'hiddenAtRest': True},
        {'id': 'clue', 'slot': 'callout', 'is': 'fact card', 'values': {'text': '1/4 of the sweets = 12 sweets'}, 'hiddenAtRest': True},
        {'id': 'part', 'slot': 'body', 'is': 'expression', 'values': {'items': ['1/4', 'x', 'Total', '=', '12']}, 'hiddenAtRest': True},
        {'id': 'whole', 'slot': 'body', 'is': 'expression', 'values': {'items': ['Total', '=', '12 x 4', '=', '?']}, 'hiddenAtRest': True},
        {'id': 'pad', 'slot': 'body (in place on the whole line)', 'is': 'numpad', 'values': {'digits': 2, 'answer': 48, 'check': False}, 'hiddenAtRest': True},
    ],
    'steps': [
        step('box', 'app', 'A box of sweets.', 'the box appears'),
        step('open', 'app', 'One quarter opens.', 'holder 1 opens; its 12 sweets fade in'),
        step('ask', 'app', 'How many sweets are in the whole box?', 'a note "Total sweets = ?" appears under the box'),
        step('clue', 'app', 'The clue: a quarter of the sweets is 12 sweets.', 'the fact card appears in the callout'),
        step('same', 'app', 'Every quarter holds the same.', 'holders 2, 3, 4 each get the note "12 sweets" in the part hue'),
        step('part', 'app', 'A quarter of the total is 12.', 'the line 1/4 x Total = 12 appears'),
        step('whole', 'app', 'Twelve, four times.', 'the line Total = 12 x 4 = ? and the numpad appear'),
        step('found', 'app', 'Forty-eight.', '48 fills the ? of the whole line; the numpad leaves'),
        step('label', 'app', 'So the box holds 48 sweets.', '"48 sweets" travels into the box note, which is judged correct',
             judged={'what': 'the label on the object', 'answer': '48 sweets', 'by': 'app (reference board plays it)'}),
    ],
    'acceptance': [
        'Scene first: only the box is shown before the quarter opens.',
        'Exactly one holder opens; its sweets appear.',
        '"Total sweets = ?" sits under the box.',
        'The clue is a fact card in the callout, not a printed question; no "Given / To find" card and no Step row.',
        'Each other quarter is labelled "12 sweets".',
        '48 fills the working\'s ?, then "48 sweets" travels into the box label and is marked correct there; no separate answer card; no Check on the numpad.',
    ],
})

T.append({
    'key': 'claim-and-judge-fraction-chart', 'tier': 'widget', 'widget': 'claim-and-judge', 'statusQuoKey': 'claim-and-judge-fraction-chart', 'opens': 'board-player',
    'teaches': '2/3 + 1/4 is 11/12, not 3/7: tops and bottoms are not added.',
    'boardKind': 'practice', 'band': 'middle', 'form': 'steps', 'layout': 'wide model, stem with claim card, option row (P05)',
    'header': '2/3 of a strip and 1/4 of the same strip',
    'claim': 'Two thirds and one quarter make eleven twelfths, not three sevenths: tops and bottoms are not added.',
    'referents': {'two-thirds': 'grape', 'one-quarter': 'teal', 'spark': 'pink'},
    'components': [
        {'id': 'chart', 'slot': 'model', 'is': 'fraction chart (rows on one whole)', 'values': {
            'rows': [
                {'row': 1, 'parts': 3, 'shaded': 2, 'hue': 'grape', 'label': '2/3'},
                {'row': 2, 'parts': 4, 'shaded': 1, 'hue': 'teal', 'label': '1/4'},
                {'row': 3, 'parts': 7, 'shaded': 3, 'hue': 'pink', 'label': '3/7', 'atRest': 'waiting, uncut'},
                {'row': 4, 'parts': 12, 'shaded': 8, 'hue': 'grape', 'label': '8/12', 'atRest': 'waiting, uncut'},
                {'row': 5, 'parts': 12, 'shaded': 3, 'hue': 'teal', 'label': '3/12', 'atRest': 'waiting, uncut'},
            ], 'rowHeight': 28, 'rowGap': 6}},
        {'id': 'spark', 'slot': 'stem', 'is': 'claim card (attention role, "?" badge)', 'values': {'text': '2/3 + 1/4 = 3/7', 'who': 'Spark'}},
        {'id': 'work', 'slot': 'stem', 'is': 'expression', 'values': {'items': ['8/12', '+', '3/12', '=', '?']}, 'hiddenAtRest': True},
        {'id': 'yes', 'slot': 'option row', 'is': 'option (no badge)', 'values': {'label': 'Spark is right'}},
        {'id': 'no', 'slot': 'option row', 'is': 'option (no badge)', 'values': {'label': 'Spark is not right'}},
    ],
    'steps': [
        step('claim', 'app', 'Spark adds the tops and the bottoms: three sevenths.', 'the claim card is shown'),
        step('spark-row', 'app', "Spark's three sevenths, on the same whole: shorter than two thirds alone.", 'row 1 is copied to row 3 and cut into sevenths with a knife; 3/7 shaded'),
        step('judge', 'learner', 'Is Spark right?', 'the learner picks an option',
             expect={'kind': 'choose', 'right': 'no ("Spark is not right")'},
             afterWrong={'kind': 'reply', 'line': "Compare Spark's three sevenths with two thirds alone."},
             demonstrate={'line': 'Adding a quarter cannot make two thirds smaller: Spark is not right.', 'does': '"Spark is not right" revealed'},
             afterRight={'line': 'Three sevenths is less than two thirds alone, so Spark is not right.', 'does': 'the claim card is judged wrong (red border, cross badge); "Spark is not right" correct; "Spark is right" disabled'}),
        step('thirds', 'app', 'Cut a copy of the whole into twelfths: two thirds is eight twelfths.', 'row 1 copied to row 4 and cut into twelfths: 8/12'),
        step('quarters', 'app', 'And one quarter is three twelfths.', 'row 2 copied to row 5 and cut into twelfths: 3/12'),
        step('add', 'app', 'Eight twelfths and three twelfths.', 'the working 8/12 + 3/12 = ? appears; the 3 twelfths of row 5 are laid on after the 8 of row 4 and stay'),
        step('sum', 'app', 'Eleven twelfths, not three sevenths.', 'the working becomes 8/12 + 3/12 = 11/12'),
    ],
    'acceptance': [
        'The claim is on its own card, never written into the working.',
        'The 3/7 row, on the same whole, is visibly shorter than the 2/3 row.',
        'On right the claim card takes the wrong border and the cross badge; it is never struck through and stays marked while later rows build.',
        'The right option takes its tick; the other dims.',
        '8/12 + 3/12 = 11/12 is worked beside the card; the layed-on twelfths stay.',
        'Row labels sit at the board\'s least type size or larger.',
    ],
})

# ---------------------------------------------------------------- kits (filled with status-quo steps below)
KIT_TARGETS = [
    {
        'key': 'sequence-strip-odd-numbers', 'tier': 'kit-sequence', 'kit': 'sequence-strip', 'chapter': 'CBG06P1C01', 'preset': 'Odd numbers 1, 3, 5, 7', 'opens': 'chapter-kits',
        'teaches': 'A sequence goes on by a step you can see between terms: the odd numbers go on + 2 each time, so after 7 come 9 and 11.',
        'board': {'is': 'sequence strip: a row of term boxes with step arcs between them', 'idea': 'the same step added', 'settings': {'start': 1, 'step': 2, 'termsShown': 4, 'blanks': 2, 'listFirst': True},
                  'terms': [1, 3, 5, 7], 'blanksAnswer': [9, 11], 'steps': ['+ 2', '+ 2', '+ 2', '+ 2', '+ 2']},
        'learnerQuestions': [
            {'q': 'what is added? (the step)', 'judged': 2},
            {'q': 'what comes after 7? typed in the first blank box', 'judged': 9},
            {'q': 'what comes after 9? typed in the second blank box', 'judged': 11},
        ],
        'afterWrong': 'not stated in the kit spec; the kit page shows a "Show me how" control that solves the asked step',
        'acceptance': [
            'The numbers first come in as a plain list "1, 3, 5, 7, ..." then spread apart and each gets its box.',
            'Every box in the row is one width (fits the widest term, never under one touch target).',
            'Each step "+ 2" is drawn on a violet arc from a term to the next; the gold passes along one box at a time.',
            'The two blanks are dashed empty boxes until 9 and 11 are written; a box is drawn only when its number comes.',
            'Learner answers are typed in the blank they fill, judged on the number.',
            'Both themes.',
        ],
    },
    {
        'key': 'sequence-strip-rule-on-the-steps', 'tier': 'kit-sequence', 'kit': 'sequence-strip', 'chapter': 'CBG06P1C01', 'preset': 'Test a rule on the steps', 'opens': 'chapter-kits',
        'teaches': 'A rule must be tested on every step: for 1, 3, 6, 10 the rule "the step starts at 2 and goes up by 1" holds on every step, and it makes the next term 10 + 5 = 15.',
        'board': {'is': 'sequence strip with a rule line under it', 'idea': 'test a rule', 'settings': {'start': 1, 'firstStep': 2, 'stepGrowsBy': 1, 'termsShown': 4, 'ruleOn': 'steps', 'ruleStart': 2, 'ruleStep': 1},
                  'terms': [1, 3, 6, 10], 'steps': [2, 3, 4], 'rule': 'step starts at 2, goes up by 1', 'ruleGives': [2, 3, 4], 'nextStep': 5, 'nextTerm': 15},
        'learnerQuestions': [
            {'q': 'what does the rule give? (for each step)', 'judged': [2, 3, 4]},
            {'q': 'the same? (two-option choice, for each step)', 'judged': ['same', 'same', 'same']},
            {'q': 'the next term, when the rule holds', 'judged': 15},
        ],
        'afterWrong': 'not stated in the kit spec; "Show me how" solves the asked step',
        'acceptance': [
            'The rule is written with blank slots, the first slot selected (gold).',
            'The rule is tried under each step in turn; each match is marked correct on the rule\'s number with the verdict fill and edge, no corner badge.',
            'Because it holds on every step, the rule makes the next step (+ 5) and the next term 15; that box appears only when the rule makes it, by Next or Back.',
            'The result frames the rule as holding.',
            'Arcs violet; gold on one thing at a time.',
            'Both themes.',
        ],
    },
    {
        'key': 'growing-picture-squares-as-dots', 'tier': 'kit-sequence', 'kit': 'growing-picture', 'chapter': 'CBG06P1C01', 'preset': 'Square numbers as dots 1, 4, 9, 16, 25', 'opens': 'chapter-kits',
        'teaches': 'Each square picture is the last plus a new L; count only the L and add it to the old total; the L\'s are the odd numbers 1, 3, 5, 7, 9 and the totals are the squares 1, 4, 9, 16, 25.',
        'board': {'is': 'growing dot picture with a running-sum line and a strip of total boxes', 'idea': 'squares', 'settings': {'picture': 'dot square', 'pictures': 5},
                  'newParts': [1, 3, 5, 7, 9], 'totals': [1, 4, 9, 16, 25], 'sides': [1, 2, 3, 4, 5]},
        'learnerQuestions': [
            {'q': 'the size of each new part (the L), before it is drawn', 'judged': [3, 5, 7, 9]},
            {'q': 'each new total', 'judged': [4, 9, 16, 25]},
        ],
        'afterWrong': 'not stated in the kit spec; "Show me how" solves the asked step',
        'acceptance': [
            'The new part and only it is gold (reviewed exception: the new part, its count and its arc may be gold together); the old part is grey.',
            'The running sum line sits under the picture: old total + new part.',
            'Each total flies as its own surface in the ledger hue and lands violet in its strip box; one strip box lit at a time.',
            'Five pictures fit the picture area at design size with the strip below.',
            'Result: the pictures at rest in the hue of their numbers; "these are squares" with side 1, 2, 3, 4, 5 under each; the claim in one sentence.',
            'Both themes.',
        ],
    },
    {
        'key': 'cube-to-hexagon-side-4', 'tier': 'open', 'kit': 'cube-to-hexagon', 'chapter': 'CBG06P1C01', 'preset': 'A cube from its corner (side 4)', 'opens': 'chapter-kits',
        'teaches': 'A 4 x 4 x 4 cube seen from its corner shows a shell of 1 corner + 9 edge cubes + 27 face cubes = 37, a hexagonal number; 64 = 27 + 37.',
        'board': {'is': 'cube of unit cubes in corner view beside a flat hexagon of dots, with a sum line and a strip of cubes', 'idea': 'shell', 'settings': {'side': 4},
                  'corner': 1, 'edges': '3 x 3 = 9', 'faces': '3 x 9 = 27', 'shell': 37, 'left': 27, 'close': '64 = 27 + 37'},
        'learnerQuestions': [
            {'q': 'the edges', 'judged': 9},
            {'q': 'the faces', 'judged': 27},
            {'q': 'the shell, added up', 'judged': 37},
            {'q': 'what is left', 'judged': 27},
        ],
        'afterWrong': 'not stated in the kit spec; "Show me how" solves the asked step',
        'acceptance': [
            'The cube and the hexagon stand side by side at the same pitch.',
            'Faces are shaded in three stops of one hue (lit top, darker sides).',
            'Numbers in the sum line are hued chips.',
            'Each shell cube\'s colour travels to its own dot of the hexagon (corner to centre, edges to spokes, faces to diamonds), staggered on one curve.',
            'The last strip box stays blank until the close.',
            'Known status-quo defect: step labels fall below the board foot (the rebuild should not reproduce it unless decided).',
            'Both themes.',
        ],
    },
]

# ---------------------------------------------------------------- routing
INTENTS = json.load(open(ROOT + '/design-system/content_canvas/reference/routes/intents.json'))['intents']
def intent(n, key):
    i = INTENTS[n - 1]
    need = i['need']; ex = i['expect']
    return {
        'key': key, 'tier': 'routing', 'intent': 'I%d' % n, 'opens': 'board-player router (window.__board.build(need))',
        'name': i['name'], 'request': i['intent'],
        'need': {'idea': need.get('idea'), 'model': need.get('model'), 'numbers': need.get('numbers'), 'grade': need.get('grade'), 'moment': need.get('moment'), 'claim': need.get('claim'),
                 'items': need.get('items')},
        'mustRouteTo': {'layout': ex['layout'], 'components': ex['components'], 'steps': ex['steps'], 'said': ex.get('said'), 'judged': ex.get('judged')},
        'acceptance': [
            'The router returns exactly layout %s and the listed components in their slots; it refuses any board that differs.' % ex['layout'],
            'The made board validates.',
            'Every board has one focus; one call to the eye per step; the scene is at rest at the end.',
        ] + (['The instruction "Shade three quarters." is said, not written; the learner\'s shading is judged.'] if n == 6 else
             ['The request names the sequence strip, but the route is the growing-pattern model (structure.pattern), not sequence.strip.']),
    }
ROUTE_TARGETS = [intent(6, 'intent-i6'), intent(10, 'intent-i10')]

# ---------------------------------------------------------------- merge status-quo facts
def shots(key):
    out = {}
    for v in ['rest', 'end']:
        for th in ['light', 'dark']:
            f = '%s-%s-%s.png' % (key, v, th)
            out['%s-%s' % (v, th)] = ('status-quo/' + f) if os.path.exists(SQ + '/' + f) else None
            st = f.replace('.png', '-stage.png')
            if os.path.exists(SQ + '/' + st):
                out['%s-%s-stage' % (v, th)] = 'status-quo/' + st
    return out

def runinfo(key):
    m = measures['targets'].get(key)
    if not m: return None
    r = m['runs'].get('end-light') or m['runs'].get('rest-light') or {}
    return m, r

for t in KIT_TARGETS:
    ri = runinfo(t['key'])
    if ri:
        m, r = ri
        steps = r.get('steps') or (m['runs'].get('rest-light') or {}).get('steps')
        if steps:
            t['sequence'] = [{'id': s.get('id'), 'by': 'app', 'line': s.get('line'), 'moment': s.get('moment'), 'mode': s.get('mode')} for s in steps]
            t['sequenceSource'] = 'status-quo kit page, preset applied with "I show" (all steps by the app); learner questions listed apart, asked before the step they precede when "Learners answer" is on'
        asked = r.get('asked') or (m['runs'].get('rest-light') or {}).get('asked')
        if asked:
            t['learnerQuestions'] = [{'key': a.get('key'), 'askedBefore': a.get('before'), 'line': a.get('line'), 'judged': a.get('answer'), 'afterWrong': {'kind': 'reply', 'line': a.get('reply')} if a.get('reply') else None,
                                      **({'choices': a.get('options') or a.get('choices')} if (a.get('options') or a.get('choices')) else {})} for a in asked]
            t['learnerQuestionsSource'] = 'status-quo kit page with "Learners answer" on; each is asked before the step it names, typed in place (or picked), judged on the value; after a wrong try the reply line is said; "Show me how" solves it'
            t.pop('afterWrong', None)

for t in ROUTE_TARGETS:
    ri = runinfo(t['key'])
    if ri and ri[1].get('routed'):
        r = ri[1]['routed']; c = r.get('choice') or {}
        t['statusQuoRouted'] = {'layout': r.get('layout'), 'component': c.get('offer'), 'values': c.get('values'), 'because': c.get('because'), 'built': r.get('built'), 'validatorErrors': r.get('errors'), 'linesPlayed': ri[1].get('lines')}
KIT_NOTE = 'Status-quo kit captures come from Chapter-Kits.html (Board-Player cannot open kits): the viewport is scrolled to the kit stage and the stage alone is saved as the -stage variant. "rest" is the kit at step 0 after the preset is picked; for presets that bring the numbers in as a list first, the board is empty at step 0. "end" is after "Play to the end" with "I show" (no learner answers).'
for t in KIT_TARGETS: t['statusQuoNote'] = KIT_NOTE
for t in ROUTE_TARGETS: t['statusQuoNote'] = 'Captured by calling the Board-Player router with the intent need (window.__board.build(need)); rest is the routed board as built, end is after playing it as video. firstRenderMs in measures.json is the Board-Player default board, not the routed one.'
ALL = T + KIT_TARGETS + ROUTE_TARGETS
for t in ALL:
    t['statusQuoScreenshots'] = shots(t['key'])
    ri = runinfo(t['key'])
    if ri:
        m, _ = ri
        fails = {k: v['error'] for k, v in m['runs'].items() if 'error' in v}
        if fails: t['statusQuoFailures'] = fails

doc = {
    'about': 'Bench targets for the Content Canvas rebuild (SPEC.md section 7; study/intent-kits-and-boards.md sections 2 to 5). Content as neutral data: header, claim, components with values by slot, steps (id, by, line, what happens, expect, after-wrong, after-right), acceptance as observable checks. Text and numbers come from the status-quo board specs and kit specs (content_canvas at c16b8849); the structure here is restated, not the old schema. statusQuoScreenshots name the black-box captures (paths relative to bench/; <key>-<rest|end>-<light|dark>.png at a 1280x800 viewport, Board-Player at frame=988; kits also have a -stage crop), null where none exists. Measures per target are in status-quo/measures.json; the capture script is tools/capture-status-quo.mjs.',
    'feedbackLadder': LADDER,
    'targetCount': len(ALL),
    'targets': ALL,
}
json.dump(doc, open(BENCH + '/targets.json', 'w'), indent=1, ensure_ascii=False)
print('wrote', len(ALL), 'targets')
