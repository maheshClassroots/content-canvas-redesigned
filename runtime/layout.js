// Layout: frame + zones + flow (spec/layout.md). Pure: no DOM, no stored boxes.
//   plan(cur, members, inView) -> the layout problem for what is in view now
//   solve(L, G, measure, hug)  -> { boxes: { key: [x, y, w, h] }, zones: { header, footer, vis }, over }
// G is base/layout.json. measure(key, width) -> the natural height of a header, footer, eK or cK member
// (the browser measures the DOM; Node estimates from type metrics, see estimate()).

export const SLOT = /^(?:header|footer|relation|[vec][1-4])$/;

/** "v2" -> { part: 'v', k: 2 }; "footer" -> { part: 'footer' } */
export function slotPart(slot) {
  const m = /^([vec])([1-4])$/.exec(slot || '');
  return m ? { part: m[1], k: Number(m[2]) } : { part: slot };
}

/** freeBox(c) -> [x, y, w, h] when a component names its own place (at, board units); it then takes no slot. */
export const freeBox = (c) => (c && Array.isArray(c.at) && c.at.length === 4 && c.at.every((n) => typeof n === 'number' && Number.isFinite(n)) ? c.at : null);

/** The slots a flow allows (check:slot-exists). */
export function slotsFor(flow, flowSettings = {}) {
  const n = flow === 'one' || !flow ? 1 : 4;
  const out = ['header', 'footer'];
  for (let k = 1; k <= n; k++) out.push(`v${k}`, `c${k}`);
  const eAll = flow === 'down' || ((flow === 'one' || !flow) || flowSettings.explain !== 'beside');
  for (let k = 1; k <= (eAll ? n : 1); k++) out.push(`e${k}`);
  if (flow === 'across') out.push('relation');
  return out;
}

/**
 * plan(cur, members, inView) -> L
 * cur: { frame, flow, frameSettings, flowSettings }
 * members: [{ key, slot }] in spec order (a zone's text shorthand first). inView(key) -> bool.
 */
export function plan(cur, members, inView = () => true) {
  const L = { frame: cur.frame || 'stack', flow: cur.flow || 'one', frameSettings: cur.frameSettings || {}, flowSettings: cur.flowSettings || {},
    header: [], footer: [], items: [], relation: null, visIn: false, compact: !!cur.kind && cur.kind !== 'content' };
  let n = L.flow === 'one' ? 1 : 0;
  for (const m of members) { const p = slotPart(m.slot); if (p.k) n = Math.max(n, p.k); }
  if (L.flow !== 'one') n = Math.max(2, Math.min(4, n));
  for (let k = 1; k <= n; k++) L.items.push({ v: null, e: null, c: null, vIn: false });
  for (const m of members) {
    const p = slotPart(m.slot);
    const on = inView(m.key);
    if (p.part === 'header' || p.part === 'footer') { if (on) L[p.part].push(m.key); continue; }
    if (p.part === 'free') { L.visIn = true; continue; } // placed by the author: the header and footer keep their edges
    if (p.part === 'relation') { L.relation = m.key; if (on) L.visIn = true; continue; }
    const it = L.items[p.k - 1];
    if (!it) continue;
    if (p.part === 'v') { it.v = m.key; if (on) { it.vIn = true; L.visIn = true; } }
    else if (on) { it[p.part] = m.key; L.visIn = true; }
  }
  return L;
}

const sumOf = (hs, g) => (hs.length ? hs.reduce((a, b) => a + b, 0) + g * (hs.length - 1) : 0);

/**
 * solve(L, G, measure, hug) -> { boxes, zones, over }. Every number in board units.
 * hug(key, width) -> the height a visual draws at that width (Infinity or 0: it takes all the room it gets).
 */
