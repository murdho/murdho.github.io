(function () {
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* --- Toast --------------------------------------------------------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function whisper(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }

  var copy = document.querySelector('[data-copy-email]');
  var email = document.querySelector('.email');
  copy.dataset.copyEmail = email.value;
  copy.hidden = false;
  email.hidden = true;
  copy.addEventListener('click', async function (e) {
    dropRipple(e.clientX, e.clientY, 1);
    try {
      await navigator.clipboard.writeText(email.value);
      whisper('copied ' + email.value);
    } catch {
      // The browser may block clipboard access or lack the API altogether.
      email.hidden = false;
      email.focus();
      email.select();
      whisper('email selected · copy manually');
    }
  });
  email.addEventListener('blur', function () { email.hidden = true; });

  document.querySelector('.cat').hidden = false;
  var meowBtn = document.getElementById('meow');
  var meowBadge = document.getElementById('meow-badge');
  var milestoneTray = document.getElementById('milestone-tray');
  var meowsLayer = document.getElementById('meows');
  var vesselEl = document.querySelector('.vessel');
  if (meowsLayer) {
    var notes = ['meow.', 'mrrp~', 'purr.', 'mew.', 'prrr~', 'miau.', 'mjau~', 'nya~', 'meow~', 'purrr.', 'prrt~'];
    var tints = ['var(--gold)', 'var(--foam)', 'var(--cream)', 'var(--coral)'];
    var UINT16_MAX = 0xffff;
    var SPECIALS = [7, 11, 27, 42, 67, 69, 100, 111, 222, 333, 420, 444, 555, 666, 777, 888, 999, 1111, 1337, UINT16_MAX];
    var lastNote = -1;
    var meowClicks = 0;
    var trayOpen = false;
    var milestoneTimers = [];
    var ambientTimer = null;

    function resetAmbient(delay) {
      if (REDUCED) return;
      clearTimeout(ambientTimer);
      ambientTimer = setTimeout(function () {
        ambientTimer = null;
        if (!document.hidden && !trayOpen) countMeow();
        if (!ambientTimer) resetAmbient();
      }, typeof delay === 'number' ? delay : (6200 + Math.random() * 4000));
    }

    function pickSpot() {
      // Sample the whole pond. Leave room for the upward drift of each note.
      var blocked = [];
      // The footer labels sit in the middle of larger touch targets.
      document.querySelectorAll('footer > *').forEach(function (el) {
        var r = el.getBoundingClientRect();
        blocked.push({ left: r.left, right: r.right, top: r.top + 10, bottom: r.bottom });
      });
      var profile = vesselEl.getBoundingClientRect();
      var icons = vesselEl.querySelector('nav svg').getBoundingClientRect();
      blocked.push({ left: profile.left, right: profile.right, top: profile.top, bottom: icons.bottom });

      // Keep the eyes visible, even when the sides of the painting are cropped.
      var art = document.querySelector('.scene').getBoundingClientRect();
      var tall = innerWidth <= innerHeight;
      var eyeY = art.top + art.height * (tall ? .224 : .47);
      blocked.push({
        left: art.left + art.width * (tall ? .42 : .64),
        right: art.left + art.width * (tall ? .61 : .77),
        top: eyeY - 10, bottom: eyeY + 10
      });
      var active = Array.from(meowsLayer.children, function (el) {
        return { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth };
      });
      var best, bestScore = -Infinity;
      // A stratified sample also finds the narrow strip below the icons on phones.
      var start = Math.random();
      // Visit all 48 height bands in a scattered order (19 is coprime to 48).
      for (var i = 0; i < 48; i++) {
        var x = 46 + Math.random() * (innerWidth - 92);
        var y = 40 + ((start + i * 19 / 48) % 1) * (innerHeight - 66);
        var covered = blocked.some(function (r) {
          return x > r.left - 44 && x < r.right + 44 && y > r.top - 18 && y < r.bottom + 34;
        });
        // Prefer open space without always picking the farthest corner.
        var score = 2;
        for (var j = 0; j < active.length; j++) {
          var other = active[j];
          score = Math.min(score, Math.max(Math.abs(x - other.x) / (44 + other.width / 2),
                                           Math.abs(y - other.y) / 52));
        }
        if (covered) score -= 3;
        if (score > bestScore) {
          best = { x: x, y: y };
          bestScore = score;
        }
        if (score === 2) break;
      }
      return best;
    }

    function spawnMeow(custom) {
      if (trayOpen) return;
      var opts = custom || {};
      var text = opts.text;
      if (!text) {
        var idx = Math.floor(Math.random() * notes.length);
        if (idx === lastNote) idx = (idx + 1) % notes.length;
        lastNote = idx;
        text = notes[idx];
      }

      var spot = (typeof opts.x === 'number' && typeof opts.y === 'number')
        ? { x: opts.x, y: opts.y }
        : pickSpot();
      var dur = opts.dur || (2100 + Math.floor(Math.random() * 900));
      var rot = (typeof opts.rot === 'number' ? opts.rot : ((Math.random() - 0.5) * 9)).toFixed(1) + 'deg';

      var pop = document.createElement('span');
      pop.className = 'meow-pop' + (opts.special ? ' is-special' : '');
      pop.textContent = text;
      if (opts.bits) pop.appendChild(opts.bits);
      pop.style.left = spot.x.toFixed(1) + 'px';
      pop.style.top = spot.y.toFixed(1) + 'px';
      pop.style.setProperty('--m-tint', opts.tint || tints[Math.floor(Math.random() * tints.length)]);
      pop.style.setProperty('--m-rot', rot);
      pop.style.setProperty('--m-dur', dur + 'ms');
      meowsLayer.appendChild(pop);
      // Keep the rest of the burst when a milestone appears.
      if (opts.special) {
        var width = pop.offsetWidth;
        meowsLayer.querySelectorAll('.meow-pop:not(.is-special)').forEach(function (el) {
          if (Math.abs(el.offsetTop - spot.y) < 52 &&
              Math.abs(el.offsetLeft - spot.x) < (width + el.offsetWidth) / 2 + 6) el.remove();
        });
      }

      dropRipple(spot.x, spot.y, opts.ripple || 1.05);
      spawnBubbles(spot.x, spot.y, opts.bubbles || 4);

      setTimeout(function () {
        if (pop.parentNode) pop.parentNode.removeChild(pop);
      }, dur + 80);
    }

    function flashClass(el, cls, ms) {
      if (!el || REDUCED) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      setTimeout(function () { el.classList.remove(cls); }, ms);
    }

    function burstRipples(n, strength) {
      for (var i = 0; i < n; i++) {
        (function (k) {
          setTimeout(function () {
            var s = { x: Math.random() * innerWidth, y: Math.random() * innerHeight };
            dropRipple(s.x, s.y, strength || 1.3);
            spawnBubbles(s.x, s.y, 6);
          }, k * 140);
        })(i);
      }
    }

    function haloRipples(count, strength) {
      var vr = vesselEl ? vesselEl.getBoundingClientRect() : null;
      var cx = vr ? vr.left + vr.width * 0.5 : innerWidth * 0.5;
      var cy = vr ? vr.top + vr.height * 0.5 : innerHeight * 0.55;
      var rx = vr ? Math.min(vr.width * 0.64, innerWidth * 0.42) : innerWidth * 0.25;
      var ry = vr ? Math.min(vr.height * 0.64, innerHeight * 0.34) : innerHeight * 0.22;
      for (var i = 0; i < count; i++) {
        (function (k) {
          var ang = (Math.PI * 2 * k) / count - Math.PI * 0.5;
          var x = Math.max(36, Math.min(innerWidth - 36, cx + Math.cos(ang) * rx));
          var y = Math.max(48, Math.min(innerHeight - 48, cy + Math.sin(ang) * ry));
          setTimeout(function () {
            dropRipple(x, y, strength || 1.35);
            spawnBubbles(x, y, 5);
          }, k * 110);
        })(i);
      }
    }

    var ANGELS = {
      11:   ['11 · make a wish~',            '✦',                 'var(--gold)'],
      111:  ['111 · new beginnings~',        '✦ aligned ✦',       'var(--gold)'],
      222:  ['222 · right where you belong~','✦ in harmony ✦',    'var(--foam)'],
      333:  ['333 · creativity unlocked~',   '✦ magic ✦',         'var(--cream)'],
      444:  ['444 · protected & peaceful~',  '✦ safe harbor ✦',   'var(--foam)'],
      555:  ['555 · waves of change~',       '✦ shift incoming ✦','var(--coral)'],
      777:  ['777 · pure luck~',             '✦ jackpot meow ✦',  'var(--gold)'],
      888:  ['888 · infinite abundance~',    '✦ ∞ ✦',             'var(--coral)'],
      999:  ['999 · full circle~',           '✦ completion ✦',    'var(--cream)'],
      1111: ['1111 · make a big wish~',      '✦ portal open ✦',   'var(--gold)']
    };

    function clearMilestone() {
      milestoneTimers.forEach(function (id) { clearTimeout(id); });
      milestoneTimers.length = 0;
    }

    function followUp(callback, delay) {
      milestoneTimers.push(setTimeout(callback, delay));
    }

    // Show the carry moving from the least significant bit to the left.
    function bitDisplay(wrapped, x, y) {
      var bits = document.createElement('span');
      bits.className = 'bits';
      function draw(zeros) {
        var binary = '1'.repeat(16 - zeros) + '0'.repeat(zeros);
        bits.textContent = binary.match(/.{4}/g).join(' ');
      }
      draw(wrapped && REDUCED ? 16 : 0);
      if (wrapped) {
        // The same timers drive the digits and the notes, so opening the tray cancels both.
        var start = 350;
        var step = 75;
        for (let i = 0; i < 16; i++) {
          followUp(function () {
            if (!REDUCED) draw(i + 1);
            bits.dispatchEvent(new CustomEvent('meow:carry', { bubbles: true, detail: i }));
          }, start + i * step);
        }
        followUp(function () {
          dropRipple(x, y, 2);
          bits.dispatchEvent(new Event('meow:pop', { bubbles: true }));
        }, start + 16 * step + 45);
      }
      return bits;
    }

    function triggerMilestone(count) {
      var cx = innerWidth * 0.5;
      var vr = vesselEl.getBoundingClientRect();
      clearMilestone();
      meowsLayer.querySelectorAll('.is-special').forEach(function (el) { el.remove(); });
      var aboveY = innerWidth <= innerHeight
        ? Math.max(112, Math.min(vr.top - 24, innerHeight * .48))
        : Math.max(112, vr.top - 36);

      if (count === UINT16_MAX || count === 0) {
        var wrapped = count === 0;
        spawnMeow({
          text: wrapped ? 'overflow! 65535 + 1 = 0' : '65535 · uint16 max',
          bits: bitDisplay(wrapped, cx, aboveY), x: cx, y: aboveY, rot: 0,
          tint: wrapped ? 'var(--foam)' : 'var(--gold)',
          special: true, dur: 4200, ripple: 1.8, bubbles: 16
        });
        return true;
      }

      // Angel numbers: ethereal halo levitation + circular sunlit ripple ring
      if (ANGELS[count]) {
        var spec = ANGELS[count];
        var grand = count === 1111 || count === 777;
        flashClass(vesselEl, 'fx-angel', 2650);
        flashClass(meowBadge, 'fx-angel', 2650);
        var ag = document.querySelector('.glint');
        if (ag && !REDUCED) {
          ag.style.setProperty('--gdur', '950ms');
          flashClass(ag, 'flash', 1000);
        }
        spawnMeow({ text: spec[0], x: cx, y: aboveY, rot: 0, tint: spec[2], special: true, dur: 3400, ripple: 1.65, bubbles: 10 });
        followUp(function () {
          spawnMeow({ text: spec[1], x: cx, y: Math.max(58, aboveY - 46), rot: 0, tint: 'var(--foam)', special: true, dur: 3000, ripple: 1.35, bubbles: 6 });
        }, 280);
        haloRipples(grand ? 8 : 6, grand ? 1.55 : 1.35);
        return true;
      }

      // 6 -> 7 and 67: alternating "six-seven" seesaw bob + synced pair
      if (count === 7 || count === 67) {
        var big = count === 67;
        flashClass(vesselEl, 'fx-67', 1200);
        var spread = Math.min(180, innerWidth * 0.24);
        spawnMeow({ text: '6', x: cx - spread, y: aboveY - 12, rot: -8, tint: 'var(--foam)', special: true, dur: 2600, ripple: 1.4, bubbles: 6 });
        followUp(function () {
          spawnMeow({ text: '7', x: cx + spread, y: aboveY + 14, rot: 8, tint: 'var(--coral)', special: true, dur: 2600, ripple: 1.4, bubbles: 6 });
        }, 210);
        if (big) {
          followUp(function () {
            spawnMeow({ text: 'six seven~', x: cx, y: Math.max(64, aboveY - 52), rot: 0, tint: 'var(--gold)', special: true, dur: 3100, ripple: 1.7, bubbles: 10 });
          }, 420);
          burstRipples(4, 1.45);
        }
        return true;
      }

      // 27: aqua splash '27 shimmer
      if (count === 27) {
        spawnMeow({ text: 'aqua splash ’27~', x: cx, y: aboveY, rot: 0, tint: 'var(--foam)', special: true, dur: 3000, ripple: 1.65, bubbles: 10 });
        burstRipples(3, 1.35);
        return true;
      }

      // 42: the answer to life, the universe, and everything
      if (count === 42) {
        flashClass(vesselEl, 'fx-42', 2600);
        spawnMeow({ text: '42 · the answer to everything.', x: cx, y: aboveY, rot: 0, tint: 'var(--gold)', special: true, dur: 3400, ripple: 1.75, bubbles: 12 });
        followUp(function () {
          spawnMeow({ text: "don't panic.", x: cx, y: aboveY - 48, rot: 0, tint: 'var(--cream)', special: true, dur: 3000, ripple: 1.3, bubbles: 6 });
        }, 380);
        burstRipples(4, 1.4);
        return true;
      }

      // 69: nice. + badge flip + eye glint
      if (count === 69) {
        flashClass(meowBadge, 'fx-69', 900);
        var g = document.querySelector('.glint');
        if (g && !REDUCED) {
          g.style.setProperty('--gdur', '850ms');
          flashClass(g, 'flash', 900);
        }
        spawnMeow({ text: 'nice.', x: cx, y: aboveY, rot: -3, tint: 'var(--coral)', special: true, dur: 3000, ripple: 1.6, bubbles: 8 });
        followUp(function () {
          spawnMeow({ text: 'meow ;)', x: cx, y: aboveY - 48, rot: 0, tint: 'var(--coral)', special: true, dur: 2700, ripple: 1.25, bubbles: 5 });
        }, 320);
        return true;
      }

      // 100: century splash
      if (count === 100) {
        flashClass(vesselEl, 'fx-100', 850);
        spawnMeow({ text: '100 meows · certified cat.', x: cx, y: aboveY, rot: 0, tint: 'var(--gold)', special: true, dur: 3500, ripple: 1.8, bubbles: 14 });
        ['meow!', 'purrr~', 'miau!', 'mrrp~'].forEach(function (t, i) {
          followUp(function () {
            spawnMeow({ text: t, ripple: 1.35, bubbles: 7 });
          }, 160 * (i + 1));
        });
        return true;
      }

      // 420: dreamy sage drift
      if (count === 420) {
        flashClass(vesselEl, 'fx-420', 2700);
        spawnMeow({ text: '420 · chill pond vibes~', x: cx, y: aboveY, rot: 0, tint: 'var(--foam)', special: true, dur: 3800, ripple: 1.85, bubbles: 14 });
        followUp(function () {
          spawnMeow({ text: 'purrrrrr...', x: cx, y: aboveY - 48, rot: 0, tint: 'var(--foam)', special: true, dur: 3500, ripple: 1.5, bubbles: 8 });
        }, 450);
        burstRipples(5, 1.5);
        return true;
      }

      // 666: tiny throwback wink to classic crimson murdho.com
      if (count === 666) {
        flashClass(meowBadge, 'fx-666', 2400);
        spawnMeow({ text: 'evil meow.', x: cx, y: aboveY, rot: -4, tint: 'var(--coral)', special: true, dur: 3200, ripple: 1.7, bubbles: 10 });
        return true;
      }

      // 1337: elite
      if (count === 1337) {
        flashClass(vesselEl, 'fx-100', 850);
        spawnMeow({ text: 'm30w · 1337', x: cx, y: aboveY, rot: 0, tint: 'var(--foam)', special: true, dur: 3600, ripple: 1.9, bubbles: 16 });
        burstRipples(6, 1.5);
        return true;
      }

      return false;
    }

    function updateBadge(val) {
      if (!meowBadge) return;
      meowBadge.textContent = String(val);
      meowBadge.setAttribute('aria-label', val + ' meows, secret numbers');
      meowBadge.classList.remove('is-pop');
      void meowBadge.offsetWidth;
      meowBadge.classList.add('is-pop');
    }

    function countMeow(targetCount) {
      meowClicks = typeof targetCount === 'number' ? targetCount : ((meowClicks + 1) & UINT16_MAX);
      updateBadge(meowClicks);
      var hit = (meowClicks === 0 || SPECIALS.includes(meowClicks)) && triggerMilestone(meowClicks);
      if (!hit) {
        spawnMeow();
      } else {
        // Give milestone effects room to breathe before the next auto-meow ticks
        resetAmbient(5500);
      }
    }

    function setTrayOpen(open) {
      if (!milestoneTray || !meowBadge) return;
      trayOpen = open;
      if (open) {
        clearMilestone();
        toastEl.classList.remove('show');
        meowsLayer.replaceChildren();
      }
      meowBadge.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open && milestoneTray.contains(document.activeElement)) meowBadge.focus();
      milestoneTray.hidden = !open;
    }

    addEventListener('focusin', function (e) {
      if (trayOpen && !e.target.closest('.milestone-tray, .meow-badge')) setTrayOpen(false);
    });

    if (milestoneTray) {
      SPECIALS.forEach(function (num) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'm-bubble' + (ANGELS[num] ? ' is-angel' : (num === 666 ? ' is-666' : ''));
        if (num === UINT16_MAX) b.classList.add('is-max');
        b.textContent = String(num);
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          setTrayOpen(false);
          resetAmbient(5500);
          countMeow(num);
        });
        milestoneTray.appendChild(b);
      });
    }

    if (meowBadge) {
      meowBadge.addEventListener('click', function (e) {
        e.stopPropagation();
        dropRipple(e.clientX, e.clientY, 0.85);
        setTrayOpen(!trayOpen);
      });
    }

    addEventListener('pointerdown', function (e) {
      if (trayOpen && !e.target.closest('.milestone-tray, .meow-badge')) {
        setTrayOpen(false);
      }
    });

    addEventListener('keydown', function (e) {
      if (trayOpen && e.key === 'Escape') setTrayOpen(false);
    });

    if (meowBtn) {
      meowBtn.addEventListener('click', function () {
        if (trayOpen) setTrayOpen(false);
        countMeow();
        resetAmbient(7500);
      });
    }

    // Gently float ambient meows across the pond every few seconds (counting too)
    if (!REDUCED) {
      resetAmbient(6500);
    }
  }

  /* --- Eye catchlight glint ------------------------------------------ */
  (function () {
    if (REDUCED) return;
    var glint = document.querySelector('.glint');
    if (!glint) return;
    function twinkle() {
      var dur = 750 + Math.random() * 500;
      glint.style.setProperty('--gdur', dur.toFixed(0) + 'ms');
      glint.classList.add('flash');
      setTimeout(function () {
        glint.classList.remove('flash');
        setTimeout(twinkle, 3600 + Math.random() * 7200);
      }, dur + 60);
    }
    setTimeout(twinkle, 1800 + Math.random() * 2000);
  })();

  /* --- Subtle underwater parallax ------------------------------------ */
  (function () {
    if (!FINE || REDUCED) return;
    var world = document.getElementById('world');
    if (!world) return;
    var x = 0.5, y = 0.5, queued = false;
    function paint() {
      queued = false;
      world.style.setProperty('--wx', ((0.5 - x) * 16).toFixed(1) + 'px');
      world.style.setProperty('--wy', ((0.5 - y) * 12).toFixed(1) + 'px');
    }
    addEventListener('pointermove', function (e) {
      x = e.clientX / innerWidth;
      y = e.clientY / innerHeight;
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
  })();

  // Light and bubbles use the painting's coordinates, so the same crop and
  // parallax apply to the surface, the rays beneath it and their reflections.
  function pondLight(canvas) {
    var light = canvas.getContext('2d');
    if (!light) return function () {};

    // Pre-render a feathered shaft once. Each ray has its own angle and
    // brightness, driven by two overlapping swells at the surface.
    var beam = document.createElement('canvas');
    beam.width = 96;
    beam.height = 256;
    var brush = beam.getContext('2d');
    var fade = brush.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, '#fff0af00');
    fade.addColorStop(.065, '#fff0af');
    fade.addColorStop(.4, '#aaffec75');
    fade.addColorStop(1, '#82eddc00');
    brush.fillStyle = fade;
    brush.fillRect(0, 0, 96, 256);
    var edge = brush.createLinearGradient(0, 0, 96, 0);
    edge.addColorStop(0, 'transparent');
    edge.addColorStop(.5, 'white');
    edge.addColorStop(1, 'transparent');
    brush.globalCompositeOperation = 'destination-in';
    brush.fillStyle = edge;
    brush.fillRect(0, 0, 96, 256);

    // Trace the painted caustics with quadratic arcs in the wide artwork's
    // coordinates. Only light moves along these paths, never the portrait.
    var highlights = [
      // Forehead
      [1080, 382, 1104, 364, 1131, 361],
      [1131, 361, 1160, 355, 1176, 327],
      [1176, 327, 1187, 296, 1220, 275],
      [1176, 327, 1206, 325, 1222, 318],
      [1220, 275, 1214, 300, 1222, 318],
      [1220, 275, 1242, 281, 1253, 283],
      [1253, 283, 1268, 294, 1273, 311],
      [1273, 311, 1254, 331, 1240, 335],
      [1222, 318, 1228, 331, 1240, 335],
      [1240, 335, 1211, 342, 1200, 379],
      [1200, 379, 1180, 384, 1164, 400],
      [1200, 379, 1216, 390, 1235, 394],
      // Cheek, below and outside the eye
      [1276, 474, 1285, 479, 1301, 480],
      [1301, 480, 1316, 460, 1323, 447],
      [1323, 447, 1337, 447, 1351, 436],
      [1301, 480, 1318, 493, 1317, 527],
      [1317, 527, 1333, 507, 1361, 493]
    ];
    var glows = [];
    highlights.forEach(function (arc) {
      var n = Math.ceil(Math.hypot(arc[4] - arc[0], arc[5] - arc[1]) / 2);
      for (var i = 0; i < n; i++) {
        var t = (i + .5) / n, u = 1 - t;
        var x = u*u*arc[0] + 2*u*t*arc[2] + t*t*arc[4];
        var y = u*u*arc[1] + 2*u*t*arc[3] + t*t*arc[5];
        glows.push({ x: x, y: y, phase: x * .027 + y * .016, cross: y * .046 - x * .033 });
      }
    });

    // A small hot center and a warm, much softer halo blend at the crossings.
    var spot = document.createElement('canvas');
    spot.width = spot.height = 32;
    var glow = spot.getContext('2d');
    var halo = glow.createRadialGradient(16, 16, 0, 16, 16, 16);
    halo.addColorStop(0, '#fffacb');
    halo.addColorStop(.14, '#ffe887a0');
    halo.addColorStop(.35, '#ffb84036');
    halo.addColorStop(1, '#ff961a00');
    glow.fillStyle = halo;
    glow.fillRect(0, 0, 32, 32);

    // Normalized points on the sunlit crests and the gaps between the koi.
    var wide = {
      crests: [[.35,.043],[.398,.11],[.44,.061],[.47,.15],[.505,.045],
               [.53,.127],[.55,.085],[.58,.04],[.61,.12],[.67,.048]],
      trails: [[.47,.68],[.57,.52],[.866,.6]]
    };
    var tall = {
      crests: [[.15,.027],[.21,.059],[.27,.035],[.33,.047],[.39,.015],
               [.45,.056],[.5,.034],[.57,.012],[.64,.038],[.7,.021]],
      trails: [[.07,.32],[.34,.235],[.78,.31]]
    };
    var portrait = matchMedia('(max-aspect-ratio: 1/1)');
    var layout, width, height;

    function resizeLight() {
      layout = portrait.matches ? tall : wide;
      // Only the upper, sunlit part of the pond needs a second canvas.
      width = canvas.width = portrait.matches ? 576 : 1152;
      height = width * (portrait.matches ? 1846 / 852 : 941 / 1672);
      canvas.height = Math.round(height * (portrait.matches ? .4 : .8));
    }
    resizeLight();
    portrait.addEventListener('change', resizeLight);

    function faceLight(seconds) {
      light.save();
      light.scale(width / (layout === tall ? 852 : 1672), height / (layout === tall ? 1846 : 941));
      if (layout === tall) {
        // The mobile painting frames the same face at a different scale.
        light.translate(475, 276);
        light.scale(.865, .865);
        light.translate(-1220, -275);
      }
      for (var i = 0; i < glows.length; i++) {
        var point = glows[i];
        var wave = Math.sin(seconds * 1.15 + point.phase);
        var swell = Math.sin(seconds * .57 + point.cross);
        var focus = .5 + .3 * Math.sin(seconds * 2.2 + point.cross + wave) + .2 * wave;
        var x = point.x + 5 * wave + 3 * swell;
        var y = point.y + 4 * swell - 3 * wave;
        light.globalAlpha = .018 + .22 * focus * focus;
        light.drawImage(spot, x - 11, y - 11, 22, 22);
      }
      light.restore();
    }

    return function (seconds) {
      light.clearRect(0, 0, width, canvas.height);
      light.globalCompositeOperation = 'lighter';
      layout.crests.forEach(function (point, i) {
        var wave = Math.sin(seconds * 1.15 + i * 1.7);
        var swell = Math.sin(seconds * .57 - i * .8);
        var x = width * (point[0] + wave * .008);
        var y = height * point[1] + swell * 3;
        var length = canvas.height * (.69 + .12 * wave + .12 * swell);
        var breadth = canvas.height * (i % 3 === 0 ? .29 : .08);
        var slope = -.62 + i * .044 + .07 * wave + .07 * swell;
        light.save();
        light.translate(x, y);
        light.transform(1, 0, slope, 1, 0, 0);
        light.globalAlpha = .18 + .1 * wave + .07 * swell;
        light.drawImage(beam, -breadth / 2, 0, breadth, length);
        light.restore();

        // A narrow bright reflection swells, travels sideways and subsides.
        var flash = Math.pow(.5 + .5 * Math.sin(seconds * 2.2 + i * 4.3 + swell), 4);
        light.globalAlpha = flash * .9;
        light.fillStyle = '#fff6c1';
        light.beginPath();
        light.ellipse(x, y, 3 + flash * 11, 1.3, .24 * wave, 0, Math.PI * 2);
        light.fill();
        light.beginPath();
        light.arc(x, y, 1 + flash * 1.6, 0, Math.PI * 2);
        light.fill();
      });

      faceLight(seconds);

      // Small groups rise at slightly different speeds and drift with the current.
      layout.trails.forEach(function (start, i) {
        for (var j = 0; j < 4; j++) {
          var phase = seconds / (8 + i + j * .45) + i * .32 + j * .085;
          var rise = phase % 1;
          var x = width * start[0] + 10 * Math.sin(phase * 16 + i) + 6 * Math.cos(seconds + j);
          var y = height * start[1] * (1 - rise);
          var radius = (2 + j * .85) * (.8 + rise * .45);
          light.globalAlpha = Math.min(1, rise * 7, (1 - rise) * 5);
          light.strokeStyle = '#aff4e669';
          light.lineWidth = 1;
          light.beginPath();
          light.arc(x, y, radius, 0, Math.PI * 2);
          light.stroke();
          light.strokeStyle = '#fff4bd';
          light.beginPath();
          light.arc(x, y, radius * .78, Math.PI * 1.15, Math.PI * 1.55);
          light.stroke();
        }
      });
      light.globalAlpha = 1;
    };
  }

  /* --- Physical Water Physics: Sunlit Ripples & Rising Micro-Bubbles - */
  var dropRipple = function () {};
  var spawnBubbles = function () {};

  (function () {
    var canvas = document.getElementById('water');
    if (!canvas || REDUCED) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var paintLight = pondLight(document.getElementById('sunlight'));
    var w = 0, h = 0, dpr = 1;
    var ripples = [];
    var bubbles = [];
    var motes = [];
    var lastMove = { x: -999, y: -999 };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    addEventListener('resize', resize, { passive: true });

    // Ambient sunlit plankton/light motes drifting lazily upward
    for (var i = 0; i < 28; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.9 + Math.random() * 2.1,
        vy: 0.00012 + Math.random() * 0.00024,
        phase: Math.random() * Math.PI * 2,
        a: 0.14 + Math.random() * 0.28
      });
    }

    dropRipple = function (x, y, strength) {
      if (REDUCED) return;
      ripples.push({
        x: x,
        y: y,
        r: 4,
        maxR: Math.max(w, h) * 0.22 * (strength || 1),
        speed: 2.6 + (strength || 1) * 1.1,
        alpha: 0.48 * (strength || 1)
      });
      if (ripples.length > 36) ripples.shift();
    };

    spawnBubbles = function (x, y, count) {
      if (REDUCED) return;
      for (var i = 0; i < count; i++) {
        bubbles.push({
          x: x + (Math.random() - 0.5) * 32,
          y: y + (Math.random() - 0.5) * 14,
          r: 2 + Math.random() * 4.5,
          vy: 0.7 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
          life: 1
        });
      }
      if (bubbles.length > 96) bubbles.splice(0, bubbles.length - 96);
    };

    addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button')) return;
      dropRipple(e.clientX, e.clientY, 1.2);
      spawnBubbles(e.clientX, e.clientY, 4);
    }, { passive: true });

    if (FINE && !REDUCED) {
      addEventListener('pointermove', function (e) {
        var dx = e.clientX - lastMove.x;
        var dy = e.clientY - lastMove.y;
        if (dx * dx + dy * dy > 4200) {
          lastMove.x = e.clientX;
          lastMove.y = e.clientY;
          dropRipple(e.clientX, e.clientY, 0.36);
        }
      }, { passive: true });
    }

    // Cap the ambient canvas at 30 fps. Integrate motion in 60 Hz units.
    var lastFrame = 0;
    function frame(t) {
      requestAnimationFrame(frame);
      if (t - lastFrame < 32) return;
      var dt = Math.min(4, (t - lastFrame) * .06);
      lastFrame = t;
      ctx.clearRect(0, 0, w, h);
      paintLight(t / 1000);

      // 1. Floating sunlit dust motes in the water column
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.y -= m.vy * dt;
        if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
        var mx = m.x * w + Math.sin(t * 0.0005 + m.phase) * 14;
        var my = m.y * h;
        var shimmer = m.a * (0.65 + 0.35 * Math.sin(t * 0.0014 + m.phase));
        ctx.fillStyle = 'rgba(255, 253, 245, ' + shimmer.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Rising pearlescent bubbles on splash
      for (var b = bubbles.length - 1; b >= 0; b--) {
        var bb = bubbles[b];
        bb.y -= bb.vy * dt;
        bb.x += Math.sin(t * 0.006 + bb.phase) * 0.45 * dt;
        bb.life -= 0.009 * dt;
        if (bb.life <= 0) { bubbles.splice(b, 1); continue; }
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (bb.life * 0.65).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Concentric sunlit water ripples
      for (var j = ripples.length - 1; j >= 0; j--) {
        var rp = ripples[j];
        rp.r += rp.speed * dt;
        rp.speed *= Math.pow(.986, dt);
        rp.alpha *= Math.pow(.98, dt);
        var p = rp.r / rp.maxR;
        if (p >= 1 || rp.alpha < .01) { ripples.splice(j, 1); continue; }
        var a = rp.alpha * (1 - p) * (1 - p);

        ctx.strokeStyle = 'rgba(255, 254, 248, ' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.8 * (1 - p * 0.6);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();

        if (rp.r > 20) {
          ctx.strokeStyle = 'rgba(247, 223, 210, ' + (a * 0.5).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 0.7, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(frame);
  })();

  /* --- Console Easter egg -------------------------------------------- */
  console.log(
    '%c YOU are not in the sudoers file. This incident will be reported. ',
    'color:#0C3640;background:#C8ECEE;border:1px solid #85CED1;border-radius:999px;' +
    'display:inline-block;margin:14px 0;padding:8px 14px;' +
    'font:400 13px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;'
  );
})();
