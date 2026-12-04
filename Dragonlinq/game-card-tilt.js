/* Dragonlinq: 3D tilt on game cards that follows the mouse.
   Sets CSS variables on [data-mj="widget-game-card"] and [data-mj="game-catalog-card"]; the styling lives in dragonlinq.css.
   Runs only on devices with a mouse/trackpad, and not when the visitor asks for reduced motion.
   The card is reset when the mouse moves off it, leaves the window, or the tab loses focus. */
(function () {
  if (window.__dlCardTilt) return;
  window.__dlCardTilt = true;
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var MAX = 10; // max tilt in degrees
  var SEL = '[data-mj="widget-game-card"], [data-mj="game-catalog-card"]';
  var cur = null;

  function reset(card) {
    card.classList.remove('dl-tilting');
    ['--dl-rx', '--dl-ry', '--dl-gx', '--dl-gy'].forEach(function (p) {
      card.style.removeProperty(p);
    });
  }

  function release() {
    if (cur) { reset(cur); cur = null; }
  }

  document.addEventListener('pointermove', function (e) {
    var card = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (cur && cur !== card) reset(cur);
    cur = card;
    if (!card) return;

    var r = card.getBoundingClientRect();
    var x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    var y = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);

    card.classList.add('dl-tilting');
    card.style.setProperty('--dl-ry', ((0.5 - x) * 2 * MAX).toFixed(2) + 'deg');
    card.style.setProperty('--dl-rx', ((y - 0.5) * 2 * MAX).toFixed(2) + 'deg');
    card.style.setProperty('--dl-gx', (x * 100).toFixed(1) + '%');
    card.style.setProperty('--dl-gy', (y * 100).toFixed(1) + '%');
  }, { passive: true });

  // Mouse left the window (no element it moved to), or into a game iframe, which gets no pointermove here.
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') release();
  });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', function () { if (document.hidden) release(); });
})();
