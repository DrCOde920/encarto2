import React, { useState, useEffect, useCallback } from 'react';
import { Disc, RotateCcw, Trophy, Bot, Users, Smartphone, Monitor } from 'lucide-react';
import { api } from './apiClient';

interface PvpCheckersProps {
  matchId?: string;
  opponentName?: string;
  isBotMatch?: boolean;
  localTwoPlayer?: boolean;
  wager?: number;
  onExit: () => void;
  onGameEnd?: (winner: 'Red' | 'White') => void;
}

export type CheckerPiece = '' | 'r' | 'R' | 'w' | 'W';

export function createInitialCheckersBoard(): CheckerPiece[][] {
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => {
      if ((r + c) % 2 === 1) {
        if (r < 3) return 'w'; // Opponent (Top)
        if (r > 4) return 'r'; // Player (Bottom)
      }
      return '';
    })
  );
}

export interface CheckerMove {
  to: [number, number];
  captured?: [number, number];
}

export function getValidCheckersMoves(board: CheckerPiece[][], r: number, c: number): CheckerMove[] {
  const piece = board[r]?.[c];
  if (!piece) return [];

  const isRed = piece.toLowerCase() === 'r';
  const isKing = piece === 'R' || piece === 'W';
  const dirs: number[] = [];

  if (isRed || isKing) dirs.push(-1);
  if (!isRed || isKing) dirs.push(1);

  const moves: CheckerMove[] = [];
  const inBounds = (row: number, col: number) => row >= 0 && row < 8 && col >= 0 && col < 8;

  for (const dr of dirs) {
    for (const dc of [-1, 1]) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;

      const occupant = board[nr][nc];
      if (!occupant) {
        moves.push({ to: [nr, nc] });
      } else {
        const isEnemy = isRed ? occupant.toLowerCase() === 'w' : occupant.toLowerCase() === 'r';
        const jr = r + dr * 2;
        const jc = c + dc * 2;
        if (isEnemy && inBounds(jr, jc) && !board[jr][jc]) {
          moves.push({ to: [jr, jc], captured: [nr, nc] });
        }
      }
    }
  }

  return moves;
}

