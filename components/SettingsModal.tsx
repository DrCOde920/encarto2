import React, { useState, useEffect, useRef } from 'react';
import {
  Sliders,
  X,
  Volume2,
  VolumeX,
  Vibrate,
  Gauge,
  Wifi,
  Cpu,
  Gamepad2,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  juice,
  JuiceSettings,
  GraphicsQuality,
  ControlButtonSize,
  detectNetworkDataSaver,
  getDefaultSettings,
} from '../utils/juice.ts';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [settings, setSettings] = useState<JuiceSettings>(() => juice.getSettings());
  const [networkInfo] = useState(() => detectNetworkDataSaver());

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    setSettings(juice.getSettings());
    const unsubscribe = juice.subscribe(() => {
      setSettings(juice.getSettings());
    });
    return () => {
      unsubscribe();
      dialog?.close();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleResetDefaults = () => {
    const defaults = getDefaultSettings();
    juice.updateSettings(defaults);
    juice.sfx('click');
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-heading"
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none rounded-t-2xl border border-violet-400/30 bg-[#101024] text-white backdrop:bg-black/80 sm:inset-0 sm:m-auto sm:max-w-xl sm:rounded-2xl"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="p-5 sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-500/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-900/50 border border-purple-400/40 text-cyan-300">
              <Sliders size={20} />
            </div>
            <div>
              <h2 id="settings-heading" className="font-heading text-lg sm:text-xl font-black uppercase tracking-wider text-white">
                Game settings
              </h2>
              <p className="text-[11px] text-[#a5b4fc]">
                Graphics, sound, vibration, and touch controls
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => {
              juice.sfx('click');
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0b0b2b] border border-purple-500/30 text-[#a5b4fc] hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* 1. GRAPHICS QUALITY & DATA SAVER */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                <Cpu size={14} /> Graphics & Data Saver
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Network: {networkInfo.connectionType.toUpperCase()}
              </span>
            </div>

            {/* Graphics Segmented Control */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'auto', label: 'Auto (60fps)', desc: 'Adjusts to your device' },
                  { id: 'low', label: 'Low', desc: 'Fewer visual effects' },
                  { id: 'high', label: 'High', desc: 'All visual effects' },
                ] as { id: GraphicsQuality; label: string; desc: string }[]
              ).map((opt) => {
                const isSelected = settings.graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      juice.setGraphicsQuality(opt.id);
                      juice.sfx('click');
                    }}
                    className={`min-h-[52px] rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'border-cyan-400 bg-purple-900/60 text-white shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                        : 'border-purple-500/20 bg-[#0b0b2b]/80 text-[#a5b4fc] hover:text-white'
                    }`}
                  >
                    <span className="block text-xs font-black uppercase">{opt.label}</span>
                    <span className="block text-[9px] opacity-75 mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Data Saver Toggle */}
            <div className="flex items-center justify-between rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3.5">
              <div className="flex items-start gap-3 pr-3">
                <Wifi size={18} className="mt-0.5 text-emerald-400 shrink-0" />
                <div>
                  <span className="text-xs font-black uppercase text-white block">
                    Data Saver & Low-Spec Mode
                  </span>
                  <span className="text-[11px] text-[#a5b4fc] block mt-0.5">
                    Pauses ambient background animation, caps particles (&le;25), and defers background chunks.
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.dataSaver}
                aria-label="Toggle Data Saver Mode"
                onClick={() => {
                  juice.setDataSaver(!settings.dataSaver);
                  juice.sfx('click');
                }}
                className={`h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors cursor-pointer ${
                  settings.dataSaver ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-full bg-white transition-transform ${
                    settings.dataSaver ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* 2. AUDIO, HAPTICS & SCREEN SHAKE */}
          <section className="space-y-3 border-t border-purple-500/20 pt-5">
            <span className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-2">
              <Volume2 size={14} /> Audio, Haptics & Game Feel
            </span>

            {/* Master Volume + Mute */}
            <div className="rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="settings-master-volume"
                  className="text-xs font-bold text-white flex items-center gap-2"
                >
                  {settings.isMuted ? (
                    <VolumeX size={15} className="text-rose-400" />
                  ) : (
                    <Volume2 size={15} className="text-cyan-400" />
                  )}
                  <span>Master Volume (Synthesized SFX)</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-300">
                    {settings.isMuted ? 'MUTED' : `${Math.round(settings.masterVolume * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      juice.toggleMute();
                      juice.sfx('click');
                    }}
                    className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${
                      settings.isMuted
                        ? 'border-rose-500/40 bg-rose-500/20 text-rose-300'
                        : 'border-cyan-500/40 bg-cyan-500/20 text-cyan-300'
                    }`}
                  >
                    {settings.isMuted ? 'Unmute' : 'Mute'}
                  </button>
                </div>
              </div>
              <input
                id="settings-master-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                disabled={settings.isMuted}
                value={settings.masterVolume}
                onChange={(e) => {
                  juice.setMasterVolume(parseFloat(e.target.value));
                  juice.sfx('click');
                }}
                className="w-full accent-cyan-400 cursor-pointer h-2 bg-slate-800 rounded-lg disabled:opacity-40"
              />
            </div>

            {/* Screen Shake Slider */}
            <div className="rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="settings-screen-shake"
                  className="text-xs font-bold text-white flex items-center gap-2"
                >
                  <Gauge size={15} className="text-purple-400" />
                  <span>Screen Shake Intensity</span>
                </label>
                <span className="font-mono text-xs font-bold text-purple-300">
                  {Math.round(settings.screenShake * 100)}%
                </span>
              </div>
              <input
                id="settings-screen-shake"
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={settings.screenShake}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  juice.setScreenShake(val);
                  if (val > 0) juice.shake(0.25);
                }}
                className="w-full accent-purple-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Haptics & Flash Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3">
                <div className="flex items-center gap-2">
                  <Vibrate size={15} className="text-cyan-400" />
                  <span className="text-xs font-bold text-white">Haptic Vibration</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.hapticsEnabled}
                  aria-label="Toggle Haptic Vibration"
                  onClick={() => {
                    const next = !settings.hapticsEnabled;
                    juice.setHaptics(next);
                    if (next) juice.haptic('medium');
                  }}
                  className={`h-6 w-11 rounded-full p-0.5 transition-colors cursor-pointer ${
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

              <div className="flex items-center justify-between rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="text-amber-400" />
                  <span className="text-xs font-bold text-white">Impact Flash</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.flashEnabled}
                  aria-label="Toggle Impact Flash"
                  onClick={() => {
                    juice.updateSettings({ flashEnabled: !settings.flashEnabled });
                    juice.sfx('click');
                  }}
                  className={`h-6 w-11 rounded-full p-0.5 transition-colors cursor-pointer ${
                    settings.flashEnabled ? 'bg-amber-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full bg-white transition-transform ${
                      settings.flashEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* 3. MOBILE TOUCH CONTROLS LAYOUT */}
          <section className="space-y-3 border-t border-purple-500/20 pt-5">
            <span className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
              <Gamepad2 size={14} /> Touch Controls Layout
            </span>

            {/* Left-Handed Mode Swap */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  juice.updateControlsLayout({ leftHanded: false });
                  juice.sfx('click');
                }}
                className={`min-h-[48px] rounded-xl border p-2.5 text-xs font-black uppercase transition-all cursor-pointer ${
                  !settings.controlsLayout.leftHanded
                    ? 'border-cyan-400 bg-purple-900/60 text-white'
                    : 'border-purple-500/20 bg-[#0b0b2b]/80 text-[#a5b4fc]'
                }`}
              >
                Standard (Left Stick)
              </button>
              <button
                type="button"
                onClick={() => {
                  juice.updateControlsLayout({ leftHanded: true });
                  juice.sfx('click');
                }}
                className={`min-h-[48px] rounded-xl border p-2.5 text-xs font-black uppercase transition-all cursor-pointer ${
                  settings.controlsLayout.leftHanded
                    ? 'border-cyan-400 bg-purple-900/60 text-white'
                    : 'border-purple-500/20 bg-[#0b0b2b]/80 text-[#a5b4fc]'
                }`}
              >
                Left-Handed (Right Stick)
              </button>
            </div>

            {/* Action Button Size (all >= 56px) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#a5b4fc] block">
                Action Button Size (Min 56px Touch Target)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'sm', label: 'Compact (56px)' },
                    { id: 'md', label: 'Standard (62px)' },
                    { id: 'lg', label: 'Large (72px)' },
                  ] as { id: ControlButtonSize; label: string }[]
                ).map((sz) => {
                  const isSelected = settings.controlsLayout.buttonSize === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => {
                        juice.updateControlsLayout({ buttonSize: sz.id });
                        juice.sfx('click');
                      }}
                      className={`min-h-[44px] rounded-xl border px-2 py-2 text-[11px] font-black uppercase transition-all cursor-pointer ${
                        isSelected
                          ? 'border-purple-400 bg-purple-900/60 text-white'
                          : 'border-purple-500/20 bg-[#0b0b2b]/80 text-[#a5b4fc]'
                      }`}
                    >
                      {sz.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Button Opacity & Dead Zone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="settings-btn-opacity" className="font-bold text-white">
                    Controls Opacity
                  </label>
                  <span className="font-mono text-cyan-300">
                    {Math.round(settings.controlsLayout.buttonOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="settings-btn-opacity"
                  type="range"
                  min="0.4"
                  max="1"
                  step="0.05"
                  value={settings.controlsLayout.buttonOpacity}
                  onChange={(e) =>
                    juice.updateControlsLayout({ buttonOpacity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                />
              </div>

              <div className="rounded-2xl border border-purple-500/25 bg-[#0b0b2b]/80 p-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="settings-dead-zone" className="font-bold text-white">
                    Joystick Dead Zone
                  </label>
                  <span className="font-mono text-purple-300">
                    {Math.round(settings.controlsLayout.deadZone * 100)}%
                  </span>
                </div>
                <input
                  id="settings-dead-zone"
                  type="range"
                  min="0.05"
                  max="0.3"
                  step="0.01"
                  value={settings.controlsLayout.deadZone}
                  onChange={(e) =>
                    juice.updateControlsLayout({ deadZone: parseFloat(e.target.value) })
                  }
                  className="w-full accent-purple-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-purple-500/20 pt-4">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-purple-500/30 bg-[#0b0b2b] text-xs font-bold uppercase text-[#a5b4fc] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => {
              juice.sfx('click');
              onClose();
            }}
            className="min-h-[44px] px-6 py-2.5 rounded-xl cyber-btn text-xs font-black uppercase tracking-wider text-white cursor-pointer"
          >
            Save & Close
          </button>
        </div>
      </div>
    </dialog>
  );
};
export default SettingsModal;
