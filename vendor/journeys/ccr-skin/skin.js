/* ccr skin, the script half (vendor/journeys/ccr-skin): marks the unknown "?" of a math line as a ccr blank, and in host
   mode (?in=ccr, inside a ccr card) keeps only the board. Nothing here changes a step, a line or a timing. */
(function () {
  'use strict';
  if (/[?&]in=ccr\b/.test(location.search)) document.documentElement.classList.add('ccr-host');
  function mark(root) {
    (root.querySelectorAll ? root.querySelectorAll('.st-t') : []).forEach(function (t) {
      var on = t.textContent.trim() === '?';
      if (on) t.setAttribute('data-ccr-blank', ''); else t.removeAttribute('data-ccr-blank');
    });
  }
  function start() {
    var board = document.querySelector('.cc-board'); if (!board) return;
    mark(board);
    new MutationObserver(function () { mark(board); }).observe(board, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
