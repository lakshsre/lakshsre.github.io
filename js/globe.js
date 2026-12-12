/* Globe finale for the journey map.
   During the Pune to Ann Arbor leg, journey.js calls Site.journey.setGlobe(t) with t from 0 to 1.
   The flat map fades out, a dotted globe (d3-geo orthographic, drawn on canvas) turns from
   India to Michigan, and the flight arc is drawn over the curve of the earth up to the traveler. */
(function () {
  var Site = window.Site;
  var mapEl = document.querySelector('.journey-map');
  var canvas = mapEl && mapEl.querySelector('canvas.globe');
  if (!canvas || !window.d3 || !window.GLOBE_POINTS) return;

  var ctx = canvas.getContext('2d');
  var PUNE = [73.86, 18.52], ANN = [-83.74, 42.28];
  var ROT_FROM = [-78, -18], ROT_TO = [84, -42]; // d3 rotate: centre lon/lat = minus these
  var flight = d3.geoInterpolate(PUNE, ANN);
  var projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
  var path = d3.geoPath(projection, ctx);
  var pts = window.GLOBE_POINTS;
  var ready = false, lastT = -1, W = 0, H = 0, dpr = 1;
  var flat = mapEl.querySelector('.jmap');

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function size() {
    W = mapEl.clientWidth; H = mapEl.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    var narrow = W < 700;
    var r = Math.min(W * (narrow ? 0.44 : 0.4), H * (narrow ? 0.36 : 0.42));
    projection.scale(r).translate([W / 2, H * (narrow ? 0.44 : 0.47)]);
  }

  function draw(t) {
    var rot = [lerp(ROT_FROM[0], ROT_TO[0], t), lerp(ROT_FROM[1], ROT_TO[1], t)];
    projection.rotate(rot);
    canvas.dataset.rotLon = String(Math.round(-rot[0]));
    var centre = [-rot[0], -rot[1]];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Sphere outline and a faint glow
    ctx.beginPath(); path({ type: 'Sphere' });
    ctx.fillStyle = 'rgba(36, 51, 107, 0.7)'; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(170, 179, 209, 0.35)'; ctx.stroke();

    // Graticule, very faint
    ctx.beginPath(); path(d3.geoGraticule10());
    ctx.strokeStyle = 'rgba(170, 179, 209, 0.07)'; ctx.stroke();

    // Land dots on the visible hemisphere
    var s = projection.scale(), dot = Math.max(1.8, s / 105);
    for (var i = 0; i < pts.length; i += 3) {
      var p = [pts[i], pts[i + 1]];
      if (d3.geoDistance(p, centre) > Math.PI / 2 - 0.02) continue;
      var xy = projection(p);
      ctx.fillStyle = pts[i + 2] ? '#8fa0da' : '#4f63ab';
      ctx.beginPath(); ctx.arc(xy[0], xy[1], dot / 2, 0, 2 * Math.PI); ctx.fill();
    }

    // Flight arc up to the traveler, then the traveler itself
    var n = Math.max(2, Math.round(80 * t));
    var line = [];
    for (var k = 0; k <= n; k++) line.push(flight((k / n) * t));
    ctx.beginPath(); path({ type: 'LineString', coordinates: line });
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#f5b400'; ctx.stroke();

    function marker(lonlat, r, glow) {
      if (d3.geoDistance(lonlat, centre) > Math.PI / 2) return;
      var xy = projection(lonlat);
      if (glow) { ctx.beginPath(); ctx.arc(xy[0], xy[1], r * 2.4, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(245, 180, 0, 0.22)'; ctx.fill(); }
      ctx.beginPath(); ctx.arc(xy[0], xy[1], r, 0, 2 * Math.PI); ctx.fillStyle = '#f5b400'; ctx.fill();
      return xy;
    }
    marker(PUNE, 3.5, false);
    if (t < 1) marker(flight(t), 7, true);
    else {
      var aa = marker(ANN, 8, true);
      if (aa) {
        ctx.font = '700 15px "Familjen Grotesk", system-ui, sans-serif';
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
        ctx.shadowColor = '#18234d'; ctx.shadowBlur = 8;
        ctx.fillText('Ann Arbor', aa[0], aa[1] + 30);
        ctx.shadowBlur = 0;
      }
    }
  }

  function setGlobe(t) {
    t = clamp(t, 0, 1);
    var show = clamp(t / 0.15, 0, 1); // flat map hands over during the first 15% of the flight
    canvas.style.opacity = show.toFixed(3);
    if (flat) flat.style.opacity = (1 - show).toFixed(3);
    mapEl.classList.toggle('is-globe', show > 0.5);
    mapEl.dataset.globe = t.toFixed(3);
    if (!ready || show === 0) { lastT = -1; return; }
    if (Math.abs(t - lastT) < 0.0005) return;
    lastT = t;
    draw(t);
  }

  function init() {
    if (ready) return;
    ready = true;
    canvas.setAttribute('data-ready', '');
    size();
    var t = parseFloat(mapEl.dataset.globe || '0');
    lastT = -1; setGlobe(t);
  }

  Site.journey = Site.journey || { progress: 0 };
  Site.journey.setGlobe = setGlobe;
  Site.whenVisible(mapEl, init, null);
  window.addEventListener('resize', function () { if (!ready) return; size(); lastT = -1; setGlobe(parseFloat(mapEl.dataset.globe || '0')); });
})();
