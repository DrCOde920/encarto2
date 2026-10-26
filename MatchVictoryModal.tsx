import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  RotateCcw, 
  ArrowRight, 
  Coins, 
  Sparkles, 
  Check, 
  Skull, 
  Award, 
  Radio, 
  ShieldCheck, 
  UserPlus, 
  Zap 
} from 'lucide-react';
import { triggerHaptic } from './haptics.ts';

export interface MatchVictoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRematch?: () => void;
  onClaimAccount?: () => void;
  onTryRanked?: () => void;
  gameTitle?: string;
  score?: number;
  xpEarned?: number;
  coinsEarned?: number;
  botsNeutralized?: number;
  damageDealt?: number;
  modeLabel?: string;
  outcome?: 'VICTORY' | 'DEFEAT' | 'DRAW';
  isGuest?: boolean;
  guestGamertag?: string;
}

// Exactly 28 lightweight confetti pieces (<= 30) with precalculated coordinates to avoid layout reflows
const CONFETTI_PARTICLES = Array.from({ length: 28 }, (_, index) => {
  const colors = ['#a855f7', '#3b82f6', '#22d3ee', '#c084fc', '#f59e0b', '#ec4899', '#10b981'];
  const color = colors[index % colors.length];
  const left = (index * 3.6 + ((index * 7) % 15)).toFixed(1);
  const size = (index % 3 === 0 ? 8 : index % 3 === 1 ? 6 : 10);
  const isCircle = index % 4 === 0;
  const animDelay = (index * 35) % 450;
  const animDuration = 1800 + ((index * 90) % 900);
  const driftX = ((index % 2 === 0 ? 1 : -1) * (20 + (index * 5) % 60));

  return {
    id: index,
    color,
    left: `${left}%`,
    size,
    isCircle,
    animDelay: `${animDelay}ms`,
    animDuration: `${animDuration}ms`,
    driftX: `${driftX}px`
  };
});

