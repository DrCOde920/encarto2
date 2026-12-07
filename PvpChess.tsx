import React, { useState, useEffect, useCallback } from 'react';
import { Crown, RotateCcw, Shield, Trophy, Bot, Users, Smartphone, Monitor } from 'lucide-react';
import { api } from './apiClient';

interface PvpChessProps {
  matchId?: string;
  opponentName?: string;
  isBotMatch?: boolean;
  localTwoPlayer?: boolean;
  wager?: number;
  onExit: () => void;
  onGameEnd?: (winner: 'White' | 'Black') => void;
}

const INITIAL_BOARD: string[][] = [
  ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
  ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
  ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
];

const PIECE_NAMES: Record<string, string> = { r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king', p: 'pawn' };

const PIECE_SYMBOLS: Record<string, string> = {
  r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟',
  R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔', P: '♙',
};

export function isWhitePiece(piece: string): boolean {
  return Boolean(piece) && piece === piece.toUpperCase();
}

export function isBlackPiece(piece: string): boolean {
  return Boolean(piece) && piece === piece.toLowerCase();
}

export function getValidChessMoves(board: string[][], r: number, c: number): Array<[number, number]> {
  const piece = board[r]?.[c];
  if (!piece) return [];
  const isWhite = isWhitePiece(piece);
  const type = piece.toLowerCase();
  const moves: Array<[number, number]> = [];

  const inBounds = (row: number, col: number) => row >= 0 && row < 8 && col >= 0 && col < 8;
  const isAlly = (row: number, col: number) => {
    const target = board[row][col];
    if (!target) return false;
    return isWhite ? isWhitePiece(target) : isBlackPiece(target);
  };
  const isEnemy = (row: number, col: number) => {
    const target = board[row][col];
    if (!target) return false;
    return isWhite ? isBlackPiece(target) : isWhitePiece(target);
  };

  if (type === 'p') {
    const dir = isWhite ? -1 : 1;
    const startRow = isWhite ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && inBounds(r + dir * 2, c) && !board[r + dir * 2][c]) {
        moves.push([r + dir * 2, c]);
      }
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && isEnemy(r + dir, c + dc)) {
        moves.push([r + dir, c + dc]);
      }
    }
  } else if (type === 'n') {
    const deltas = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of deltas) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && !isAlly(nr, nc)) moves.push([nr, nc]);
    }
  } else if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && !isAlly(nr, nc)) moves.push([nr, nc]);
      }
    }
  } else {
    const dirs: Array<[number, number]> = [];
    if (type === 'r' || type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    if (type === 'b' || type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        if (!board[nr][nc]) {
          moves.push([nr, nc]);
        } else {
          if (isEnemy(nr, nc)) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  return moves;
}

export const PvpChess: React.FC<PvpChessProps> = ({
  matchId,
  opponentName = 'Tactical Bot',
  isBotMatch = true,
  localTwoPlayer = false,
  wager = 0,
  onExit,
  onGameEnd,
}) => {
  const [board, setBoard] = useState<string[][]>(INITIAL_BOARD.map((r) => [...r]));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [validMoves, setValidMoves] = useState<Array<[number, number]>>([]);
  const [cursor, setCursor] = useState<[number, number]>([6, 4]);
  const [turn, setTurn] = useState<'White' | 'Black'>('White');
  const [winner, setWinner] = useState<'White' | 'Black' | null>(null);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [capturedByWhite, setCapturedByWhite] = useState<string[]>([]);
  const [capturedByBlack, setCapturedByBlack] = useState<string[]>([]);

  const executeMove = useCallback(
    (fromR: number, fromC: number, toR: number, toC: number, currentBoard: string[][], currentTurn: 'White' | 'Black') => {
      const nextBoard = currentBoard.map((row) => [...row]);
      let movingPiece = nextBoard[fromR][fromC];
      const targetPiece = nextBoard[toR][toC];

      // Pawn promotion
      if (movingPiece === 'P' && toR === 0) movingPiece = 'Q';
      if (movingPiece === 'p' && toR === 7) movingPiece = 'q';

      nextBoard[toR][toC] = movingPiece;
      nextBoard[fromR][fromC] = '';

      if (targetPiece) {
        if (currentTurn === 'White') {
          setCapturedByWhite((prev) => [...prev, targetPiece]);
        } else {
          setCapturedByBlack((prev) => [...prev, targetPiece]);
        }
      }

      const files = 'abcdefgh';
      const notation = `${PIECE_SYMBOLS[movingPiece] || movingPiece} ${files[fromC]}${8 - fromR}→${files[toC]}${8 - toR}${targetPiece ? '×' : ''}`;
      setMoveHistory((prev) => [notation, ...prev.slice(0, 15)]);
      setBoard(nextBoard);
      setSelected(null);
      setValidMoves([]);

      // Check King capture
      const flat = nextBoard.flat();
      if (!flat.includes('k')) {
        setWinner('White');
        onGameEnd?.('White');
        return;
      }
      if (!flat.includes('K')) {
        setWinner('Black');
        onGameEnd?.('Black');
        return;
      }

      const nextTurn = currentTurn === 'White' ? 'Black' : 'White';
      setTurn(nextTurn);

      if (matchId) {
        api.syncGameRoom(matchId, { board: nextBoard, turn: nextTurn, lastMove: notation }).catch(() => {});
      }
    },
    [matchId, onGameEnd]
  );

  // Bot AI or Simulated Opponent Turn for Black
  useEffect(() => {
    if (localTwoPlayer || winner || turn !== 'Black') return;
    const timer = setTimeout(() => {
      const allBlackMoves: Array<{ from: [number, number]; to: [number, number]; score: number }> = [];
      const pieceValues: Record<string, number> = { k: 100, q: 9, r: 5, b: 3, n: 3, p: 1 };

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (isBlackPiece(board[r][c])) {
            const moves = getValidChessMoves(board, r, c);
            for (const [tr, tc] of moves) {
              const target = board[tr][tc];
              const score = (target ? (pieceValues[target.toLowerCase()] || 1) * 10 : 0) + (tr * 0.3);
              allBlackMoves.push({ from: [r, c], to: [tr, tc], score });
            }
          }
        }
      }

      if (allBlackMoves.length === 0) {
        setWinner('White');
        onGameEnd?.('White');
        return;
      }

      allBlackMoves.sort((a, b) => b.score - a.score);
      const topCandidates = allBlackMoves.slice(0, Math.min(3, allBlackMoves.length));
      const chosen = topCandidates[Math.floor(Math.random() * topCandidates.length)];
      executeMove(chosen.from[0], chosen.from[1], chosen.to[0], chosen.to[1], board, 'Black');
    }, 650);

    return () => clearTimeout(timer);
  }, [turn, winner, board, executeMove, onGameEnd, localTwoPlayer]);

  const handleSquareAction = useCallback(
    (r: number, c: number) => {
      if (winner || (!localTwoPlayer && turn !== 'White')) return;
      setCursor([r, c]);

      if (selected) {
        const [sr, sc] = selected;
        if (sr === r && sc === c) {
          setSelected(null);
          setValidMoves([]);
          return;
        }

        const isLegal = validMoves.some(([vr, vc]) => vr === r && vc === c);
        if (isLegal) {
          executeMove(sr, sc, r, c, board, turn);
          return;
        }
      }

      const ownsPiece = turn === 'White' ? isWhitePiece : isBlackPiece;
      if (ownsPiece(board[r][c])) {
        setSelected([r, c]);
        setValidMoves(getValidChessMoves(board, r, c));
      } else {
        setSelected(null);
        setValidMoves([]);
      }
    },
    [board, executeMove, selected, turn, validMoves, winner, localTwoPlayer]
  );

  const moveFocus = (event: React.KeyboardEvent<HTMLButtonElement>, row: number, column: number) => {
    const direction = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    } as const;
    const offset = direction[event.key as keyof typeof direction];
    if (!offset) return;
    event.preventDefault();
    const nextRow = Math.max(0, Math.min(7, row + offset[0]));
    const nextColumn = Math.max(0, Math.min(7, column + offset[1]));
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-square="${nextRow}-${nextColumn}"]`)?.focus();
  };

  const resetGame = () => {
    setBoard(INITIAL_BOARD.map((r) => [...r]));
    setSelected(null);
    setValidMoves([]);
    setTurn('White');
    setCursor([6, 4]);
    setWinner(null);
    setMoveHistory([]);
    setCapturedByWhite([]);
    setCapturedByBlack([]);
  };

  const opponentLabel = localTwoPlayer ? 'Player 2' : opponentName;

  return (
    <div className="flex flex-col items-center justify-center w-full bg-zinc-950/95 p-3 sm:p-6 rounded-3xl border border-white/10 shadow-2xl">
      {/* Header Bar */}
      <div className="flex flex-wrap justify-between items-center w-full max-w-2xl mb-4 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Crown className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black italic text-white uppercase tracking-tighter">
              Chess
            </h2>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              <span className="flex items-center gap-1 text-cyan-400">
                {!localTwoPlayer && isBotMatch ? <Bot className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                {localTwoPlayer ? 'Two players · Same device' : `vs. ${opponentLabel}`}
              </span>
              {wager > 0 && <span className="text-emerald-400">• ${wager} Pot</span>}
            </div>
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

      {/* Turn & Captured Banner */}
      <div className="w-full max-w-2xl grid grid-cols-2 gap-2 mb-3">
        <div className={`p-2.5 rounded-xl border flex items-center justify-between ${turn === 'White' ? 'bg-amber-500/15 border-amber-500/40' : 'bg-zinc-900/70 border-white/5'}`}>
          <div>
            <p className="text-[10px] font-black uppercase text-amber-400">{localTwoPlayer ? 'Player 1 (White)' : 'You (White)'}</p>
            <p className="text-xs font-bold text-white truncate">{capturedByWhite.map((p) => PIECE_SYMBOLS[p]).join(' ') || 'No captures yet'}</p>
          </div>
          {turn === 'White' && !winner && (
            <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[9px] font-black uppercase animate-pulse">{localTwoPlayer ? 'White to move' : 'Your move'}</span>
          )}
        </div>
        <div className={`p-2.5 rounded-xl border flex items-center justify-between ${turn === 'Black' ? 'bg-cyan-500/15 border-cyan-500/40' : 'bg-zinc-900/70 border-white/5'}`}>
          <div>
            <p className="text-[10px] font-black uppercase text-cyan-400">{opponentLabel} (Black)</p>
            <p className="text-xs font-bold text-white truncate">{capturedByBlack.map((p) => PIECE_SYMBOLS[p]).join(' ') || 'No captures yet'}</p>
          </div>
          {turn === 'Black' && !winner && (
            <span className="px-2 py-0.5 rounded bg-cyan-400 text-black text-[9px] font-black uppercase animate-pulse">{localTwoPlayer ? 'Black to move' : 'Thinking…'}</span>
          )}
        </div>
      </div>

      {winner && (
        <div className="w-full max-w-2xl mb-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-amber-500/20 to-emerald-500/20 border border-emerald-500/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-7 h-7 text-amber-400" />
            <div>
              <h3 className="text-base font-black uppercase text-white">{winner} wins</h3>
            </div>
          </div>
          <button
            onClick={resetGame}
            className="px-4 py-2 bg-emerald-500 text-black font-black uppercase text-xs rounded-xl hover:bg-emerald-400"
          >
            Rematch
          </button>
        </div>
      )}

      {/* Responsive Board Container for Mobile + PC */}
      <div className="w-full max-w-[460px] aspect-square grid grid-cols-8 border-4 border-zinc-800 rounded-2xl overflow-hidden shadow-2xl touch-manipulation select-none">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected?.[0] === r && selected?.[1] === c;
            const isLegalMove = validMoves.some(([vr, vc]) => vr === r && vc === c);
            const isCursor = cursor[0] === r && cursor[1] === c;

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleSquareAction(r, c)}
                data-square={`${r}-${c}`}
                tabIndex={isCursor ? 0 : -1}
                onFocus={() => setCursor([r, c])}
                onKeyDown={event => moveFocus(event, r, c)}
                aria-pressed={isSelected}
                aria-label={`${'abcdefgh'[c]}${8 - r}, ${piece ? `${isWhitePiece(piece) ? 'White' : 'Black'} ${PIECE_NAMES[piece.toLowerCase()]}` : 'empty'}${isLegalMove ? ', legal move' : ''}`}
                className={`relative flex items-center justify-center text-2xl sm:text-4xl transition-all duration-100 focus:outline-none ${
                  isDark ? 'bg-zinc-800/95' : 'bg-zinc-600/80'
                } ${isSelected ? 'ring-inset ring-4 ring-amber-400 bg-amber-500/30' : ''} ${
                  isCursor ? 'ring-inset ring-2 ring-cyan-400/60' : ''
                }`}
              >
                {isLegalMove && (
                  <span
                    className={`absolute pointer-events-none rounded-full ${
                      piece
                        ? 'inset-1 border-2 border-emerald-400 bg-emerald-400/20'
                        : 'w-3.5 h-3.5 bg-emerald-400/85 shadow-[0_0_10px_#34d399]'
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 leading-none ${
                    isWhitePiece(piece)
                      ? 'text-amber-100 drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]'
                      : 'text-cyan-300 drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]'
                  }`}
                >
                  {PIECE_SYMBOLS[piece] || ''}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Controls & Move Feed */}
      <div className="w-full max-w-2xl mt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-zinc-400 bg-zinc-900/60 p-3 rounded-xl border border-white/5">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-zinc-300 font-bold">
            <Smartphone className="w-3.5 h-3.5 text-amber-400" /> Mobile: Tap piece → Tap green dot
          </span>
          <span className="hidden sm:flex items-center gap-1 text-zinc-300 font-bold">
            <Monitor className="w-3.5 h-3.5 text-cyan-400" /> Keyboard: Arrow keys and Enter
          </span>
        </div>
        <div className="text-[10px] font-mono text-zinc-400 break-words max-w-xs">
          {moveHistory.length > 0 ? `Recent: ${moveHistory.slice(0, 3).join(' | ')}` : 'Select any White piece to begin'}
        </div>
      </div>
    </div>
  );
};

export default PvpChess;

