// sound.js - the 20 sounds of base/sounds.json, synthesised live with WebAudio. No files, no dependencies.
// play(soundId, opts) is silent in Node, when muted, and when the id is not in opts.allowed.
// The AudioContext is made on the first sound (lazily) and resumed if the browser suspended it.

let DATA = null; // { byId: { 'sound:x': record }, alias: { name: { id, arg } }, peak }
let loading = null;
let ac = null;
let muted = false;

const bare = (id) => String(id).replace(/^sound:/, '');

/** Use this sounds.json (an object). Called by the runtime or a bundle; otherwise loaded on demand. */
export function useSounds(json) {
  if (DATA && DATA.src === json) return DATA;
  const byId = {};
  const alias = {};
  for (const s of json.sounds || []) {
    byId[s.id] = s;
    alias[s.id] = { id: s.id };
    alias[bare(s.id)] = { id: s.id };
    for (const a of s.aliases || []) {
      if (typeof a === 'string') alias[a] = { id: s.id };
      else alias[a.id] = { id: s.id, arg: a.arg };
    }
  }
  for (const [name, n] of Object.entries(json.nearest || {})) alias[name] = { id: n.to };
  DATA = { byId, alias, peak: json.peak || 0.35, src: json };
  return DATA;
}

/** Load base/sounds.json beside this module (browser: fetch; Node: fs). Resolves to the data. */
export function ready() {
  if (DATA) return Promise.resolve(DATA);
  if (loading) return loading;
  const url = new URL('../base/sounds.json', import.meta.url);
  loading = (async () => {
    let json;
    if (typeof window === 'undefined' && url.protocol === 'file:') {
      const fs = await import('node:fs');
      json = JSON.parse(fs.readFileSync(url, 'utf8'));
    } else {
      json = await (await fetch(url)).json();
    }
    return DATA || useSounds(json);
  })().catch((e) => { loading = null; throw e; });
  return loading;
}

/** Host mute, honoured on every call. */
export function setMuted(on) { muted = !!on; }

/** 'tick', 'sound:tick', an old id ('click', 'deselect') -> { id: 'sound:tick', arg } or null (never invented, M5). */
export function resolve(soundId) {
  if (!DATA || soundId == null) return null;
  const a = DATA.alias[soundId] || DATA.alias[bare(soundId)];
  return a ? { ...a } : null;
}

function allowedBy(list, id, asked) {
  if (list == null) return true;
  if (!Array.isArray(list)) return !!list;
  return list.some((n) => n === id || n === bare(id) || n === asked || bare(n) === bare(id));
}

function audio() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    try { ac = new AC(); } catch { return null; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

let noiseBuf = null;
function noise(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 1);
  const b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  let seed = 12345; // the same noise each time: repeats sound alike
  for (let i = 0; i < len; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = (seed / 0x3fffffff) - 1; }
  noiseBuf = b;
  return b;
}

const msOf = (v, travel) => (v === 'travel' ? travel : Number(v) || 0);
const attackOf = (a, ms) => (typeof a === 'string' && a.endsWith('%') ? (parseFloat(a) / 100) * ms : Number(a) || 2);

function envelope(ctx, g, t0, ms, attack, peak) {
  const end = t0 + ms / 1000;
  const top = t0 + Math.min(attack, ms * 0.9) / 1000;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, top);
  g.gain.exponentialRampToValueAtTime(0.0001, Math.max(end, top + 0.005));
  return end;
}

function glide(param, f, t0, ms) {
  if (Array.isArray(f)) {
    param.setValueAtTime(f[0], t0);
    param.exponentialRampToValueAtTime(f[1], t0 + ms / 1000);
  } else param.setValueAtTime(f, t0);
}

/**
 * Schedule a recipe on any BaseAudioContext (a live one, or an OfflineAudioContext in a check).
 * Returns the end time in seconds.
 */
export function schedule(ctx, recipe, { at = ctx.currentTime, gain = 1, travel, dest = ctx.destination, peak = 0.35 } = {}) {
  // no compressor (its makeup gain would lift the peak): each layer is capped at the sfx peak and
  // a bell's partials share its layer gain
  const master = ctx.createGain();
  master.gain.value = Math.min(1, Math.max(0, gain));
  master.connect(dest);
  const tv = travel || recipe.travel || 600;
  let last = at;
  for (const L of recipe.layers || []) {
    const ms = Math.max(5, msOf(L.ms, tv));
    const t0 = at + (L.at || 0) / 1000;
    const atk = attackOf(L.attack, ms);
    const lg = Math.min(L.gain || 0.2, peak);
    if (L.kind === 'tone') {
      const parts = L.partials || [[1, 1]];
      const sum = parts.reduce((m, p) => m + p[1], 0) || 1;
      for (const [ratio, pg0] of parts) {
        const pg = pg0 / sum;
        const o = ctx.createOscillator();
        o.type = L.wave || 'sine';
        const f = Array.isArray(L.freq) ? L.freq.map((x) => x * ratio) : L.freq * ratio;
        glide(o.frequency, f, t0, ms);
        const g = ctx.createGain();
        // higher partials of a bell ring shorter
        const pms = ratio === 1 ? ms : ms / (1 + ratio * 0.6);
        const end = envelope(ctx, g, t0, pms, atk, lg * pg);
        o.connect(g).connect(master);
        o.start(t0);
        o.stop(end + 0.02);
        last = Math.max(last, end);
      }
    } else {
      const src = ctx.createBufferSource();
      src.buffer = noise(ctx);
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = L.filter || 'bandpass';
      f.Q.value = L.q || 1;
      glide(f.frequency, L.freq, t0, ms);
      const g = ctx.createGain();
      const end = envelope(ctx, g, t0, ms, atk, lg);
      src.connect(f).connect(g).connect(master);
      src.start(t0, Math.random() * 0.5);
      src.stop(end + 0.02);
      last = Math.max(last, end);
    }
  }
  return last;
}

/** The recipe for an id (and arg): { recipe, id, arg } or null. */
export function recipeOf(soundId, arg) {
  const r = resolve(soundId);
  if (!r) return null;
  const rec = DATA.byId[r.id];
  const a = arg || r.arg;
  const recipe = (a && rec.recipe.args && rec.recipe.args[a]) || rec.recipe;
  return { id: r.id, arg: a, recipe: { ...recipe, travel: recipe.travel || rec.recipe.travel } };
}

/**
 * play(soundId, opts) -> true when it was scheduled.
 * opts: { allowed: [names] | null, muted, gain (0-1), arg ('off', 'close', 'falling'...), ms (the travel), impact }
 */
export function play(soundId, opts = {}) {
  if (muted || opts.muted) return false;
  if (typeof window === 'undefined') return false;
  if (!DATA) { ready().then(() => play(soundId, opts)).catch(() => {}); return false; }
  const r = recipeOf(soundId, opts.arg);
  if (!r) return false;
  if (!allowedBy(opts.allowed, r.id, soundId)) return false;
  const ctx = audio();
  if (!ctx) return false;
  try {
    schedule(ctx, r.recipe, { gain: (opts.gain ?? 1) * (opts.impact ?? 1), travel: opts.ms, peak: DATA.peak });
    return true;
  } catch {
    return false;
  }
}

/** Every sound id in the palette. */
export function list() { return DATA ? Object.keys(DATA.byId) : []; }
