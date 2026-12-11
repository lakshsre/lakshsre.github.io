/* Laksh Sreepathy: page interactions.
   The journey map is an SVG whose viewBox acts as a camera. Each step of the story
   moves the camera, draws the next route segment and lights up the next place. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Journey ---------- */
  var mapEl = document.querySelector('.journey-map');
  var svg = document.querySelector('.jmap');
  if (mapEl && svg) {
    var world = svg.querySelector('.d-world');
    var fineIndia = svg.querySelector('.d-india');
    var fineOther = svg.querySelector('.d-other');
    var segs = [1, 2, 3, 4].map(function (i) { return document.getElementById('seg' + i); });
    var pins = Array.prototype.slice.call(document.querySelectorAll('.pin'));
    var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));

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
    var cam = { cx: 712, cy: 203, w: 120 };
    var current = -1;

    function clamp(v) { return Math.max(0, Math.min(1, v)); }

    function render() {
      var W = mapEl.clientWidth, H = mapEl.clientHeight;
      if (!W || !H) return;
      var w = cam.w, h = w * H / W;
      var x = cam.cx - w / 2, y = cam.cy - h / 2;
      svg.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
      // Cross-fade the detailed India layer with the world layer as the camera zooms
      var fine = clamp((260 - w) / 140);
      fineIndia.style.opacity = fine;
      fineOther.style.opacity = fine;
      world.style.opacity = clamp((w - 110) / 160);
      // Keep the route about 3px wide on screen at every zoom level
      var sw = (3 * w / W).toFixed(3);
      segs.forEach(function (s) { s.style.strokeWidth = sw; });
      pins.forEach(function (p) {
        var px = (parseFloat(p.dataset.x) - x) / w * W;
        var py = (parseFloat(p.dataset.y) - y) / h * H;
        p.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
      });
    }

    function go(i, instant) {
      if (i === current) return;
      current = i;
      var shot = shots()[i];
      var dur = instant || reduce ? 0 : 1.6;
      if (hasGsap) {
        gsap.to(cam, { cx: shot.cx, cy: shot.cy, w: shot.w, duration: dur, ease: 'power3.inOut', onUpdate: render, overwrite: true });
        segs.forEach(function (s, k) {
          var on = i >= k + 2; // segment k joins stop k+1 to stop k+2
          if (on) gsap.set(s, { opacity: 1 });
          gsap.to(s, {
            strokeDashoffset: on ? 0 : 1, duration: dur ? (k === 3 ? 2 : 1.1) : 0, delay: on && dur ? 0.35 : 0,
            ease: 'power2.inOut', overwrite: true,
            onComplete: on ? null : function () { s.style.opacity = 0; } // hide the round line caps of an undrawn segment
          });
        });
      } else {
        cam.cx = shot.cx; cam.cy = shot.cy; cam.w = shot.w; render();
        segs.forEach(function (s, k) { var on = i >= k + 2; s.style.strokeDashoffset = on ? 0 : 1; s.style.opacity = on ? 1 : 0; });
      }
      pins.forEach(function (p) {
        var stop = +p.dataset.stop;
        p.classList.toggle('is-on', stop <= i);
        p.classList.toggle('is-active', stop === i);
        p.classList.toggle('is-mini', i === 5 && stop < 5); // India stops shrink when we zoom out
      });
      steps.forEach(function (s) { s.classList.toggle('is-active', +s.dataset.step === i); });
    }

    go(0, true);
    render();

    if (hasGsap) {
      // On phones and tablets the map sits on top, so a step activates as soon as it enters the screen
      var line = window.matchMedia('(max-width: 880px)').matches ? '78%' : '62%';
      steps.forEach(function (s) {
        var i = +s.dataset.step;
        ScrollTrigger.create({
          trigger: s,
          start: 'top ' + line,
          end: 'bottom ' + line,
          onEnter: function () { go(i); },
          onEnterBack: function () { go(i); }
        });
      });
    }
    window.addEventListener('resize', function () {
      var shot = shots()[Math.max(current, 0)];
      cam.cx = shot.cx; cam.cy = shot.cy; cam.w = shot.w;
      render();
    });
  }

  /* ---------- Hero entrance and section reveals ---------- */
  if (hasGsap && !reduce) {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.hero-name .line', { yPercent: 40, opacity: 0, duration: 1.1, stagger: 0.12 })
      .from('.hero-sub > *', { y: 18, opacity: 0, duration: 0.8, stagger: 0.08 }, '-=0.7')
      .from('.scroll-cue', { opacity: 0, duration: 0.8 }, '-=0.4');

    gsap.utils.toArray('.reveal').forEach(function (el) {
      gsap.from(el, {
        y: 28, opacity: 0, duration: 0.9, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });
  }
})();
