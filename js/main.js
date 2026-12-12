/* Lakshmikanth Sreepathy: page interactions.
   The journey map is an SVG whose viewBox acts as a camera. Each step of the story
   moves the camera, draws the next route segment and lights up the next place. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!(window.Site && window.Site.motionOff);
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Hero entrance and section reveals ---------- */
  if (hasGsap && !reduce) {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.hero-name .line', { yPercent: 40, opacity: 0, duration: 1.1, stagger: 0.12 })
      .from('.hero .portrait', { y: 16, opacity: 0, duration: 1 }, 0.15)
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

/* In-page links scroll smoothly. This lives here rather than in CSS (scroll-behavior: smooth)
   because CSS smooth scrolling makes ScrollTrigger mis-measure the journey after a resize. */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : document.body;
    if (!target) return;
    e.preventDefault();
    var still = reduced || !!(window.Site && window.Site.motionOff);
    if (id) target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    if (history.pushState) history.pushState(null, '', id ? '#' + id : location.pathname + location.search);
    // Move keyboard focus with the view, as a plain anchor jump would.
    if (id) {
      if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
})();
