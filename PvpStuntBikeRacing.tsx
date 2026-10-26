import React, { useState, useEffect } from 'react';
import { Bike, Trophy, Flame, Sparkles, RotateCcw, Smartphone, Monitor } from 'lucide-react';
import { api } from './apiClient';

interface PvpStuntBikeRacingProps {
  matchId?: string;
  opponentName?: string;
  isBotMatch?: boolean;
  wager?: number;
  onExit: () => void;
  onGameEnd?: (winner: 'Player 1' | 'Player 2') => void;
}

const TARGET_SCORE = 2500;

export const PvpStuntBikeRacing: React.FC<PvpStuntBikeRacingProps> = ({
  matchId,
  opponentName = 'Apex Rider Bot',
  wager = 0,
  onExit,
  onGameEnd,
}) => {
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [combo, setCombo] = useState(1);
  const [activeStunt, setActiveStunt] = useState<string>('Cruising');
  const [airTime, setAirTime] = useState(false);
  const [winner, setWinner] = useState<'Player 1' | 'Player 2' | null>(null);

  const performStunt = (name: string, basePoints: number) => {
    if (winner) return;
    setAirTime(true);
    setActiveStunt(name);
    setCombo((prev) => {
      const nextCombo = Math.min(5, prev + 1);
      const earned = basePoints * nextCombo;
      setP1Score((s) => {
        const nextScore = Math.min(TARGET_SCORE, s + earned);
        if (nextScore >= TARGET_SCORE && !winner) {
          setWinner('Player 1');
          onGameEnd?.('Player 1');
        }
        return nextScore;
      });
      return nextCombo;
    });

    setTimeout(() => {
      setAirTime(false);
      setActiveStunt('Landing Clean');
    }, 450);
  };

  // Rival Stunt Progression
  useEffect(() => {
    if (winner) return;
    const interval = setInterval(() => {
      setP2Score((prev) => {
        const next = Math.min(TARGET_SCORE, prev + Math.floor(45 + Math.random() * 85));
        if (next >= TARGET_SCORE && !winner) {
          setWinner('Player 2');
          onGameEnd?.('Player 2');
        }
        return next;
      });
    }, 700);
    return () => clearInterval(interval);
  }, [winner, onGameEnd]);

  // PC Keyboard Shortcuts (1, 2, 3, Space / W, A, D)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (winner) return;
      if (e.key === '1' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        e.preventDefault();
        performStunt('360° Backflip', 140);
      } else if (e.key === '2' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
        e.preventDefault();
        performStunt('Superman Seat-Grab', 180);
      } else if (e.key === '3' || e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        e.preventDefault();
        performStunt('Neon Tailwhip', 160);
      } else if (e.key === ' ') {
        e.preventDefault();
        performStunt('Hyper Cordova', 220);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [winner]);

  useEffect(() => {
    if (matchId && p1Score > 0) {
      api.syncGameRoom(matchId, { p1Score, p2Score }).catch(() => {});
    }
  }, [matchId, p1Score, p2Score]);

  const resetMatch = () => {
    setP1Score(0);
    setP2Score(0);
    setCombo(1);
    setActiveStunt('Cruising');
    setWinner(null);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full bg-zinc-950/95 p-3 sm:p-6 rounded-3xl border border-white/10 shadow-2xl">
      <div className="flex flex-wrap justify-between items-center w-full max-w-2xl mb-4 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Bike className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black italic text-white uppercase tracking-tighter">
              X-Trials Stunt Bike Arena
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              First to {TARGET_SCORE} PTS • VS {opponentName} {wager > 0 ? `• $${wager} Pot` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetMatch}
            className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl font-bold uppercase text-[10px] flex items-center gap-1.5 min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={onExit}
            className="px-3.5 py-2 bg-red-600/20 text-red-400 border border-red-500/30 rounded-xl font-black uppercase text-[10px] hover:bg-red-600 hover:text-white transition-all min-h-[40px]"
          >
            Exit Arena
          </button>
        </div>
      </div>

      {/* Live Stunt Stage */}
      <div className="w-full max-w-2xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-white/10 rounded-2xl p-4 sm:p-6 mb-4 relative overflow-hidden">
        <div className="flex justify-between items-center mb-4">
          <div>
            <span className="text-[10px] font-black uppercase text-amber-400 block">Your Trick Score</span>
            <span className="text-2xl sm:text-3xl font-black text-white">{p1Score.toLocaleString()}</span>
            <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black">
              {combo}x COMBO
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-black uppercase text-purple-400 block">{opponentName}</span>
            <span className="text-2xl sm:text-3xl font-black text-zinc-300">{p2Score.toLocaleString()}</span>
          </div>
        </div>

        {/* Visual Ramp & Bike Animation */}
        <div className="h-36 sm:h-40 bg-zinc-950/90 rounded-xl border border-white/5 flex flex-col items-center justify-center relative overflow-hidden">
          <div
            className={`transition-all duration-300 flex flex-col items-center ${
              airTime ? '-translate-y-6 rotate-12 scale-110' : 'translate-y-2'
            }`}
          >
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 mb-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> {activeStunt}
            </span>
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.35)]">
              <Bike className="w-9 h-9 text-amber-400" />
            </div>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-2 bg-gradient-to-r from-amber-500 via-purple-500 to-cyan-500" />
        </div>

        {/* Progress Bars */}
        <div className="mt-4 space-y-2">
          <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 transition-all" style={{ width: `${(p1Score / TARGET_SCORE) * 100}%` }} />
          </div>
          <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-purple-500 transition-all" style={{ width: `${(p2Score / TARGET_SCORE) * 100}%` }} />
          </div>
        </div>

        {winner && (
          <div className="mt-4 p-4 bg-emerald-500/20 border border-emerald-500/40 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-400" />
              <span className="text-sm font-black uppercase text-white">
                {winner === 'Player 1' ? 'Gold Medal! You Dominated the Stunt Park!' : `${opponentName} Wins the Trick Battle!`}
              </span>
            </div>
            <button onClick={resetMatch} className="px-4 py-2 bg-emerald-500 text-black font-black uppercase text-xs rounded-xl">
              Run Again
            </button>
          </div>
        )}
      </div>

      {/* Touch & PC Trick Controls */}
      <div className="w-full max-w-2xl grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => performStunt('360° Backflip', 140)}
          className="p-3.5 bg-zinc-900 hover:bg-zinc-800 active:bg-amber-500 active:text-black border border-amber-500/30 rounded-2xl text-left transition-all min-h-[56px] touch-manipulation"
        >
          <span className="text-[9px] font-black uppercase text-amber-400 block">[Key 1 / A]</span>
          <span className="text-xs font-black text-white uppercase">360° Backflip</span>
        </button>
        <button
          type="button"
          onClick={() => performStunt('Superman Grab', 180)}
          className="p-3.5 bg-zinc-900 hover:bg-zinc-800 active:bg-amber-500 active:text-black border border-cyan-500/30 rounded-2xl text-left transition-all min-h-[56px] touch-manipulation"
        >
          <span className="text-[9px] font-black uppercase text-cyan-400 block">[Key 2 / W]</span>
          <span className="text-xs font-black text-white uppercase">Superman Grab</span>
        </button>
        <button
          type="button"
          onClick={() => performStunt('Neon Tailwhip', 160)}
          className="p-3.5 bg-zinc-900 hover:bg-zinc-800 active:bg-amber-500 active:text-black border border-purple-500/30 rounded-2xl text-left transition-all min-h-[56px] touch-manipulation"
        >
          <span className="text-[9px] font-black uppercase text-purple-400 block">[Key 3 / D]</span>
          <span className="text-xs font-black text-white uppercase">Neon Tailwhip</span>
        </button>
        <button
          type="button"
          onClick={() => performStunt('Hyper Cordova', 220)}
          className="p-3.5 bg-gradient-to-br from-amber-500 to-orange-600 text-black rounded-2xl text-left transition-all shadow-lg min-h-[56px] touch-manipulation"
        >
          <span className="text-[9px] font-black uppercase text-black/80 flex items-center gap-1">
            <Flame className="w-3 h-3" /> [Spacebar]
          </span>
          <span className="text-xs font-black uppercase">Hyper Cordova</span>
        </button>
      </div>

      <div className="w-full max-w-2xl mt-3 flex items-center justify-between text-[10px] text-zinc-400 px-1">
        <span className="flex items-center gap-1 font-bold">
          <Smartphone className="w-3.5 h-3.5 text-amber-400" /> Mobile: Tap stunt pads rapidly to chain 5x Combo
        </span>
        <span className="hidden sm:flex items-center gap-1 font-bold">
          <Monitor className="w-3.5 h-3.5 text-cyan-400" /> PC: Keys 1, 2, 3, WASD, or Spacebar
        </span>
      </div>
    </div>
  );
};

export default PvpStuntBikeRacing;

