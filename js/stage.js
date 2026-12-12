/* Projects: the looping demos (Site.demos). Each tells a product's core flow in three or four beats, named in
   the step bar under it; a ring marks each tap. Which demo plays is decided by projects.js: only the
   project on the stage, on its Demo tab. Also runs the "More product work" scroller. */
(function () {
  var Site = window.Site || (window.Site = {});
  var root = document.getElementById('projects');
  if (!root) return;
  var gsap = window.gsap;

  // Motion is off when the visitor's system asks for less of it, or they pressed "Pause animations".
  function still() { return !!(Site.reduced || Site.motionOff); }

  function q(el, s) { return el.querySelector(s); }
  function qa(el, s) { return el.querySelectorAll(s); }
  function loop() { return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.6 }); }
  // A press on a control: it dips, and a ring grows from it.
  function tap(tl, target, at) {
    var ring = q(target, '.tap');
    tl.to(target, { scale: 0.93, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at);
    if (ring) tl.fromTo(ring, { scale: 0.3, autoAlpha: 0.95 }, { scale: 1.9, autoAlpha: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, at);
  }
  // Typing: the text is uncovered left to right in small steps.
  function type(tl, el, at, dur) {
    tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: dur || 0.7, ease: 'steps(14)' }, at);
  }
  function pop(tl, el, at) { tl.fromTo(el, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'back.out(2.2)' }, at); }
  function rise(tl, el, at) { tl.fromTo(el, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, at); }
  function draw(tl, el, at, dur) { tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur || 1, ease: 'power2.inOut' }, at); }

  // Each builder returns { tl, beats }: beats are the times each step begins.
  var builders = {
    learn: function (d) {
      var tl = loop(), sci = q(d, '.dm-sci'), lang = q(d, '.dm-lang'), knob = q(d, '.dm-knob');
      var tutor = q(d, '.dm-tutor'), quiz = q(d, '.dm-quiz'), board = q(d, '.dm-board');
      tl.set(quiz, { autoAlpha: 0 }, 0).set(board, { autoAlpha: 0 }, 0).set(tutor, { autoAlpha: 1 }, 0);
      // 1. Learn in Hindi: pick Science, switch the language, the lesson is saved for offline use
      tap(tl, sci, 0.5);
      tl.fromTo(sci, { backgroundColor: '#18234D', color: '#ECEEF6', borderColor: '#2E3F80' }, { backgroundColor: '#F5B400', color: '#18234D', borderColor: '#F5B400', duration: 0.25 }, 0.65);
      tap(tl, lang, 1.2);
      tl.fromTo(knob, { '--k': '0em' }, { '--k': '1.05em', duration: 0.3, ease: 'power2.out' }, 1.3)
        .fromTo(q(d, '.dm-en'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25 }, 1.4)
        .fromTo(q(d, '.dm-hi'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 1.55)
        .fromTo(qa(d, '.dm-line'), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.3, stagger: 0.22 }, 1.7);
      pop(tl, q(d, '.dm-offline'), 2.4);
      // 2. Ask the tutor: a doubt, a typing tutor, an instant answer
      rise(tl, q(d, '.dm-tutor .dm-me'), 2.9);
      tl.fromTo(q(d, '.dm-tutor .dm-typing'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, 3.3)
        .fromTo(qa(d, '.dm-tutor .dm-typing i'), { y: 0 }, { y: -3, duration: 0.16, yoyo: true, repeat: 3, stagger: 0.08 }, 3.35)
        .to(q(d, '.dm-tutor .dm-typing'), { autoAlpha: 0, duration: 0.12 }, 4.0);
      rise(tl, q(d, '.dm-ans'), 4.05);
      // 3. Quiz: one wrong answer, then the right one and 10 XP
      tl.to(tutor, { autoAlpha: 0, duration: 0.25 }, 5.0).fromTo(quiz, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 5.15);
      var wrong = q(d, '.dm-wrong'), right = q(d, '.dm-right');
      tap(tl, wrong, 5.7);
      tl.fromTo(wrong, { backgroundColor: '#18234D', borderColor: '#2E3F80' }, { backgroundColor: '#7A2E3B', borderColor: '#D9707F', duration: 0.2 }, 5.8)
        .to(wrong, { x: 4, duration: 0.06, yoyo: true, repeat: 5 }, 5.8);
      tap(tl, right, 6.5);
      tl.fromTo(right, { backgroundColor: '#18234D', borderColor: '#2E3F80', color: '#ECEEF6' }, { backgroundColor: '#F5B400', borderColor: '#F5B400', color: '#18234D', duration: 0.2 }, 6.6)
        .fromTo(q(d, '.dm-xp'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: -6, duration: 0.6, ease: 'power2.out' }, 6.7)
        .fromTo(q(d, '.dm-streak .dm-n'), { innerText: 4 }, { innerText: 5, duration: 0.01 }, 7.0)
        .fromTo(q(d, '.dm-streak'), { scale: 1 }, { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1 }, 7.0);
      // 4. Leaderboard: the 10 XP move the student from third to second; the teacher sees it
      tl.to(quiz, { autoAlpha: 0, duration: 0.25 }, 7.8).fromTo(board, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 7.95);
      tl.fromTo(q(d, '.dm-yxp'), { innerText: 120 }, { innerText: 130, snap: { innerText: 1 }, duration: 0.5 }, 8.5)
        .fromTo(q(d, '.dm-r3'), { yPercent: 0 }, { yPercent: -113, duration: 0.45, ease: 'power2.inOut' }, 9.0)
        .fromTo(q(d, '.dm-r2'), { yPercent: 0 }, { yPercent: 113, duration: 0.45, ease: 'power2.inOut' }, 9.0)
        .fromTo(q(d, '.dm-p3'), { innerText: 3 }, { innerText: 2, duration: 0.01 }, 9.25)
        .fromTo(q(d, '.dm-p2'), { innerText: 2 }, { innerText: 3, duration: 0.01 }, 9.25);
      pop(tl, q(d, '.dm-teacher'), 9.7);
      tl.to({}, { duration: 1.6 });
      return { tl: tl, beats: [0.3, 2.8, 5.0, 7.8] };
    },
    plate: function (d) {
      var tl = loop(), form = q(d, '.dm-form'), impact = q(d, '.dm-impact');
      tl.set(impact, { autoAlpha: 0 }, 0).set(form, { autoAlpha: 1 }, 0);
      // 1. List: the kitchen types what is left and ticks the food-safety checks
      Array.prototype.forEach.call(qa(d, '.dm-form .dm-type'), function (t, i) { type(tl, t, 0.35 + i * 0.55, 0.5); });
      tl.fromTo(qa(d, '.dm-form .dm-check'), { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.25, stagger: 0.3 }, 1.5);
      var list = q(d, '.dm-list');
      tap(tl, list, 2.3);
      // 2. Match: rice to a food bank, peels to a composter
      pop(tl, q(d, '.dm-p0'), 2.7);
      draw(tl, q(d, '.dm-r1'), 2.85, 0.8); pop(tl, q(d, '.dm-p1'), 3.5);
      draw(tl, q(d, '.dm-r2'), 3.15, 0.8); pop(tl, q(d, '.dm-p2'), 3.8);
      tl.fromTo(qa(d, '.dm-match'), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.25 }, 3.6);
      // 3. Pick up: both pickups land before noon
      tl.fromTo(qa(d, '.dm-s2'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, stagger: 0.55 }, 4.9)
        .fromTo(qa(d, '.dm-s1'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, stagger: 0.55 }, 4.85)
        .fromTo(qa(d, '.dm-ok'), { scale: 1 }, { scale: 1.12, duration: 0.15, yoyo: true, repeat: 1, stagger: 0.55 }, 4.9);
      // 4. Impact: the kitchen sees what it rescued and gets a receipt
      tl.to(form, { autoAlpha: 0, duration: 0.25 }, 6.1).fromTo(impact, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 6.25)
        .fromTo(q(d, '.dm-num'), { innerText: 0 }, { innerText: 15, snap: { innerText: 1 }, duration: 0.9, ease: 'power1.out' }, 6.5);
      pop(tl, q(d, '.dm-receipt'), 7.4);
      tl.to({}, { duration: 1.6 });
      return { tl: tl, beats: [0.3, 2.6, 4.7, 6.1] };
    },
    move: function (d) {
      var tl = loop(), dots = qa(d, '.dm-dots i'), chat = q(d, '.dm-chat'), voice = q(d, '.dm-voice');
      tl.set(voice, { autoAlpha: 0 }, 0).set(chat, { autoAlpha: 1 }, 0);
      // 1. Sync: the watch sends steps, heart rate and sleep
      pop(tl, q(d, '.dm-sync'), 0.35);
      tl.fromTo(qa(d, '.dm-stats span'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.2 }, 0.7);
      // 2. Track: four workouts this week
      tl.fromTo([dots[0], dots[1], dots[2], dots[3]], { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25, stagger: 0.2, ease: 'back.out(2)' }, 1.7);
      // 3. Adapt: the coach sees fatigue and swaps the run for recovery
      tl.fromTo(q(d, '.dm-chat .dm-typing'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 3.0)
        .fromTo(qa(d, '.dm-chat .dm-typing i'), { y: 0 }, { y: -3, duration: 0.18, yoyo: true, repeat: 3, stagger: 0.1 }, 3.05)
        .to(q(d, '.dm-chat .dm-typing'), { autoAlpha: 0, duration: 0.15 }, 3.8);
      rise(tl, q(d, '.dm-chat .dm-msg:not(.dm-me)'), 3.85);
      var accept = q(d, '.dm-accept');
      rise(tl, accept, 4.15);
      tap(tl, accept, 4.6);
      tl.fromTo(q(d, '.dm-old'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25 }, 4.8)
        .fromTo(q(d, '.dm-new'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 4.95)
        .fromTo(dots[4], { backgroundColor: '#F5B400' }, { backgroundColor: 'rgba(245,180,0,0)', duration: 0.3 }, 5.0);
      rise(tl, q(d, '.dm-chat .dm-me'), 5.4);
      // 4. Voice coach: guidance during the recovery session; the streak moves to week 5
      tl.to(chat, { autoAlpha: 0, duration: 0.25 }, 6.4).fromTo(voice, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 6.55)
        .fromTo(qa(d, '.dm-wave i'), { scaleY: 0.25 }, { scaleY: 1, duration: 0.22, yoyo: true, repeat: 5, stagger: { each: 0.07, from: 'center' }, ease: 'sine.inOut' }, 6.8)
        .fromTo(q(d, '.dm-week .dm-n'), { innerText: 4 }, { innerText: 5, duration: 0.01 }, 7.9)
        .fromTo(q(d, '.dm-week .dm-pill'), { scale: 1 }, { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1 }, 7.9)
        .to({}, { duration: 1.6 });
      return { tl: tl, beats: [0.3, 1.6, 2.9, 6.4] };
    },
    wander: function (d) {
      var tl = loop(), route = q(d, '.dm-routecard'), done = q(d, '.dm-done');
      tl.set(done, { autoAlpha: 0 }, 0).set(route, { autoAlpha: 1 }, 0);
      // 1. Plan: one search, a route through three stops
      type(tl, q(d, '.dm-search .dm-type'), 0.3, 0.7);
      pop(tl, q(d, '.dm-p0'), 1.1);
      draw(tl, q(d, '.dm-trail'), 1.2, 1.3);
      pop(tl, q(d, '.dm-p1'), 1.75); pop(tl, q(d, '.dm-p2'), 2.4);
      tl.fromTo(qa(d, '.dm-stop'), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.3 }, 1.2);
      // 2. Verify: each stop is stamped
      tl.fromTo(qa(d, '.dm-stamp'), { autoAlpha: 0, scale: 1.8, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: -8, duration: 0.28, stagger: 0.45, ease: 'power3.in' }, 3.0);
      // 3. Check: safety, a fair price and low impact
      tl.fromTo(qa(d, '.dm-checks b'), { scaleX: 0 }, { scaleX: 1, duration: 0.6, stagger: 0.25, ease: 'power2.out' }, 4.6);
      // 4. Book: one tap; a verified guide, an eco-stay and shared taxis
      var book = q(d, '.dm-book');
      tap(tl, book, 5.9);
      tl.to(route, { autoAlpha: 0, duration: 0.25 }, 6.2).fromTo(done, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 6.35)
        .fromTo(qa(d, '.dm-done .dm-check'), { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.25, stagger: 0.3 }, 6.6);
      pop(tl, q(d, '.dm-done .dm-pill'), 7.6);
      tl.to({}, { duration: 1.6 });
      return { tl: tl, beats: [0.3, 2.9, 4.5, 5.8] };
    },
    chats: function (d) {
      var tl = loop(), add = q(d, '.dm-add'), k1 = q(d, '.dm-k1'), k2 = q(d, '.dm-k2'), k3 = q(d, '.dm-k3');
      tl.set([k2, k3], { display: 'none' }, 0).set(k1, { display: 'grid', x: 0 }, 0);
      tap(tl, add, 0.5);
      tl.fromTo(k1, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'back.out(1.6)' }, 0.75);
      tl.to(k1, { autoAlpha: 0, x: 14, duration: 0.25 }, 1.9).set(k1, { display: 'none' }, 2.15)
        .set(k2, { display: 'grid' }, 2.15)
        .fromTo(k2, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.3 }, 2.15);
      type(tl, q(d, '.dm-note'), 2.5, 0.9);
      tl.to(k2, { autoAlpha: 0, x: 14, duration: 0.25 }, 3.7).set(k2, { display: 'none' }, 3.95)
        .set(k3, { display: 'grid' }, 3.95)
        .fromTo(k3, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.3 }, 3.95);
      pop(tl, q(d, '.dm-when'), 4.35);
      tl.fromTo(q(d, '.dm-due svg'), { rotation: 0 }, { rotation: 14, duration: 0.08, yoyo: true, repeat: 5 }, 4.6)
        .fromTo(q(d, '.dm-due .dm-n'), { innerText: 1 }, { innerText: 2, duration: 0.01 }, 4.7)
        .to({}, { duration: 1.6 });
      return { tl: tl, beats: [0.3, 1.8, 3.6] };
    },
    site: function (d) {
      var tl = loop();
      Array.prototype.forEach.call(qa(d, '.dm-cl'), function (l, i) { type(tl, l, 0.35 + i * 0.45, 0.4); });
      tl.fromTo(q(d, '.dm-browser'), { autoAlpha: 0.35 }, { autoAlpha: 1, duration: 0.3 }, 2.2);
      pop(tl, q(d, '.dm-p0'), 2.45);
      draw(tl, q(d, '.dm-jr'), 2.6, 1.3);
      pop(tl, q(d, '.dm-p1'), 3.0); pop(tl, q(d, '.dm-p2'), 3.85);
      tap(tl, q(d, '.dm-run'), 4.2);
      tl.fromTo(qa(d, '.dm-t'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.35 }, 4.45)
        .fromTo(qa(d, '.dm-t i'), { scale: 0 }, { scale: 1, duration: 0.3, stagger: 0.35, ease: 'back.out(2.5)' }, 4.6)
        .to({}, { duration: 1.6 });
      return { tl: tl, beats: [0.3, 2.2, 4.2] };
    }
  };

  // Registry other code relies on: start, stop, reset (the finished frame), rebuild, time.
  var demos = Site.demos = {};
  Array.prototype.forEach.call(root.querySelectorAll('.demo[data-demo]'), function (el) {
    var name = el.dataset.demo, made = null, held = false;
    var screen = el.closest('.screen');
    var steps = screen ? screen.querySelectorAll('.demo-steps li') : [];
    var btn = screen && screen.querySelector('.demo-pause');
    var label = btn ? btn.getAttribute('aria-label').replace(/^Pause /, '') : '';
    function build() { if (!made && gsap && builders[name]) { made = builders[name](el); made.tl.eventCallback('onUpdate', mark); } return made && made.tl; }
    function mark() {
      var t = made ? made.tl.time() : 0;
      Array.prototype.forEach.call(steps, function (li, i) { li.classList.toggle('is-on', !!made && t >= made.beats[i]); });
    }
    function setButton(playing) {
      if (!btn) return;
      btn.textContent = playing ? 'Pause' : 'Play';
      btn.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + label);
    }
    var api = demos[name] = {
      el: el,
      start: function () {
        if (held) { setButton(false); return; }
        if (still()) { api.reset(); return; }
        if (build()) made.tl.restart();
        el.dataset.playing = 'true'; setButton(true);
      },
      stop: function () { if (made) made.tl.pause(0); mark(); el.dataset.playing = 'false'; setButton(false); },
      // The finished frame, still: the view under reduced motion and when a demo is not on show.
      reset: function () { if (build()) made.tl.pause(made.tl.duration()); mark(); el.dataset.playing = 'false'; setButton(false); },
      rebuild: function () { if (made) { made.tl.kill(); made = null; } },
      time: function () { return made ? made.tl.time() : 0; }
    };
    // Pause and Play: a visitor can stop any demo, and play one even when motion is reduced.
    if (btn) btn.addEventListener('click', function () {
      if (el.dataset.playing === 'true') {
        made.tl.pause(); mark(); el.dataset.playing = 'false'; held = true; setButton(false);
      } else {
        held = false;
        if (build()) { if (made.tl.progress() >= 1 || made.tl.time() >= made.tl.duration() - 0.01) made.tl.restart(); else made.tl.play(); }
        el.dataset.playing = 'true'; setButton(true);
      }
    });
  });
  root.classList.add('is-ready');
  if (still()) Object.keys(demos).forEach(function (k) { demos[k].reset(); });

  // More product work: Previous and Next buttons, and arrow keys when the row has focus
  var mw = root.querySelector('.more-work ul');
  if (mw) {
    var by = function (dir) { var li = mw.querySelector('li'); mw.scrollBy({ left: dir * (li ? li.offsetWidth + 16 : 260), behavior: still() ? 'auto' : 'smooth' }); };
    var prev = root.querySelector('.mw-prev'), next = root.querySelector('.mw-next');
    if (prev) prev.addEventListener('click', function () { by(-1); });
    if (next) next.addEventListener('click', function () { by(1); });
    mw.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); }
    });
  }

  // "Pause animations" stops every demo on its finished frame; turning motion back on lets the shown one play.
  document.addEventListener('motion:change', function () {
    Object.keys(demos).forEach(function (k) { if (still() || demos[k].el.dataset.playing === 'true') demos[k].reset(); });
    if (Site.projects) Site.projects.sync();
  });
})();