export function solve(L, G, measure = () => G.row, hug = () => Infinity) {
  const W = G.board.width, H = G.board.height, P = G.pad, gap = G.gap, mg = G.memberGap;
  const fs = L.frameSettings || {}, ws = L.flowSettings || {};
  const beside = L.frame === 'beside';
  const column = !beside && fs.header === 'column';
  const mirror = !!fs.mirror;
  const side = beside ? G.side.beside : column ? G.side.column : G.side.stack;
  const X0 = side, IW = W - 2 * side, Y0 = P, IH = H - 2 * P;
  const boxes = {}, zones = {};
  let over = 0;
  const share = typeof ws.share === 'number' ? ws.share : null; // the visual's part of the width beside its explanation
  const hts = (keys, w) => keys.map((k) => Math.max(0, Number(measure(k, w)) || 0));
  const stackAt = (keys, hs, x, y, w) => { let yy = y; keys.forEach((k, i) => { boxes[k] = [x, yy, w, hs[i]]; yy += hs[i] + mg; }); };

  // the flow of the items inside a box, as a centred flex column would lay it out: controls and words keep their
  // height, a visual takes the rest up to its own drawn height (hug), and the block is centred; withE: the
  // explanations live here (not in a beside frame's text column)
  function flow(x, y, w, h, withE) {
    const items = L.items, n = items.length;
    if (!n) return;
    const meas = (k, ww) => (k ? Math.max(0, Number(measure(k, ww)) || 0) : 0);
    const hg = (k, ww) => { const v = k ? Number(hug(k, ww)) : NaN; return v > 0 ? v : Infinity; };
    if (L.flow === 'down') {
      const anyE = withE && items.some((it) => it.e);
      const vw = anyE ? (w - gap) * (share ?? 1 - G.explainBeside) : w, ew = w - vw - gap;
      const rh = (h - gap * (n - 1)) / n;
      const rows = items.map((it) => {
        const ch = meas(it.c, vw), eh = withE ? meas(it.e, ew) : 0;
        const vh = Math.max(0, Math.min(rh - (ch ? ch + gap : 0), hg(it.v, vw)));
        return { it, ch, vh, h: Math.max(vh + (ch ? ch + gap : 0), Math.min(eh, rh)) };
      });
      let ry = y + (h - (rows.reduce((t, r) => t + r.h, 0) + gap * (n - 1))) / 2;
      for (const { it, ch, vh, h: hh } of rows) {
        const vy = ry + (hh - vh - (ch ? ch + gap : 0)) / 2;
        if (it.v) boxes[it.v] = [x, vy, vw, vh];
        if (it.c) boxes[it.c] = [x, vy + vh + gap, vw, ch];
        if (withE && it.e) boxes[it.e] = [x + vw + gap, ry, ew, hh];
        ry += hh + gap;
      }
      return;
    }
    if (L.flow === 'across') {
      const eBeside = withE && ws.explain === 'beside';
      const ew = eBeside && items[0].e ? (w - gap) * (share !== null ? 1 - share : G.explainRow || 0.3) : 0;
      const rowW = ew ? w - ew - gap : w;
      const rel = n === 2 && L.relation ? G.relation : 0;
      const iw = (rowW - gap * (n - 1) - (rel ? rel + gap : 0)) / n;
      const cRow = Math.max(0, ...items.map((it) => meas(it.c, iw)));
      const eRow = withE && !eBeside ? Math.max(0, ...items.map((it) => meas(it.e, iw))) : 0;
      const room = h - (cRow ? cRow + gap : 0) - (eRow ? eRow + gap : 0);
      over += Math.max(0, -room);
      const vh = Math.max(0, Math.min(room, Math.max(...items.map((it) => hg(it.v, iw)))));
      const y0 = y + Math.max(0, room - vh) / 2;
      items.forEach((it, i) => {
        const ix = x + i * (iw + gap) + (rel && i > 0 ? rel + gap : 0);
        if (it.v) boxes[it.v] = [ix, y0, iw, vh];
        if (it.c) boxes[it.c] = [ix, y0 + vh + gap, iw, cRow];
        if (withE && !eBeside && it.e) boxes[it.e] = [ix, y0 + vh + gap + (cRow ? cRow + gap : 0), iw, eRow];
      });
      if (rel) { const rh = Math.min(vh, meas(L.relation, rel) || vh); boxes[L.relation] = [x + iw + gap, y0 + (vh - rh) / 2, rel, rh]; }
      if (ew) boxes[items[0].e] = [x + rowW + gap, y, ew, h];
      return;
    }
    // one
    const it = items[0];
    const beside = withE && ws.explain === 'beside' && it.e;
    const vw = beside ? (w - gap) * (share ?? 1 - G.explainBeside) : w;
    const ch = meas(it.c, vw), eh = withE && !beside ? meas(it.e, w) : 0;
    const room = h - (ch ? ch + gap : 0) - (eh ? eh + gap : 0);
    over += Math.max(0, -room);
    const vh = Math.max(0, Math.min(room, hg(it.v, vw)));
    let yy = y + Math.max(0, room - vh) / 2;
    if (it.v) boxes[it.v] = [x, yy, vw, vh];
    yy += vh + gap;
    if (it.c) { boxes[it.c] = [x, yy, vw, ch]; yy += ch + gap; }
    if (beside) boxes[it.e] = [x + vw + gap, y, w - vw - gap, h];
    else if (withE && it.e) boxes[it.e] = [x, yy, w, eh];
  }

  // a column of zones: header (top), the visualisation (the rest), footer (foot); centred when nothing is in vis
  function column3(x, y, w, h, withHeader) {
    const hh = withHeader ? hts(L.header, w) : [], fh = hts(L.footer, w);
    const hH = sumOf(hh, mg), hF = sumOf(fh, mg);
    if (L.visIn) {
      const top = y + (hH ? hH + gap : 0);
      const vh = h - (hH ? hH + gap : 0) - (hF ? hF + gap : 0);
      over += Math.max(0, -vh);
      if (hH) { zones.header = [x, y, w, hH]; stackAt(L.header, hh, x, y, w); }
      if (hF) { zones.footer = [x, y + h - hF, w, hF]; stackAt(L.footer, fh, x, y + h - hF, w); }
      zones.vis = [x, top, w, Math.max(0, vh)];
      const before = new Set(Object.keys(boxes));
      flow(x, top, w, Math.max(0, vh), true);
      // a words board (intro, section, divider, feedback) keeps its block together, centred: the visualisation
      // takes only what it draws
      const vk = Object.keys(boxes).filter((k) => !before.has(k));
      if (L.compact && vk.length) {
        const t = Math.min(...vk.map((k) => boxes[k][1])), b = Math.max(...vk.map((k) => boxes[k][1] + boxes[k][3]));
        const vH = b - t, total = (hH ? hH + gap : 0) + vH + (hF ? hF + gap : 0);
        if (total < h) {
          const y0 = y + (h - total) / 2, dv = y0 + (hH ? hH + gap : 0) - t;
          for (const k of vk) boxes[k] = [boxes[k][0], boxes[k][1] + dv, boxes[k][2], boxes[k][3]];
          if (hH) { zones.header = [x, y0, w, hH]; stackAt(L.header, hh, x, y0, w); }
          zones.vis = [x, t + dv, w, vH];
          if (hF) { zones.footer = [x, t + dv + vH + gap, w, hF]; stackAt(L.footer, fh, x, t + dv + vH + gap, w); }
        }
      }
    } else {
      const total = hH + hF + (hH && hF ? gap : 0);
      let yy = y + (h - total) / 2;
      if (hH) { zones.header = [x, yy, w, hH]; stackAt(L.header, hh, x, yy, w); yy += hH + gap; }
      if (hF) { zones.footer = [x, yy, w, hF]; stackAt(L.footer, fh, x, yy, w); }
      over += Math.max(0, total - h);
      // where the visualisation will go when it comes into view
      const top = y + (hH ? hH + gap : 0), vh = h - (hH ? hH + gap : 0) - (hF ? hF + gap : 0);
      flow(x, top, w, Math.max(0, vh), true);
    }
  }

  if (!beside && !column) column3(X0, Y0, IW, IH, true);
  else if (column) {
    const cw = G.column, cx = mirror ? W - side - cw : side;
    const hh = hts(L.header, cw), hH = sumOf(hh, mg);
    if (hH) { zones.header = [cx, Y0, cw, IH]; stackAt(L.header, hh, cx, Y0 + Math.max(0, IH - hH) / 2, cw); }
    over += Math.max(0, hH - IH);
    const rx = mirror ? side : cx + cw + gap;
    column3(hH ? rx : X0, Y0, hH ? IW - cw - gap : IW, IH, false);
  } else {
    let y1 = Y0, H1 = IH;
    const top = fs.header === 'top';
    if (top) {
      const hh = hts(L.header, IW), hH = sumOf(hh, mg);
      if (hH) { zones.header = [X0, Y0, IW, hH]; stackAt(L.header, hh, X0, Y0, IW); y1 += hH + gap; H1 -= hH + gap; }
    }
    const iw = (IW - gap) * (typeof fs.split === 'number' ? fs.split : G.split[fs.split] || G.split.half), tw = IW - gap - iw;
    const ix = mirror ? X0 + tw + gap : X0, tx = mirror ? X0 : X0 + iw + gap;
    flow(ix, y1, iw, H1, false);
    zones.vis = [ix, y1, iw, H1];
    // the text column: header, the explanations sharing the middle, footer
    const hh = top ? [] : hts(L.header, tw), fh = hts(L.footer, tw);
    const hH = sumOf(hh, mg), hF = sumOf(fh, mg);
    const es = L.items.map((it) => it.e).filter(Boolean);
    if (es.length) {
      if (hH) { zones.header = [tx, y1, tw, hH]; stackAt(L.header, hh, tx, y1, tw); }
      if (hF) { zones.footer = [tx, y1 + H1 - hF, tw, hF]; stackAt(L.footer, fh, tx, y1 + H1 - hF, tw); }
      const my = y1 + (hH ? hH + gap : 0), mh = H1 - (hH ? hH + gap : 0) - (hF ? hF + gap : 0);
      over += Math.max(0, -mh);
      const eh = (Math.max(0, mh) - gap * (es.length - 1)) / es.length;
      es.forEach((k, i) => { boxes[k] = [tx, my + i * (eh + gap), tw, Math.max(0, eh)]; });
      zones.vis = [Math.min(ix, tx), y1, IW, H1];
    } else {
      const total = hH + hF + (hH && hF ? gap : 0);
      let yy = y1 + (H1 - total) / 2;
      if (hH) { zones.header = [tx, yy, tw, hH]; stackAt(L.header, hh, tx, yy, tw); yy += hH + gap; }
      if (hF) { zones.footer = [tx, yy, tw, hF]; stackAt(L.footer, fh, tx, yy, tw); }
      over += Math.max(0, total - H1);
    }
  }
  if (mirror && !beside && !column) {
    const flip = (b) => [W - b[0] - b[2], b[1], b[2], b[3]];
    for (const k of Object.keys(boxes)) boxes[k] = flip(boxes[k]);
    for (const k of Object.keys(zones)) zones[k] = flip(zones[k]);
  }
  const r = (b) => b.map((v) => Math.round(v * 100) / 100);
  for (const k of Object.keys(boxes)) boxes[k] = r(boxes[k]);
  for (const k of Object.keys(zones)) zones[k] = r(zones[k]);
  return { boxes, zones, over: Math.round(over * 100) / 100 };
}

