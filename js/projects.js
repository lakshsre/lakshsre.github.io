/* Projects stage: one project at a time. The cards swap it in place (no new page), tabs switch
   its media (Prototype, Slides, Demo) and each project has its own link, such as #pacemate. */
(function () {
  var Site = window.Site || (window.Site = {});
  var root = document.getElementById('projects');
  var stage = root && root.querySelector('.pstage');
  if (!stage) return;
  var arts = Array.prototype.slice.call(stage.querySelectorAll('.proj'));
  var pick = root.querySelector('.ppick');
  var cards = pick ? Array.prototype.slice.call(pick.querySelectorAll('button')) : [];
  var phone = window.matchMedia('(max-width: 880px)');
  var current = null, onScreen = false, seen = {};

  function bySlug(slug) { return arts.filter(function (a) { return a.dataset.slug === slug; })[0]; }
  function hashSlug() { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } }
  function shownPanel(a) { return a && a.querySelector('.media-panel:not([hidden])'); }

  // The working prototype loads only on wider screens, when its tab is showing.
  function liveProto(panel) {
    var box = panel.querySelector('.proto-live');
    if (!box || box.querySelector('iframe')) return;
    var f = document.createElement('iframe');
    f.title = 'PaceMate interactive prototype';
    f.addEventListener('load', function () { box.parentNode.classList.add('is-live'); });
    if (window.PaceCrop) window.PaceCrop(f, function () { return true; });
    f.setAttribute('src', box.dataset.src);
    box.appendChild(f);
  }

  // Plays the shown project's demo while the stage is on screen and its Demo tab is open; every other demo
  // rests on its finished frame.
  function sync() {
    var panel = shownPanel(current);
    var demos = Site.demos || {};
    Object.keys(demos).forEach(function (k) {
      var d = demos[k];
      var go = !(Site.reduced || Site.motionOff) && onScreen && panel && panel.dataset.kind === 'demo' && panel.contains(d.el);
      if (go) { if (d.el.dataset.playing !== 'true') d.start(); }
      else if (d.el.dataset.playing === 'true') d.reset();
    });
    if (panel && onScreen && panel.dataset.kind === 'proto' && !phone.matches) liveProto(panel);
    if (panel && panel.dataset.kind === 'slides') panel.querySelector('.slides').dispatchEvent(new Event('slides:show'));
    if (current && onScreen && !seen[current.dataset.project]) {
      seen[current.dataset.project] = true;
      document.dispatchEvent(new CustomEvent('project:view', { detail: { project: current.dataset.project } }));
    }
  }

  function select(a, animate) {
    if (!a || a === current) { sync(); return; }
    var had = current;
    arts.forEach(function (x) { x.hidden = x !== a; x.classList.remove('is-entering'); });
    current = a;
    if (had && animate && !(Site.reduced || Site.motionOff)) { void a.offsetWidth; a.classList.add('is-entering'); }
    cards.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('aria-controls') === a.id)); });
    if (had) remeasure();
    sync();
  }

  // Swapping a project or a tab changes the stage's height, which moves every scroll-triggered
  // animation below it (the cards, later sections), so their positions are measured again.
  // Done at once, before any scroll starts: a refresh during a smooth scroll would cancel it.
  function remeasure() { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }

  function behavior() { return Site.reduced || Site.motionOff ? 'auto' : 'smooth'; }

  // After a tap, keep the cards and the stage in view: on phones the cards sit above the stage.
  // On phones the cards sit above the stage, so links and taps land on the cards.
  function landing() { return phone.matches ? pick : stage; }

  function bringIntoView() {
    var target = landing();
    var top = target.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) target.scrollIntoView({ behavior: behavior(), block: 'start' });
  }

  cards.forEach(function (c) {
    c.addEventListener('click', function (e) {
      var a = document.getElementById(c.getAttribute('aria-controls'));
      if (a === current) return;
      select(a, true);
      if (history.replaceState) history.replaceState(null, '', '#' + a.dataset.slug);
      bringIntoView();
      // From the keyboard, focus follows to the new project's name, so it is announced and in view.
      if (e.detail === 0) { var h = a.querySelector('h3'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
      if (phone.matches) pick.scrollTo({ left: c.offsetLeft - pick.offsetLeft - 2, behavior: behavior() });
    });
  });

  // Tabs: click, or arrow keys, Home and End, as in the ARIA tabs pattern.
  arts.forEach(function (a) {
    var tabs = Array.prototype.slice.call(a.querySelectorAll('[role="tab"]'));
    function choose(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus();
      if (a === current) { remeasure(); sync(); }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { choose(t); });
      t.addEventListener('keydown', function (e) {
        var j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (j === undefined) return;
        e.preventDefault();
        choose(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
  });

  // Slides: one at a time, starting after the cover. The next slide is fetched ahead once the viewer shows.
  Array.prototype.forEach.call(stage.querySelectorAll('.slides'), function (v) {
    var img = v.querySelector('img'), prev = v.querySelector('.slide-prev'), next = v.querySelector('.slide-next');
    var count = v.querySelector('.slide-count');
    var n = +v.dataset.count, from = +v.dataset.from, base = v.dataset.base, i = 0, shown = false;
    var name = img.alt.split(' deck,')[0];
    function src(k) { var s = String(from + k); return base + (s.length < 2 ? '0' + s : s) + '.webp'; }
    function ahead() { if (shown && i + 1 < n) { var pre = new Image(); pre.src = src(i + 1); } }
    function go(k) {
      i = Math.max(0, Math.min(n - 1, k));
      img.setAttribute('src', src(i));
      img.alt = name + ' deck, slide ' + (i + 1) + ' of ' + n;
      count.textContent = 'Slide ' + (i + 1) + ' of ' + n;
      var lost = (document.activeElement === prev && i === 0) || (document.activeElement === next && i === n - 1);
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
      if (lost) (i === 0 ? next : prev).focus();
      ahead();
    }
    prev.addEventListener('click', function () { go(i - 1); });
    next.addEventListener('click', function () { go(i + 1); });
    v.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    });
    v.addEventListener('slides:show', function () { if (!shown) { shown = true; ahead(); } });
    go(0);
  });

  // Is the stage on screen? Share of the screen (or of the stage, if shorter) it fills, as for the old rows.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      var vh = e.rootBounds ? e.rootBounds.height : window.innerHeight;
      var share = e.isIntersecting ? e.intersectionRect.height / Math.max(1, Math.min(e.boundingClientRect.height, vh)) : 0;
      var now = share >= 0.4;
      if (now !== onScreen) { onScreen = now; sync(); }
    }, { threshold: Array.apply(null, Array(21)).map(function (_, k) { return k / 20; }) }).observe(stage);
  } else { onScreen = true; }

  // A project link (#pacemate) opens that project on the stage.
  function fromHash(scroll) {
    var a = bySlug(hashSlug());
    if (!a) return false;
    select(a, false);
    if (scroll) landing().scrollIntoView({ block: 'start' });
    return true;
  }
  if (!fromHash(true)) select(arts[0], false);
  else window.addEventListener('load', function () { setTimeout(function () { if (bySlug(hashSlug()) === current) landing().scrollIntoView({ block: 'start' }); }, 60); });
  window.addEventListener('hashchange', function () { fromHash(true); });
  phone.addEventListener && phone.addEventListener('change', sync);

  Site.projects = { sync: sync, select: function (slug) { select(bySlug(slug), true); } };
})();
