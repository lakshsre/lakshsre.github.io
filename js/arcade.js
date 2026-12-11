/* Games tab: Play opens the game full-screen in a dialog, inside the page.
   The Play links work on their own (no JavaScript, or a modified click opens the game's own page). */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.cab-play'));
  if (!links.length || typeof HTMLDialogElement !== 'function') return;

  var dialog = document.createElement('dialog');
  dialog.className = 'arcade-dialog';
  dialog.setAttribute('aria-labelledby', 'arcade-title');
  dialog.innerHTML =
    '<div class="arcade-bar">' +
      '<h2 class="arcade-title" id="arcade-title"></h2>' +
      '<a class="arcade-own" target="_blank" rel="noopener">Open in its own tab</a>' +
      '<button type="button" class="arcade-close">Close</button>' +
    '</div>' +
    '<iframe title="" allow="fullscreen"></iframe>';
  document.body.appendChild(dialog);
  var frame = dialog.querySelector('iframe'), titleEl = dialog.querySelector('.arcade-title');
  var own = dialog.querySelector('.arcade-own'), opener = null;

  function close() { if (dialog.open) dialog.close(); }
  dialog.querySelector('.arcade-close').addEventListener('click', close);
  // A click on the dimmed backdrop (outside the dialog box) closes it too.
  dialog.addEventListener('click', function (e) {
    if (e.target !== dialog) return;
    var b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
  });
  dialog.addEventListener('close', function () {
    frame.setAttribute('src', 'about:blank'); // stops the game
    document.documentElement.classList.remove('arcade-open');
    if (opener) opener.focus();
  });
  // The games run in their own frame, so Escape pressed inside a game arrives as a message.
  window.addEventListener('message', function (e) {
    if (e.source === frame.contentWindow && e.data && e.data.type === 'arcade:close') close();
  });
  frame.addEventListener('load', function () {
    if (!dialog.open || frame.getAttribute('src') === 'about:blank') return;
    try { frame.contentWindow.focus(); } catch (e) { /* the game takes focus when tapped */ }
  });

  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; // let the browser open it elsewhere
      e.preventDefault();
      opener = a;
      var name = a.closest('.cab').querySelector('.cab-name').textContent.trim();
      titleEl.textContent = name;
      frame.title = name + ', playable';
      own.href = a.getAttribute('href');
      document.documentElement.classList.add('arcade-open');
      dialog.showModal();
      frame.setAttribute('src', a.getAttribute('href') + 'index.html?embed=1');
    });
  });
})();
