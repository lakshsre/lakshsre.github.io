/* Tools section. Names and logos are already in the HTML (written by tools/render-tools.py),
   so the section reads without this script. This adds:
   - the "Show all tools" button (only the tools I use most show at first),
   - the rows rising in one after another the first time the panel comes into view,
   - dock-style magnifying: tiles near the pointer grow, like the Dock on a Mac
     (only with a mouse or trackpad, and not when reduced motion is asked for). */
(function () {
  var root = document.getElementById('tools');
  if (!root) return;
  var body = root.querySelector('.tools-body');

  var all = root.querySelector('.tools-all');
  if (all && body) {
    var label = all.textContent;
    all.addEventListener('click', function () {
      var open = all.getAttribute('aria-expanded') !== 'true';
      all.setAttribute('aria-expanded', open ? 'true' : 'false');
      body.classList.toggle('show-all', open);
      all.textContent = open ? 'Show fewer' : label;
      if (!open) root.scrollIntoView({ block: 'start', behavior: (window.Site && window.Site.reduced) ? 'auto' : 'smooth' });
    });
    Array.prototype.forEach.call(root.querySelectorAll('.tool-more'), function (m) {
      m.addEventListener('click', function () { if (all.getAttribute('aria-expanded') !== 'true') all.click(); });
    });
  }

  // Rows reveal in order
  var rows = body ? body.querySelectorAll('.layer, .ai-rail, .also') : [];
  Array.prototype.forEach.call(rows, function (r, i) { r.style.setProperty('--row', i); });
  if (body) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { body.classList.add('is-in'); io.disconnect(); }
      }, { rootMargin: '0px 0px -15% 0px' });
      io.observe(body);
    } else body.classList.add('is-in');
  }

  // Dock magnifying
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var REACH = 150, GROW = 0.34, LIFT = 10;
  Array.prototype.forEach.call(root.querySelectorAll('.layer-tools'), function (list) {
    var frame = 0, px = 0, py = 0;
    function apply() {
      frame = 0;
      Array.prototype.forEach.call(list.querySelectorAll('.tool-mark'), function (m) {
        if (!m.offsetParent) return;
        var b = m.getBoundingClientRect(), dx = px - (b.left + b.width / 2), dy = (py - (b.top + b.height / 2)) * 1.6;
        var k = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        k = k * k * (3 - 2 * k); // ease in and out
        m.style.transform = k > 0.001 ? 'translateY(' + (-LIFT * k).toFixed(1) + 'px) scale(' + (1 + GROW * k).toFixed(3) + ')' : '';
      });
    }
    list.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !canHover.matches || calm.matches) return;
      px = e.clientX; py = e.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    });
    list.addEventListener('pointerleave', function () {
      cancelAnimationFrame(frame); frame = 0;
      Array.prototype.forEach.call(list.querySelectorAll('.tool-mark'), function (m) { m.style.transform = ''; });
    });
  });
})();
