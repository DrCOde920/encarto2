import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minimize2, Smartphone, RotateCw, ArrowLeft, Play, Sparkles, Sliders } from 'lucide-react';

interface FullscreenGameShellProps {
  title?: string;
  gameTitle?: string;
  subtitle?: string;
  modeBadge?: string;
  gameType?: string;
  requiresTilt?: boolean;
  hideHeader?: boolean;
  onExit: () => void;
  onChangeSetup?: () => void;
  children: React.ReactNode;
}

export const FullscreenGameShell: React.FC<FullscreenGameShellProps> = ({
  title,
  gameTitle,
  subtitle,
  modeBadge,
  requiresTilt = true,
  hideHeader = false,
  onExit,
  onChangeSetup,
  children,
}) => {
  const displayTitle = title || gameTitle || 'Encarto Arena';
  const displaySubtitle = subtitle || modeBadge;

  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [dismissedTilt, setDismissedTilt] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  useEffect(() => {
    const updateSize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, []);

  // Lock body scroll and track fullscreen state
  useEffect(() => {
    const prevState = document.body.dataset.state;
    document.body.dataset.state = 'playing';
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    if (requiresTilt && typeof screen !== 'undefined' && (screen as any).orientation?.lock) {
      (screen as any).orientation.lock('landscape').catch(() => {});
    }

    return () => {
      document.body.dataset.state = prevState || '';
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [requiresTilt]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        if (requiresTilt && (screen as any).orientation?.lock) {
          await (screen as any).orientation.lock('landscape').catch(() => {});
        }
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore if blocked by browser permissions
    }
  }, [requiresTilt]);

  const isMobileViewport = viewport.width < 900 || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const isPortrait = viewport.height > viewport.width;
  const showTiltOverlay = requiresTilt && isMobileViewport && isPortrait && !dismissedTilt;

  const shellContent = (
    <div
      data-testid="fullscreen-game-shell"
      className="fullscreen-game-portal text-white select-none"
    >
      {/* Animated Tilt Your Device Alert Overlay when in Portrait on Mobile */}
      {showTiltOverlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tilt your device to landscape mode"
          data-testid="tilt-device-alert"
          className="fullscreen-tilt-overlay flex flex-col items-center justify-center p-5 sm:p-8 text-center"
        >
          {/* Ambient Glow Rings & Animated Rotating Phone */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-purple-950 via-[#0b0b2b] to-cyan-950 border-2 border-cyan-400/60 shadow-[0_0_35px_rgba(34,211,238,0.45)] flex items-center justify-center relative">
              <div className="tilt-phone-anim flex items-center justify-center text-cyan-300">
                <Smartphone size={52} strokeWidth={1.8} className="drop-shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
              </div>
              <RotateCw
                size={22}
                className="absolute -top-2 -right-2 text-purple-300 bg-[#07051a] rounded-full p-1 border border-purple-400/50 shadow-lg animate-spin"
                style={{ animationDuration: '4s' }}
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-cyan-950 border border-cyan-400/50 text-[10px] font-black uppercase tracking-widest text-cyan-300 mb-3">
            <Sparkles size={11} className="text-cyan-300" /> Fullscreen Landscape Mode
          </div>

          <h2 className="font-heading text-xl sm:text-3xl font-black uppercase tracking-wider text-white max-w-md leading-tight">
            Tilt Your Device to Landscape
          </h2>

          <p className="text-xs sm:text-sm text-[#a5b4fc] max-w-xs sm:max-w-sm mt-2.5 leading-relaxed">
            <strong className="text-white">{displayTitle}</strong> is optimized for full-screen horizontal play. Rotate your phone <strong className="text-cyan-300">90° sideways</strong> for full arena controls and wide field of view.
          </p>

          {/* Visual Portrait -> Landscape Diagram */}
          <div className="mt-5 flex items-center gap-4 px-5 py-3 rounded-2xl bg-[#0b0b2b] border border-purple-500/40 shadow-lg">
            <div className="flex flex-col items-center gap-1 opacity-70">
              <div className="w-5 h-8 rounded border-2 border-purple-400 flex items-center justify-center">
                <div className="w-1 h-1 rounded-full bg-purple-400" />
              </div>
              <span className="text-[9px] font-mono uppercase text-purple-300">Portrait</span>
            </div>
            <span className="text-cyan-400 font-black text-base animate-pulse">→</span>
            <div className="flex flex-col items-center gap-1">
              <div className="w-9 h-5 rounded border-2 border-cyan-400 bg-cyan-400/20 flex items-center justify-center shadow-[0_0_10px_rgba(34,211,238,0.5)]">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
              </div>
              <span className="text-[9px] font-mono font-bold uppercase text-cyan-300">Landscape</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs">
            <button
              type="button"
              data-testid="continue-portrait-btn"
              onClick={() => setDismissedTilt(true)}
              className="w-full py-3.5 px-5 rounded-xl cyber-btn text-white text-xs font-black uppercase tracking-wider shadow-[0_0_25px_rgba(168,85,247,0.6)] flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
            >
              <Play size={15} className="fill-white" />
              <span>Start Fullscreen Anyway</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-purple-500/40 text-xs font-bold uppercase tracking-wider text-purple-200 hover:text-white transition-colors cursor-pointer min-h-[44px]"
            >
              Exit to Hub
            </button>
          </div>
        </div>
      )}

      {/* Compact Top Fullscreen Game Bar */}
      {!hideHeader && (
        <div className="px-3 sm:px-5 py-2 bg-[#0b0b2b] border-b border-purple-500/30 flex items-center justify-between gap-2 shrink-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="px-3 py-1.5 rounded-xl bg-purple-900/60 hover:bg-purple-800 text-white text-[11px] font-black uppercase tracking-wider border border-purple-400/50 flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[38px]"
            >
              <ArrowLeft size={14} className="text-cyan-300" />
              <span>Exit Game</span>
            </button>
            <div className="min-w-0">
              <h3 className="font-heading text-xs sm:text-sm font-black text-white uppercase tracking-wider truncate">
                {displayTitle}
              </h3>
              {displaySubtitle && (
                <p className="text-[9px] font-mono text-cyan-300 uppercase tracking-widest truncate">
                  {displaySubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onChangeSetup && (
              <button
                type="button"
                onClick={onChangeSetup}
                className="px-2.5 py-1.5 rounded-xl bg-purple-950 border border-purple-400/40 text-purple-200 hover:text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer min-h-[38px]"
              >
                <Sliders size={12} className="text-purple-300" />
                <span className="hidden xs:inline">Setup</span>
              </button>
            )}
            {isMobileViewport && isPortrait && (
              <button
                type="button"
                onClick={() => setDismissedTilt(false)}
                className="px-2.5 py-1.5 rounded-xl bg-cyan-950 border border-cyan-400/40 text-cyan-300 hover:text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer min-h-[38px]"
                title="Show Tilt Orientation Guide"
              >
                <Smartphone size={13} className="rotate-90 text-cyan-300" />
                <span className="hidden sm:inline">Tilt</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-purple-950 border border-purple-400/40 text-cyan-300 hover:text-white cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
              title={isNativeFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}
              aria-label={isNativeFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}
            >
              {isNativeFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </div>
      )}

      {/* Main Full-Viewport Game Stage */}
      <div className="flex-1 w-full h-full min-h-0 overflow-y-auto overflow-x-hidden flex flex-col justify-between relative">
        {children}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(shellContent, document.body);
  }
  return shellContent;
};

export default FullscreenGameShell;
