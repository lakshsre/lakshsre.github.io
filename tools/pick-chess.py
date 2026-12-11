"""Picks the chess puzzle for Beyond work and writes js/data/chess.js.
Each candidate must be a legal position, white to move, not in check, with exactly one
mating move; the script also lists the checks that are not mate (the decoys). Needs python-chess at build time only: pip install chess
Run from the site folder: python3 tools/pick-chess.py"""
import json, pathlib, chess

CANDIDATES = [
    # Légal's mate: 1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6 5.Nxe5 Bxd1 6.Bxf7+ Ke7 — White is a queen down.
    'rn1q1bnr/ppp1kB1p/3p2p1/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ - 1 7',
    '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',   # smothered mate
    '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1',   # back-rank mate
]

def mates(board):
    out, decoys = [], []
    for m in board.legal_moves:
        board.push(m)
        if board.is_checkmate(): out.append(m.uci())
        elif board.is_check(): decoys.append(m.uci())
        board.pop()
    print('  decoy checks:', decoys)
    return out

for fen in CANDIDATES:
    b = chess.Board(fen)
    ok = b.is_valid() and b.turn == chess.WHITE and not b.is_check()
    m = mates(b) if ok else []
    print(fen, 'valid' if ok else 'invalid', m)
    if ok and len(m) == 1:
        out = pathlib.Path(__file__).resolve().parent.parent / 'js/data/chess.js'
        out.write_text('/* Mate-in-one puzzle, picked and verified by tools/pick-chess.py. */\n'
                       'window.CHESS = ' + json.dumps({'fen': fen, 'answer': m[0]}) + ';\n')
        print('wrote', out, m[0]); break
else:
    raise SystemExit('no candidate has exactly one mating move')
