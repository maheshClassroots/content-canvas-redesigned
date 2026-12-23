/* Teacher page runtime (G06C01, G07P2C04): the page's hold on time and motion. Load BEFORE Content Canvas and the kit.
 * - window.AppAPI.later(fn, ms): the pause-aware timer the kit's pieces use for their waits (core: wait()).
 * - prefers-reduced-motion: the pieces and Canvas land every move at once when it reports "reduce" (kit core still()).
 *   The page reports "reduce" while TPMotion.still (the Still setting) or TPMotion.instant (a replay to a step) is on;
 *   otherwise it reports what the device says.
 * Nothing in the kit or in Content Canvas is changed: this only answers the two questions they already ask. */
(function (w) {
  'use strict';
  var M = w.TPMotion = { still: false, instant: false };
  var real = w.matchMedia ? w.matchMedia.bind(w) : null;
  w.matchMedia = function (q) {
    var base = real ? real(q) : { matches: false, media: q };
    if (!/prefers-reduced-motion/.test(q)) return base;
    var wantsReduce = /reduce/.test(q);
    return {
      media: q,
      get matches() { return (M.still || M.instant) ? wantsReduce : base.matches; },
      onchange: null,
      addListener: function () {}, removeListener: function () {},
      addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; }
    };
  };
  w.AppAPI = { later: function (fn, ms) { return setTimeout(fn, M.instant ? 0 : ms); } };
})(window);
