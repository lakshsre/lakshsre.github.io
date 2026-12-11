/* Tools section: the "Show all" toggles. Names and logos are already in the HTML
   (written by tools/render-tools.py), so the section reads without this script. */
(function () {
  var root = document.getElementById('tools');
  if (!root) return;
  Array.prototype.forEach.call(root.querySelectorAll('.layer-toggle'), function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.closest('.layer').classList.toggle('is-open', open);
    });
  });
})();
