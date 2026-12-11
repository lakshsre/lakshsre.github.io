/* Journey map.
   The SVG viewBox is a camera. Scroll progress through #journey (0..1) drives everything:
   between story step i and step i+1 the traveler moves along route segment i-1, the camera
   moves from shot i to shot i+1, and the segment behind the traveler is drawn.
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
  var pins = Array.prototype.slice.call(mapEl.querySelectorAll('.pin'));
  var steps = Array.prototype.slice.call(section.querySelectorAll('.step'));
  var traveler = mapEl.querySelector('.traveler');
  var fill = mapEl.querySelector('.timeline-fill');
  var marks = Array.prototype.slice.call(mapEl.querySelectorAll('.timeline-stop'));

  Site.journey = Site.journey || { progress: 0, setGlobe: function () {} };

  // Camera shots in map units: centre x, centre y, width shown
  function shots() {
    var narrow = mapEl.clientWidth / mapEl.clientHeight < 0.75;
    return [
      { cx: 712, cy: 203, w: narrow ? 74 : 120 },   // India overview
      { cx: 713, cy: 214, w: narrow ? 46 : 70 },    // Thiruvananthapuram
      { cx: 717, cy: 210, w: narrow ? 46 : 70 },    // Chennai
      { cx: 716, cy: 212, w: narrow ? 46 : 70 },    // Tiruchirappalli
      { cx: 711, cy: 205, w: narrow ? 56 : 84 },    // Pune
      { cx: 495, cy: 170, w: narrow ? 560 : 780 }   // the world, to Ann Arbor
    ];
  }
  var SHOTS = shots();
  var cam = { cx: SHOTS[0].cx, cy: SHOTS[0].cy, w: SHOTS[0].w };
  var keys = [0, 0.2, 0.4, 0.6, 0.8, 1]; // progress at which each story step is reached; set in measure()
  var traveled = null; // traveler position in map units, or null when hidden

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // Progress at which each step's heading crosses the activation line
  function measure() {
    var line = window.matchMedia('(max-width: 880px)').matches ? 0.78 : 0.62;
    var top = section.getBoundingClientRect().top + window.scrollY;
    var range = Math.max(1, section.offsetHeight - window.innerHeight);
    keys = steps.map(function (s, i) {
      if (i === 0) return 0;
      var r = s.getBoundingClientRect();
      var y = r.top + window.scrollY + Math.min(r.height * 0.35, 160) - window.innerHeight * line - top;
      return clamp(y / range, 0, 1);
    });
    for (var i = 1; i < keys.length; i++) keys[i] = Math.max(keys[i], keys[i - 1] + 0.01);
    keys[keys.length - 1] = Math.min(keys[keys.length - 1], 0.97);
    marks.forEach(function (m, i) { m.style.left = (keys[i + 1] * 100).toFixed(2) + '%'; });
    SHOTS = shots();
    Site.journey.keys = keys.slice();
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
    var sw = (3 * w / W).toFixed(3); // route about 3px wide on screen at every zoom
    segs.forEach(function (s) { s.style.strokeWidth = sw; });
    function place(el, mx, my) {
      var px = (mx - x) / w * W, py = (my - y) / h * H;
      el.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
    }
    pins.forEach(function (p) { place(p, parseFloat(p.dataset.x), parseFloat(p.dataset.y)); });
    if (traveler) {
      traveler.style.opacity = traveled ? 1 : 0;
      if (traveled) place(traveler, traveled.x, traveled.y);
    }
  }

  function update(p) {
    Site.journey.progress = p;
    // i = last story step reached (0..5); t = progress along the leg to step i+1
    var i = 0;
    while (i < keys.length - 1 && p >= keys[i + 1]) i++;
    var t = i < keys.length - 1 ? clamp((p - keys[i]) / (keys[i + 1] - keys[i]), 0, 1) : 1;
    var te = ease(t);

    // Camera: shot i to shot i+1; width interpolated on a log scale so zooms feel even
    var a = SHOTS[i], b = SHOTS[Math.min(i + 1, SHOTS.length - 1)];
    cam.cx = lerp(a.cx, b.cx, te);
    cam.cy = lerp(a.cy, b.cy, te);
    cam.w = Math.exp(lerp(Math.log(a.w), Math.log(b.w), te));

    // Route: earlier segments drawn, the current one drawn up to the traveler
    traveled = null;
    segs.forEach(function (s, k) {
      var leg = k + 1; // segment k runs from stop k+1 to stop k+2 during leg i = k+1
      var drawn = i > leg ? 1 : (i === leg ? te : 0);
      s.style.opacity = drawn > 0 ? 1 : 0;
      s.style.strokeDashoffset = (1 - drawn).toFixed(4);
      if (i === leg) {
        var pt = s.getPointAtLength(segLen[k] * drawn);
        traveled = { x: pt.x, y: pt.y };
      }
    });
    if (i >= 1 && !traveled) {
      var last = pins[Math.min(i, 5) - 1];
      traveled = { x: parseFloat(last.dataset.x), y: parseFloat(last.dataset.y) };
    }
    Site.journey.setGlobe(i === 4 ? te : (i > 4 ? 1 : 0));

    // Stops light up when the traveler arrives; story steps follow scroll position
    var reached = i + (t >= 0.98 && i < 5 ? 1 : 0);
    pins.forEach(function (pin) {
      var stop = +pin.dataset.stop;
      pin.classList.toggle('is-on', stop <= reached);
      pin.classList.toggle('is-active', stop === reached);
      pin.classList.toggle('is-mini', stop < 5 && (reached === 5 || (i === 4 && te > 0.25))); // India stops shrink as the camera pulls back
    });
    steps.forEach(function (s) { s.classList.toggle('is-active', +s.dataset.step === i); });

    if (fill) fill.style.width = (p * 100).toFixed(2) + '%';
    mapEl.dataset.progress = p.toFixed(3);
    mapEl.dataset.stop = String(i);
    render();
  }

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
  window.addEventListener('resize', function () { measure(); update(Site.journey.progress); });
})();
