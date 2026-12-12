/* The Accessibility guide: a dialog with keyboard and screen-reader tips for Mac and Windows, jump links,
   and the switch that pauses every animation on the page. */
(function () {
  var Site = window.Site || (window.Site = {});
  var dialog = document.getElementById('help'), opener = document.querySelector('.help-open');
  if (!dialog || !opener) return;
  if (typeof dialog.showModal !== 'function') { opener.hidden = true; return; }
  var jumped = false;

  opener.addEventListener('click', function () { jumped = false; dialog.showModal(); dialog.querySelector('.help-close').focus(); });
  dialog.querySelector('.help-close').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('close', function () { if (!jumped) opener.focus(); });
  // A click on the dimmed backdrop closes the guide too.
  dialog.addEventListener('click', function (e) {
    if (e.target !== dialog) return;
    var b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  });
  // Links to a section close the guide; the page's own link handler then scrolls there and moves focus.
  Array.prototype.forEach.call(dialog.querySelectorAll('a[href^="#"]'), function (a) {
    a.addEventListener('click', function () { jumped = true; dialog.close(); });
  });

  // Mac and Windows tabs, opening on the visitor's own system.
  var tabs = Array.prototype.slice.call(dialog.querySelectorAll('[role="tab"]'));
  function choose(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { choose(t); });
    t.addEventListener('keydown', function (e) {
      var j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault(); choose(tabs[(j + tabs.length) % tabs.length], true);
    });
  });
  var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  choose(/mac|iphone|ipad/i.test(platform) ? tabs[0] : tabs[1]);

  // Pause all animations
  var sw = dialog.querySelector('.motion-switch');
  function show() { sw.setAttribute('aria-checked', String(!!Site.motionOff)); }
  sw.addEventListener('click', function () {
    Site.motionOff = !Site.motionOff;
    try { localStorage.setItem('motion-off', Site.motionOff ? '1' : '0'); } catch (e) {}
    document.documentElement.classList.toggle('motion-off', Site.motionOff);
    show();
    document.dispatchEvent(new CustomEvent('motion:change'));
  });
  show();
})();
