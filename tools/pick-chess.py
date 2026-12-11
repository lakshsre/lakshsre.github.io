"""Picks the chess puzzle for Beyond work and writes js/data/chess.js.
Each candidate must be a legal position, white to move, at most 7 pieces, with exactly one
mating move. Needs python-chess at build time only: pip install chess
Run from the site folder: python3 tools/pick-chess.py"""
import json, pathlib, chess

CANDIDATES = [
    '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',   # smothered mate
    '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1',   # back-rank mate
]

def mates(board):
    out = []
    for m in board.legal_moves:
        board.push(m)
        if board.is_checkmate(): out.append(m.uci())
        board.pop()
    return out

for fen in CANDIDATES:
    b = chess.Board(fen)
    ok = b.is_valid() and b.turn == chess.WHITE and len(b.piece_map()) <= 7 and not b.is_check()
    m = mates(b) if ok else []
    print(fen, 'valid' if ok else 'invalid', m)
    if ok and len(m) == 1:
        out = pathlib.Path(__file__).resolve().parent.parent / 'js/data/chess.js'
        out.write_text('/* Mate-in-one puzzle, picked and verified by tools/pick-chess.py. */\n'
                       'window.CHESS = ' + json.dumps({'fen': fen, 'answer': m[0]}) + ';\n')
        print('wrote', out, m[0]); break
else:
    raise SystemExit('no candidate has exactly one mating move')
