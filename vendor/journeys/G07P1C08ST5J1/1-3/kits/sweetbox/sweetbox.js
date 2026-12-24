/* sweetbox - the one sweet box of 1.4 to 1.7 (second review, H3, H9, H14): four equal parts, a lid on each, 12 sweets in a part
   in one arrangement, a ribbon while the box is closed. It keeps its look, place and size on every board. Tokens only. */
(function (w) {
  'use strict';
  var S = w.Stage;
  w.SweetBox = function (o) {
    var X = o.x || 182, Y = o.y || 22, W = 560, H = 122, P = W / 4, B = { x: X, y: Y, w: W, h: H, p: P, lids: [], trays: [], edges: [], sweets: [] };
    B.cx = function (i) { return X + P * (i + .5); };
    var root = B.root = S.g(null, {});
    for (var i = 0; i < 4; i++) {
      var tray = S.g(root, {}); S.el('rect', { x: X + i * P, y: Y, width: P, height: H, 'class': 'st-face', 'data-hue': 'gold' }, tray);
      var sw = S.g(tray, {});
      for (var k = 0; k < 12; k++) S.el('image', { href: 'kits/art/sweet.png', x: X + i * P + 7 + (k % 4) * 32, y: Y + 13 + Math.floor(k / 4) * 32, width: 30, height: 30 }, sw);
      var lid = S.g(root, {}); S.el('rect', { x: X + i * P, y: Y, width: P, height: H, 'class': 'st-base', 'data-hue': 'pink' }, lid);
      for (var d = 0; d < 15; d++) S.el('circle', { cx: X + i * P + 22 + (d % 5) * 24, cy: Y + 25 + Math.floor(d / 5) * 36, r: 2.5, 'class': 'st-face2', 'data-hue': 'pink' }, lid);
      B.trays.push(tray); B.sweets.push(sw); B.lids.push(lid);
    }
    B.cuts = [1, 2, 3].map(function (i) { return S.el('path', { d: 'M' + (X + i * P) + ' ' + Y + ' v' + H, 'class': 'st-line', 'data-hue': 'gold', style: 'stroke:var(--cc-surface);stroke-width:4' }, root); });
    S.el('rect', { x: X, y: Y, width: W, height: H, 'class': 'st-edge', 'data-hue': 'pink', style: 'stroke:var(--cc-base);stroke-width:5' }, root);
    B.ribbon = S.g(root, { 'data-hue': 'gold' }); S.el('rect', { x: X - 3, y: Y + H / 2 - 10, width: W + 6, height: 20, 'class': 'st-face2' }, B.ribbon); S.el('rect', { x: X + W / 2 - 10, y: Y - 3, width: 20, height: H + 6, 'class': 'st-face2' }, B.ribbon);
    S.el('path', { d: 'M' + (X + W / 2) + ' ' + (Y + H / 2) + ' q-44 -34 -48 0 q4 34 48 0 q44 -34 48 0 q-4 34 -48 0z', 'class': 'st-face2', style: 'stroke:var(--cc-ink);stroke-width:1.5' }, B.ribbon);
    // a part lit: a frame round it (green-free, the gold highlight's ring)
    B.ring = [0, 1, 2, 3].map(function (i) { return S.el('rect', { x: X + i * P + 1, y: Y + 1, width: P - 2, height: H - 2, 'class': 'st-edge', style: 'stroke:var(--cc-correct-mark);stroke-width:5' }, root); });
    B.braceP = S.brace(X, X + P, Y + H + 7, 'down', root); B.braceW = S.brace(X, X + W, Y + H + 56, 'down', root);
    B.open = function (i, still) { return S.all([S.show(B.trays[i], true), still ? S.hide(B.lids[i]) : S.gone(B.lids[i])]); };
    B.glow = function (i, on) { B.trays[i].firstChild.setAttribute('class', on ? 'st-face2' : 'st-face'); return Promise.resolve(); };
    B.lit = function (i, on) { return on === false ? S.gone(B.ring[i]) : S.show(B.ring[i]); };
    // the board's labels: 1/4 beside the first part, 12 sweets under it, the total under the whole box
    B.frac = function (from) { B.fr = S.line({ x: X - 30, y: Y + H / 2 }, [['f', '1/4', from ? { from: from } : {}]], !from && B.still); return B.fr.ready; };
    B.count = function () { B.ct = S.line({ x: B.cx(0), y: Y + H + 41 }, [['n', '12'], ['u', 'sweets']], B.still); return B.ct.ready; };
    B.total = function (terms) { B.tot = S.line({ x: X + W / 2, y: Y + H + 92 }, terms || [['T', 'Total number of sweets'], ['eq', '='], ['q', '?']], B.still); return B.tot.ready; };
    // the poses: 'closed' (the gift), 'clue' (one part open, its facts, the total asked), 'full' (all four open)
    B.pose = function (p) {
      S.hide(B.ring.concat([B.braceP, B.braceW]));
      if (p === 'closed') { S.hide(B.cuts.concat(B.trays)); return; }
      S.hide(B.ribbon); B.still = true; B.trays.forEach(function (t, i) { if (p === 'clue' && i) S.hide(t); else S.hide(B.lids[i]); });
      S.show([B.braceP, B.braceW], true); B.frac(); B.count(); if (p === 'clue') { B.total(); S.show(B.ring[0], true); }
    };
    return B;
  };
})(window);
