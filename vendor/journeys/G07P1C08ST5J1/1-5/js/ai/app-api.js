/* js/ai/app-api.js - the journey-kit mini-applet adapter: window.AppAPI over one shared step engine.
 *
 * Simulation contract 1.2. The authority is upstream, not this file: mcp-simulation `main`,
 * `docs/Guidelines Version 1.2/` (README.md, MCP_APPLET_SPEC.md, SIMULATION_CONTRACT.md,
 * DESCRIBE_PAGE_LIVE_CATALOG.md). Read the rules there; the comments below only say which section
 * a piece of code answers to (SPEC = MCP_APPLET_SPEC, SC = SIMULATION_CONTRACT, CAT = the catalog).
 *
 * Load order (SC 7.1): app.js registers its spec with the inline `MiniShell.create(spec)` stub in
 * index.html; this file loads after it and after scene-grounding.js, and before bridge.js, and builds
 * window.AppAPI over that spec. One file, many minis: each app.js holds only its steps and its board.
 *
 * Voice: one spoken owner per beat (SC 7.4). The applet owns all its lines, the opening one included
 * (fact-schema-04-mcpsim-owns-its-dialogue), so it plays the same standalone and in a journey: it hands
 * each line to the host in `tutor`, and a step that waits on a line is released by the host's
 * own speech-end signal (sim:hostState.hostSpeaking true -> false). A word-count timer is used only
 * for a host that has never reported speaking at all, and only until it does (SC 7.4).
 *
 * Step kinds:
 *   speech  - show the cue, hand the line to the host, release on the host's speech end
 *   gesture - show the cue, hand the line over, wait for spec.actions[step.action] to report stepDone
 *   chip    - the question goes to chat as tutor.question; options come from the dialogues (SC 7.9)
 *   trope   - play a trope over the board; release when it ends (and its line is spoken), or on the
 *             learner's act when hold:'trigger'. Its `hold` says how long the settled icon stays: a
 *             number of ms; 'speech', until the line said with it ends; or 'step' or 'end', where the
 *             step releases once the icon has settled and its line is spoken, and the icon stays over the
 *             board until the next step begins ('step') or the applet is left ('end': it stays through the applet's
 *             completion, until the tutor moves on and the frame is torn down; only a reset clears it) (applet-trope-08)
 * The phase card (applet-trope-03-phase-card-placement): when build.py writes APP_CONFIG.phaseCard
 * ({ trope, hold }, declared in meta.json), the card plays as the applet's opening step, before
 * spec.steps[0] and outside steps[], so app.js step indices stay as authored. It is never a separate
 * beat (only a video gets its own phase-card beat). Its line, `guide.steps.phase-card` when authored, is
 * spoken over it; the first step begins when the card clears, and a pause holds the card on screen until resume.
 * A gate step may be `pivotal: true` (the one learner act the drive holds for the learner while they
 * are at play; see aiAutoStep) and may carry `auto(state)`, the args aiAutoStep uses after the hand-off.
 * A gate with few choices may carry `wrongLimit: 2`, which skips the second rung (voice-applet-04).
 * A gate may also carry `reveal()`, the board's part in showing the answer (voice-applet-04): guided handling
 * calls it with its line, and the tutor's own move calls it again just before acting. It returns what
 * ContentCanvas.tapHint(target, { reveal: true }) returns, or nothing when the board needs no finger.
 * Every spoken line is a dialogue key; the adapter never invents copy.
 *
 * Working and component acts (applet-canvas-09). A mini that writes working declares
 * spec.working = { mount, variant, layout? }; the shell makes the Content Canvas `working` component there
 * (AppAPI.working) and a step may carry `ops: [[op, ...args], ...]` in place of a hand-written cue: the ops
 * play on it as the step begins (interact('step', {id, ops})), acts wait while they move, and a speech step
 * is released when both its line and its ops are done. A component's own learner act (its cc:act event)
 * goes to the spec.actions entry named for the interaction (or carrying act: '<interaction>', and type:
 * '<type>' when two components share an interaction name), as the student's act: the action judges it
 * and plays it (the application judges first).
 * Thumbnails: ?thumb=1 draws the final board; ?thumb=1&step=<n> stops at step n's rested board (0-based)
 * and sets data-thumb-ready on <html> when it rests, with data-thumb-steps (the step ids, as JSON) beside it;
 * data-thumb-mode="steps" is set as thumb mode starts, so the runner can tell this shell from an older one.
 */
