/* Tools section: adds Devicon logos once the stack is near the screen, and the
   show-all toggles. Names are already in the HTML, so the section reads without this. */
(function () {
  var Site = window.Site || (window.Site = {});
  var root = document.getElementById('tools');
  if (!root) return;
  var CDN = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/';

  function loadLogos() {
    Array.prototype.forEach.call(root.querySelectorAll('.tool-mark[data-icon]'), function (mark) {
      var slug = mark.dataset.icon, img = new Image();
      img.alt = ''; img.width = 22; img.height = 22; img.decoding = 'async';
      // Only a logo that actually loaded replaces the initials; a failed one never shows.
      img.onload = function () { mark.appendChild(img); mark.classList.add('has-logo'); };
      img.src = CDN + slug + '/' + slug + '-original.svg';
    });
  }
  // Start fetching logos a little before the section scrolls into view.
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); loadLogos(); }
    }, { rootMargin: '400px 0px' });
    io.observe(root);
  } else loadLogos();

  Array.prototype.forEach.call(root.querySelectorAll('.layer-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.closest('.layer').classList.toggle('is-open', open);
    });
  });
})();