export const PvpCheckers: React.FC<PvpCheckersProps> = ({
  matchId,
  opponentName = 'Kingmaker Bot',
  isBotMatch = true,
  localTwoPlayer = false,
  wager = 0,
  onExit,
  onGameEnd,
}) => {
  const [board, setBoard] = useState<CheckerPiece[][]>(() => createInitialCheckersBoard());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [validMoves, setValidMoves] = useState<CheckerMove[]>([]);
  const [turn, setTurn] = useState<'Red' | 'White'>('Red');
  const [winner, setWinner] = useState<'Red' | 'White' | null>(null);
  const [redCaptures, setRedCaptures] = useState(0);
  const [whiteCaptures, setWhiteCaptures] = useState(0);

  const applyMove = useCallback(
    (fromR: number, fromC: number, move: CheckerMove, currentBoard: CheckerPiece[][], currentTurn: 'Red' | 'White') => {
      const next = currentBoard.map((row) => [...row]);
      let piece = next[fromR][fromC];
      const [toR, toC] = move.to;

      // King promotion
      if (piece === 'r' && toR === 0) piece = 'R';
      if (piece === 'w' && toR === 7) piece = 'W';

      next[toR][toC] = piece;
      next[fromR][fromC] = '';

      if (move.captured) {
        next[move.captured[0]][move.captured[1]] = '';
        if (currentTurn === 'Red') setRedCaptures((c) => c + 1);
        else setWhiteCaptures((c) => c + 1);
      }

      setBoard(next);
      setSelected(null);
      setValidMoves([]);

      const flat = next.flat();
      const hasRed = flat.some((p) => p.toLowerCase() === 'r');
      const hasWhite = flat.some((p) => p.toLowerCase() === 'w');

      if (!hasWhite) {
        setWinner('Red');
        onGameEnd?.('Red');
        return;
      }
      if (!hasRed) {
        setWinner('White');
        onGameEnd?.('White');
        return;
      }

      const nextTurn = currentTurn === 'Red' ? 'White' : 'Red';
      const nextColor = nextTurn === 'Red' ? 'r' : 'w';
      const nextPlayerCanMove = next.some((row, r) =>
        row.some((piece, c) => piece.toLowerCase() === nextColor && getValidCheckersMoves(next, r, c).length > 0)
      );
      if (!nextPlayerCanMove) {
        setWinner(currentTurn);
        onGameEnd?.(currentTurn);
        return;
      }

      setTurn(nextTurn);

      if (matchId) {
        api.syncGameRoom(matchId, { board: next, turn: nextTurn }).catch(() => {});
      }
    },
    [matchId, onGameEnd]
  );

  // Automated Opponent / Bot Turn (White)
  useEffect(() => {
    if (localTwoPlayer || winner || turn !== 'White') return;
    const timer = setTimeout(() => {
      const allMoves: Array<{ from: [number, number]; move: CheckerMove }> = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c].toLowerCase() === 'w') {
            const mList = getValidCheckersMoves(board, r, c);
            for (const m of mList) allMoves.push({ from: [r, c], move: m });
          }
        }
      }

      if (allMoves.length === 0) {
        setWinner('Red');
        onGameEnd?.('Red');
        return;
      }

      // Prioritize captures
      const jumps = allMoves.filter((x) => Boolean(x.move.captured));
      const pool = jumps.length > 0 ? jumps : allMoves;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      applyMove(chosen.from[0], chosen.from[1], chosen.move, board, 'White');
    }, 600);

    return () => clearTimeout(timer);
  }, [turn, winner, board, applyMove, onGameEnd, localTwoPlayer]);

  const handleCellTap = (r: number, c: number) => {
    if (winner || (!localTwoPlayer && turn !== 'Red')) return;

    if (selected) {
      const [sr, sc] = selected;
      if (sr === r && sc === c) {
        setSelected(null);
        setValidMoves([]);
        return;
      }
      const matched = validMoves.find((m) => m.to[0] === r && m.to[1] === c);
      if (matched) {
        applyMove(sr, sc, matched, board, turn);
        return;
      }
    }

    if (board[r][c].toLowerCase() === (turn === 'Red' ? 'r' : 'w')) {
      setSelected([r, c]);
      setValidMoves(getValidCheckersMoves(board, r, c));
    } else {
      setSelected(null);
      setValidMoves([]);
    }
  };

  const resetGame = () => {
    setBoard(createInitialCheckersBoard());
    setSelected(null);
    setValidMoves([]);
    setTurn('Red');
    setWinner(null);
    setRedCaptures(0);
    setWhiteCaptures(0);
  };

  const opponentLabel = localTwoPlayer ? 'Player 2' : opponentName;

  return (
    <div className="flex flex-col items-center justify-center w-full bg-zinc-950/95 p-3 sm:p-6 rounded-3xl border border-white/10 shadow-2xl">
      <div className="flex flex-wrap justify-between items-center w-full max-w-2xl mb-4 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
            <Disc className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black italic text-white uppercase tracking-tighter">
              Checkers
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              {!localTwoPlayer && isBotMatch ? <Bot className="w-3 h-3 text-cyan-400" /> : <Users className="w-3 h-3 text-emerald-400" />}
              {localTwoPlayer ? 'Two players · Same device' : `vs. ${opponentLabel}`} {wager > 0 ? `• $${wager} Wager` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetGame}
            className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl font-bold uppercase text-[10px] flex items-center gap-1.5 min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={onExit}
            className="px-3.5 py-2 bg-red-600/20 text-red-400 border border-red-500/30 rounded-xl font-black uppercase text-[10px] hover:bg-red-600 hover:text-white transition-all min-h-[40px]"
          >
            Back to games
          </button>
        </div>
      </div>

      {/* Scoreboard */}
      <div className="w-full max-w-2xl grid grid-cols-2 gap-2 mb-3">
        <div className={`p-2.5 rounded-xl border flex items-center justify-between ${turn === 'Red' ? 'bg-red-500/15 border-red-500/40' : 'bg-zinc-900/70 border-white/5'}`}>
          <div>
            <p className="text-[10px] font-black uppercase text-red-400">{localTwoPlayer ? 'Player 1 (Red)' : 'You (Red)'}</p>
            <p className="text-xs font-bold text-white">Captured: {redCaptures}</p>
          </div>
          {turn === 'Red' && !winner && (
            <span className="px-2 py-0.5 rounded bg-red-500 text-white text-[9px] font-black uppercase">{localTwoPlayer ? 'Red to move' : 'Your move'}</span>
          )}
        </div>
        <div className={`p-2.5 rounded-xl border flex items-center justify-between ${turn === 'White' ? 'bg-zinc-200/15 border-white/40' : 'bg-zinc-900/70 border-white/5'}`}>
          <div>
            <p className="text-[10px] font-black uppercase text-zinc-300">{opponentLabel} (White)</p>
            <p className="text-xs font-bold text-white">Captured: {whiteCaptures}</p>
          </div>
          {turn === 'White' && !winner && (
            <span className="px-2 py-0.5 rounded bg-white text-black text-[9px] font-black uppercase">{localTwoPlayer ? 'White to move' : 'Thinking…'}</span>
          )}
        </div>
      </div>

      {winner && (
        <div className="w-full max-w-2xl mb-4 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span className="text-sm font-black uppercase text-white">
              {winner} wins
            </span>
          </div>
          <button onClick={resetGame} className="px-4 py-2 bg-emerald-500 text-black font-black uppercase text-xs rounded-xl">
            Play Again
          </button>
        </div>
      )}

      {/* Responsive Checkers Board */}
      <div className="w-full max-w-[460px] aspect-square grid grid-cols-8 border-4 border-zinc-800 rounded-2xl overflow-hidden shadow-2xl touch-manipulation select-none">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected?.[0] === r && selected?.[1] === c;
            const moveOption = validMoves.find((m) => m.to[0] === r && m.to[1] === c);

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellTap(r, c)}
                aria-pressed={isSelected}
                aria-label={`${'abcdefgh'[c]}${8 - r}, ${piece ? `${piece.toLowerCase() === 'r' ? 'Red' : 'White'} ${piece === 'R' || piece === 'W' ? 'king' : 'piece'}` : 'empty'}${moveOption ? ', legal move' : ''}`}
                className={`relative flex items-center justify-center transition-all ${
                  isDark ? 'bg-zinc-900' : 'bg-zinc-700/60'
                } ${isSelected ? 'ring-inset ring-4 ring-amber-400 bg-amber-500/20' : ''}`}
              >
                {moveOption && (
                  <span
                    className={`w-4 h-4 rounded-full animate-pulse ${
                      moveOption.captured ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' : 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                    }`}
                  />
                )}
                {piece && (
                  <div
                    className={`w-[74%] h-[74%] rounded-full shadow-lg flex items-center justify-center border-2 transition-transform ${
                      piece.toLowerCase() === 'r'
                        ? 'bg-gradient-to-br from-red-500 to-red-700 border-red-300 text-white'
                        : 'bg-gradient-to-br from-zinc-100 to-zinc-400 border-white text-zinc-900'
                    }`}
                  >
                    {(piece === 'R' || piece === 'W') && <span className="text-xs sm:text-sm font-black">♔</span>}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="w-full max-w-2xl mt-4 flex items-center justify-between text-[11px] text-zinc-400 bg-zinc-900/60 p-3 rounded-xl border border-white/5">
        <span className="flex items-center gap-1.5 font-bold text-zinc-300">
          <Smartphone className="w-3.5 h-3.5 text-red-400" /> Tap Disc → Tap Highlighted Square (Gold = Jump Capture)
        </span>
        <span className="hidden sm:flex items-center gap-1.5 font-bold text-zinc-300">
          <Monitor className="w-3.5 h-3.5 text-cyan-400" /> Reach the opposite edge to crown a piece.
        </span>
      </div>
    </div>
  );
};

export default PvpCheckers;

