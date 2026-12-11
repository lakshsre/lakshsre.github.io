/* Beyond work scenes: CSS loops that run only while their tile is on screen. */
(function () {
  var Site = window.Site || (window.Site = {});
  if (Site.reduced) return; // Reduced motion: the CSS shows each scene's still final frame.
  Array.prototype.forEach.call(document.querySelectorAll('.scene'), function (scene) {
    Site.whenVisible(scene, function () { scene.classList.add('is-playing'); },
      function () { scene.classList.remove('is-playing'); });
  });
})();
