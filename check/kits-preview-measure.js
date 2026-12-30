// Runs in the page: what one guide card shows, in CSS pixels. Used by check/kits-preview-test.mjs.
//   panel   the preview; caption: the words above the board; ink: everything drawn except the caption
//   piece   a classic board: { board: what the slot shows of it, slot, smallest text }
//   text    the smallest drawn text
(() => {
  const PAINT = 'path,rect,circle,ellipse,line,polyline,polygon,text,image,use';
  const seen = (el, stop) => { for (let e = el; e && e !== stop; e = e.parentElement) { const s = e.ownerDocument.defaultView.getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
  const clear = (c) => !c || c === 'none' || c === 'transparent' || /, 0\)$/.test(c) || /\/ 0\)$/.test(c);
  const box = () => ({ l: 1e9, t: 1e9, r: -1e9, b: -1e9 });
  const grow = (b, r) => { b.l = Math.min(b.l, r.l); b.t = Math.min(b.t, r.t); b.r = Math.max(b.r, r.r); b.b = Math.max(b.b, r.b); };
  const plain = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  const out = (b) => (b.r < b.l ? null : { x: b.l, y: b.t, w: b.r - b.l, h: b.b - b.t });

  // walk(root, map, clip, skip) -> { ink, text }: map takes a rect of root's document to the page
  function walk(root, map, k, clip, skip) {
    const ink = box(); let text = Infinity, small = '';
    for (const el of root.querySelectorAll('*')) {
      if (skip && skip(el)) continue;
      const cs = el.ownerDocument.defaultView.getComputedStyle(el);
      const words = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      const svg = el.ownerSVGElement && el.matches(PAINT) && !el.closest('defs,clipPath,mask,symbol') && !(clear(cs.fill) && clear(cs.stroke));
      const solid = !el.ownerSVGElement && (el.matches('img,canvas') || !clear(cs.backgroundColor) || cs.backgroundImage !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && !clear(cs.borderTopColor)) || (parseFloat(cs.borderBottomWidth) > 0 && !clear(cs.borderBottomColor)));
      if (!words.length && !svg && !solid) continue;
      if (!seen(el, root.parentElement)) continue;
      let r = el.getBoundingClientRect();
      if (words.length && !svg && !solid) { const g = el.ownerDocument.createRange(); g.setStartBefore(words[0]); g.setEndAfter(words[words.length - 1]); r = g.getBoundingClientRect(); }
      if (r.width < 0.5 && r.height < 0.5) continue;
      const m = map(plain(r));
      const c = { l: Math.max(m.l, clip.l), t: Math.max(m.t, clip.t), r: Math.min(m.r, clip.r), b: Math.min(m.b, clip.b) };
      if (c.r < c.l || c.b < c.t) continue;
      grow(ink, c);
      if (words.length && r.height) {
        let scale = k; if (el.offsetHeight) scale = k * el.getBoundingClientRect().height / el.offsetHeight; else if (el.getScreenCTM) { const q = el.getScreenCTM(); scale = k * Math.hypot(q.a, q.b); }
        const px = parseFloat(cs.fontSize) * scale;
        if (px > 0.5 && px < text) { text = px; small = words[0].textContent.trim().slice(0, 40); }
      }
    }
    return { ink, text, small };
  }

  window.previewMeasure = (card) => {
    const panelEl = card.querySelector('.ccr-panel'), panel = plain(panelEl.getBoundingClientRect());
    const boardEl = panelEl.querySelector('.ccr-board') || panelEl;
    const head = [...boardEl.querySelectorAll('[data-slot=header],[data-text-slot=header]')].find((e) => e.textContent.trim());
    const cap = box();
    if (head) grow(cap, walk(head, (r) => r, 1, panel).ink);
    const inHead = (el) => el.closest('[data-slot=header],[data-text-slot=header]');
    const w = walk(boardEl, (r) => r, 1, panel, (el) => inHead(el) || el === boardEl || el.tagName === 'IFRAME');
    const res = { ink: w.ink, text: w.text, small: w.small };
    let piece = null;
    const frame = panelEl.querySelector('iframe');
    if (frame && frame.contentDocument) {
      const f = frame.getBoundingClientRect(), k = f.width / frame.offsetWidth;
      const map = (r) => ({ l: f.left + r.l * k, t: f.top + r.t * k, r: f.left + r.r * k, b: f.top + r.b * k });
      const slot = plain((frame.closest('.ccr-slot') || frame.parentElement).getBoundingClientRect());
      const win = plain(frame.parentElement.getBoundingClientRect());
      const clip = { l: Math.max(win.l, f.left), t: Math.max(win.t, f.top), r: Math.min(win.r, f.right), b: Math.min(win.b, f.bottom) };
      const b = frame.contentDocument.getElementById('board');
      const full = map(plain(b.getBoundingClientRect()));
      const inner = walk(b, map, k, { l: -1e9, t: -1e9, r: 1e9, b: 1e9 });
      const cut = Math.max(0, clip.l - full.l, clip.t - full.t, full.r - clip.r, full.b - clip.b);
      // the page's own captions and bars (.say, .steps ...) share class names with some boards: their hiding and their "Max" tag must stop at the board
      const fw = frame.contentWindow, leak = [...b.querySelectorAll('.top,.side,.panel,.teaches,.intro,.steps,.say,.mock,.err')].filter((e) => e.textContent.trim() && (fw.getComputedStyle(e).display === 'none' || /Max|Learner/.test(fw.getComputedStyle(e, '::before').content))).map((e) => String(e.className));
      piece = { leak: leak[0] || '', board: out(full), slot: out(slot), frame: { w: frame.offsetWidth, h: frame.offsetHeight, k }, doc: frame.contentWindow.innerWidth, cut, ink: out(inner.ink) };
      grow(res.ink, full); if (inner.text < res.text) { res.text = inner.text; res.small = inner.small; }
    } else {
      const cl = panelEl.querySelector('.ccr-classic-host');
      if (cl) piece = { slot: out(plain(cl.closest('.ccr-slot').getBoundingClientRect())), board: out(walk(cl, (r) => r, 1, panel).ink), classic: true };
    }
    return { panel: out(panel), caption: out(cap), ink: out(res.ink), text: res.text === Infinity ? null : res.text, small: res.small, piece };
  };
})();
