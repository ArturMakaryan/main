/* Dragonlinq: mark the "Top 10" game slider so CSS can add the moving border only to it */
(function () {
  function mark() {
    document.querySelectorAll('[data-mj="widget-game-slider-container"]').forEach(function (c) {
      var t = c.querySelector('[data-mj="widget-game-slider-header"] p');
      if (t && t.textContent.trim() === 'Top 10') {
        if (!c.hasAttribute('data-dl-top10')) c.setAttribute('data-dl-top10', '');
      }
    });
  }
  function start() {
    mark();
    new MutationObserver(mark).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
