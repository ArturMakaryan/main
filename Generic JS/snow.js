(() => {
  if (window.__genericSnow) {
    return;
  }
  window.__genericSnow = true;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) {
    return;
  }

  // ---- Tuning ---------------------------------------------------------
  // Screen px² per flake (lower = more snow), and a hard cap.
  const AREA_PER_FLAKE = 2600;
  const MAX_FLAKES = 420;
  // Depth range of the "camera" (1 = near the screen, larger = farther).
  const NEAR = 0.45;
  const FAR = 14;
  // Depth that is in sharp focus; flakes nearer/farther get blurrier.
  const FOCUS = 3.4;
  const BLUR = 9;
  // Distance at which far flakes have faded to half strength.
  const HAZE = 12;
  // Pages where the snow is switched off (the wheel flickers under a
  // full-screen canvas in Chrome on Windows notebooks). The address differs
  // per site (/wheel, /wheelprize, ...), so also look for the wheel itself.
  const OFF_PAGES = /\/wheel[^/]*(\/|$)/i;
  const OFF_ELEMENT = '[class*="wheelWrapper_"]';
  // ---------------------------------------------------------------------

  const SPRITE = 48;
  const SHAPES = 7;
  const BLUR_STEPS = 4;

  const canvas = document.createElement("canvas");
  canvas.dataset.mj = "snow";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    zIndex: "9999",
    pointerEvents: "none",
  });

  const ctx = canvas.getContext("2d");
  const random = (min, max) => min + Math.random() * (max - min);

  // Each shape is a small clump of soft blobs, pre-rendered at a few
  // blur levels. The last level is a plain round "bokeh" disc.
  const drawSprite = (blobs, step) => {
    const sprite = document.createElement("canvas");
    sprite.width = SPRITE;
    sprite.height = SPRITE;
    const g = sprite.getContext("2d");
    const c = SPRITE / 2;

    if (step === BLUR_STEPS - 1) {
      const disc = g.createRadialGradient(c, c, 0, c, c, c);
      disc.addColorStop(0, "rgba(255,255,255,0.8)");
      disc.addColorStop(0.6, "rgba(255,255,255,0.75)");
      disc.addColorStop(0.85, "rgba(255,255,255,0.3)");
      disc.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = disc;
      g.fillRect(0, 0, SPRITE, SPRITE);
      return sprite;
    }

    g.globalCompositeOperation = "lighter";
    const spread = c * (0.5 - step * 0.12);
    blobs.forEach(([bx, by, weight]) => {
      const x = c + bx * spread;
      const y = c + by * spread;
      const radius = c * (0.3 + weight * 0.2) * (1 + step * 0.75);
      const blob = g.createRadialGradient(x, y, 0, x, y, radius);
      blob.addColorStop(0, `rgba(255,255,255,${0.95 - step * 0.25})`);
      blob.addColorStop(0.35 - step * 0.08, `rgba(255,255,255,${0.7 - step * 0.2})`);
      blob.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = blob;
      g.fillRect(0, 0, SPRITE, SPRITE);
    });
    return sprite;
  };

  const sprites = Array.from({ length: SHAPES }, () => {
    const blobs = Array.from({ length: 3 + Math.floor(Math.random() * 4) }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random());
      return [Math.cos(angle) * dist, Math.sin(angle) * dist, Math.random()];
    });
    return Array.from({ length: BLUR_STEPS }, (_, step) => drawSprite(blobs, step));
  });

  let width = 0;
  let height = 0;
  let ratio = 1;
  let lens = 900; // perspective factor: screen px per world unit at depth 1
  let flakes = [];
  let clock = random(0, 40);
  let lastTime = 0;
  let frameId = 0;
  const gust = { start: -100, length: 5, power: 0, next: clock + random(12, 28) };

  // Sample depth so far flakes are more common, like a real snowfall.
  const pickDepth = () => {
    const k = 1.3;
    const a = NEAR ** k;
    const b = FAR ** k;
    return (a + Math.random() * (b - a)) ** (1 / k);
  };

  const createFlake = (startAnywhere) => {
    const mm = 1.6 + Math.random() ** 2.2 * 5.4; // real flake size, mostly small
    return {
      x: random(-0.08, 1.08) * width,
      y: startAnywhere ? random(-0.05, 1.02) * height : -random(8, 60),
      z: pickDepth(),
      mm,
      fall: 0.62 + mm * 0.045 + random(-0.08, 0.1), // bigger flakes fall a bit faster
      flutter: random(0.03, 0.13),
      beat: random(0.35, 1.1) * Math.PI * 2,
      phase: random(0, Math.PI * 2),
      shape: Math.floor(Math.random() * SHAPES),
      light: random(0.78, 1),
    };
  };

  const targetCount = () =>
    Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));

  const resize = () => {
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    lens = Math.max(width, height) * 0.95;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    const count = targetCount();
    if (flakes.length > count) {
      flakes.length = count;
    }
    while (flakes.length < count) {
      flakes.push(createFlake(true));
    }
  };

  // Global breeze: steady drift + slow swell + an occasional gust that
  // rises and falls over a few seconds (sometimes blowing the other way).
  const breeze = (t) => {
    if (t > gust.next) {
      gust.start = t;
      gust.length = random(4, 7);
      gust.power = random(0.5, 1.2) * (Math.random() < 0.3 ? -0.6 : 1);
      gust.next = t + random(26, 44);
    }
    const progress = (t - gust.start) / gust.length;
    const gustNow =
      progress > 0 && progress < 1 ? Math.sin(progress * Math.PI) ** 2 * gust.power : 0;
    return 0.16 + Math.sin(t * 0.21) * 0.12 + Math.sin(t * 0.153 + 1.3) * 0.1 + gustNow;
  };

  const draw = (dt) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const wind = breeze(clock);
    const count = targetCount();

    // Walk backwards so removing a flake mid-loop is safe.
    for (let i = flakes.length - 1; i >= 0; i -= 1) {
      const f = flakes[i];
      const scale = lens / f.z; // perspective: near = big and fast

      // Turbulence field: neighbouring flakes share swirls.
      const swirl = Math.sin(
        f.x * 0.0041 + clock * 0.47 + Math.sin(f.y * 0.0033 - clock * 0.21) * 1.7
      );
      const lift = Math.sin(f.x * 0.0027 - clock * 0.31 + f.y * 0.0019);

      const vx =
        (wind + swirl * 0.2 + Math.sin(clock * f.beat + f.phase) * f.flutter) * scale;
      const vy =
        f.fall * (1 + lift * 0.14 + Math.sin(clock * f.beat * 0.5 + f.phase) * 0.06) * scale;
      f.x += vx * dt;
      f.y += vy * dt;

      const size = Math.max(0.8, (f.mm / 1000) * scale);

      if (f.y - size > height + 30) {
        if (flakes.length > count) {
          flakes.splice(i, 1);
        } else {
          flakes[i] = createFlake(false);
        }
        continue;
      }
      if (f.x < -width * 0.1) {
        f.x += width * 1.2;
      } else if (f.x > width * 1.1) {
        f.x -= width * 1.2;
      }

      // Depth of field: blur grows away from the focus distance.
      const blur = BLUR * Math.abs(1 / f.z - 1 / FOCUS);
      const spread = Math.hypot(size, blur);
      const streak = Math.min(140, Math.hypot(vx, vy) / 90); // motion blur
      const blurRatio = blur / size;
      const step = blurRatio > 2.2 ? 3 : blurRatio > 1.1 ? 2 : blurRatio > 0.5 ? 1 : 0;

      const haze = 1 / (1 + (f.z / HAZE) ** 2);
      const twinkle = 0.86 + Math.sin(clock * (2.1 + f.beat * 0.6) + f.phase * 3) * 0.14;
      const alpha =
        f.light *
        haze *
        twinkle *
        (size / spread) ** 1.2 * // light spreads out when out of focus
        (spread / (spread + streak)) ** 0.65 * // and when smeared by motion
        (step === 3 ? 0.55 : 1);
      if (alpha < 0.012) {
        continue;
      }

      // Rotate the sprite to the direction of travel and stretch it.
      const drawn = spread * (step === 3 ? 1.15 : 2.1);
      const angle = Math.atan2(vy, vx) - Math.PI / 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const sx = drawn / SPRITE;
      const sy = (drawn + streak) / SPRITE;
      ctx.setTransform(
        ratio * cos * sx,
        ratio * sin * sx,
        -ratio * sin * sy,
        ratio * cos * sy,
        ratio * f.x,
        ratio * f.y
      );
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(sprites[f.shape][step], -SPRITE / 2, -SPRITE / 2);
    }

    while (flakes.length < count) {
      flakes.push(createFlake(false));
    }
    ctx.globalAlpha = 1;
  };

  const tick = (time) => {
    const dt = Math.min(0.05, lastTime ? (time - lastTime) / 1000 : 0.016);
    lastTime = time;
    clock += dt;
    draw(dt);
    frameId = requestAnimationFrame(tick);
  };

  const isOffPage = () =>
    OFF_PAGES.test(window.location.pathname) ||
    document.querySelector(OFF_ELEMENT) !== null;

  const start = () => {
    if (!frameId && !document.hidden && !isOffPage()) {
      lastTime = 0;
      frameId = requestAnimationFrame(tick);
    }
  };

  const stop = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
  };

  // The site changes pages without reloading, so keep checking the URL.
  const syncPage = () => {
    if (isOffPage()) {
      stop();
      canvas.remove();
    } else if (!canvas.isConnected) {
      document.body.appendChild(canvas);
      resize();
      start();
    }
  };

  const mount = () => {
    syncPage();
    setInterval(syncPage, 250);
  };

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  if (document.body) {
    mount();
  } else {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  }
})();
