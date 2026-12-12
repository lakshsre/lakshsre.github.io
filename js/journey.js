/* Journey map.
   The SVG viewBox is a camera. Scroll progress through #journey (0..1) drives everything.
   While a story step's text sits in the middle of the reading area, the map rests on that city.
   In the scroll between two steps the traveler moves along the route, the camera moves from one
   shot to the next, and the segment behind the traveler is drawn.
   The Pune to Ann Arbor leg hands over to the globe (js/globe.js) through Site.journey.setGlobe. */
(function () {
  var Site = window.Site;
  var section = document.getElementById('journey');
  var mapEl = document.querySelector('.journey-map');
  var svg = document.querySelector('.jmap');
  if (!section || !mapEl || !svg) return;

  var reduce = Site.reduced;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  var world = svg.querySelector('.d-world');
  var fineIndia = svg.querySelector('.d-india');
  var fineOther = svg.querySelector('.d-other');
  var segs = [1, 2, 3, 4].map(function (i) { return document.getElementById('seg' + i); });
  var segLen = segs.map(function (s) { return s.getTotalLength(); });
  // A soft, wide copy under each segment makes the route glow
  var glows = segs.map(function (s) {
    var g = s.cloneNode(false); g.removeAttribute('id'); g.setAttribute('class', 'seg-glow');
    s.parentNode.insertBefore(g, s); return g;
  });
  var PULL = reduce ? 0 : 1.2; // how far the camera pulls out mid-way between two cities
  var lines = section.querySelector('.journey-steps');
  var lastReached = -1, pulseTimer = 0;
  var midAt = [], secTop = 0, secRange = 1; // set in measure(); used to scroll to a step
  var pins = Array.prototype.slice.call(mapEl.querySelectorAll('.pin'));
  var steps = Array.prototype.slice.call(section.querySelectorAll('.step'));
  // Several timeline entries can share a city: each step names its stop (0 = India overview, 1..5 = cities).
  var stopOf = steps.map(function (s) { return +s.dataset.stop || 0; });
  var NSTOPS = 6;
  var traveler = mapEl.querySelector('.traveler');
  var fill = mapEl.querySelector('.timeline-fill');
  var marks = Array.prototype.slice.call(mapEl.querySelectorAll('.timeline-stop'));

  Site.journey = Site.journey || { progress: 0, setGlobe: function () {} };
  Site.journey.focus = 0;
  Site.journey.stopOf = function (step) { return stopOf[step]; };

  // Camera shots in map units: centre x, centre y, width shown
  function shots() {
    var narrow = mapEl.clientWidth / mapEl.clientHeight < 0.75;
    return [
      { cx: 712, cy: 203, w: narrow ? 74 : 120 },   // India overview
      { cx: 713, cy: 222, w: narrow ? 34 : 46 },    // Thiruvananthapuram: close in on each city
      { cx: 717, cy: 215, w: narrow ? 34 : 46 },    // Tiruchirappalli
      { cx: 720, cy: 208, w: narrow ? 34 : 46 },    // Chennai
      { cx: 703, cy: 192, w: narrow ? 34 : 46 },    // Pune
      { cx: 495, cy: 170, w: narrow ? 560 : 780 }   // the world, to Ann Arbor
    ];
  }
  var SHOTS = shots();
  var cam = { cx: SHOTS[0].cx, cy: SHOTS[0].cy, w: SHOTS[0].w };
  // arrive[k]: progress at which the traveler reaches stop k; leave[k]: progress at which it sets off again.
  // Both are set in measure() from where each step's text is centred.
  var arrive = [0, 0.2, 0.4, 0.6, 0.8, 1], leave = [0.1, 0.3, 0.5, 0.7, 0.9, 1];
  var focusAt = [0, 0.2, 0.4, 0.6, 0.8, 1]; // progress at which each step's text becomes the one in focus
  var traveled = null; // traveler position in map units, or null when hidden
  var resting = false; // true while the traveler sits on a city: it hides so the city's own icon shows

  var anchor = { step: 0, inside: false, w: window.innerWidth, restoring: false, timer: 0 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // Rest on a city for the middle part of the scroll around its centred text; travel in the rest.
  var REST = 0.3; // share of the scroll between two centred steps spent resting at each end
  function measure() {
    var narrow = window.matchMedia('(max-width: 880px)').matches;
    var readMid = narrow ? (mapEl.offsetHeight + window.innerHeight) / 2 : window.innerHeight / 2;
    var top = section.getBoundingClientRect().top + window.scrollY;
    var range = Math.max(1, section.offsetHeight - window.innerHeight);
    // mid[k]: progress at which step k's text is centred in the reading area
    var mid = steps.map(function (s) {
      var r = s.getBoundingClientRect();
      return clamp((r.top + window.scrollY + r.height / 2 - readMid - top) / range, 0, 1);
    });
    midAt = mid; secTop = top; secRange = range;
    // Per stop: where its first and last entries are centred. The map arrives with the first and
    // stays until the last, so a city with two entries holds still while both are read.
    var first = [], last = [];
    stopOf.forEach(function (st, k) { if (first[st] === undefined) first[st] = mid[k]; last[st] = mid[k]; });
    arrive = [0]; leave = [];
    for (var k = 0; k < NSTOPS - 1; k++) {
      var gap = Math.max(0, first[k + 1] - last[k]);
      leave[k] = Math.max(last[k] + gap * REST, k ? arrive[k] : 0);
      arrive[k + 1] = Math.max(first[k + 1] - gap * REST, leave[k] + 0.005);
    }
    // A step's text comes into focus when its heading crosses a line in the reading area,
    // so the heading is always on screen (below the map on phones) when it lights up.
    var line = narrow ? 0.78 : 0.62;
    focusAt = steps.map(function (s, i) {
      if (i === 0) return 0;
      var h = (s.querySelector('h3') || s).getBoundingClientRect(); // the entry lights up as its title crosses the line
      return clamp((h.top + window.scrollY + h.height - window.innerHeight * line - top) / range, 0, 1);
    });
    for (var j = 1; j < focusAt.length; j++) focusAt[j] = Math.max(focusAt[j], focusAt[j - 1] + 0.01);
    // The map is at a city by the time that city's first entry comes into focus, never after
    for (var c = 1; c < NSTOPS; c++) {
      var fi = stopOf.indexOf(c);
      if (fi > 0 && arrive[c] > focusAt[fi]) {
        arrive[c] = Math.max(focusAt[fi], arrive[c - 1] + 0.01);
        leave[c - 1] = Math.max(arrive[c - 1], Math.min(leave[c - 1], arrive[c] - 0.005));
      }
    }
    var n = arrive.length - 1;
    arrive[n] = Math.min(arrive[n], 0.98);
    if (leave[n - 1] >= arrive[n]) leave[n - 1] = arrive[n] - 0.005;
    leave[n] = 1;
    // Stop buttons sit evenly along the bar; the fill reaches each one as the traveler lands there
    marks.forEach(function (m, i) { m.style.left = ((i + 0.5) / marks.length * 100).toFixed(2) + '%'; });
    SHOTS = shots();
    // The timeline line runs from the first entry's dot to the last one's
    if (lines) {
      var dots = lines.querySelectorAll('.tl-dot');
      if (dots.length) {
        var lr = lines.getBoundingClientRect(), d0 = dots[0].getBoundingClientRect(), d1 = dots[dots.length - 1].getBoundingClientRect();
        lines.style.setProperty('--tl-top', (d0.top + d0.height / 2 - lr.top).toFixed(1) + 'px');
        lines.style.setProperty('--tl-bottom', (lr.bottom - (d1.top + d1.height / 2)).toFixed(1) + 'px');
      }
    }
    Site.journey.keys = arrive.slice();
    Site.journey.legs = leave.slice(0, n).map(function (l, i) { return [l, arrive[i + 1]]; });
  }

  function render() {
    var W = mapEl.clientWidth, H = mapEl.clientHeight;
    if (!W || !H) return;
    var w = cam.w, h = w * H / W;
    var x = cam.cx - w / 2, y = cam.cy - h / 2;
    svg.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
    var fine = clamp((260 - w) / 140, 0, 1);
    fineIndia.style.opacity = fine;
    fineOther.style.opacity = fine;
    world.style.opacity = clamp((w - 110) / 160, 0, 1);
    var sw = 6 * w / W; // route about 6px wide on screen at every zoom, with a glow three times wider
    segs.forEach(function (s, k) { s.style.strokeWidth = sw.toFixed(3); glows[k].style.strokeWidth = (sw * 3).toFixed(3); });
    function place(el, mx, my) {
      var px = (mx - x) / w * W, py = (my - y) / h * H;
      el.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
    }
    pins.forEach(function (p) { place(p, parseFloat(p.dataset.x), parseFloat(p.dataset.y)); });
    if (traveler) {
      traveler.style.opacity = traveled && !resting ? 1 : 0;
      if (traveled) place(traveler, traveled.x, traveled.y);
    }
  }

  function update(p) {
    Site.journey.progress = p;
    // i = last stop reached (0..5); t = progress along the leg to stop i+1 (0 while resting at stop i)
    var last = arrive.length - 1, i = 0;
    while (i < last && p >= arrive[i + 1]) i++;
    var t = i < last ? clamp((p - leave[i]) / (arrive[i + 1] - leave[i]), 0, 1) : 1;
    var te = reduce ? (t < 0.5 ? 0 : 1) : ease(t);

    // Camera: shot i to shot i+1; width interpolated on a log scale so zooms feel even
    var a = SHOTS[i], b = SHOTS[Math.min(i + 1, SHOTS.length - 1)];
    cam.cx = lerp(a.cx, b.cx, te);
    cam.cy = lerp(a.cy, b.cy, te);
    cam.w = Math.exp(lerp(Math.log(a.w), Math.log(b.w), te));
    if (i >= 1 && i <= 3) cam.w *= 1 + PULL * Math.sin(Math.PI * t); // pull out, fly, zoom back in

    // Route: earlier segments drawn, the current one drawn up to the traveler
    traveled = null;
    segs.forEach(function (s, k) {
      var leg = k + 1; // segment k runs from stop k+1 to stop k+2 during leg i = k+1
      var drawn = i > leg ? 1 : (i === leg ? te : 0);
      s.style.opacity = drawn > 0 ? 1 : 0;
      s.style.strokeDashoffset = (1 - drawn).toFixed(4);
      glows[k].style.opacity = drawn > 0 ? 0.28 : 0;
      glows[k].style.strokeDashoffset = (1 - drawn).toFixed(4);
      if (i === leg) {
        var pt = s.getPointAtLength(segLen[k] * drawn);
        traveled = { x: pt.x, y: pt.y };
      }
    });
    if (i >= 1 && !traveled) {
      var pin = pins[Math.min(i, 5) - 1];
      traveled = { x: parseFloat(pin.dataset.x), y: parseFloat(pin.dataset.y) };
    }
    resting = t <= 0.02 || t >= 0.98;
    Site.journey.setGlobe(i === 4 ? te : (i > 4 ? 1 : 0));

    // Stops light up when the traveler arrives; story steps follow scroll position
    var reached = i + (t >= 0.98 && i < 5 ? 1 : 0);
    pins.forEach(function (pin) {
      var stop = +pin.dataset.stop;
      pin.classList.toggle('is-on', stop <= reached);
      pin.classList.toggle('is-active', stop === reached);
      pin.classList.toggle('is-mini', stop < 5 && (reached === 5 || (i === 4 && te > 0.25))); // India stops shrink as the camera pulls back
    });
    var focus = 0;
    while (focus < focusAt.length - 1 && p >= focusAt[focus + 1]) focus++;
    steps.forEach(function (s) { s.classList.toggle('is-active', +s.dataset.step === focus); });
    Site.journey.focus = focus;
    // Remember the entry being read, so a resize or rotation can bring the reader back to it
    if (window.innerWidth === anchor.w && !anchor.restoring) { anchor.step = focus; anchor.inside = p > 0 && p < 1; }
    // The timeline's gold line fills down to where you are reading
    if (lines) {
      var lr = lines.getBoundingClientRect(), readY = window.innerHeight * (window.matchMedia('(max-width: 880px)').matches ? 0.78 : 0.62);
      var ln = lines.querySelector('.tl-line');
      if (ln) {
        var top = ln.offsetTop, h = ln.offsetHeight, act = steps[focus].querySelector('.tl-dot');
        var want = readY - lr.top - top;
        if (act) { var d = act.getBoundingClientRect(); want = Math.max(want, d.top + d.height / 2 - lr.top - top); }
        lines.style.setProperty('--tl-fill', clamp(want, 0, h).toFixed(1) + 'px');
      }
    }
    // When a city's pin lands, its entry's dot pulses once
    if (reached !== lastReached) {
      if (lastReached >= 0 && reached > 0 && !reduce) {
        var k2 = stopOf[focus] === reached ? focus : stopOf.indexOf(reached);
        var dot = k2 >= 0 && steps[k2].querySelector('.tl-dot');
        if (dot) {
          section.querySelectorAll('.tl-dot.is-pulse').forEach(function (x) { x.classList.remove('is-pulse'); });
          dot.classList.add('is-pulse'); clearTimeout(pulseTimer);
          pulseTimer = setTimeout(function () { dot.classList.remove('is-pulse'); }, 900);
        }
      }
      lastReached = reached;
    }

    if (fill) fill.style.width = barAt(p).toFixed(2) + '%';
    marks.forEach(function (m) { if (stopOf[+m.dataset.go] === stopOf[focus]) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
    mapEl.dataset.progress = p.toFixed(3);
    mapEl.dataset.stop = String(i);
    render();
  }

  // Fill of the bottom bar: piecewise, so it touches stop k exactly when the traveler arrives there
  function barAt(p) {
    var n = marks.length, x = function (k) { return (k - 0.5) / n * 100; };
    if (!n) return p * 100;
    if (p <= arrive[1]) return arrive[1] > 0 ? p / arrive[1] * x(1) : x(1);
    for (var k = 1; k < n; k++) if (p <= arrive[k + 1]) return lerp(x(k), x(k + 1), (p - arrive[k]) / Math.max(1e-6, arrive[k + 1] - arrive[k]));
    return lerp(x(n), 100, (p - arrive[n]) / Math.max(1e-6, 1 - arrive[n]));
  }

  // Click a stop (bar, pin or timeline dot) to travel there: the page glides and the map flies with it.
  function scrollFor(step) {
    var hi = step + 1 < focusAt.length ? focusAt[step + 1] - 0.002 : 1;
    var want = midAt[step];
    // On phones the map sits on top: land with the entry's title just below it, not the entry centred,
    // so a long entry never starts with its title hidden under the map.
    var h = step > 0 && window.matchMedia('(max-width: 880px)').matches && steps[step].querySelector('h3');
    if (h) want = (h.getBoundingClientRect().top + window.scrollY - mapEl.offsetHeight - 24 - secTop) / secRange;
    var p = clamp(want, Math.min(hi, focusAt[step] + 0.002), hi);
    return Math.round(secTop + p * secRange);
  }
  var glide = null;
  function stopGlide() { if (glide) { glide.kill(); glide = null; } }
  function goTo(step, opts) {
    measure();
    var y = scrollFor(step);
    stopGlide();
    var done = function () { glide = null; if (opts && opts.done) opts.done(); };
    if (reduce || !hasGsap || (opts && opts.instant)) { window.scrollTo(0, y); done(); return; }
    var proxy = { y: window.scrollY };
    glide = gsap.to(proxy, { y: y, duration: 1.1, ease: 'power2.inOut',
      onUpdate: function () { window.scrollTo(0, proxy.y); }, onComplete: done });
  }
  Site.journey.goTo = goTo;
  Site.journey.scrollFor = function (step) { measure(); return scrollFor(step); };
  section.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go], .tl-dot');
    if (!b) return;
    var step = b.dataset.go !== undefined ? +b.dataset.go : +b.closest('.step').dataset.step;
    // Keyboard users carry on from the entry they jumped to, not from the bar
    var keyed = document.activeElement === b && b.classList.contains('timeline-stop');
    goTo(step, keyed ? { done: function () { var d = steps[step].querySelector('.tl-dot'); if (d) d.focus({ preventScroll: true }); } } : null);
  });
  ['wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, stopGlide, { passive: true }); });
  window.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') stopGlide(); });

  measure();
  if (hasGsap) {
    var proxy = { p: 0 };
    gsap.to(proxy, {
      p: 1,
      ease: 'none',
      onUpdate: function () { update(proxy.p); },
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reduce ? true : 0.6,
        onRefresh: function () { measure(); update(proxy.p); }
      }
    });
  } else {
    var onScroll = function () {
      var top = section.getBoundingClientRect().top;
      var range = Math.max(1, section.offsetHeight - window.innerHeight);
      update(clamp(-top / range, 0, 1));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  update(0);
  // A width change (rotation, window resize) reflows every entry, so the same scroll position would
  // land on a different one: once the layout settles, return to the entry that was being read.
  window.addEventListener('resize', function () {
    if (window.innerWidth !== anchor.w) {
      stopGlide();
      anchor.restoring = true;
      clearTimeout(anchor.timer);
      anchor.timer = setTimeout(function () {
        if (hasGsap && window.ScrollTrigger) ScrollTrigger.refresh();
        measure();
        if (anchor.inside) window.scrollTo(0, scrollFor(anchor.step));
        anchor.w = window.innerWidth;
        anchor.restoring = false;
        if (hasGsap && window.ScrollTrigger) ScrollTrigger.update();
      }, 300);
    }
    measure(); update(Site.journey.progress);
  });
})();
