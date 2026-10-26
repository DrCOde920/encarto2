import React, { useState, useEffect, useRef } from 'react';
import { Car, Trophy, Zap, ArrowLeft, ArrowRight, Flame, RotateCcw, Smartphone, Monitor } from 'lucide-react';
import { api } from './apiClient';

interface PvpCarRacingProps {
  matchId?: string;
  opponentName?: string;
  isBotMatch?: boolean;
  wager?: number;
  onExit: () => void;
  onGameEnd?: (winner: 'Player 1' | 'Player 2') => void;
}

interface TrafficHazard {
  id: number;
  lane: 0 | 1 | 2;
  y: number; // 0 to 100
  type: 'hazard' | 'nitro';
}

export const PvpCarRacing: React.FC<PvpCarRacingProps> = ({
  matchId,
  opponentName = 'Nitro Drift Bot',
  wager = 0,
  onExit,
  onGameEnd,
}) => {
  const [p1Distance, setP1Distance] = useState(0);
  const [p2Distance, setP2Distance] = useState(0);
  const [p1Lane, setP1Lane] = useState<0 | 1 | 2>(1);
  const [p2Lane, setP2Lane] = useState<0 | 1 | 2>(2);
  const [speed, setSpeed] = useState(180);
  const [nitro, setNitro] = useState(100);
  const [boosting, setBoosting] = useState(false);
  const [hazards, setHazards] = useState<TrafficHazard[]>([
    { id: 1, lane: 0, y: 15, type: 'hazard' },
    { id: 2, lane: 2, y: 48, type: 'nitro' },
  ]);
  const [isRacing, setIsRacing] = useState(false);
  const [winner, setWinner] = useState<'Player 1' | 'Player 2' | null>(null);
  const laneRef = useRef<0 | 1 | 2>(1);
  laneRef.current = p1Lane;

  const steer = (dir: -1 | 1) => {
    setP1Lane((prev) => Math.max(0, Math.min(2, prev + dir)) as 0 | 1 | 2);
  };

  const triggerNitro = () => {
    if (!isRacing) {
      setIsRacing(true);
      return;
    }
    if (nitro >= 20 && !boosting) {
      setBoosting(true);
      setNitro((n) => Math.max(0, n - 30));
      setSpeed(310);
      setTimeout(() => {
        setBoosting(false);
        setSpeed(195);
      }, 1200);
    }
  };

  // PC Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (winner) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        steer(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        steer(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (!isRacing) setIsRacing(true);
        setSpeed((s) => Math.min(260, s + 12));
      } else if (e.key === ' ') {
        e.preventDefault();
        triggerNitro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRacing, nitro, boosting, winner]);

  // Core Racing Loop (60ms tick)
  useEffect(() => {
    if (!isRacing || winner) return;
    const interval = setInterval(() => {
      setP1Distance((prev) => {
        const gain = (speed / 220) * (boosting ? 1.85 : 1.15);
        const next = Math.min(100, prev + gain);
        if (next >= 100 && !winner) {
          setWinner('Player 1');
          onGameEnd?.('Player 1');
        }
        return next;
      });

      setP2Distance((prev) => {
        const rivalGain = 0.92 + Math.random() * 0.45;
        const next = Math.min(100, prev + rivalGain);
        if (next >= 100 && !winner) {
          setWinner('Player 2');
          onGameEnd?.('Player 2');
        }
        return next;
      });

      if (Math.random() < 0.15) {
        setP2Lane(Math.floor(Math.random() * 3) as 0 | 1 | 2);
      }

      setHazards((prev) => {
        const updated = prev
          .map((h) => ({ ...h, y: h.y + (boosting ? 9 : 6) }))
          .filter((h) => {
            // Check collision near player car at y: 78..92
            if (h.y >= 76 && h.y <= 92 && h.lane === laneRef.current) {
              if (h.type === 'hazard') {
                setSpeed(110);
                setTimeout(() => setSpeed(185), 600);
              } else {
                setNitro((n) => Math.min(100, n + 35));
              }
              return false;
            }
            return h.y < 100;
          });

        if (updated.length < 3 && Math.random() < 0.35) {
          updated.push({
            id: Date.now() + Math.random(),
            lane: Math.floor(Math.random() * 3) as 0 | 1 | 2,
            y: 0,
            type: Math.random() < 0.35 ? 'nitro' : 'hazard',
          });
        }
        return updated;
      });
    }, 80);

    return () => clearInterval(interval);
  }, [isRacing, winner, speed, boosting, onGameEnd]);

  useEffect(() => {
    if (matchId && isRacing && Math.floor(p1Distance) % 20 === 0) {
      api.syncGameRoom(matchId, { p1Distance, p2Distance }).catch(() => {});
    }
  }, [matchId, isRacing, p1Distance, p2Distance]);

  const resetRace = () => {
    setP1Distance(0);
    setP2Distance(0);
    setP1Lane(1);
    setSpeed(180);
    setNitro(100);
    setWinner(null);
    setIsRacing(true);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full bg-zinc-950/95 p-3 sm:p-6 rounded-3xl border border-white/10 shadow-2xl">
      <div className="flex flex-wrap justify-between items-center w-full max-w-2xl mb-4 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
            <Car className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black italic text-white uppercase tracking-tighter">
              Nitro Street Grand Prix
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              VS {opponentName} {wager > 0 ? `• $${wager} Escrow` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetRace}
            className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl font-bold uppercase text-[10px] flex items-center gap-1.5 min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restart
          </button>
          <button
            onClick={onExit}
            className="px-3.5 py-2 bg-red-600/20 text-red-400 border border-red-500/30 rounded-xl font-black uppercase text-[10px] hover:bg-red-600 hover:text-white transition-all min-h-[40px]"
          >
            Exit Arena
          </button>
        </div>
      </div>

      {/* Telemetry HUD */}
      <div className="w-full max-w-2xl grid grid-cols-3 gap-2 mb-3">
        <div className="bg-zinc-900/80 border border-white/5 p-2.5 rounded-xl">
          <p className="text-[9px] font-black uppercase text-zinc-500">Speedometer</p>
          <p className="text-base sm:text-lg font-black text-cyan-400 italic">{speed} KM/H</p>
        </div>
        <div className="bg-zinc-900/80 border border-white/5 p-2.5 rounded-xl">
          <p className="text-[9px] font-black uppercase text-zinc-500">Nitro Reserve</p>
          <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden mt-1.5">
            <div className="h-full bg-gradient-to-r from-amber-500 to-cyan-400 transition-all" style={{ width: `${nitro}%` }} />
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-white/5 p-2.5 rounded-xl">
          <p className="text-[9px] font-black uppercase text-zinc-500">Track Progress</p>
          <p className="text-base sm:text-lg font-black text-white">{Math.floor(p1Distance)}% <span className="text-xs text-zinc-500">vs {Math.floor(p2Distance)}%</span></p>
        </div>
      </div>

      {/* 3-Lane Interactive Highway Viewport */}
      <div className="relative w-full max-w-2xl h-64 sm:h-72 bg-zinc-900 rounded-2xl border-2 border-zinc-800 overflow-hidden shadow-inner select-none">
        {/* Lane Dividers */}
        <div className="absolute inset-0 grid grid-cols-3">
          <div className="border-r border-dashed border-white/15" />
          <div className="border-r border-dashed border-white/15" />
          <div />
        </div>

        {/* Hazards & Nitro Pickups */}
        {hazards.map((h) => (
          <div
            key={h.id}
            style={{ top: `${h.y}%`, left: `${h.lane * 33.33 + 11}%` }}
            className={`absolute w-12 h-8 rounded-lg flex items-center justify-center text-xs font-black uppercase transition-all ${
              h.type === 'nitro'
                ? 'bg-cyan-500/30 border border-cyan-400 text-cyan-300 shadow-[0_0_12px_#22d3ee]'
                : 'bg-red-500/30 border border-red-500 text-red-300'
            }`}
          >
            {h.type === 'nitro' ? '⚡N2O' : '🚧'}
          </div>
        ))}

        {/* Opponent Car */}
        <div
          style={{ left: `${p2Lane * 33.33 + 11}%`, bottom: `${Math.min(72, Math.max(12, 18 + (p2Distance - p1Distance) * 1.5))}%` }}
          className="absolute transition-all duration-200 flex flex-col items-center"
        >
          <span className="text-[9px] font-black uppercase bg-red-500/80 text-white px-1.5 rounded mb-0.5">{opponentName}</span>
          <div className="w-11 h-14 rounded-xl bg-red-600 border-2 border-red-300 flex items-center justify-center shadow-lg">
            <Car className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Player Car */}
        <div
          style={{ left: `${p1Lane * 33.33 + 11}%`, bottom: '10%' }}
          className="absolute transition-all duration-150 flex flex-col items-center"
        >
          <span className="text-[9px] font-black uppercase bg-cyan-500 text-black px-1.5 rounded mb-0.5">YOU</span>
          <div
            className={`w-12 h-16 rounded-xl bg-blue-600 border-2 border-cyan-300 flex items-center justify-center shadow-xl ${
              boosting ? 'ring-4 ring-amber-400 shadow-[0_0_25px_#f59e0b]' : ''
            }`}
          >
            <Car className="w-7 h-7 text-white" />
          </div>
        </div>

        {/* Start / Winner Overlay */}
        {(!isRacing || winner) && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center z-20">
            {winner ? (
              <>
                <Trophy className="w-12 h-12 text-amber-400 mb-2" />
                <h3 className="text-2xl font-black italic uppercase text-white mb-1">
                  {winner === 'Player 1' ? 'Victory! First Across the Line!' : `${opponentName} Wins Photo Finish!`}
                </h3>
                <button
                  onClick={resetRace}
                  className="mt-3 px-6 py-3 bg-emerald-500 text-black font-black uppercase text-xs rounded-xl hover:bg-emerald-400 min-h-[44px]"
                >
                  Race Again
                </button>
              </>
            ) : (
              <>
                <Zap className="w-10 h-10 text-cyan-400 mb-2 animate-bounce" />
                <h3 className="text-lg font-black uppercase text-white mb-1">Ready on the Starting Grid</h3>
                <p className="text-xs text-zinc-400 max-w-sm mb-4">
                  Dodge roadblocks 🚧, collect N2O cells ⚡, and hit Nitro Overdrive to beat {opponentName}.
                </p>
                <button
                  onClick={() => setIsRacing(true)}
                  className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-black uppercase text-xs rounded-xl shadow-lg min-h-[48px]"
                >
                  Launch Engine (Start Race)
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Mobile Touch Deck + PC Control Bar */}
      <div className="w-full max-w-2xl grid grid-cols-3 gap-2.5 mt-4">
        <button
          type="button"
          onClick={() => steer(-1)}
          className="py-3.5 bg-zinc-800 hover:bg-zinc-700 active:bg-blue-600 text-white rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-2 border border-white/10 min-h-[52px] touch-manipulation"
        >
          <ArrowLeft className="w-5 h-5" /> Steer Left
        </button>
        <button
          type="button"
          onClick={triggerNitro}
          className="py-3.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-2 shadow-lg min-h-[52px] touch-manipulation"
        >
          <Flame className="w-5 h-5" /> {isRacing ? 'NITRO BOOST' : 'START RACE'}
        </button>
        <button
          type="button"
          onClick={() => steer(1)}
          className="py-3.5 bg-zinc-800 hover:bg-zinc-700 active:bg-blue-600 text-white rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-2 border border-white/10 min-h-[52px] touch-manipulation"
        >
          Steer Right <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="w-full max-w-2xl mt-3 flex items-center justify-between text-[10px] text-zinc-400 px-1">
        <span className="flex items-center gap-1 font-bold">
          <Smartphone className="w-3.5 h-3.5 text-cyan-400" /> Mobile: Touch Left / Nitro / Right pedals above
        </span>
        <span className="hidden sm:flex items-center gap-1 font-bold">
          <Monitor className="w-3.5 h-3.5 text-amber-400" /> PC: A/D or Left/Right Arrows + Spacebar for Nitro
        </span>
      </div>
    </div>
  );
};

export default PvpCarRacing;

