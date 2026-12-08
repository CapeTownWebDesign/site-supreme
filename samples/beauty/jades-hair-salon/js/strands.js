/* ==========================================================================
   STRANDS
   Flowing hair drawn on canvas, used in two places:

   1. Hero      long champagne hair falling down the right of the masthead.
                Most strands sit behind the JADE'S wordmark (#hero-back);
                one in five is drawn on #hero-front so it crosses the
                letters. Strands grow in once on load.
   2. Mirror    the arched mirror in the colour studio; the level picker
                recolours it.

   Each instance pauses when off-screen, when the tab is hidden, or when the
   visitor prefers reduced motion (a still frame is drawn instead).

   Expects in the page:
     #top, #hero-back, #hero-front        hero section and its two canvases
     #glass, #strands, #shade-caption     mirror wrapper, canvas, caption
     input[name="shade"]                  radios carrying data-hex, data-name
   ========================================================================== */

(function () {
  'use strict';

  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var STEPS = 48, STILL_TIME = 2.2, GROW_MS = 2400;

  var toRgb = function (hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  var lin = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  var lum = function (c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); };
  var mix = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };

  // Seeded PRNG so the strands look the same on every load.
  var prng = function (seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Shapes return [x, y] as fractions of the canvas for strand `st`
  // at position t (0 = root, 1 = tip).
  var SHAPES = {
    // Hair falling from above the frame and lifting to the left, as if
    // caught by the Cape wind.
    fall: function (st, t, time, W) {
      var wide = W >= 720;
      var root = wide ? 0.74 : 0.66;
      var spread = (wide ? 0.08 : 0.16) + (wide ? 0.46 : 0.78) * Math.pow(t, 0.9);
      var drift = -(wide ? 0.2 : 0.12) * t * t;
      var sway = Math.sin(t * 2.6 + 0.4 + time * 0.18) * 0.06 * Math.min(1, t * 1.4);
      var ripple = Math.sin(t * 8 + st.ph * 2 + time * 0.45) * 0.012 * st.amp * t
                 + Math.sin(t * 15 + st.ph * 3 - time * 0.35) * 0.005 * st.amp * t;
      return [root + drift + sway + st.u * 0.5 * spread + ripple, -0.08 + t * 1.14];
    },
    // A single fall of hair down the middle of the arched mirror.
    mirror: function (st, t, time) {
      var spread = 0.10 + 0.62 * Math.pow(t, 0.85);
      var sway = Math.sin(t * 3.1 + 0.6 + time * 0.22) * 0.11 * Math.min(1, t * 1.6);
      var ripple = Math.sin(t * 8 + st.ph * 2 + time * 0.5) * 0.014 * st.amp * t
                 + Math.sin(t * 14 + st.ph * 3 - time * 0.4) * 0.006 * st.amp * t;
      return [0.5 + sway + st.u * 0.5 * spread + ripple, -0.04 + t * 1.1];
    }
  };

  var create = function (o) {
    var canvases = [o.back, o.front].filter(Boolean);
    if (!(o.box && o.back && o.back.getContext)) return null;
    var ctxs = canvases.map(function (c) { return c.getContext('2d'); });
    var shape = SHAPES[o.shape];
    var rand = prng(o.seed);

    var strands = [];
    for (var i = 0; i < o.count; i++) {
      strands.push({
        u: (i / (o.count - 1)) * 2 - 1 + (rand() - 0.5) * 0.02,
        ph: i * 0.028 + rand() * 0.5,
        amp: 0.7 + rand() * 0.6,
        tone: rand(),
        alpha: 0.5 + rand() * 0.4,
        w: 0.7 + rand() * 0.8,
        sheen: i % 11 === 5,
        layer: ctxs.length > 1 && i % 5 === 2 ? 1 : 0,
        delay: rand() * 0.35
      });
    }

    var target = toRgb(o.color), current = target.slice();
    var W = 0, H = 0;
    var size = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = o.box.clientWidth; H = o.box.clientHeight;
      canvases.forEach(function (c, n) {
        c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
        ctxs[n].setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    };

    var draw = function (time, grow) {
      ctxs.forEach(function (ctx) { ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; });
      for (var s = 0; s < strands.length; s++) {
        var st = strands[s];
        var len = grow >= 1 ? 1 : Math.max(0, Math.min(1, grow * 1.35 - st.delay));
        if (len <= 0) continue;
        var ctx = ctxs[st.layer];
        var c = st.sheen ? mix(current, [255, 248, 235], 0.45)
              : st.tone > 0.5 ? mix(current, [255, 246, 232], (st.tone - 0.5) * 0.7)
              : mix(current, [10, 4, 10], (0.5 - st.tone) * 0.8);
        ctx.strokeStyle = 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (st.sheen ? 0.55 : st.alpha) + ')';
        ctx.lineWidth = st.sheen ? 2.2 : st.w;
        ctx.beginPath();
        var n = Math.max(1, Math.round(STEPS * easeOut(len)));
        for (var k = 0; k <= n; k++) {
          var p = shape(st, k / STEPS, time, W);
          if (k === 0) ctx.moveTo(p[0] * W, p[1] * H); else ctx.lineTo(p[0] * W, p[1] * H);
        }
        ctx.stroke();
      }
    };

    var t0 = performance.now(), born = 0, last = 0, running = false, visible = true;
    var growth = function (now) {
      if (!o.grow || motion.matches) return 1;
      if (!born) born = now;
      return easeOut(Math.min(1, (now - born) / GROW_MS));
    };
    var frame = function (now) {
      if (!running) return;
      requestAnimationFrame(frame);
      if (now - last < 33) return; // ~30fps cap
      last = now;
      for (var j = 0; j < 3; j++) current[j] += (target[j] - current[j]) * 0.12;
      draw((now - t0) / 1000, growth(now));
    };
    var still = function () { current = target.slice(); draw(STILL_TIME, 1); };
    var play = function () {
      var want = !motion.matches && visible && !document.hidden;
      if (want && !running) { running = true; requestAnimationFrame(frame); }
      if (!want) running = false;
    };

    size();
    if (motion.matches || !o.grow) still();

    if (window.ResizeObserver) {
      new ResizeObserver(function () { size(); if (!running) still(); }).observe(o.box);
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; play(); }).observe(o.box);
    }
    document.addEventListener('visibilitychange', play);
    if (motion.addEventListener) {
      motion.addEventListener('change', function () { if (motion.matches) { running = false; still(); } else { play(); } });
    }
    play();

    return {
      setColor: function (hex) {
        target = toRgb(hex);
        if (!running) still();
      }
    };
  };

  /* ---- 1. Hero ---- */
  create({
    box: document.getElementById('top'),
    back: document.getElementById('hero-back'),
    front: document.getElementById('hero-front'),
    shape: 'fall', count: 200, seed: 7, color: '#D2B27A', grow: true
  });

  /* ---- 2. Colour studio mirror ---- */
  var glass = document.getElementById('glass');
  var caption = document.getElementById('shade-caption');
  var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="shade"]'));
  if (!(glass && radios.length)) return;

  var start = radios.filter(function (r) { return r.checked; })[0] || radios[0];
  var mirror = create({
    box: glass,
    back: document.getElementById('strands'),
    shape: 'mirror', count: 132, seed: 11, color: start.getAttribute('data-hex'), grow: false
  });
  if (!mirror) return;

  var pick = function (r) {
    var hex = r.getAttribute('data-hex');
    mirror.setColor(hex);
    glass.setAttribute('data-tone', lum(toRgb(hex)) > 0.26 ? 'dark' : 'light');
    if (caption) caption.textContent = 'Level ' + r.value + ', ' + r.getAttribute('data-name');
  };
  radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) pick(r); }); });
  pick(start);
})();
