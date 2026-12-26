/* Google Analytics 4 (free). Off until an ID is put in index.html, either a Measurement ID or a
   Google tag container ID: <meta name="ga-id" content="G-XXXXXXXXXX"> or content="GTM-XXXXXXX".
   A local copy (file://, localhost) never sends anything, so testing does not count as visits.
   A browser that has opened the site with ?notrack=1 never sends anything either (see the end of this file).
   GA4 records page views and scrolling on its own; this file adds a few named events:
   section_view, hero_click, journey_jump, project_view, game_play, deck_open, resume_download, tools_expand, chess_solved, chess_show_me, contact_click. */
(function () {
  var Site = window.Site || (window.Site = {});
  var started = false;

  function send(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  function wire() {
    if ('IntersectionObserver' in window) {
      var seen = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var id = e.target.id;
          if (e.isIntersecting && !seen[id]) { seen[id] = true; send('section_view', { section: id }); }
        });
      }, { threshold: 0, rootMargin: '0px 0px -50% 0px' }); // seen once a section reaches the middle of the screen; works for sections taller than the screen
      ['journey', 'projects', 'tools', 'life', 'contact'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) io.observe(el);
      });
    }
    // Bubble phase, so each control's own handler has already run (for example aria-expanded is updated).
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('#journey [data-go], #journey .tl-dot, .layer-toggle, .cab-play, .chess-show, a.deck, .course-more a, a[download], #contact a, .hero .btn');
      if (!t) return;
      if (t.matches('#journey [data-go], #journey .tl-dot')) send('journey_jump', { to: t.dataset.go !== undefined ? +t.dataset.go : +t.closest('.step').dataset.step });
      else if (t.matches('.layer-toggle')) { if (t.getAttribute('aria-expanded') === 'true') send('tools_expand', { layer: t.closest('.layer').dataset.layer }); }
      else if (t.matches('a.deck, .course-more a')) send('deck_open', { deck: t.getAttribute('href').split('/').pop().replace(/\.pdf$/, '') });
      else if (t.matches('a[download]')) send('resume_download', { from: t.closest('#contact') ? 'contact' : 'hero' });
      else if (t.matches('.cab-play')) send('game_play', { game: t.getAttribute('href').replace(/\/$/, '').split('/').pop() });
      else if (t.matches('.chess-show')) send('chess_show_me');
      else if (t.matches('#contact a')) send('contact_click', { link: /^mailto:/.test(t.getAttribute('href')) ? 'email' : /github/.test(t.getAttribute('href')) ? 'github' : 'linkedin' });
      else send('hero_click', { label: t.textContent.trim() || t.getAttribute('aria-label') || '' });
    });
    document.addEventListener('chess:solved', function () { send('chess_solved'); });
    document.addEventListener('project:view', function (e) { send('project_view', { project: e.detail.project }); });
  }

  Site.analytics = {
    init: function (id) {
      if (started || !/^(G|GTM)-[A-Z0-9]+$/.test(id || '')) return false;
      started = true;
      var container = /^GTM-/.test(id);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (!container) window.gtag('config', id); // a Google tag container carries its own GA4 settings
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/' + (container ? 'gtm.js' : 'gtag/js') + '?id=' + encodeURIComponent(id);
      document.head.appendChild(s);
      wire();
      return true;
    }
  };

  // Your own visits: open the site once with ?notrack=1 on each phone or browser you use and that browser
  // is never counted again; ?notrack=0 counts it again. The choice is kept in the browser's local storage.
  function own() {
    try {
      var m = /[?&]notrack=([01])(?:&|$)/.exec(location.search);
      if (m) {
        if (m[1] === '1') localStorage.setItem('notrack', '1'); else localStorage.removeItem('notrack');
        var q = location.search.replace(/([?&])notrack=[01](&|$)/, function (all, a, b) { return b ? a : ''; }).replace(/[?&]$/, '');
        history.replaceState(null, '', location.pathname + q + location.hash);
      }
      return localStorage.getItem('notrack') === '1';
    } catch (e) { return false; }
  }

  var meta = document.querySelector('meta[name="ga-id"]');
  var local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (meta && meta.content.trim() && !local && !own()) Site.analytics.init(meta.content.trim());
})();