(function (w) {
  'use strict';
  var spec = w.MiniShell && w.MiniShell.spec;
  if (!spec) { if (w.console) console.error('[mini] app.js did not register a spec with MiniShell.create'); return; }

  var CONTRACT = '1.2';                       // written in policy.json / policy.default.js and returned by getIdlePolicy() (SPEC "Contract versioning")
  var CHIP = 'answerChip';                    // the shared choice action; declared only when a chip step exists
  var CODES = { busy: 'E_BUSY', none: 'E_NO_TARGET', done: 'E_ALREADY_DONE', unsupported: 'E_UNSUPPORTED_ACTION' };
  var APP_ID = (w.APP_CONFIG && w.APP_CONFIG.appId) || spec.appId;
  var SESSION = 'local_' + Math.random().toString(36).slice(2, 10);
  var STANDALONE = (w.self === w.top) || /[?&]in=ccr\b/.test(location.search);   // ccr: a ccr card plays it as it plays standalone
  // A prototype (applet-phase-08): the applet without its tutor, played standalone. Captions are
  // the future voice, and each tutor-owned moment, host chip and trope carries a labelled marker.
  var PROTOTYPE = !!(w.APP_CONFIG && w.APP_CONFIG.prototype);
  var VOICE = PROTOTYPE ? 'Future voice: ' : 'Max: ';
  var PHASE = (w.APP_CONFIG && w.APP_CONFIG.phaseCard) || null;   // { trope, hold }, from meta.json via build.py
  var PHASE_ID = 'phase-card';

  // ---------- policy (SC 7.6, SPEC 13a). Read: idle_nudge_s, idle_nudge_limit, idle_grace_s, wrong_limit. ----------
  var POLICY = w.AppletPolicy || {};
  function positive(k) { var v = Number(POLICY[k]); return v > 0 ? v : null; }
  var NUDGE_S = positive('idle_nudge_s');                  // null: the host owns idle (SPEC 13 presence rule)
  var NUDGE_LIMIT = positive('idle_nudge_limit') || 3;      // SPEC 13a: what a host assumes when omitted
  var GRACE_S = positive('idle_grace_s') || NUDGE_S;
  var WRONG_LIMIT = positive('wrong_limit') || 3;           // voice-applet-04: the wrong try that brings guided handling
  var FINGER_MS = 900;                                      // how long the finger shows before the tutor's move lands

  var state, subscribers = [], ring = [], requestSeq = 0, stateVersion = 0;
  var paused = false, timers = [], trope = null, parked = [], autoStepping = false;   // parked: tropes kept past their step
  // A first step Spark voices (voicedBy: 'spark') runs as her journey line is spoken. The player holds an
  // applet through a voiced line, with actions.pause alone; the learner's Pause also sends
  // sim:hostState.paused. So until that step ends, actions.pause is ignored and the step starts on the voice.
  var underSpark = !!(spec.steps[0] && spec.steps[0].voicedBy === 'spark'), entryHeld = false, waitVoice = false, VOICE_FLOOR_MS = 20000;
  var working = null, opsPlaying = false, heldAnims = [];
  var hostSpeaking = false, hostReportsSpeech = false, speechWait = null, untils = [];
  var phase = { active: false, done: !PHASE };
  var idle = { t: null, rung: 0, spent: false };
  var takingOver = false;                      // the tutor is about to make the move (voice-applet-04)

  function fresh() { return { stepIndex: -1, lifecycle: 'active', completed: false, answers: {}, done: {}, missed: {}, demonstrated: {}, wrong: 0, attempts: {}, tried: {}, guided: {}, solved: 0, flags: {}, animating: false }; }
  state = fresh();

  function step() { return spec.steps[state.stepIndex] || null; }
  function isGate(st) { return !!st && (st.kind === 'gesture' || st.kind === 'chip' || (st.kind === 'trope' && st.hold === 'trigger')); }
  function gateAction(st) { return st.kind === 'chip' ? CHIP : st.action; }
  var GATES = spec.steps.filter(isGate).length;
  // Student score (SPEC "Student score"; SC 7.4 "Score"): a question is a gate the applet marks right
  // or wrong. An ungraded chip (question.ungraded), a trope's trigger tap and a gesture marked
  // `ungraded: true` are gates, not questions. Each question is scored once.
  function isQuestion(st) {
    if (!isGate(st) || st.ungraded) return false;
    if (st.kind === 'chip') return !(st.question && st.question.ungraded) && !!correctId(st);
    return st.kind === 'gesture';
  }
  var QUESTIONS = spec.steps.filter(isQuestion).length;
  var HAS_CHIP = spec.steps.some(function (s) { return s.kind === 'chip'; });

  // ---------- dialogues (SC 7.5): <locale> -> active / done / guide ----------
  function isLocaleTree(o) { return o && typeof o === 'object' && Object.keys(o).some(function (k) { return /^[a-z]{2}(-[a-z0-9]+)?$/i.test(k); }); }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (isLocaleTree(raw)) return raw;
    if (typeof raw.mcpSimulationId === 'string' && raw[raw.mcpSimulationId]) return normalize(raw[raw.mcpSimulationId]);
    var v = Object.keys(raw).map(function (k) { return raw[k]; }).find(isLocaleTree);
    return v || raw;
  }
  function node(path, lang) {
    var all = normalize(w.AppletDialogues) || {};
    var n = all[lang || w.currentLanguage || 'en'] || all.en;
    if (!n || !path) return n || null;
    var parts = String(path).split('.');
    for (var i = 0; i < parts.length; i++) { if (n == null || typeof n !== 'object') return null; n = n[parts[i]]; }
    return n === undefined ? null : n;
  }
  function getDialogue(path, lang) {
    if (path && typeof path === 'object') { lang = path.lang; path = path.path; }
    var n = node(path, lang);
    if (n && typeof n === 'object' && Array.isArray(n.variants)) return n.variants[Math.floor(Math.random() * n.variants.length)];
    return n;
  }
  function withName(t) {
    if (typeof t !== 'string') return t || null;
    var n = (w.__simStudentName || '').trim();
    return n ? t.replace(/\{name\}/g, n) : t.replace(/,?\s*\{name\},?\s*/g, function (m) { return /^,/.test(m) ? ' ' : ''; }).replace(/^\s+/, '').replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function line(stepId) { var t = getDialogue('guide.steps.' + stepId); return typeof t === 'string' ? withName(t) : null; }
  // A chip's options (id, label, response) are authored in the dialogues (SC 7.9), under
  // active.questions.<stepId>.options. app.js says only which id is correct, or that it is ungraded.
  function chipOptions(st) {
    var opts = node('active.questions.' + st.id + '.options');
    return Array.isArray(opts) ? opts.map(function (o) { return { id: o.id, label: withName(o.label), response: withName(o.response) || '' }; }) : [];
  }
  function correctId(st) {
    var q = st.question || {};
    if (q.correct) return q.correct;
    var c = (q.options || []).find(function (o) { return o.correct; });
    return c ? c.id : null;
  }

  // ---------- events (SC 7.4, SPEC 4) ----------
  function emit(ev) {
    ev.source = ev.source || 'system';
    ev.page = 1;
    ring.push({ t: Date.now(), type: ev.type, source: ev.source, payload: ev.payload, tutor: ev.tutor || null, terminal: ev.terminal || undefined });
    if (ring.length > 200) ring.shift();
    stateVersion++;
    subscribers.slice().forEach(function (s) {
      var f = s.filter || {};
      if (f.source && f.source !== ev.source) return;
      if (f.type && f.type !== ev.type) return;
      try { s.cb(ev); } catch (e) { /* isolate each subscriber */ }
    });
    if (preview) preview.onEvent(ev);
  }
  function tutor(o) { return Object.assign({ completion: null, feedback: null, next: null, learning: null }, o || {}); }
  function post(msg) { if (window.parent !== window) { try { window.parent.postMessage(msg, '*'); } catch (e) {} } }

  // ---------- timers: every one is pause-aware (SPEC 13b: save remaining ms, continue on resume) ----------
  function later(fn, ms) {
    var t = { fn: fn, due: Date.now() + ms, left: ms, id: null };
    if (!paused) t.id = setTimeout(function () { drop(t); fn(); }, ms);   // made while paused: starts on resume
    timers.push(t); return t;
  }
  function drop(t) { timers = timers.filter(function (x) { return x !== t; }); }
  function cancel(t) { if (t) { clearTimeout(t.id); drop(t); } }
  function clearTimers() { timers.forEach(function (t) { clearTimeout(t.id); }); timers = []; idle.t = null; }
  function freezeTimers() { timers.forEach(function (t) { if (t.id != null) { clearTimeout(t.id); t.left = Math.max(0, t.due - Date.now()); } }); }
  function thawTimers() {
    timers.forEach(function (t) { t.due = Date.now() + t.left; t.id = setTimeout(function () { drop(t); t.fn(); }, t.left); });
  }

  // ---------- idle ladder (SPEC 13a; SC 7.6). The countdown is an ordinary pause-aware timer, so a
  // pause saves what is left of it and a resume continues it. ----------
  function inputExpected() {
    var st = step();
    return isGate(st) && !paused && !takingOver && state.lifecycle === 'active' && !state.done[st.id] && !(st.kind === 'trope' && state.animating && st.hold !== 'trigger');
  }
  function disarmIdle() { cancel(idle.t); idle.t = null; }
  function resetLadder() { disarmIdle(); idle.rung = 0; idle.spent = false; }
  function armIdle() {                         // a full window for the next rung
    disarmIdle();
    if (!NUDGE_S || hostSpeaking || idle.spent || !inputExpected()) return;
    idle.t = later(fireIdle, (idle.rung < NUDGE_LIMIT ? NUDGE_S : GRACE_S) * 1000);
  }
  function nudgeLines(st) {                    // distinct lines for this wait, never the line just spoken
    var out = [], own = line(st.id);
    function add(n) {
      if (n && typeof n === 'object' && Array.isArray(n.sequence)) return n.sequence.forEach(add);
      if (n && typeof n === 'object' && Array.isArray(n.variants)) n = n.variants[Math.floor(Math.random() * n.variants.length)];
      n = withName(n);
      if (typeof n === 'string' && n && n !== own && out.indexOf(n) < 0) out.push(n);
    }
    add(node('guide.inactivity.' + st.id)); add(node('guide.inactivity.default'));
    return out;
  }
  function fireIdle() {
    idle.t = null;
    var st = step(); if (!inputExpected()) return;
    var payload = { stage: st.id, expectedAction: gateAction(st) };
    if (idle.rung < NUDGE_LIMIT) {
      idle.rung++;
      // a step with a tap hint (applet-play-25) spends its first rung silently on it: ContentCanvas.tapHint()
      // through the step's own `hint`; Max's spoken nudges follow from the next rung
      var silent = idle.rung === 1 && typeof st.hint === 'function';
      if (silent) { try { st.hint(); } catch (e) { silent = false; } }
      var text = silent ? null : nudgeLines(st)[idle.rung - 1 - (typeof st.hint === 'function' ? 1 : 0)] || null;   // tutor-less once the authored lines run out
      emit({ type: 'inactivity', source: 'system', payload: Object.assign(payload, { rung: idle.rung }), tutor: text ? tutor({ next: text }) : null });
      armIdle();
    } else {
      idle.spent = true;                                            // the hand-off: the host takes the turn once
      var h = withName(getDialogue('guide.handoff.' + st.id) || getDialogue('guide.handoff.default'));
      emit({ type: 'inactivity', source: 'system', terminal: true, payload: payload, tutor: h ? tutor({ next: h }) : null });
    }
  }

  // ---------- the intervention ladder (voice-applet-04). Wrong tries are answered by two rungs, then guided
  // handling (the answer with its reason, the gate left open), then the tutor's own move. Counted per gate. ----------
  function wrongTurn(st, id) {
    if (autoStepping) return null;
    if (state.guided[st.id]) return 'tutor';
    var n = state.attempts[st.id] = (state.attempts[st.id] || 0) + 1;
    var left = null;
    if (st.kind === 'chip') {
      var tried = state.tried[st.id] = state.tried[st.id] || [];
      if (tried.indexOf(id) < 0) tried.push(id);
      left = chipOptions(st).filter(function (o) { return tried.indexOf(o.id) < 0; }).length;
    }
    if (n < (st.wrongLimit || WRONG_LIMIT) && left !== 1) return 'rung';
    state.guided[st.id] = true;
    return 'guided';
  }
  function freshAttempts(st) { delete state.attempts[st.id]; delete state.tried[st.id]; delete state.guided[st.id]; }
  function textLine(path) { var t = getDialogue(path); return typeof t === 'string' ? withName(t) : null; }
  function rungLine(st) {                      // a string, or { tiers: [...] } for a line per wrong try (SC 7.5)
    var t = getDialogue('guide.wrong.' + st.id);
    if (t && Array.isArray(t.tiers)) t = t.tiers[Math.min((state.attempts[st.id] || 1) - 1, t.tiers.length - 1)];
    return typeof t === 'string' ? withName(t) : null;
  }
  function handoffLine(st) { return textLine('guide.handoff.' + st.id) || textLine('guide.handoff.default'); }
  function showReveal(st) {
    if (typeof st.reveal !== 'function') return null;
    try { return st.reveal(); } catch (e) { if (w.console) console.error('[mini] step ' + st.id + ' reveal: ' + (e && e.message || e)); return null; }
  }
  // The learner has had the answer and its reason, and missed again: the tutor makes the move itself
  // through the same drive the idle hand-off uses. The host is not asked, so this holds on any host.
  function takeOver(st, spoken) {
    takingOver = true; disarmIdle(); idle.spent = true; render();
    var perform = function () {
      if (opsPlaying) return later(perform, 200);     // the wrong mark is still moving; a move waits for it to rest
      var finger = showReveal(st);
      later(function () {
        if (finger && finger.stop) finger.stop();
        takingOver = false;
        var r = aiAutoStep({ force: true });
        if (r && r.ok) return;
        if (w.console) console.error('[mini] step ' + st.id + ': the tutor could not make the move: ' + (r && r.error && r.error.message));
        idle.spent = false; render(); armIdle();      // nothing authored to play: the move stays the learner's
      }, finger ? FINGER_MS : 0);
    };
    if (spoken) afterSpeech(st.id, spoken, perform); else perform();
  }

  // ---------- speech pacing (SC 7.4) ----------
  function readMs(text) { return Math.max(1400, String(text || '').split(/\s+/).length * 360); }
  // Run fn once the host has finished speaking the line just handed to it: on its hostSpeaking
  // true -> false edge (a wait that begins while the host is mid-line counts that line's end). The
  // host's first report can be that false edge alone (its true may have been posted before this
  // document loaded), so a first-ever report also ends the wait. Only a host that has never reported speaking gets the word-count timer, and the timer stands
  // down the moment a report arrives, so it never races a late one.
  function afterSpeech(id, text, fn) {
    var wait = { id: id, fn: fn, sawStart: hostSpeaking }; speechWait = wait;
    if (!hostReportsSpeech) {
      later(function () {
        if (hostReportsSpeech || speechWait !== wait) return;
        speechWait = null; fn();
      }, readMs(text) + (STANDALONE ? 400 : 4000));
    }
  }
  // A first step Spark voices ends with the host's speech end. A beat with no line reports no start,
  // so with none seen it releases.
  function afterJourneyLine(id, fn) {
    var wait = { id: id, fn: fn, sawStart: hostSpeaking }; speechWait = wait;
    if (!wait.sawStart) later(function () { if (speechWait === wait && !wait.sawStart) { speechWait = null; fn(); } }, 1200);
  }
  // A promise for how long something on the board should last, the author's choice (applet-play-24):
  // 'speech' the end of the line being spoken, 'step' the next step, 'end' the applet's end. Every one
  // also settles on a reset; 'speech' also on the next step or the end, and when the host has not started
  // a line within --cc-hold (muted, or nothing to say), so nothing waits on a signal that will not come.
  function until(what) {
    if (what !== 'speech' && what !== 'step' && what !== 'end') throw new Error("until takes 'speech', 'step' or 'end'");
    return new Promise(function (resolve) {
      var u = { what: what, resolve: resolve, sawStart: hostSpeaking }; untils.push(u);
      if (what !== 'speech' || hostSpeaking) return;
      later(function () { if (!u.sawStart) settleUntils(function (x) { return x === u; }); },
            w.ContentCanvas._kit.token(document.querySelector('.cc-theme') || document.documentElement, '--cc-hold'));
    });
  }
  function settleUntils(match) {
    untils = untils.filter(function (u) { if (!match(u)) return true; u.resolve(); return false; });
  }
  function onHostSpeaking(v) {
    var first = !hostReportsSpeech; hostReportsSpeech = true;
    if (v && waitVoice && state.stepIndex < 0) { waitVoice = false; hostSpeaking = true; hostReportsSpeech = true; begin(); return; }
    hostSpeaking = !!v;
    if (hostSpeaking) { disarmIdle(); untils.forEach(function (u) { u.sawStart = true; }); if (speechWait) speechWait.sawStart = true; return; }
    settleUntils(function (u) { return u.what === 'speech' && (u.sawStart || first); });
    if (speechWait && (speechWait.sawStart || first)) { var f = speechWait.fn; speechWait = null; f(); return; }
    armIdle();
  }

  // ---------- step engine ----------
  function render() { if (spec.render) spec.render(state, api); }
  var heldRelease = null;                     // a release that arrives while paused is replayed on resume
  function release(fromId) {
    var st = step();
    if (!st || st.id !== fromId) return;
    if (paused) { heldRelease = fromId; return; }
    next();
  }
  function handOver(st, text, options) {
    // The applet's spoken line for this step. A question carries its line as the prompt only (a host
    // joins next and prompt into one utterance).
    var t = null;
    if (options) {
      var prompt = withName(getDialogue('active.questions.' + st.id + '.prompt')) || text;
      t = tutor({ question: { prompt: prompt, options: options } });
    } else if (text) t = tutor({ next: text });
    emit({ type: 'stage.changed', source: 'system', payload: { stage: st.id, kind: st.kind }, tutor: t });
    if (preview) preview.say(text, st);
  }
  function chipQuestion(st) {
    return chipOptions(st).map(function (o) { return { id: o.id, label: o.label, response: o.response, action: { name: CHIP, args: { id: o.id } } }; });
  }
  function next() {
    resetLadder(); speechWait = null; takingOver = false;
    settleUntils(function (u) { return u.what !== 'end'; });
    if (state.stepIndex >= spec.steps.length - 1) return complete();
    state.stepIndex++;
    var st = step();
    if (st.cue) st.cue(state, api);
    var playing = playOps(st);
    render();
    if (st.voicedBy === 'spark') {
      var heard = false, moved = !playing;
      var both = function () { if (heard && moved) { underSpark = false; release(st.id); } };
      afterJourneyLine(st.id, function () { heard = true; both(); });
      if (playing) playing.then(function () { moved = true; both(); });
      handOver(st, '');
      armIdle();
      return;
    }
    var text = line(st.id);
    if (st.kind === 'trope') return runTrope(st, text);
    if (st.kind === 'chip') {
      handOver(st, text, chipQuestion(st));
    } else {
      handOver(st, text);
    }
    if (st.kind === 'speech') {
      if (playing) {                          // released when both the line and the ops are done
        var heard = !text, moved = false, both = function () { if (heard && moved) release(st.id); };
        if (text) afterSpeech(st.id, text, function () { heard = true; both(); });
        playing.then(function () { moved = true; both(); });
      } else if (text) afterSpeech(st.id, text, function () { release(st.id); });
      else later(function () { release(st.id); }, st.pauseMs || 1200);
    }
    armIdle();
  }
  // A step's ops play on the working component as the step begins (applet-canvas-09); null when it has none.
  function playOps(st) {
    if (!st.ops) return null;
    if (!working) { if (w.console) console.error('[mini] step ' + st.id + ' carries ops but spec.working names no working component'); return null; }
    opsPlaying = true; state.animating = true; render();
    var done = function () { opsPlaying = false; state.animating = false; render(); armIdle(); };
    return working.interact('step', { id: st.id, ops: st.ops }).then(done, function (e) { done(); if (w.console) console.error('[mini] step ' + st.id + ' ops: ' + e.message); });
  }
  function runTrope(st, text) {
    var spoken = !!text, played = false, heard = !spoken;
    function both() { if (played && heard) release(st.id); }
    state.animating = true; render();
    handOver(st, text);
    if (spoken) afterSpeech(st.id, text, function () { heard = true; both(); });
    var freed = false;                        // a 'step' or 'end' hold frees the step before the icon leaves
    playTrope(st.trope, st.hold || 2000, st.mount,
      function () { if (freed) return; state.animating = false; render(); if (st.hold !== 'trigger') { played = true; both(); } },
      function () { freed = true; state.animating = false; render(); played = true; both(); });
    if (st.hold === 'trigger') { state.animating = false; render(); armIdle(); }
  }
  // Tropes.play with its hold run on the adapter's own pause-aware timer (SPEC 13b): the trope is
  // asked to hold until dismissed, and its hold starts when the icon settles, so a pause keeps the
  // trope on screen and a resume continues what was left of its hold. A hold of 'speech', 'step' or
  // 'end' is an AppAPI.until promise (applet-play-24, applet-trope-08): 'speech' clears the icon as
  // the line said with it ends, and the step releases then; 'step' and 'end' call onFree at settle,
  // so the step can release while the icon stays parked over the board (the overlay takes no
  // pointer events once settled) until the next step begins ('step'), or until the applet is left ('end'):
  // an 'end' icon outlasts activity.completed, because the frame stays mounted until the tutor moves on.
  function onScreenTropes() { return (trope ? [trope] : []).concat(parked.filter(function (t) { return t !== trope; })); }
  function playTrope(name, hold, mountSel, onDone, onFree) {
    var theme = document.documentElement.getAttribute('data-theme') || 'light';
    var mount = document.querySelector(mountSel || '#stage') || document.body;
    var h = null, gone = false;
    function clear() { if (!gone && h) { try { h.dismiss(); } catch (e) {} } }
    try {
      h = trope = w.Tropes.play(mount, { trope: name, theme: theme, hold: 'trigger',
        onDone: function () {
          gone = true; if (trope === h) trope = null;
          parked = parked.filter(function (t) { return t !== h; });
          onDone();
        },
        onSettle: function () {
          if (gone) return;
          if (typeof hold === 'number') return later(clear, hold);
          if (hold !== 'speech' && hold !== 'step' && hold !== 'end') return;
          var u = until(hold);
          if (hold !== 'speech') {
            if (hold === 'end') untils[untils.length - 1].parked = true;   // survives complete(); a reset clears it
            if (trope === h) trope = null;
            parked.push(h);
            if (onFree) onFree();
          }
          u.then(clear);
        } });
    } catch (e) { trope = null; later(onDone, 600); }
  }
  function begin() {
    // The phase card, then the first step (applet-trope-03-phase-card-placement: an applet's phase card is its opening step).
    if (!PHASE || phase.done) return next();
    if (phase.active) return;
    phase.active = true; state.animating = true; render();
    var text = line(PHASE_ID);
    emit({ type: 'stage.changed', source: 'system', payload: { stage: PHASE_ID, kind: 'trope', trope: PHASE.trope }, tutor: text ? tutor({ next: text }) : null });
    if (preview) preview.say(text, { id: PHASE_ID, kind: 'trope', cueText: 'phase card ' + PHASE.trope });
    var cardDone = function () {
      if (!phase.active) return;                 // dismissed by a reset, or freed by a 'step' or 'end' hold
      phase.active = false; phase.done = true; state.animating = false; render(); next();
    };
    // A 'step' or 'end' hold keeps the card's icon up past the card: the first step begins once the
    // icon has settled and the card's line is spoken.
    var freed = false, heard = !text, go = function () { if (freed && heard) cardDone(); };
    if (text) afterSpeech(PHASE_ID, text, function () { heard = true; go(); });
    playTrope(PHASE.trope, PHASE.hold || 2000, null, cardDone, function () { freed = true; go(); });
  }
  function complete() {
    clearTimers(); resetLadder();
    settleUntils(function (u) { return !u.parked; });   // a parked 'end' trope stays on screen (applet-trope-08)
    // MCP Applet Spec 5, single completion: activity.completed once; a second call does nothing.
    if (state.completed) return;
    state.completed = true; state.lifecycle = 'completed'; render();
    // SPEC "Student score": total is the question count; with no graded question, { solved: 1, total: 1 }.
    var total = QUESTIONS || 1;
    var solved = QUESTIONS ? Math.min(state.solved, QUESTIONS) : 1;
    var score = Math.round(solved / total * 100);
    var done = withName(getDialogue('done.events.activityComplete'));
    emit({ type: 'activity.completed', source: 'system', payload: { name: 'activityComplete', solved: solved, total: total, score: score, validation: { correct: solved === total } },
           tutor: done ? tutor({ completion: done }) : null });
    if (preview) preview.done();
  }
  function gateSolved(st, source, payload, said) {
    // SPEC "Student score": solved rises only when the learner gets a question right on their own,
    // once: never for a gate aiAutoStep performed (autoStepping, source 'ai'), never after a wrong try.
    // (applet-play-18-score-forwarding: "from real learner state".)
    if (autoStepping) state.assisted = (state.assisted || 0) + 1;
    else if (isQuestion(st) && !state.missed[st.id]) state.solved++;
    state.done[st.id] = true; resetLadder();
    post({ type: 'sim:progress', step: Object.keys(state.done).length, total: GATES });
    // A milestone is tutor-less, except a chip aiAutoStep answered: no chip was tapped, so no host
    // spoke its response; the event carries it as feedback for the host to say. (A tapped chip also
    // arrives as source 'ai', through the host's ai.call, and its host speaks the response itself.)
    emit({ type: 'action.completed', source: source, payload: payload, tutor: said ? tutor({ feedback: said }) : null });
  }

  // ---------- host messages (SC 1 "Host config", 7.6, 7.10, 7.13) ----------
  function setTheme(t) {
    if (t !== 'light' && t !== 'dark') return;
    document.documentElement.setAttribute('data-theme', t);
    document.querySelectorAll('.cc-theme').forEach(function (el) { if (w.ContentCanvas) w.ContentCanvas.setTheme(el, t); else el.dataset.theme = t; });
    render();
  }
  w.addEventListener('message', function (e) {
    var d = e.data; if (!d || typeof d !== 'object') return;
    if (d.type === 'sim:config') {
      if (typeof d.language === 'string' && d.language.trim()) w.currentLanguage = d.language.trim().toLowerCase();
      if (d.dialogues && typeof d.dialogues === 'object') w.AppletDialogues = normalize(d.dialogues) || d.dialogues;
      if (typeof d.studentName === 'string') w.__simStudentName = d.studentName.trim();
      if (d.theme) setTheme(d.theme);
      render();
    } else if (d.type === 'sim:theme') {
      setTheme(d.theme);
    } else if (d.type === 'sim:hostState') {
      if (d.theme) setTheme(d.theme);
      var resuming = d.paused === false && paused;
      if (typeof d.paused === 'boolean') { if (d.paused) doPause(); else doResume(); }
      if (typeof d.hostSpeaking === 'boolean') onHostSpeaking(d.hostSpeaking);
      // idleReset restarts a full window, except on the message that resumes a pause: that one
      // continues the saved countdown (SPEC 13b "Resume detail").
      if (d.idleReset && !resuming && !paused) armIdle();
    }
  });

  // ---------- lifecycle (SPEC 3A, 13b) ----------
  function doPause() {
    if (paused || state.lifecycle === 'completed') return { ok: true, result: { paused: true } };
    paused = true; freezeTimers();
    if (w.ContentCanvas && w.ContentCanvas.pause) w.ContentCanvas.pause();   // its own waits, with the animations below
    onScreenTropes().forEach(function (t) { if (t.pause) t.pause(); });     // a trope's animations are in its shadow root
    heldAnims = document.getAnimations().filter(function (a) { var t = a.effect && a.effect.target; return a.playState === 'running' && t && t.closest && t.closest('.cc-board'); });
    heldAnims.forEach(function (a) { a.pause(); });
    document.documentElement.classList.add('is-paused'); render();
    emit({ type: 'lifecycle.changed', source: 'system', payload: { paused: true } });
    return { ok: true, result: { paused: true } };
  }
  function doResume() {
    if (!paused) return { ok: true, result: { resumed: true } };
    paused = false;
    heldAnims.forEach(function (a) { if (a.playState === 'paused') a.play(); }); heldAnims = [];   // one cancelled during the pause stays cancelled
    document.documentElement.classList.remove('is-paused'); thawTimers();
    if (w.ContentCanvas && w.ContentCanvas.resume) w.ContentCanvas.resume();
    onScreenTropes().forEach(function (t) { if (t.resume) t.resume(); });
    render();
    emit({ type: 'lifecycle.changed', source: 'system', payload: { paused: false } });
    if (heldRelease) { var h = heldRelease; heldRelease = null; release(h); }
    else if (!idle.t) armIdle();                // nothing was counting: start one if input is expected
    return { ok: true, result: { resumed: true } };
  }
  function doReset() {
    clearTimers(); resetLadder(); speechWait = null; takingOver = false;
    settleUntils(function () { return true; });
    phase.active = false; phase.done = !PHASE;
    onScreenTropes().forEach(function (t) { try { t.dismiss(); } catch (e) {} }); trope = null; parked = [];
    paused = false; heldRelease = null; state = fresh();
    if (w.ContentCanvas && w.ContentCanvas.resume) w.ContentCanvas.resume();
    document.documentElement.classList.remove('is-paused');
    opsPlaying = false; heldAnims = [];
    if (working) working.update({});           // a redraw starts the working empty
    if (spec.reset) spec.reset(state, api);
    render(); later(begin, 300);
    return { ok: true, result: { to: 'reset' } };
  }
  function unsupported(name) { return function () { return { ok: false, error: { code: CODES.unsupported, message: name + ' is not supported by this mini' } }; }; }
  function refuse(code, message) { return { ok: false, error: { code: code, message: message } }; }
  function guard(name) {
    if (paused) return refuse(CODES.busy, 'paused');
    if (opsPlaying) return refuse(CODES.busy, 'the board is still moving');
    if (takingOver) return refuse(CODES.busy, 'the tutor is making this move');
    if (state.lifecycle === 'completed') return refuse(CODES.done, 'activity complete');
    var st = step();
    if (!st || !isGate(st) || gateAction(st) !== name || state.done[st.id]) return refuse(CODES.none, name + ' is not expected now');
    return null;
  }

  // chip answer (SC 7.9): the chip owns the feedback line. The host calls this action and speaks the
  // option's own response; the events here carry no spoken text, so nothing is said twice.
  function answerChip(args, source) {
    var g = guard(CHIP); if (g) return g;
    var st = step(), id = args && args.id;
    var opt = chipOptions(st).find(function (o) { return o.id === id; });
    if (!opt) return refuse(CODES.none, 'no option ' + id);
    state.answers[st.id] = id;
    var ungraded = !!(st.question && st.question.ungraded), correct = id === correctId(st);
    if (preview) preview.say(opt.response, st, true);
    if (!(correct || ungraded)) {
      state.wrong++; resetLadder();
      if (!autoStepping) state.missed[st.id] = true;            // scored once: a retry cannot raise solved
      var turn = wrongTurn(st, id);
      emit({ type: 'action.rejected', source: source, payload: { name: CHIP, step: st.id, args: { id: id }, validation: { correct: false, actual: id } } });
      if (turn === 'tutor') {                   // the option's own response first, then the hand-off line, then the move
        takingOver = true; disarmIdle(); render();
        afterSpeech(st.id, opt.response, function () {
          var handoff = handoffLine(st);
          if (handoff) {
            emit({ type: 'stage.changed', source: 'system', payload: { stage: st.id, kind: 'chip', takeover: true }, tutor: tutor({ next: handoff }) });
            if (preview) preview.say(handoff, st);
          }
          takeOver(st, handoff);
        });
        return { ok: true, result: { correct: false } };
      }
      // A host clears the chips on a tap. Offer them again only with an authored prompt (guided handling's,
      // else the retry's): re-speaking the first prompt on the same wait would be a duplicate (SC 7.4).
      var retry = (turn === 'guided' && textLine('guide.guided.' + st.id)) || withName(getDialogue('active.questions.' + st.id + '.retry'));
      if (retry) afterSpeech(st.id, opt.response, function () {
        emit({ type: 'stage.changed', source: 'system', payload: { stage: st.id, kind: 'chip', retry: true, guided: turn === 'guided' }, tutor: tutor({ question: { prompt: retry, options: chipQuestion(st) } }) });
        if (preview) preview.say(retry, st);
        if (turn === 'guided') showReveal(st);
      });
      armIdle();
      return { ok: true, result: { correct: false } };
    }
    gateSolved(st, source, { name: CHIP, step: st.id, args: { id: id }, validation: { correct: correct, ungraded: ungraded, actual: id } },
               autoStepping && opt.response ? withName(opt.response) : null);
    if (opt.response) afterSpeech(st.id, opt.response, function () { release(st.id); });
    else later(function () { release(st.id); }, st.afterMs || 500);
    render();
    return { ok: true, result: { correct: correct, ungraded: ungraded } };
  }

  // Every action has one handler and a source. The real UI calls window.__appletBridge.<name>(args,
  // 'student'); the host's ai.call reaches AppAPI.actions.<name>(args), the AI path, tagged 'ai' (SC 7.2).
  var handlers = {
    start: function () { if (state.stepIndex < 0) begin(); return { ok: true, result: { started: true } }; },
    stop: unsupported('stop'),
    pause: function () {
      if (underSpark) { entryHeld = true; return { ok: true, result: { paused: false, entryIgnored: true } }; }
      return doPause();
    },
    resume: function () {
      entryHeld = false;   // the hold opened: no voice is coming through it
      if (waitVoice && !paused && state.stepIndex < 0) { waitVoice = false; begin(); }   // the entry hold opened with no voiced line
      return doResume();
    },
    reset: function () { return doReset(); },
    showHint: unsupported('showHint'),
    clearHint: unsupported('clearHint')
  };
  if (HAS_CHIP) handlers[CHIP] = function (args, source) { return answerChip(args, source); };
  Object.keys(spec.actions || {}).forEach(function (name) {
    var def = spec.actions[name];
    handlers[name] = function (args, source) {
      var g = guard(name); if (g) return g;
      var st = step();
      var r = def.handler(args || {}, source, state, api);
      // a handler that plays a component returns its promise as `playing`: the board holds every act and the
      // step's release until it rests. The promise stays here; the result goes back without it.
      var playing = r && r.playing && typeof r.playing.then === 'function' ? r.playing : null;
      if (playing) {
        r = { ok: r.ok, result: r.result, error: r.error };
        opsPlaying = true; state.animating = true;
        var rests = function () { opsPlaying = false; state.animating = false; render(); };
        playing = playing.then(rests, function (e) { rests(); if (w.console) console.error('[mini] ' + name + ': ' + (e && e.message || e)); });
      }
      render();
      if (!r || !r.ok) {                     // the board refused the move: a wrong attempt, not a protocol error
        state.wrong++; resetLadder();
        if (!autoStepping) state.missed[st.id] = true;          // scored once: a retry cannot raise solved
        var turn = wrongTurn(st);
        var fb = turn === 'tutor' ? handoffLine(st) : (turn === 'guided' && textLine('guide.guided.' + st.id)) || rungLine(st);
        emit({ type: 'action.rejected', source: source, payload: { name: name, step: st.id, args: args || {}, validation: { correct: false } }, tutor: fb ? tutor({ feedback: fb }) : null });
        if (turn === 'tutor') { takeOver(st, fb); return { ok: true, result: { correct: false } }; }
        if (turn === 'guided') showReveal(st);
        armIdle();
        return { ok: true, result: { correct: false, reason: (r && r.error && r.error.message) || 'not that one' } };
      }
      if (r.result && r.result.stepDone) {
        gateSolved(st, source, { name: name, step: st.id, args: args || {}, validation: { correct: true } });
        if (st.kind === 'trope' && trope) { try { trope.dismiss(); } catch (e) {} trope = null; }
        if (playing) playing.then(function () { later(function () { release(st.id); }, st.afterMs || 500); });
        else later(function () { release(st.id); }, st.afterMs || 500);
      } else {
        resetLadder(); freshAttempts(st);       // a part done is a new sub-goal (voice-applet-04)
        emit({ type: 'action.completed', source: source, payload: { name: name, step: st.id, args: args || {}, partial: true } });
        armIdle();
      }
      return r;
    };
  });

  // ---------- describePage: the live catalog (CAT 4, 6; SC 1, 7.3, 8.2) ----------
  var SEMANTIC = [
    { name: 'start', description: 'Begin the activity', args: {} },
    { name: 'stop', description: 'Not supported: a mini ends on its own completion', args: {} },
    { name: 'pause', description: 'Pause: freeze timers, idle countdown and input', args: {} },
    { name: 'resume', description: 'Resume after pause, continuing every saved countdown', args: {} },
    { name: 'reset', description: 'Restart from the first step', args: {} },
    { name: 'showHint', description: 'Not supported: the tutor speaks hints', args: {} },
    { name: 'clearHint', description: 'Not supported: the tutor speaks hints', args: {} }
  ].concat(HAS_CHIP ? [{ name: CHIP, description: 'Answer the open question with one option id (the ids are in uiElementValues.options)', args: { id: 'string' } }] : [])
   .concat(Object.keys(spec.actions || {}).map(function (n) { return { name: n, description: spec.actions[n].description, args: spec.actions[n].args || {} }; }));
  function schemaOf(name) { var a = SEMANTIC.find(function (x) { return x.name === name; }); return a ? a.args || {} : null; }
  function complete_(expected) {           // CAT 4 rule 10: every schema key present and non-null, or no expected
    if (!expected || !expected.action) return expected || null;
    var schema = schemaOf(expected.action), args = expected.args || {};
    if (!schema) return null;
    var ok = Object.keys(schema).every(function (k) { return args[k] != null && args[k] !== ''; });
    if (!ok && w.console) console.warn('[mini] expected.args incomplete for ' + expected.action + '; publishing expected: null');
    return ok ? expected : null;
  }
  function surface() {
    var st = step();
    var ui = { stage: st ? st.id : (phase.active ? PHASE_ID : 'intro'), lifecycleStage: state.lifecycle, isAnimating: !!state.animating };
    var shown = Object.keys(state.demonstrated || {});
    if (shown.length) ui.demonstrated = shown;      // pivotal acts the tutor performed after the hand-off
    if (paused) ui.paused = true;
    var expectedActions = [], expected = null;
    if (inputExpected()) {                    // honest: only what the learner can do now (CAT 4 rule 4)
      expectedActions = [gateAction(st)];
      if (st.kind === 'chip') {
        ui.options = chipOptions(st).map(function (o) { return { id: o.id, text: o.label }; });   // choice_mcq, display order
        var c = correctId(st);
        if (c && !(st.question && st.question.ungraded)) expected = { action: CHIP, args: { id: c }, value: c, compare: 'equals', reason: (st.question && st.question.reason) || 'the answer the board shows', concept: spec.concept };
      } else {
        if (st.expected) expected = Object.assign({ compare: 'equals', concept: spec.concept }, st.expected(state));
        if (spec.targets) ui.targets = spec.targets(state);                                         // tap_target
      }
    }
    return { currentStep: ui.stage, expectedActions: expectedActions, expected: complete_(expected), uiElementValues: Object.assign(ui, spec.values ? spec.values(state) : {}) };
  }
  function describePage() {
    requestSeq++;
    var page = {
      page: 1, questionIndex: state.solved, goal: { kind: spec.goalKind || 'explore', description: spec.goal },
      semanticActions: SEMANTIC, stateBySurface: { board: surface() },
      protocolVersion: '1.0', schemaVersion: '1.0', appId: APP_ID, sessionId: w.__mcpSessionId || SESSION,
      requestId: 'r' + requestSeq, stateVersion: stateVersion
    };
    return (w.AppletSceneGrounding || { attach: function (p) { return p; } }).attach(page, spec.scene ? spec.scene(state) : null);
  }

  // aiAutoStep (SC 1, SC 7 "Actions"; SPEC 13a hand-off and "guard aiAutoStep"). The drive performs
  // every mechanic, and holds the one pivotal learner act for the learner while they are at play
  // (voice-applet-05-drive-refuses-the-pivotal-act):
  //   - every gate answers deferred while the learner still has the floor (the SPEC 13a guard:
  //     until the ladder's terminal hand-off, or `opts.force`);
  //   - after the hand-off, a step marked `pivotal: true` is performed like any other, and is
  //     recorded as demonstrated (state.demonstrated, `demonstrated:true` on the result and the
  //     action event), so it never counts as the learner's evidence;
  //   - any gate then performs ONE move through the
  //     SAME handler the learner's UI calls, tagged source 'ai' (applet-play-05-one-handler-both-paths;
  //     SC 7.2). The move is the step's `auto(state)` args if authored, else the
  //     step's `expected(state).args`, else a graded chip's correct id, else no args when the
  //     action takes none. A step with no derivable move answers E_NO_TARGET.
  function autoArgs(st) {
    if (typeof st.auto === 'function') return st.auto(state) || null;
    if (st.kind === 'chip') {
      var c = correctId(st);
      return c && !(st.question && st.question.ungraded) ? { id: c } : null;   // an ungraded chip needs an authored auto
    }
    if (st.expected) { var e = st.expected(state); if (e && e.args) return e.args; }
    var schema = schemaOf(gateAction(st));
    return schema && !Object.keys(schema).length ? {} : null;
  }
  function aiAutoStep(opts) {
    if (state.lifecycle === 'completed') return refuse(CODES.done, 'activity complete');
    if (paused) return refuse(CODES.busy, 'paused');
    var st = step();
    if (!st && phase.active) return { ok: true, deferred: true, stepPerformed: null, reason: 'the phase card is playing' };
    if (!st) { begin(); emit({ type: 'action.completed', source: 'ai', payload: { name: 'start' } }); return { ok: true, stepPerformed: 'start' }; }
    if (!isGate(st)) return { ok: true, deferred: true, stepPerformed: null, reason: 'the tutor owns this beat' };
    if (state.done[st.id]) return { ok: true, deferred: true, stepPerformed: null, reason: st.id + ' is done; the next step follows' };
    if (!(opts && opts.force) && !idle.spent) return { ok: true, deferred: true, stepPerformed: null,
      reason: st.pivotal ? 'the pivotal act ' + st.id + ' is the learner\'s while they are at play' : 'the learner still has the floor' };
    var args = autoArgs(st), name = gateAction(st);
    if (!args) return refuse(CODES.none, 'no authored auto move for ' + st.id);
    var r;
    autoStepping = true;
    try { r = handlers[name](args, 'ai'); } finally { autoStepping = false; }
    if (!r || !r.ok) return r || refuse(CODES.none, name + ' failed');
    if (r.result && r.result.correct === false) return refuse(CODES.none, 'the auto move for ' + st.id + ' was refused by the board');
    if (st.pivotal) {
      state.demonstrated[st.id] = true;
      emit({ type: 'action.demonstrated', source: 'ai', payload: { step: st.id, name: name } });
    }
    return { ok: true, stepPerformed: name, result: Object.assign({ step: st.id, args: args }, st.pivotal ? { demonstrated: true } : {}, r.result || {}) };
  }

  var actions = {};
  Object.keys(handlers).forEach(function (n) { actions[n] = function (args) { return handlers[n](args, 'ai'); }; });

  var api = {
    describePage: describePage,
    snapshot: function () { var d = describePage(); d.ts = Date.now(); return d; },
    checkSessionGoal: function () { return { reached: state.lifecycle === 'completed', questionIndex: state.solved, totalQuestions: QUESTIONS }; },
    aiAutoStep: aiAutoStep,
    actions: actions,
    admin: { reset: doReset, navigate: function () { return { ok: true, result: { page: 1 } }; } },
    subscribe: function (filter, cb) {
      if (typeof filter === 'function') { cb = filter; filter = null; }
      var entry = { filter: filter, cb: cb }; subscribers.push(entry);
      if (!STANDALONE && state.stepIndex < 0) later(function () {
        if (state.stepIndex >= 0) return;
        if (underSpark && entryHeld && !hostSpeaking) { waitVoice = true; return; }
        begin();
      }, underSpark ? 300 : 0);
      return function () { subscribers = subscribers.filter(function (x) { return x !== entry; }); };
    },
    transcript: function () { return ring.slice(); },
    _emit: function (ev) { emit(ev); },
    _tutorCapabilityActive: false,
    getIdlePolicy: function () {
      return { contract_version: POLICY.contract_version || CONTRACT, idle_nudge_s: NUDGE_S, idle_nudge_limit: NUDGE_S ? NUDGE_LIMIT : null, idle_grace_s: NUDGE_S ? GRACE_S : null };
    },
    getDialogue: getDialogue,
    validateAction: function (p) {
      p = p || {}; var s = surface();
      if (!s.expected) return { correct: null, expected: null, reason: 'nothing graded now', concept: null };
      var ok = p.name === s.expected.action && JSON.stringify(p.args || {}) === JSON.stringify(s.expected.args || {});
      return { correct: ok, expected: s.expected, reason: ok ? 'matches the expected move' : 'not the expected move', concept: spec.concept };
    },
    // helpers for app.js
    state: function () { return state; }, step: step, line: line, render: render, until: until, working: null,
    // the shell's pause-aware timer, for sequencing an animation: it freezes on pause, continues on resume and is
    // cleared by a reset or the applet's end. Returns a function that cancels it. Never for waiting out a line.
    later: function (fn, ms) { var t = later(fn, ms); return function () { cancel(t); }; }
  };
  w.AppAPI = api;
  w.__appCurrentPage = 1;                                   // a mini is one page (SPEC 8)
  w.appletNavigate = function () { return 1; };

  // host-parity object (SC 7.2): one handler per action, source defaulting to 'student'
  var bridge = { getState: function () { return JSON.parse(JSON.stringify(state)); } };
  Object.keys(handlers).forEach(function (n) { bridge[n] = function (args, source) { return handlers[n](args, source || 'student'); }; });
  w.__appletBridge = bridge;
  // A component's learner act (cc:act) is the student's act on the action named for its interaction.
  document.addEventListener('cc:act', function (e) {
    var d = e.detail || {}, acts = spec.actions || {};
    var n = Object.keys(acts).filter(function (k) { return (acts[k].act || k) === d.interaction && (!acts[k].type || acts[k].type === d.type); })[0];
    if (n && bridge[n]) bridge[n](d.args || {}, 'student');
  });

  // ---------- standalone preview (only when not embedded) ----------
  var preview = STANDALONE ? makePreview() : null;
  function makePreview() {
    var dock = document.getElementById('preview');
    if (!dock) return null;
    dock.hidden = false;
    document.documentElement.classList.add('is-standalone');
    var cap = dock.querySelector('[data-caption]'), chips = dock.querySelector('[data-chips]'), cue = dock.querySelector('[data-cue]');
    dock.querySelector('[data-restart]').onclick = function () { doReset(); };
    dock.querySelector('[data-theme-toggle]').onclick = function () { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); };
    dock.querySelector('[data-pause]').onclick = function (e) { if (paused) { doResume(); e.target.textContent = 'Pause'; } else { doPause(); e.target.textContent = 'Resume'; } };
    return {
      say: function (text, st, isReply) {
        cap.textContent = text ? VOICE + text : '';
        var marks = [];
        if (PROTOTYPE && !isReply) {
          if (st.pivotal) marks.push('[marker: the pivotal act - the learner\'s]');
          if (st.kind === 'chip') marks.push('[marker: host chip - ' + chipOptions(st).length + ' options]');
          if (st.kind === 'trope') marks.push('[marker: trope ' + (st.trope || '') + ']');
          if (!isGate(st)) marks.push('[marker: the tutor owns this moment]');
        }
        cue.textContent = [st.cueText && !isReply ? 'cue: ' + st.cueText : '', marks.join(' ')].filter(Boolean).join('  ');
        chips.innerHTML = '';
        if (st.kind === 'chip' && !isReply) chipOptions(st).forEach(function (o) {
          var b = document.createElement('button'); b.className = 'pv-chip'; b.textContent = o.label;
          b.onclick = function () { bridge[CHIP]({ id: o.id }, 'student'); }; chips.appendChild(b);
        });
      },
      onEvent: function (ev) {
        if (ev.type === 'inactivity' && ev.tutor && ev.tutor.next) cap.textContent = VOICE + ev.tutor.next;
        if (w.console && w.__miniDebug) console.log('[event]', ev.type, ev.payload, ev.tutor);
      },
      done: function () { cap.textContent = 'Done. activity.completed sent.'; cue.textContent = ''; chips.innerHTML = ''; }
    };
  }

  // ---------- boot ----------
  // applet-canvas-01-mounted-board: the shell mounts the board, so every mini fits the player's frame
  // through canvas.js and never sizes or scales its own stage (mount() is idempotent if app.js already did).
  var viewport = document.querySelector('.cc-viewport');
  if (viewport && w.ContentCanvas) w.ContentCanvas.mount(viewport);
  else if (w.console) console.error('[mini] no .cc-viewport or no ContentCanvas: the board is not mounted');
  var q = new URLSearchParams(location.search);
  setTheme(q.get('theme') === 'dark' || q.get('theme') === 'light' ? q.get('theme')
    : (STANDALONE && w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  if (spec.working && w.ContentCanvas) {
    var wm = document.querySelector(spec.working.mount || '#working');
    if (wm) api.working = working = w.ContentCanvas.createComponent(wm, { type: 'working', variant: spec.working.variant || 'expression', values: spec.working.layout ? { layout: spec.working.layout } : {} });
    else if (w.console) console.error('[mini] spec.working.mount ' + (spec.working.mount || '#working') + ' is not on the board');
    var wb = wm && wm.closest('.cc-board');   // the working is the whole board: only L01 / L02 give it the board without padding
    if (wb && !/^L0[12]$/.test(wb.dataset.layout || '') && w.console) console.error('[mini] spec.working is on a ' + (wb.dataset.layout || 'layout-less') + ' board; a working board is L01 (lines) or L02 (a problem)');
  }
  if (spec.init) spec.init(state, api);
  render();
  if (q.get('thumb') === '1') {
    // thumbnail mode: run every cue to the final board, no tropes, no events, no preview
    document.documentElement.classList.add('is-thumb');
    document.documentElement.dataset.thumbMode = 'steps';   // at once: the audit runner tells this shell from an older one that cannot stop at a step
    var dock = document.getElementById('preview'); if (dock) dock.hidden = true;
    preview = null;
    var last = spec.steps.length - 1, upto = q.has('step') ? Math.max(0, Math.min(last, parseInt(q.get('step'), 10) || 0)) : last;
    var realTimeout = w.setTimeout; w.setTimeout = function (fn) { fn(); return 0; };   // cues' staged timers run at once
    // ops play through their moves: every finite animation is finished as it starts, so the board rests at once
    var rest = function (p) {
      var on = true; p.then(function () { on = false; }, function () { on = false; });
      return new Promise(function (ok) { (function spin() {
        document.getAnimations().forEach(function (a) { if (a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity) a.finish(); });
        if (on) realTimeout(spin, 0); else p.then(ok, ok);
      })(); });
    };
    (async function () {
      try {
        for (var i = 0; i <= upto; i++) {
          var st = spec.steps[i]; state.stepIndex = i;
          if (st.cue) st.cue(state, api);
          if (st.ops && working) await rest(working.interact('step', { id: st.id, ops: st.ops }));
          if (st.thumb) st.thumb(state, api);
        }
      } finally { w.setTimeout = realTimeout; }
      if (upto === last) { state.completed = true; state.lifecycle = 'completed'; }
      render();
      document.documentElement.dataset.thumbSteps = JSON.stringify(spec.steps.map(function (s) { return s.id; }));   // the audit runner's step list
      document.documentElement.dataset.thumbReady = '1';
    })();
    return;
  }
  // Embedded, the applet opens when its host subscribes, so the opening line reaches it
  // (voice-host-03-delivery-path-on-entry); a host that never subscribes still gets a running applet.
  later(function () { if (state.stepIndex < 0 && !waitVoice) begin(); }, STANDALONE ? 500 : 4000);
  if (underSpark) later(function () { if (state.stepIndex < 0) { waitVoice = false; begin(); } }, VOICE_FLOOR_MS);
})(window);
