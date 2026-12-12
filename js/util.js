/* Shared helpers for the section scripts. */
(function () {
  var Site = window.Site || (window.Site = {});
  Site.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // "Pause all animations" (in the Accessibility guide), remembered on this device.
  try { Site.motionOff = localStorage.getItem('motion-off') === '1'; } catch (e) { Site.motionOff = false; }
  document.documentElement.classList.toggle('motion-off', Site.motionOff);

  // Calls onEnter when el is at least 15% on screen and onLeave when it isn't. Returns an unsubscribe function.
  Site.whenVisible = function (el, onEnter, onLeave) {
    if (!('IntersectionObserver' in window)) { onEnter(); return function () {}; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) onEnter(); else if (onLeave) onLeave(); });
    }, { threshold: 0.15 });
    io.observe(el);
    return function () { io.disconnect(); };
  };
})();
