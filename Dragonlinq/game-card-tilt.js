/* Dragonlinq: 3D tilt on game cards that follows the mouse.
   Sets CSS variables on [data-mj="widget-game-card"] and [data-mj="game-catalog-card"]; the styling lives in dragonlinq.css.
   Runs only on devices with a mouse/trackpad. */
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var MAX = 10; // max tilt in degrees
  var SEL = '[data-mj="widget-game-card"], [data-mj="game-catalog-card"]';
  var cur = null;

  function reset(card) {
    card.classList.remove('dl-tilting');
    ['--dl-rx', '--dl-ry', '--dl-gx', '--dl-gy'].forEach(function (p) {
      card.style.removeProperty(p);
    });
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

  document.addEventListener('pointerleave', function () {
    if (cur) { reset(cur); cur = null; }
  });
})();
