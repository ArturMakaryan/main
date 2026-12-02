(() => {
  if (window.__waliawinSnow) {
    return;
  }
  window.__waliawinSnow = true;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) {
    return;
  }

  // Tuning: flakes per 100,000 px² of screen, capped for big monitors.
  const DENSITY = 2.2;
  const MAX_FLAKES = 70;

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
  let width = 0;
  let height = 0;
  let flakes = [];
  let wind = 0;
  let windTarget = 0;
  let lastTime = 0;
  let frameId = 0;

  const random = (min, max) => min + Math.random() * (max - min);

  // depth 0 = far (tiny, faint, slow), 1 = near (bigger, brighter, faster)
  const createFlake = (startAnywhere) => {
    const depth = Math.random() ** 1.6;
    return {
      x: random(0, width),
      y: startAnywhere ? random(0, height) : random(-20, -4),
      radius: 0.6 + depth * 1.8,
      speed: 14 + depth * 34 + random(-4, 4),
      alpha: 0.25 + depth * 0.5,
      swayAmount: random(6, 18) * (0.5 + depth),
      swaySpeed: random(0.4, 1.1),
      phase: random(0, Math.PI * 2),
      depth,
    };
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.min(
      MAX_FLAKES,
      Math.round(((width * height) / 100000) * DENSITY)
    );
    while (flakes.length < count) {
      flakes.push(createFlake(true));
    }
    flakes.length = count;
  };

  const tick = (time) => {
    const dt = Math.min((time - lastTime) / 1000 || 0, 0.05);
    lastTime = time;

    // Slowly changing breeze shared by all flakes.
    if (Math.random() < 0.004) {
      windTarget = random(-12, 12);
    }
    wind += (windTarget - wind) * dt * 0.5;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#fff";

    for (let i = 0; i < flakes.length; i += 1) {
      const flake = flakes[i];
      flake.phase += flake.swaySpeed * dt;
      flake.y += flake.speed * dt;
      flake.x +=
        (Math.cos(flake.phase) * flake.swayAmount * flake.swaySpeed +
          wind * (0.4 + flake.depth)) *
        dt;

      if (flake.y - flake.radius > height) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (flake.x < -10) {
        flake.x = width + 10;
      } else if (flake.x > width + 10) {
        flake.x = -10;
      }

      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    frameId = requestAnimationFrame(tick);
  };

  const start = () => {
    if (!frameId) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(tick);
    }
  };

  const stop = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
  };

  const mount = () => {
    document.body.appendChild(canvas);
    resize();
    start();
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
