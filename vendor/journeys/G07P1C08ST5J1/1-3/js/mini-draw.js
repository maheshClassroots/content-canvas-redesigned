/* mini-draw.js - tiny SVG helpers for journey-kit mini-applets (bar model: equal parts, one whole the same
   size throughout; colours from Content Canvas tokens through CSS classes). Nothing here moves or styles a
   state of its own: show() is the stage moves bringIn / leave and pulse() is the figure's attention state
   (applet-canvas-05-states-from-the-component, applet-canvas-10-stage-moves). */
(function (w) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function svg(board) {
    var s = el('svg', { class: 'mini', viewBox: '0 0 924 519.75', role: 'img' });
    board.appendChild(s); return s;
  }
  function group(parent, attrs) { return el('g', attrs || {}, parent); }
  function text(parent, x, y, str, cls, attrs) {
    var t = el('text', Object.assign({ x: x, y: y, class: 'lbl ' + (cls || ''), 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, attrs || {}), parent);
    t.textContent = str; return t;
  }
  // a bar of n equal parts; returns {g, parts:[rect]}
  function bar(parent, x, y, width, height, n, opts) {
    opts = opts || {};
    var g = group(parent, opts.cls ? { class: opts.cls } : {});
    var parts = [];
    for (var i = 0; i < n; i++) {
      parts.push(el('rect', { x: x + i * width / n, y: y, width: width / n, height: height, class: 'part' + (opts.tap ? ' tap' : ''), 'data-i': i, rx: 0 }, g));
    }
    return { g: g, parts: parts };
  }
  function shade(b, k) { b.parts.forEach(function (p, i) { p.classList.toggle('on', i < k); }); }
  // stacked fraction label
  function frac(parent, x, y, num, den, cls, size) {
    var big = size !== 'mid', dy = big ? 27 : 20, half = big ? 24 : 18;
    var g = group(parent, cls ? { class: cls } : {});
    text(g, x, y - dy, String(num), (big ? 'big' : 'mid') + ' strong');
    el('line', { x1: x - half, x2: x + half, y1: y, y2: y, 'stroke-width': 3, style: 'stroke:var(--cc-ink)' }, g);
    text(g, x, y + dy + 2, String(den), (big ? 'big' : 'mid') + ' strong');
    return g;
  }
  var CC = w.ContentCanvas;
  // show / hide a stage object: ContentCanvas.bringIn / leave; resolves when it rests.
  function show(node, on) { return node ? (on === false ? CC.leave(node) : CC.bringIn(node)) : Promise.resolve(); }
  // point at a figure: its attention state (the stroke swells twice); clear it with setState(node, 'default').
  function pulse(node) {
    if (!node) return;
    if (!node.dataset.ccKind) node.dataset.ccKind = 'figure';
    CC.setState(node, 'default');
    requestAnimationFrame(function () { CC.setState(node, 'attention'); });
  }
  w.MiniDraw = { el: el, svg: svg, group: group, text: text, bar: bar, shade: shade, frac: frac, show: show, pulse: pulse };
})(window);
