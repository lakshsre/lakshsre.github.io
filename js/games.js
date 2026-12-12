/* Games panel: each cabinet's art plays a short scene of its game, built like the project demos (a GSAP
   timeline that loops). Scenes play only while the panel is on screen; with reduced motion or
   "Pause animations" each shows its finished frame, still. Site.games exposes them for the checks. */
(function () {
  var root = document.getElementById('card-games');
  if (!root || !window.gsap || !window.Site) return;
  function still() { return !!(Site.reduced || Site.motionOff); }
  function q(el, s) { return el.querySelector(s); }
  function qa(el, s) { return el.querySelectorAll(s); }
  function loop() { return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.4 }); }
  // A number shown in SVG text. The tween moves a plain value; draw() copies it into the text, both while
  // playing (onUpdate) and after a seek, which runs no callbacks.
  function count(tl, draws, el, from, to, at, dur) {
    if (!el._o) { el._o = { n: from }; draws.push(function () { el.textContent = String(Math.round(el._o.n)); }); }
    var o = el._o, draw = function () { el.textContent = String(Math.round(o.n)); };
    tl.fromTo(o, { n: from }, { n: to, duration: dur || 0.01, ease: 'none', immediateRender: false, onUpdate: draw }, at);
  }

  var builders = {
    // The Herbalist's Errand: walk the path, gather three moonpetals while a slime hops nearby.
    herb: function (svg) {
      var tl = loop(), draws = [], hero = q(svg, '.cab-hero'), slime = q(svg, '.cab-slime'), burst = q(svg, '.cab-burst');
      var petals = qa(svg, '.cab-petal'), n = q(svg, '.cab-n'), chip = q(svg, '.cab-chip');
      var spots = [[60, 42], [84, 32], [102, 18]];
      tl.fromTo(hero, { x: 12, y: 70 }, { x: 30, y: 60, duration: 0.9, ease: 'none' }, 0.2)
        .to(hero, { x: 48, y: 47, duration: 0.9, ease: 'none' })
        .to(hero, { x: 60, y: 42, duration: 0.6, ease: 'power1.out' });
      tl.set(burst, { opacity: 0 }, 0)
        .fromTo(q(svg, '.cab-chip rect'), { fill: '#18234d' }, { fill: '#18234d', duration: 0.01 }, 0)
        .fromTo(q(svg, '.cab-count'), { fill: '#ffffff' }, { fill: '#ffffff', duration: 0.01 }, 0);
      tl.fromTo(petals, { scale: 1, opacity: 1, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.01 }, 0);
      tl.fromTo(slime, { x: 66, y: 60 }, { x: 74, y: 60, duration: 4.6, ease: 'sine.inOut' }, 0.2)
        .fromTo(q(slime, '.cab-slime-b'), { y: 0 }, { y: -3, duration: 0.28, yoyo: true, repeat: 15, ease: 'sine.out' }, 0.2);
      var t = 2.6;
      spots.forEach(function (p, i) {
        if (i > 0) {
          tl.to(hero, { x: p[0] - (i === 1 ? 12 : 8), y: p[1] + (i === 1 ? 4 : 6), duration: 0.6, ease: 'none' }, t)
            .to(hero, { x: p[0], y: p[1], duration: 0.5, ease: 'power1.out' }, t + 0.6);
          t += 1.1;
        }
        tl.to(petals[i], { scale: 0, opacity: 0, duration: 0.3, ease: 'back.in(2)' }, t)
          .fromTo(burst, { attr: { cx: p[0], cy: p[1], r: 2 }, opacity: 1 }, { attr: { cx: p[0], cy: p[1], r: 9 }, opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, t + 0.1);
        count(tl, draws, n, i, i + 1, t + 0.15);
        tl.fromTo(chip, { scale: 1, transformOrigin: '50% 50%' }, { scale: 1.15, duration: 0.15, yoyo: true, repeat: 1, ease: 'power1.out' }, t + 0.15);
        t += 0.5;
      });
      tl.to(q(svg, '.cab-chip rect'), { fill: '#f5b400', duration: 0.3 }, t)
        .to(q(svg, '.cab-count'), { fill: '#161b2e', duration: 0.3 }, t)
        .set({}, {}, t + 1.4);
      return { tl: tl, draws: draws };
    },
    // Space shooter: the ship lines up, fires twice and pops two aliens; the score climbs.
    shooter: function (svg) {
      var tl = loop(), draws = [], ship = q(svg, '.cab-ship'), shot = q(svg, '.cab-shot'), pop = q(svg, '.cab-pop');
      var hit1 = q(svg, '.cab-bug-hit1'), hit2 = q(svg, '.cab-bug-hit2'), score = q(svg, '.cab-score');
      tl.set([shot, pop], { opacity: 0 }, 0)
        .fromTo(q(svg, '.cab-bugs'), { x: -2 }, { x: 2, duration: 1.2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
        .fromTo([hit1, hit2], { scale: 1, opacity: 1, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.01 }, 0)
        .fromTo(ship, { x: 18 }, { x: -10, duration: 0.8, ease: 'power2.inOut' }, 0.3);
      function fire(x, fromY, toY, bug, at, pts) {
        tl.fromTo(shot, { attr: { cx: x, cy: fromY }, opacity: 1 }, { attr: { cx: x, cy: toY }, duration: 0.3, ease: 'power1.in', immediateRender: false }, at)
          .set(shot, { opacity: 0 }, at + 0.3)
          .to(bug, { scale: 0, opacity: 0, duration: 0.25, ease: 'back.in(2)' }, at + 0.3)
          .fromTo(pop, { attr: { cx: x, cy: toY, r: 2 }, opacity: 1 }, { attr: { cx: x, cy: toY, r: 8 }, opacity: 0, duration: 0.45, ease: 'power2.out', immediateRender: false }, at + 0.3);
        count(tl, draws, score, pts - 100, pts, at + 0.35, 0.35);
      }
      fire(50, 54, 34, hit1, 1.2, 100);
      tl.to(ship, { x: 0, duration: 0.6, ease: 'power2.inOut' }, 2.1);
      fire(60, 54, 20, hit2, 2.8, 200);
      tl.to(ship, { x: 12, duration: 0.9, ease: 'power2.inOut' }, 3.6).set({}, {}, 4.8);
      return { tl: tl, draws: draws };
    },
    // Snake: steps cell by cell, eats three pieces of food and grows by one each time.
    snake: function (svg) {
      var tl = loop(), body = q(svg, '.cab-snake-body'), food = q(svg, '.cab-food'), score = q(svg, '.cab-snake-score');
      var NS = 'http://www.w3.org/2000/svg', X = function (c) { return 15 + c * 6; }, Y = function (r) { return 21 + r * 6; };
      var cells = [[1, 3], [2, 3], [3, 3], [4, 3]], foods = [[9, 3], [12, 1], [12, 5], [6, 5]];
      var moves = 'RRRRRUURRRDDDDLLL', dir = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
      var trail = cells.slice(), lens = [4], eatenBy = [], len = 4, f = 0, head = cells[3];
      for (var i = 0; i < moves.length; i++) {
        head = [head[0] + dir[moves[i]][0], head[1] + dir[moves[i]][1]];
        trail.push(head);
        if (head[0] === foods[f][0] && head[1] === foods[f][1]) { len++; f++; }
        lens.push(len); eatenBy.push(f);
      }
      var pool = [];
      for (var k = 0; k < 9; k++) {
        var r = document.createElementNS(NS, 'rect');
        r.setAttribute('width', 5); r.setAttribute('height', 5); r.setAttribute('class', 'cab-snake-cell');
        body.appendChild(r); pool.push(r);
      }
      function render(step) {
        var end = 3 + step, n = lens[step], eaten = step ? eatenBy[step - 1] : 0;
        pool.forEach(function (rect, j) {
          var c = trail[end - j];
          if (j < n && c) { rect.style.display = ''; rect.setAttribute('x', X(c[0])); rect.setAttribute('y', Y(c[1])); }
          else rect.style.display = 'none';
        });
        var fd = foods[eaten];
        food.setAttribute('transform', 'translate(' + (X(fd[0]) + 2.5) + ' ' + (Y(fd[1]) + 2.5) + ')');
        score.textContent = ('000' + eaten * 10).slice(-4);
      }
      var st = { s: 0 };
      var draw = function () { render(Math.round(st.s)); };
      tl.fromTo(st, { s: 0 }, { s: moves.length, duration: moves.length * 0.22, ease: 'steps(' + moves.length + ')', onUpdate: draw }, 0.2)
        .set({}, {}, moves.length * 0.22 + 1.2);
      render(0);
      return { tl: tl, draws: [draw] };
    }
  };

  var games = Site.games = {}, onScreen = false;
  Array.prototype.forEach.call(root.querySelectorAll('.cab[data-art]'), function (cab) {
    var name = cab.dataset.art, svg = cab.querySelector('.cab-art svg');
    if (!svg || !builders[name]) return;
    var made = builders[name](svg), tl = made.tl;
    var redraw = function () { made.draws.forEach(function (d) { d(); }); };
    tl.eventCallback('onRepeat', redraw);
    games[name] = { tl: tl, redraw: redraw, time: function () { return tl.time(); } };
  });
  function sync() {
    Object.keys(games).forEach(function (k) {
      var tl = games[k].tl;
      if (still()) { tl.pause(tl.duration()); games[k].redraw(); } // a seek runs no callbacks, so redraw the numbers
      else if (onScreen) tl.play();
      else tl.pause();
    });
  }
  Site.whenVisible(root, function () { onScreen = true; sync(); }, function () { onScreen = false; sync(); });
  document.addEventListener('motion:change', sync);
  sync();
})();
