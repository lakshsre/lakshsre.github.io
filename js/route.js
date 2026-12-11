/* How I work: one stop open at a time, and the route line draws once when it scrolls into view. */
(function () {
  var Site = window.Site || (window.Site = {});
  var route = document.querySelector('.route');
  if (!route) return;
  var stops = Array.prototype.slice.call(route.querySelectorAll('.route-stop'));
  var buttons = stops.map(function (s) { return s.querySelector('button'); });
  var details = buttons.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });

  function open(i) {
    stops.forEach(function (s, j) {
      var on = j === i;
      s.classList.toggle('is-open', on);
      buttons[j].setAttribute('aria-expanded', on ? 'true' : 'false');
      details[j].hidden = !on;
    });
  }
  var line;
  buttons.forEach(function (b, i) {
    b.addEventListener('click', function () { open(i); if (line) place(); });
    b.addEventListener('focus', function () { if (b.matches(':focus-visible')) open(i); });
  });
  open(0);
  route.classList.add('is-ready');

  line = route.querySelector('.route-line'); var fill = line.querySelector('.route-line-fill');
  // The line runs from the centre of the first node to the centre of the last one.
  function place() {
    var nodes = route.querySelectorAll('.route-node'), base = route.getBoundingClientRect();
    var a = nodes[0].getBoundingClientRect(), b = nodes[nodes.length - 1].getBoundingClientRect();
    var ax = a.left + a.width / 2 - base.left, ay = a.top + a.height / 2 - base.top;
    var bx = b.left + b.width / 2 - base.left, by = b.top + b.height / 2 - base.top;
    var vert = Math.abs(by - ay) > Math.abs(bx - ax);
    line.style.left = (vert ? ax - 1.5 : ax) + 'px';
    line.style.top = (vert ? ay : ay - 1.5) + 'px';
    line.style.width = (vert ? 3 : bx - ax) + 'px';
    line.style.height = (vert ? by - ay : 3) + 'px';
    line.style.right = line.style.bottom = 'auto';
  }
  place();
  window.addEventListener('resize', place);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  var vertical = function () { var r = route.querySelector('.route-line').getBoundingClientRect(); return r.height > r.width; };
  var off = Site.whenVisible(route, function () {
    if (off) off();
    var prop = vertical() ? 'scaleY' : 'scaleX', to = {};
    to[prop] = 1;
    if (Site.reduced || !window.gsap) { fill.style.transform = 'none'; return; }
    to.duration = 1.2; to.ease = 'power2.inOut';
    to.onComplete = function () { fill.style.transform = 'none'; };
    window.gsap.to(fill, to);
  });
})();
