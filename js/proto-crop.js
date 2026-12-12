/* The PaceMate prototype is a fixed board: a guide on the left and a 390 by 844 phone at x 750, y 28.
   When only the phone is shown, the guide is made inert so keyboard focus and screen readers skip
   what can't be seen. Shared by the Projects stage and the full-screen prototype page. */
(function (g) {
  function phoneOf(doc) {
    var ds = doc.body ? doc.body.getElementsByTagName('div') : [];
    for (var i = 0; i < ds.length; i++) {
      var r = ds[i].getBoundingClientRect();
      if (Math.round(r.width) === 390 && Math.round(r.height) === 844 && Math.round(r.left) === 750) return ds[i];
    }
    return null;
  }
  // The prototype draws no focus ring of its own, so keyboard users get the site's gold one.
  function ring(doc) {
    if (!doc.head || doc.getElementById('pace-focus')) return;
    var st = doc.createElement('style');
    st.id = 'pace-focus';
    st.textContent = ':focus-visible { outline: 3px solid #F5B400 !important; outline-offset: 2px !important; }';
    doc.head.appendChild(st);
  }
  function apply(doc, on) {
    ring(doc);
    var phone = phoneOf(doc);
    if (!phone) return false;
    for (var el = phone; el && el.parentElement && el !== doc.body; el = el.parentElement) {
      Array.prototype.forEach.call(el.parentElement.children, function (s) {
        if (s === el || s.tagName === 'SCRIPT' || s.tagName === 'STYLE') return;
        if (on) s.setAttribute('inert', ''); else s.removeAttribute('inert');
      });
    }
    return true;
  }
  // Call with the iframe and a function that says whether only the phone is showing.
  g.PaceCrop = function (iframe, phoneOnly) {
    var doc = null, tries = 0, rq = 0;
    function run() { rq = 0; if (doc) apply(doc, phoneOnly()); }
    function later() { if (!rq) rq = requestAnimationFrame(run); }
    function hook() {
      try { doc = iframe.contentDocument; } catch (e) { return; }
      if (!doc) return;
      // The prototype renders after it unpacks itself, and re-renders as people use it.
      var t = setInterval(function () { if (apply(doc, phoneOnly()) || ++tries > 50) clearInterval(t); }, 150);
      new MutationObserver(later).observe(doc, { childList: true, subtree: true });
    }
    iframe.addEventListener('load', hook);
    // The frame may have loaded already, for example from the cache.
    try { var d = iframe.contentDocument; if (d && d.readyState === 'complete' && d.URL !== 'about:blank') hook(); } catch (e) {}
    return run;
  };
})(window);