// ---------- Node estimates (validate, router): the natural height of a member from type metrics ----------

const TEXT_ROLE = { title: 'heading', statement: 'statement', eyebrow: 'heading', cue: 'cue', caption: 'caption' };

/** The text component values a shorthand stands for: header { title, statement, eyebrow } / footer { cue }. */
export function shorthandValues(zone, content) {
  if (typeof content === 'string') return { role: zone === 'header' ? 'heading' : zone === 'footer' ? 'cue' : 'body', text: content };
  if (!content || typeof content !== 'object') return null;
  if (content.title !== undefined) return { role: 'heading', text: content.title, ...(content.eyebrow ? { term: content.eyebrow } : {}) };
  for (const k of ['cue', 'statement', 'caption']) if (content[k] !== undefined) return { role: TEXT_ROLE[k], text: content[k] };
  const t = content.line ?? content.text ?? content.body;
  return t === undefined ? null : shorthandValues(zone, t);
}

/** Lines of text at a role in a width: an estimate (0.52 em per character). */
export function textHeight(text, role, w, type) {
  const st = ((type || {}).ladder || {})[role] || { size: 24, line: 1.4 };
  const cpl = Math.max(4, Math.floor(w / (st.size * 0.52)));
  const lines = String(text || '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / cpl)), 0);
  return Math.ceil(lines * st.size * st.line);
}

/** estimate(comp, w, { G, type, card }) -> natural height for a member drawn from a component spec. */
export function estimate(c, w, { G, type, card } = {}) {
  const t = String(c.type || '').replace(/^type:/, '');
  const v = c.values || {};
  if (t === 'text') return textHeight(v.text, v.role || 'body', w, type);
  if (t === 'maths-text') return Math.max(1, (v.items || [v.text]).length) * ((G.heights || {})['maths-text'] || 48);
  if (t === 'list') return Math.max(1, (v.items || []).length) * 40;
  if (card && card.tier === 'domain') return G.headerMax;
  return (G.heights || {})[t] || G.row;
}
