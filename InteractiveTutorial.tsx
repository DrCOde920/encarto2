import React, { useState, useEffect } from 'react';
import { Compass, Crosshair, Flame, Check, Sparkles } from 'lucide-react';
import { getTutorialProgress, saveTutorialProgress, TutorialProgress } from './guestManager.ts';

interface InteractiveTutorialProps {
  actionsPerformed?: {
    moved: boolean;
    attacked: boolean;
    dashed: boolean;
  };
  isMobile?: boolean;
  onComplete?: () => void;
}

export const InteractiveTutorial: React.FC<InteractiveTutorialProps> = ({
  actionsPerformed,
  isMobile = false,
  onComplete,
}) => {
  const [progress, setProgress] = useState<TutorialProgress>(() => getTutorialProgress());
  const [dismissed, setDismissed] = useState(false);
  const [justCompletedAction, setJustCompletedAction] = useState<string | null>(null);

  // If already completed in past session, do not render
  if (progress.completed || dismissed) {
    return null;
  }

  // React to actions performed in real-time
  useEffect(() => {
    if (!actionsPerformed) return;

    if (!progress.moved && actionsPerformed.moved) {
      setJustCompletedAction('moved');
      const updated = saveTutorialProgress({ moved: true });
      setTimeout(() => {
        setProgress(updated);
        setJustCompletedAction(null);
      }, 450);
    } else if (progress.moved && !progress.attacked && actionsPerformed.attacked) {
      setJustCompletedAction('attacked');
      const updated = saveTutorialProgress({ attacked: true });
      setTimeout(() => {
        setProgress(updated);
        setJustCompletedAction(null);
      }, 450);
    } else if (progress.moved && progress.attacked && !progress.dashed && actionsPerformed.dashed) {
      setJustCompletedAction('dashed');
      const updated = saveTutorialProgress({ dashed: true, completed: true });
      setTimeout(() => {
        setProgress(updated);
        setJustCompletedAction(null);
        if (onComplete) onComplete();
        setTimeout(() => setDismissed(true), 1200);
      }, 500);
    }
  }, [actionsPerformed, progress, onComplete]);

  // Determine current active hint
  let currentStep = 1;
  let title = '';
  let hint = '';
  let icon = <Compass size={18} className="text-cyan-400 animate-spin-slow" />;
  let colorTheme = 'from-cyan-500/20 to-blue-500/10 border-cyan-400/50 text-cyan-200';
  let isDone = false;

  if (!progress.moved) {
    currentStep = 1;
    title = 'STEP 1: MOVEMENT';
    hint = isMobile ? 'Drag joystick / D-pad to move' : 'Use W, A, S, D or Arrow Keys to move';
    icon = <Compass size={18} className="text-cyan-400" />;
    colorTheme = 'from-cyan-950/90 to-blue-950/90 border-cyan-400/60 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.35)]';
    isDone = justCompletedAction === 'moved';
  } else if (!progress.attacked) {
    currentStep = 2;
    title = 'STEP 2: FIRE WEAPON';
    hint = isMobile ? 'Tap FIRE or target button to shoot' : 'Left-Click or press Q to fire Light Bolt';
    icon = <Crosshair size={18} className="text-purple-400" />;
    colorTheme = 'from-purple-950/90 to-indigo-950/90 border-purple-400/60 text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.35)]';
    isDone = justCompletedAction === 'attacked';
  } else if (!progress.dashed) {
    currentStep = 3;
    title = 'STEP 3: TACTICAL DASH';
    hint = isMobile ? 'Tap DASH to evade incoming attacks' : 'Press SPACEBAR to evade attacks';
    icon = <Flame size={18} className="text-amber-400" />;
    colorTheme = 'from-amber-950/90 to-orange-950/90 border-amber-400/60 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.35)]';
    isDone = justCompletedAction === 'dashed';
  } else {
    // All completed
    return (
      <aside aria-label="Tutorial status" className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-30 animate-pop-in">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.4)] backdrop-blur-md">
          <Sparkles size={16} className="text-emerald-400 animate-spin-slow" />
          <span className="text-xs font-black uppercase tracking-widest">Tutorial Complete • Combat Ready!</span>
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label="Combat tutorial hints" className="pointer-events-none absolute bottom-24 sm:bottom-28 left-1/2 -translate-x-1/2 z-30 w-auto max-w-[90vw] animate-slide-up">
      <div className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r ${colorTheme} border backdrop-blur-xl transition-all duration-300`}>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/40 border border-white/10 shrink-0">
          {isDone ? <Check size={18} className="text-emerald-400 animate-bounce" /> : icon}
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider opacity-80">
              {title}
            </span>
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-white/10 text-white">
              {currentStep}/3
            </span>
            {isDone && (
              <span className="text-[9px] font-black uppercase text-emerald-400 animate-pulse">
                ✓ Nice!
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-white tracking-wide">
            {hint}
          </div>
        </div>
      </div>
    </aside>
  );
};
