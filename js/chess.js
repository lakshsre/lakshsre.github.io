/* Beyond work: a mate-in-one puzzle. The position and its single mating move come from
   js/data/chess.js (checked at build time by tools/pick-chess.py), so no chess rules ship here:
   a move is right if it matches the answer. */
(function () {
  var root = document.querySelector('.chess'), P = window.CHESS;
  if (!root || !P) return;
  var board = root.querySelector('.chessboard'), status = root.querySelector('.chess-status');
  var MSG = { start: 'Your move: mate in one.', wrong: "That's not mate. Try again.", pick: 'Pick a white piece to move.',
    mate: 'Checkmate! Okay, we need to play a game sometime.' };
  var note = root.querySelector('.chess-note');
  var NOTE = "This is Légal's mate, a trap named after an 18th-century French master.";
  // Screen readers only announce a change, so a repeated message gets an invisible extra space.
  function say(msg) { status.textContent = status.textContent === msg ? msg + '\u00a0' : msg; }
  var GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  var NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
  var FILES = 'abcdefgh';
  var showBtn = root.querySelector('.chess-show');
  var timer = null; // the pending wrong-move or Show me step, cancelled by Reset
  var flight = null; // the winning move's glide, cancelled by Reset
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pos, selected = null, solved = false, busy = false, cells = {}, focusSq = null;

  function parse(fen) {
    var out = {}, rows = fen.split(' ')[0].split('/');
    rows.forEach(function (row, r) {
      var f = 0;
      row.split('').forEach(function (ch) {
        if (/\d/.test(ch)) { f += +ch; return; }
        out[FILES[f] + (8 - r)] = ch; f++;
      });
    });
    return out;
  }
  function isWhite(ch) { return !!ch && ch === ch.toUpperCase(); }

  // Build 8 rows of 8 square buttons, rank 8 at the top.
  for (var r = 8; r >= 1; r--) {
    var row = document.createElement('div'); row.setAttribute('role', 'row'); row.className = 'board-row';
    for (var f = 0; f < 8; f++) {
      var id = FILES[f] + r, cell = document.createElement('div'), b = document.createElement('button');
      cell.setAttribute('role', 'gridcell'); cell.className = 'board-cell';
      b.type = 'button'; b.className = 'sq ' + ((f + r) % 2 ? 'sq-light' : 'sq-dark'); b.dataset.sq = id; b.tabIndex = -1;
      cell.appendChild(b); row.appendChild(cell); cells[id] = b;
    }
    board.appendChild(row);
  }
  root.classList.add('is-ready');

  function render() {
    Object.keys(cells).forEach(function (id) {
      var b = cells[id], ch = pos[id];
      b.innerHTML = ch ? '<span class="pc">' + GLYPH[ch.toLowerCase()] + '\uFE0E</span>' : '';
      b.classList.toggle('pc-w', isWhite(ch));
      b.classList.toggle('pc-b', !!ch && !isWhite(ch));
      b.classList.toggle('is-selected', id === selected);
      b.setAttribute('aria-label', id + ', ' + (ch ? (isWhite(ch) ? 'white ' : 'black ') + NAME[ch.toLowerCase()] : 'empty'));
      b.setAttribute('aria-pressed', id === selected ? 'true' : 'false');
    });
  }
  function setFocus(id, move) {
    if (focusSq) cells[focusSq].tabIndex = -1;
    focusSq = id; cells[id].tabIndex = 0;
    if (move) cells[id].focus();
  }
  function reset() {
    clearTimeout(timer); timer = null; root.classList.remove('is-wrong');
    if (flight) { flight.cancel(); flight = null; }
    pos = parse(P.fen); selected = null; solved = false; busy = false;
    Object.keys(cells).forEach(function (id) { cells[id].classList.remove('is-mate', 'is-last', 'is-moving'); });
    status.textContent = MSG.start;
    if (note) note.textContent = '';
    showBtn.disabled = false;
    render();
    // Keyboard focus starts on the first white piece.
    var first = Object.keys(pos).filter(function (id) { return isWhite(pos[id]); }).sort()[0];
    setFocus(first, false);
  }
  function blackKing() { return Object.keys(pos).filter(function (id) { return pos[id] === 'k'; })[0]; }

  function move(from, to) {
    if (from + to === P.answer) {
      var a = cells[from].getBoundingClientRect(), b = cells[to].getBoundingClientRect();
      pos[to] = pos[from]; delete pos[from]; selected = null; solved = true;
      render();
      say(MSG.mate);
      root.dispatchEvent(new CustomEvent('chess:solved', { bubbles: true }));
      if (note) note.textContent = NOTE;
      showBtn.disabled = true;
      var land = function () {
        flight = null;
        cells[to].classList.remove('is-moving');
        cells[from].classList.add('is-last'); cells[to].classList.add('is-last');
        cells[blackKing()].classList.add('is-mate');
      };
      // The knight glides from its square to the mating square with a small lift, then the king is marked.
      var piece = cells[to].querySelector('.pc');
      if (calm.matches || !piece || !piece.animate) { land(); return; }
      var dx = a.left - b.left, dy = a.top - b.top;
      cells[to].classList.add('is-moving');
      flight = piece.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
        { transform: 'translate(' + dx / 2 + 'px,' + dy / 2 + 'px) scale(1.2)', offset: 0.5 },
        { transform: 'none' }
      ], { duration: 520, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' });
      flight.onfinish = land;
      return;
    }
    selected = null; busy = true;
    say(MSG.wrong);
    render();
    root.classList.remove('is-wrong'); void root.offsetWidth; root.classList.add('is-wrong');
    timer = setTimeout(function () { busy = false; root.classList.remove('is-wrong'); }, 400);
  }

  function choose(id) {
    if (solved || busy) return;
    var ch = pos[id];
    if (!selected) {
      if (isWhite(ch)) { selected = id; render(); if (status.textContent.trim() === MSG.pick) say(MSG.start); }
      else say(MSG.pick);
      return;
    }
    if (id === selected) { selected = null; render(); return; }
    if (isWhite(ch)) { selected = id; render(); return; }
    move(selected, id);
  }

  board.addEventListener('click', function (e) {
    var b = e.target.closest('.sq'); if (!b) return;
    setFocus(b.dataset.sq, false);
    choose(b.dataset.sq);
  });
  board.addEventListener('keydown', function (e) {
    var b = e.target.closest('.sq'); if (!b) return;
    var id = b.dataset.sq, f = FILES.indexOf(id[0]), r = +id[1];
    var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d) {
      e.preventDefault();
      var nf = Math.min(7, Math.max(0, f + d[0])), nr = Math.min(8, Math.max(1, r + d[1]));
      setFocus(FILES[nf] + nr, true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault(); setFocus((e.key === 'Home' ? 'a' : 'h') + r, true);
    }
  });
  root.querySelector('.chess-reset').addEventListener('click', reset);
  showBtn.addEventListener('click', function () {
    if (solved || busy) return;
    var from = P.answer.slice(0, 2), to = P.answer.slice(2, 4);
    selected = from; busy = true; render();
    timer = setTimeout(function () { busy = false; move(from, to); }, 600);
  });
  reset();
})();
