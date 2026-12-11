/* Google Analytics 4 (free). Off until a Measurement ID is put in index.html:
   <meta name="ga-id" content="G-XXXXXXXXXX">
   GA4 records page views and scrolling on its own; this file adds a few named events:
   section_view, hero_click, project_tab, tools_expand, route_stop, chess_solved, chess_show_me, contact_click. */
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
      ['journey', 'about', 'projects', 'tools', 'how', 'life', 'contact'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) io.observe(el);
      });
    }
    // Bubble phase, so each control's own handler has already run (for example aria-expanded is updated).
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.stage [role="tab"], .layer-toggle, .route-stop > button, .chess-show, #contact a, .hero .btn');
      if (!t) return;
      if (t.matches('[role="tab"]')) send('project_tab', { project: t.dataset.demo });
      else if (t.matches('.layer-toggle')) { if (t.getAttribute('aria-expanded') === 'true') send('tools_expand', { layer: t.closest('.layer').dataset.layer }); }
      else if (t.matches('.route-stop > button')) send('route_stop', { stop: (t.querySelector('.route-title') || t).textContent.trim() });
      else if (t.matches('.chess-show')) send('chess_show_me');
      else if (t.matches('#contact a')) send('contact_click', { link: /^mailto:/.test(t.getAttribute('href')) ? 'email' : 'linkedin' });
      else send('hero_click', { label: t.textContent.trim() });
    });
    document.addEventListener('chess:solved', function () { send('chess_solved'); });
  }

  Site.analytics = {
    init: function (id) {
      if (started || !/^G-[A-Z0-9]+$/.test(id || '')) return false;
      started = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', id);
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.appendChild(s);
      wire();
      return true;
    }
  };

  var meta = document.querySelector('meta[name="ga-id"]');
  if (meta && meta.content.trim()) Site.analytics.init(meta.content.trim());
})();