export const MatchVictoryModal: React.FC<MatchVictoryModalProps> = ({
  isOpen,
  onClose,
  onRematch,
  onClaimAccount,
  onTryRanked,
  gameTitle = 'Encarto Mecha Strike',
  score = 2450,
  xpEarned = 150,
  coinsEarned = 35,
  botsNeutralized = 1,
  damageDealt = 850,
  modeLabel = 'Competitive Bot Duel',
  outcome = 'VICTORY',
  isGuest = false,
  guestGamertag = 'GuestPilot',
}) => {
  const [showConfetti, setShowConfetti] = useState(outcome === 'VICTORY');

  useEffect(() => {
    if (!isOpen) return;

    if (outcome === 'VICTORY') {
      triggerHaptic('success');
      setShowConfetti(true);
      const confettiTimer = setTimeout(() => {
        setShowConfetti(false);
      }, 3000);
      return () => clearTimeout(confettiTimer);
    } else if (outcome === 'DEFEAT') {
      triggerHaptic('error');
      setShowConfetti(false);
    } else {
      triggerHaptic('medium');
      setShowConfetti(false);
    }
  }, [isOpen, outcome]);

  if (!isOpen) return null;

  const isWin = outcome === 'VICTORY';
  const isDefeat = outcome === 'DEFEAT';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      {/* 28 Confetti Particles (Strictly for Victory, removed from DOM after 3s) */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-[101]">
          {CONFETTI_PARTICLES.map((p) => (
            <div
              key={p.id}
              className="absolute top-0 opacity-0 animate-confetti-fall"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.isCircle ? p.size : p.size * 1.5}px`,
                backgroundColor: p.color,
                borderRadius: p.isCircle ? '50%' : '2px',
                animationDelay: p.animDelay,
                animationDuration: p.animDuration,
                transform: `translateX(${p.driftX})`,
                boxShadow: `0 0 8px ${p.color}`,
                willChange: 'transform, opacity'
              }}
            />
          ))}
        </div>
      )}

      {/* Modal Surface */}
      <div 
        className={`relative w-full max-w-lg bg-[#0b0b2b]/95 border rounded-3xl p-5 sm:p-8 text-center shadow-2xl overflow-hidden animate-pop-in my-auto ${
          isWin
            ? 'border-purple-500/50 shadow-[0_0_50px_rgba(168,85,247,0.45)]'
            : isDefeat
            ? 'border-rose-500/50 shadow-[0_0_50px_rgba(244,63,94,0.4)]'
            : 'border-yellow-500/50 shadow-[0_0_50px_rgba(234,179,8,0.35)]'
        }`}
        style={{ willChange: 'transform, opacity' }}
      >
        {/* Subtle Ambient Radial Highlight */}
        <div 
          className={`absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl pointer-events-none ${
            isWin ? 'bg-purple-500/20' : isDefeat ? 'bg-rose-500/20' : 'bg-yellow-500/20'
          }`} 
        />

        {/* Triumphant or Combat Icon */}
        <div className="relative inline-flex items-center justify-center mb-2">
          <div className={`w-16 h-16 rounded-2xl p-0.5 border shadow-lg ${
            isWin 
              ? 'bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 border-purple-300/40 shadow-[0_0_28px_rgba(192,132,252,0.8)] animate-pulse-glow'
              : isDefeat
              ? 'bg-gradient-to-br from-rose-600 to-red-900 border-rose-400/40 shadow-[0_0_24px_rgba(244,63,94,0.7)]'
              : 'bg-gradient-to-br from-amber-500 to-yellow-800 border-yellow-400/40 shadow-[0_0_24px_rgba(245,158,11,0.6)]'
          }`}>
            <div className="w-full h-full bg-[#07051a] rounded-[14px] flex items-center justify-center">
              {isWin ? (
                <Trophy size={32} className="text-amber-300 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
              ) : isDefeat ? (
                <Skull size={32} className="text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,0.8)]" />
              ) : (
                <Award size={32} className="text-yellow-300 drop-shadow-[0_0_12px_rgba(250,204,21,0.8)]" />
              )}
            </div>
          </div>
        </div>

        {/* Outcome Header Title */}
        <h2 className={`font-heading text-3xl sm:text-4xl font-black uppercase tracking-widest drop-shadow-md ${
          isWin
            ? 'text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-100 to-cyan-200 animate-victory-title drop-shadow-[0_0_24px_rgba(192,132,252,0.9)]'
            : isDefeat
            ? 'text-rose-400 drop-shadow-[0_0_20px_rgba(244,63,94,0.6)]'
            : 'text-amber-300 drop-shadow-[0_0_20px_rgba(245,158,11,0.6)]'
        }`}>
          {isWin ? 'VICTORY' : isDefeat ? 'DEFEAT' : 'STALEMATE DRAW'}
        </h2>

        <p className="text-xs font-bold uppercase tracking-widest text-cyan-300/90 mt-1">
          {gameTitle} • <span className="text-purple-300">{modeLabel}</span>
        </p>

        {/* Rewards Ribbon: XP Gained & M3GA Coins */}
        <div className="flex items-center justify-center gap-3 mt-4">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-purple-950/80 border border-purple-400/40 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.3)]">
            <Sparkles size={14} className="text-purple-300 animate-spin-slow" />
            <span className="font-mono font-bold text-xs">+{xpEarned} XP</span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-purple-950/80 border border-cyan-400/40 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.3)]">
            <Coins size={14} className="text-cyan-300" />
            <span className="font-mono font-bold text-xs">+{coinsEarned} M3GA</span>
          </div>
        </div>

        {/* Match Breakdown Stats Grid */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-4 text-left">
          <div className="p-3 bg-purple-950/40 border border-purple-500/20 rounded-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70 block">Total Score</span>
            <span className="font-mono font-black text-base sm:text-lg text-white">{score.toLocaleString()}</span>
          </div>
          <div className="p-3 bg-purple-950/40 border border-purple-500/20 rounded-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70 block">Enemies Neutralized</span>
            <span className="font-mono font-black text-base sm:text-lg text-cyan-300">{botsNeutralized}</span>
          </div>
          <div className="p-3 bg-purple-950/40 border border-purple-500/20 rounded-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70 block">Damage Output</span>
            <span className="font-mono font-black text-base sm:text-lg text-purple-200">{damageDealt.toLocaleString()} HP</span>
          </div>
          <div className="p-3 bg-purple-950/40 border border-purple-500/20 rounded-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70 block">Match Status</span>
            <span className={`font-mono font-bold text-xs flex items-center gap-1 mt-0.5 ${
              isWin ? 'text-emerald-400' : isDefeat ? 'text-rose-400' : 'text-amber-400'
            }`}>
              {isWin ? <Check size={13} /> : null}
              {isWin ? 'AUTHORITATIVE WIN' : isDefeat ? 'COMBAT LOSS' : 'TIME ELAPSED'}
            </span>
          </div>
        </div>

        {/* Suggested Next Steps Section */}
        <div className="mt-5 space-y-2.5">
          {/* If Guest: Highlight Claim Account as top recommendation */}
          {isGuest && onClaimAccount && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/90 via-[#15103a] to-purple-950/90 border border-cyan-400/50 text-left shadow-[0_0_25px_rgba(6,182,212,0.25)] relative overflow-hidden group">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                    <Zap size={13} className="text-cyan-400 fill-cyan-400 animate-pulse" />
                    <span>SUGGESTED NEXT STEP</span>
                  </div>
                  <h4 className="text-sm font-black text-white truncate mt-0.5">
                    Save Your +{xpEarned} XP & Reserve {guestGamertag}
                  </h4>
                  <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-1">
                    Turn your guest session into a permanent verified account.
                  </p>
                </div>
                <button
                  onClick={() => {
                    triggerHaptic('medium');
                    onClaimAccount();
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-heading font-black text-xs uppercase tracking-wider shadow-lg shadow-cyan-500/30 transition-all hover:scale-105 shrink-0 flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                >
                  <UserPlus size={14} />
                  <span>Claim Account</span>
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {/* Always Included: One-Tap Instant Rematch Button */}
            {onRematch && (
              <button
                onClick={() => {
                  triggerHaptic('medium');
                  onRematch();
                }}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-heading font-black text-xs uppercase tracking-wider border border-purple-400/50 shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02]"
              >
                <RotateCcw size={15} />
                <span>Instant Rematch</span>
              </button>
            )}

            {/* Try Ranked / Online PvP Button */}
            {onTryRanked ? (
              <button
                onClick={() => {
                  triggerHaptic('light');
                  onTryRanked();
                }}
                className="py-3 px-4 rounded-xl bg-cyan-950/80 hover:bg-cyan-900/70 border border-cyan-400/40 hover:border-cyan-300 text-cyan-200 font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Radio size={15} className="text-cyan-400 animate-pulse" />
                <span>Try Ranked PvP</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  triggerHaptic('light');
                  onClose();
                }}
                className="py-3 px-4 rounded-xl bg-purple-950/80 hover:bg-purple-900/60 border border-purple-500/40 hover:border-purple-300 text-white font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Return to Hub</span>
                <ArrowRight size={15} />
              </button>
            )}
          </div>

          {/* If Try Ranked was shown, provide clean secondary Hub exit */}
          {onTryRanked && (
            <button
              onClick={() => {
                triggerHaptic('light');
                onClose();
              }}
              className="w-full py-2.5 text-center text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Return to Encarto Hub
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
