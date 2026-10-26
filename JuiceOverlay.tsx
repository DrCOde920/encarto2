import React, { useEffect, useState, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Vibrate, 
  Sparkles, 
  Sliders, 
  X, 
  Activity, 
  Zap,
  Gauge
} from 'lucide-react';
import { juice, JuiceSettings, FloatingNumber, getComboVisualTier } from './juice.ts';

interface JuiceOverlayProps {
  /** Optional current combo count to render escalating combo badge */
  combo?: number;
  /** Whether to show the floating settings quick button */
  showSettingsButton?: boolean;
}

export const JuiceOverlay: React.FC<JuiceOverlayProps> = ({ 
  combo = 0, 
  showSettingsButton = true 
}) => {
  const [settings, setSettings] = useState<JuiceSettings>(() => juice.getSettings());
  const [floatingNumbers, setFloatingNumbers] = useState<FloatingNumber[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync with juice changes
  useEffect(() => {
    return juice.subscribe(() => {
      setSettings(juice.getSettings());
      setFloatingNumbers([...juice.getActiveFloatingNumbers()]);
    });
  }, []);

  // Frame tick for floating numbers decay & canvas particles
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.max(0.001, Math.min(0.1, (time - lastTime) / 1000));
      lastTime = time;

      // Update particle pool
      juice.updateParticles(dt);

      // Render particles on overlay canvas if active
      const canvas = canvasRef.current;
      if (canvas && juice.getLiveParticleCount() > 0) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          juice.renderParticles(ctx);
        }
      } else if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }

      // Refresh active floating numbers
      const active = juice.getActiveFloatingNumbers();
      if (active.length > 0 || floatingNumbers.length > 0) {
        setFloatingNumbers([...active]);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [floatingNumbers.length]);

  // Resize overlay canvas to window
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const comboTier = getComboVisualTier(combo);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none">
      {/* 1. Global Pooled Particles Overlay Canvas */}
      <canvas 
        ref={canvasRef} 
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* 2. Floating Damage / Score Numbers (Rising & Fading, Transform & Opacity Only) */}
      {floatingNumbers.map(item => {
        const elapsed = performance.now() - item.startTime;
        const progress = Math.min(1, elapsed / item.duration);
        const yOffset = -progress * (item.isCrit ? 60 : 45);
        const opacity = Math.max(0, 1 - progress);
        const scale = item.isCrit ? 1.4 - progress * 0.3 : 1.1 - progress * 0.2;

        return (
          <div
            key={item.id}
            style={{
              position: 'absolute',
              left: `${item.x}px`,
              top: `${item.y}px`,
              transform: `translate(-50%, -50%) translateY(${yOffset}px) scale(${scale})`,
              opacity,
              color: item.color,
              willChange: 'transform, opacity',
            }}
            className={`font-black font-mono tracking-tight pointer-events-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${
              item.isCrit ? 'text-2xl text-rose-400 font-extrabold' : 'text-lg text-amber-300'
            }`}
          >
            {item.isCrit && <span className="mr-1 text-xs uppercase tracking-widest text-white">CRIT</span>}
            {item.text}
          </div>
        );
      })}

      {/* 3. Escalating Combo Counter Overlay (Visible during combos) */}
      {combo > 1 && (
        <div 
          className="absolute top-20 right-6 pointer-events-none transition-all duration-150 animate-in zoom-in-90"
          style={{ transform: `scale(${comboTier.scale})` }}
        >
          <div 
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-2 shadow-2xl backdrop-blur-md ${comboTier.badgeBg}`}
            style={{ boxShadow: comboTier.glow }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white font-black">
              <Zap size={20} className="fill-current animate-pulse" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-heading text-2xl font-black italic tracking-tight" style={{ color: comboTier.color }}>
                  {combo}x
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-white">
                  COMBO
                </span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                {comboTier.title}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. Quick Game Feel Settings Modal & Toggle */}
      {showSettingsButton && (
        <div className="pointer-events-auto absolute bottom-5 right-5">
          {!isSettingsOpen ? (
            <button
              onClick={() => {
                juice.sfx('click');
                setIsSettingsOpen(true);
              }}
              title="Game Feel & Audio Settings"
              className="group flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#09081f]/80 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.25)] backdrop-blur-md transition-all hover:scale-105 hover:border-cyan-300 hover:text-white"
            >
              <Sliders size={18} className="transition-transform group-hover:rotate-45" />
            </button>
          ) : (
            <div className="w-80 rounded-2xl border border-cyan-400/40 bg-[#0a0824]/95 p-5 shadow-[0_0_35px_rgba(6,182,212,0.35)] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300">
                  <Activity size={16} />
                  <span>Game Feel & Sensory Tuning</span>
                </div>
                <button
                  onClick={() => {
                    juice.sfx('click');
                    setIsSettingsOpen(false);
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4 text-xs font-medium text-slate-300">
                {/* Screen Shake Intensity */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="flex items-center gap-1.5 font-bold text-white">
                      <Gauge size={14} className="text-cyan-400" />
                      Screen Shake Trauma
                    </span>
                    <span className="font-mono text-[11px] text-cyan-300 font-bold">
                      {Math.round(settings.screenShake * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={settings.screenShake}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      juice.setScreenShake(val);
                      if (val > 0) juice.shake(0.3);
                    }}
                    className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 mt-0.5">
                    <span>Off (Accessibility)</span>
                    <span>Max Punch</span>
                  </div>
                </div>

                {/* Master Volume */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="flex items-center gap-1.5 font-bold text-white">
                      {settings.isMuted ? <VolumeX size={14} className="text-rose-400" /> : <Volume2 size={14} className="text-cyan-400" />}
                      Master Volume (Synthesized Web Audio)
                    </span>
                    <span className="font-mono text-[11px] text-cyan-300 font-bold">
                      {settings.isMuted ? 'MUTED' : `${Math.round(settings.masterVolume * 100)}%`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      disabled={settings.isMuted}
                      value={settings.masterVolume}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        juice.setMasterVolume(val);
                        juice.sfx('click');
                      }}
                      className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg disabled:opacity-40"
                    />
                    <button
                      onClick={() => {
                        juice.toggleMute();
                        juice.sfx('click');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${
                        settings.isMuted 
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      }`}
                    >
                      {settings.isMuted ? 'Unmute' : 'Mute'}
                    </button>
                  </div>
                </div>

                {/* Haptics on Mobile */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <Vibrate size={15} className="text-purple-400" />
                    <div>
                      <p className="font-bold text-white">Haptic Vibration</p>
                      <p className="text-[10px] text-slate-400">Tactile rumble on mobile hits</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      juice.setHaptics(!settings.hapticsEnabled);
                      if (!settings.hapticsEnabled) juice.haptic('medium');
                    }}
                    className={`h-6 w-11 rounded-full transition-colors relative p-0.5 cursor-pointer ${
                      settings.hapticsEnabled ? 'bg-cyan-500' : 'bg-slate-700'
                    }`}
                  >
                    <div 
                      className={`h-5 w-5 rounded-full bg-white transition-transform ${
                        settings.hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Test SFX & Shake Buttons */}
                <div className="pt-2 border-t border-white/10 flex gap-2">
                  <button
                    onClick={() => {
                      juice.hit(null, 0.85);
                      juice.spawnFloatingNumber(window.innerWidth / 2, window.innerHeight / 2, 'CRIT 950', true);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-cyan-950/60 border border-cyan-400/40 hover:bg-cyan-900/60 text-[10px] font-black text-cyan-300 uppercase tracking-wider"
                  >
                    Test Heavy Hit
                  </button>
                  <button
                    onClick={() => juice.shake(0.5)}
                    className="flex-1 py-1.5 rounded-lg bg-purple-950/60 border border-purple-400/40 hover:bg-purple-900/60 text-[10px] font-black text-purple-300 uppercase tracking-wider"
                  >
                    Test Shake
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
