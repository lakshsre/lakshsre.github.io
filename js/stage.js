/* Projects: one looping demo per project row. A row's demo plays while the row is on screen;
   only one plays at a time. Also runs the "More product work" scroller. */
(function () {
  var Site = window.Site || (window.Site = {});
  var stage = document.getElementById('projects');
  if (!stage) return;
  var gsap = window.gsap;
  var NIGHT = '#18234D', NIGHT2 = '#24336B', NIGHT3 = '#2E3F80', MAIZE = '#F5B400', BLUE = '#4F63AB';

  function loop() { return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.5 }); }

  var builders = {
    chats: function (root) {
      var board = root.querySelector('.board');
      var cols = board.querySelectorAll('.board-col');
      var card = board.querySelector('.kcard-move');
      var note = card.querySelector('.knote'), chip = card.querySelector('.kchip');
      function at(i) {
        var col = cols[i], last = col.lastElementChild;
        while (last.previousElementSibling && !last.offsetHeight) last = last.previousElementSibling;
        return { x: col.offsetLeft + 8, y: last.offsetTop + last.offsetHeight + 6 };
      }
      var a = at(0), b = at(1), c = at(2);
      gsap.set(card, { width: cols[0].clientWidth - 16 });
      var tl = loop();
      tl.set(card, { x: a.x, y: a.y, rotation: 0 })
        .set(note, { height: 0, autoAlpha: 0, paddingTop: 0 })
        .set(chip, { display: 'none', autoAlpha: 0, scale: 0.6 })
        .to(card, { x: b.x, y: b.y, duration: 0.9, ease: 'power3.inOut' }, 0.6)
        .to(card, { rotation: 2, duration: 0.45, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.6)
        .to(note, { height: 'auto', autoAlpha: 1, paddingTop: 4, duration: 0.5, ease: 'power2.out' }, 1.7)
        .to(card, { x: c.x, y: c.y, duration: 0.9, ease: 'power3.inOut' }, 2.7)
        .set(chip, { display: 'inline-block' }, 3.7)
        .to(chip, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, 3.7)
        .to({}, { duration: 1 });
      return tl;
    },
    learn: function (root) {
      var tl = loop();
      tl.fromTo(root.querySelector('.topic-hot'), { backgroundColor: NIGHT, color: '#F6F5F0', borderColor: NIGHT3 },
          { backgroundColor: MAIZE, color: NIGHT, borderColor: MAIZE, duration: 0.3 }, 0.4)
        .fromTo(root.querySelectorAll('.outline'), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.35 }, 0.9)
        .fromTo(root.querySelector('.quiz'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 2.3)
        .fromTo(root.querySelector('.quiz-right'), { backgroundColor: 'rgba(0,0,0,0)', color: '#F6F5F0', borderColor: NIGHT3 },
          { backgroundColor: MAIZE, color: NIGHT, borderColor: MAIZE, duration: 0.3 }, 3.3)
        .to({}, { duration: 1.2 });
      return tl;
    },
    plate: function (root) {
      var tl = loop();
      tl.fromTo(root.querySelector('.plate-card'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 0.3)
        .fromTo(root.querySelectorAll('.plate-to'), { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.45, stagger: 0.6, ease: 'power2.out' }, 1.2)
        .fromTo(root.querySelectorAll('.plate-ok'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.5 }, 2.6)
        .to({}, { duration: 1.2 });
      return tl;
    },
    move: function (root) {
      var tl = loop();
      tl.fromTo(root.querySelectorAll('.move-dots i'), { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25, stagger: 0.22, ease: 'back.out(2)' }, 0.3)
        .fromTo(root.querySelector('.move-msg'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 1.4)
        .fromTo(root.querySelector('.move-reply'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 2.5)
        .fromTo(root.querySelector('.move-streak'), { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' }, 3.1)
        .to({}, { duration: 1.2 });
      return tl;
    },
    wander: function (root) {
      var tl = loop();
      tl.fromTo(root.querySelectorAll('.wander-stop'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.35 }, 0.3)
        .fromTo(root.querySelectorAll('.wander-badge'), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.3, stagger: 0.35, ease: 'back.out(2)' }, 1.5)
        .fromTo(root.querySelector('.wander-meter i'), { width: '0%' }, { width: '86%', duration: 1, ease: 'power2.out' }, 2.4)
        .to({}, { duration: 1.2 });
      return tl;
    },
    site: function (root) {
      var tl = loop();
      tl.fromTo(root.querySelectorAll('.code-l'), { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.55, ease: 'steps(16)', stagger: 0.6 }, 0.2)
        .fromTo(root.querySelector('.pv-pin:not(.pv-end)'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, 0.6)
        .fromTo(root.querySelector('.pv-route'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, 1.5)
        .fromTo(root.querySelector('.pv-end'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.4, ease: 'back.out(2)' }, 2.7)
        .to({}, { duration: 1.2 });
      return tl;
    }
  };

  // Registry other code (and future real screenshots) can rely on.
  var demos = Site.demos = {};
  Array.prototype.forEach.call(stage.querySelectorAll('.demo[data-demo]'), function (el) {
    var name = el.dataset.demo, tl = null;
    function build() { if (!tl && gsap && builders[name]) tl = builders[name](el); return tl; }
    demos[name] = {
      el: el,
      start: function () {
        if (Site.reduced) { demos[name].reset(); return; }
        if (build()) tl.restart();
        el.dataset.playing = 'true';
      },
      stop: function () { if (tl) tl.pause(0); el.dataset.playing = 'false'; },
      // Shows the finished frame, still: the reduced-motion view.
      reset: function () { if (build()) tl.pause(tl.duration()); el.dataset.playing = 'false'; },
      rebuild: function () { if (tl) { tl.kill(); tl = null; } }
    };
  });

  // Each project row plays its demo while at least 40% of it is on screen; one demo plays at a time.
  var rows = Array.prototype.slice.call(stage.querySelectorAll('.proj[data-demo]'));
  var current = null, seen = {};
  function play(row) {
    rows.forEach(function (r) { if (r !== row) halt(r); });
    var d = demos[row.dataset.demo];
    if (d) d.start();
    current = row;
    if (!seen[row.dataset.demo]) { seen[row.dataset.demo] = true; document.dispatchEvent(new CustomEvent('project:view', { detail: { project: row.dataset.demo } })); }
  }
  // A row that stops playing keeps its finished frame, never an empty screen
  function halt(row) { var d = demos[row.dataset.demo]; if (d) d.reset(); if (current === row) current = null; }

  stage.classList.add('is-ready');
  if (Site.reduced) {
    rows.forEach(function (r) { var d = demos[r.dataset.demo]; if (d) d.reset(); });
  } else if ('IntersectionObserver' in window) {
    // When two rows are on screen, the one showing more of itself plays.
    var ratios = {};
    var io = new IntersectionObserver(function (entries) {
      // Share of the screen (or of the row, if shorter) the row fills: a row taller than the screen,
      // as in phone landscape, still counts as fully on screen when it fills it.
      entries.forEach(function (e) {
        var vh = e.rootBounds ? e.rootBounds.height : window.innerHeight;
        ratios[e.target.id] = e.isIntersecting ? e.intersectionRect.height / Math.max(1, Math.min(e.boundingClientRect.height, vh)) : 0;
      });
      var best = null;
      rows.forEach(function (r) { if ((ratios[r.id] || 0) >= 0.4 && (!best || ratios[r.id] > ratios[best.id])) best = r; });
      if (best && best !== current) play(best);
      else if (!best && current) halt(current);
    }, { threshold: Array.apply(null, Array(21)).map(function (_, i) { return i / 20; }) });
    rows.forEach(function (r) { io.observe(r); });
  }
  Array.prototype.forEach.call(stage.querySelectorAll('.demo-replay'), function (btn) {
    if (Site.reduced) { btn.hidden = true; return; }
    btn.addEventListener('click', function () { play(btn.closest('.proj')); });
  });

  // More product work: Previous and Next buttons, and arrow keys when the row has focus
  var mw = stage.querySelector('.more-work ul');
  if (mw) {
    var by = function (dir) { var li = mw.querySelector('li'); mw.scrollBy({ left: dir * (li ? li.offsetWidth + 16 : 260), behavior: Site.reduced ? 'auto' : 'smooth' }); };
    var prev = stage.querySelector('.mw-prev'), next = stage.querySelector('.mw-next');
    if (prev) prev.addEventListener('click', function () { by(-1); });
    if (next) next.addEventListener('click', function () { by(1); });
    mw.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); }
    });
  }

  // Card positions in the chats demo depend on layout, so rebuild after a resize.
  var rt, lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    // Phone toolbars change only the height; the demo layout depends on width alone.
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () {
      Object.keys(demos).forEach(function (k) { demos[k].stop(); demos[k].rebuild(); });
      Object.keys(demos).forEach(function (k) { demos[k].reset(); });
      if (!Site.reduced && current) play(current);
    }, 200);
  });
})();
