/* Dragonlinq: small flames rising from the top of the mouse cursor.
   The cursor itself is the static fire cursor from dragonlinq.css; this only adds the rising flames,
   drawn on a click-through canvas. Calm flicker when the mouse is still, more flames while it moves.
   Off over text fields and game iframes, and on phones/tablets (mouse/trackpad devices only). */
(function () {
  if (window.__dlFireCursor) return;
  window.__dlFireCursor = true;
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]),textarea,select,[contenteditable="true"],[contenteditable=""]';
  var MAX = 160;           // max particles on screen
  var IDLE_RATE = 0.6;     // particles per frame while the mouse is still
  var MOVE_RATE = 0.12;    // extra particles per px moved

  var cv = document.createElement('canvas');
  cv.id = 'dl-fire-trail';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647';
  var ctx = cv.getContext('2d');
  var dpr = 1, W = 0, H = 0;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function mount() { document.body.appendChild(cv); size(); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  window.addEventListener('resize', size);

  var parts = [];
  var mx = -1, my = -1, lx = -1, ly = -1;
  var active = false, running = false, carry = 0;

  function spawn(x, y, boost) {
    if (parts.length >= MAX) return;
    var life = 32 + Math.random() * 28 * (boost ? 1.3 : 1); // frames
    parts.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + 1,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -(0.7 + Math.random() * 1.1) * (boost ? 1.2 : 1),
      r: 3.5 + Math.random() * 3.5,
      life: life,
      max: life,
      wob: Math.random() * 6.28
    });
  }

  // colour by age: white-yellow core -> orange -> deep red, fading out
  function colour(t, a) {
    var r = 255, g, b;
    if (t < 0.25) { g = 240 - t * 4 * 60; b = 170 - t * 4 * 150; }
    else if (t < 0.6) { g = 180 - (t - 0.25) / 0.35 * 110; b = 20; }
    else { r = 255 - (t - 0.6) / 0.4 * 80; g = 70 - (t - 0.6) / 0.4 * 50; b = 10; }
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(3) + ')';
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);

    if (active && mx >= 0) {
      var moved = lx < 0 ? 0 : Math.min(Math.hypot(mx - lx, my - ly), 80);
      carry += IDLE_RATE + moved * MOVE_RATE;
      while (carry >= 1) { spawn(mx, my, moved > 2); carry -= 1; }
      lx = mx; ly = my;
    }

    ctx.globalCompositeOperation = 'lighter';
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= 1;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      var t = 1 - p.life / p.max;          // 0 = just born, 1 = gone
      p.wob += 0.25;
      p.x += p.vx + Math.sin(p.wob) * 0.25;
      p.y += p.vy;
      p.vy *= 0.985;
      var rad = p.r * (1 - t * 0.75);
      var a = t < 0.1 ? t * 10 : 1 - (t - 0.1) / 0.9;
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 2.2);
      g.addColorStop(0, colour(t, 0.9 * a));
      g.addColorStop(0.4, colour(Math.min(t + 0.15, 1), 0.45 * a));
      g.addColorStop(1, colour(1, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      // teardrop-ish flame: taller than wide
      ctx.ellipse(p.x, p.y, rad * 1.4, rad * 2.2, 0, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    if (active || parts.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    var t = e.target && e.target.closest ? e.target : null;
    active = !(t && (t.tagName === 'IFRAME' || t.closest(TEXT)));
    mx = e.clientX; my = e.clientY;
    if (lx < 0) { lx = mx; ly = my; }
    start();
  }, { passive: true });

  function stop() { active = false; lx = ly = -1; }
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') stop();
  });
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
})();
