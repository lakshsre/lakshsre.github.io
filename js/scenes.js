/* Beyond work: the scene loops run only while their panel is on screen, and the travel slideshow.
   The slideshow moves on every 6 seconds while it is on screen, and waits while the pointer or keyboard
   focus is on it, after Pause, under reduced motion and when animations are paused for the whole page. */
(function () {
  var Site = window.Site || (window.Site = {});
  function still() { return !!(Site.reduced || Site.motionOff); }

  var visible = {};
  Array.prototype.forEach.call(document.querySelectorAll('.scene'), function (scene) {
    var travel = scene.dataset.scene === 'travel';
    Site.whenVisible(scene, function () { visible[scene.dataset.scene] = true; scene.classList.toggle('is-playing', !still()); if (travel) tick(); },
      function () { visible[scene.dataset.scene] = false; scene.classList.remove('is-playing'); if (travel) tick(); });
  });
  // The game art loops while its panel is on screen, like the scenes above it.
  var games = document.getElementById('card-games');
  if (games) Site.whenVisible(games, function () { games.classList.add('is-playing'); }, function () { games.classList.remove('is-playing'); });
  document.addEventListener('motion:change', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.scene'), function (s) { s.classList.toggle('is-playing', !still() && !!visible[s.dataset.scene]); });
    userPlay = false;
    if (playBtn) setPlay();
    tick();
  });
  var userPlay = false; // Play pressed while motion is reduced or paused: the visitor asked for it

  var show = document.querySelector('.scene-travel');
  if (!show) return;
  var slides = Array.prototype.slice.call(show.querySelectorAll('.tv-slide'));
  var box = show.querySelector('.tv-slides'), countEl = show.querySelector('.tv-count');
  var playBtn = show.querySelector('.tv-play'), bar = show.querySelector('.tv-progress');
  var i = 0, timer = 0, held = false, hover = false, focus = false, DWELL = 6000;

  function go(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      var on = k === i;
      s.classList.toggle('is-on', on);
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    countEl.textContent = (i + 1) + ' of ' + slides.length;
    tick();
  }
  // Plays unless paused, hovered or focused; under reduced or paused motion, only after the visitor presses Play.
  function playing() { return !held && (!still() || userPlay); }
  function rolling() { return playing() && !hover && !focus && !!visible.travel; }
  // Restarts the countdown to the next slide, or stops it, and keeps the progress line and live region in step.
  function tick() {
    clearTimeout(timer);
    var on = rolling();
    // While slides change by themselves they are not announced; when the visitor drives, they are.
    box.setAttribute('aria-live', on ? 'off' : 'polite');
    bar.classList.remove('is-run');
    if (!on) return;
    void bar.offsetWidth;
    bar.classList.add('is-run');
    timer = setTimeout(function () { go(i + 1); }, DWELL);
  }
  function setPlay() {
    var on = playing();
    playBtn.textContent = on ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' the slideshow');
  }

  show.querySelector('.tv-next').addEventListener('click', function () { go(i + 1); });
  show.querySelector('.tv-prev').addEventListener('click', function () { go(i - 1); });
  playBtn.addEventListener('click', function () {
    if (playing()) { held = true; userPlay = false; } else { held = false; userPlay = still(); hover = false; focus = false; }
    setPlay(); tick();
  });
  show.addEventListener('mouseenter', function () { hover = true; tick(); });
  show.addEventListener('mouseleave', function () { hover = false; tick(); });
  // Focus on Play itself does not hold the slides: pressing Play is an explicit request to roll.
  show.addEventListener('focusin', function (e) { focus = e.target !== playBtn; tick(); });
  show.addEventListener('focusout', function (e) { if (!show.contains(e.relatedTarget)) { focus = false; tick(); } });

  setPlay();
  go(0);
})();
