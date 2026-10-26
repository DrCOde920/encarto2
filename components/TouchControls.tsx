import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Crosshair, Zap, Flame, Smartphone, X } from 'lucide-react';
import {
  computeJoystickVector,
  getActionButtonPixelSize,
  JoystickVectorResult,
} from '../utils/touchInput.ts';
import { juice, ControlsLayoutSettings } from '../utils/juice.ts';

export interface TouchActionButtonConfig {
  id: string;
  label: string;
  subLabel?: string;
  icon?: 'fire' | 'special' | 'dash';
  isPrimary?: boolean;
  /** Cooldown progress from 0 (just used) to 1 (ready) */
  cooldownProgress?: number;
  ready?: boolean;
  colorClass?: string;
  onPressStart?: () => void;
  onPressEnd?: () => void;
}

export interface TouchControlsProps {
  /** Called whenever joystick movement vector changes */
  onMove: (vx: number, vy: number, aimAngle?: number, isActive?: boolean) => void;
  /** Action buttons configuration (min 56px with SVG cooldown rings) */
  actions: TouchActionButtonConfig[];
  /** Whether to show landscape orientation prompt on narrow portrait screens */
  recommendLandscape?: boolean;
  /** Force display even on desktop (e.g., when testing or Mobile UI mode is forced) */
  forceShow?: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMove,
  actions,
  recommendLandscape = true,
  forceShow = false,
}) => {
  const [layout, setLayout] = useState<ControlsLayoutSettings>(
    () => juice.getSettings().controlsLayout
  );
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissedLandscapePrompt, setDismissedLandscapePrompt] = useState(false);

  // Dynamic Joystick state (appears under thumb when touching joystick zone)
  const joystickPointerIdRef = useRef<number | null>(null);
  const joystickOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastAimAngleRef = useRef<number>(0);

  const [joystickUI, setJoystickUI] = useState<{
    visible: boolean;
    originX: number;
    originY: number;
    knobX: number;
    knobY: number;
    isActive: boolean;
  }>({
    visible: false,
    originX: 96,
    originY: 0,
    knobX: 0,
    knobY: 0,
    isActive: false,
  });

  // Track pressed state of each action button independently by ID
  const [pressedActions, setPressedActions] = useState<Record<string, boolean>>({});
  const activeButtonPointersRef = useRef<Map<number, string>>(new Map());

  const zoneRef = useRef<HTMLDivElement>(null);
  const maxRadius = 52;

  // Subscribe to juice settings updates
  useEffect(() => {
    return juice.subscribe(() => {
      setLayout(juice.getSettings().controlsLayout);
    });
  }, []);

  // Check viewport orientation for Landscape Prompt
  useEffect(() => {
    const checkOrientation = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(w < h && w < 640);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Reset all touch inputs on window blur or visibilitychange
  const releaseAllInputs = useCallback(() => {
    if (joystickPointerIdRef.current !== null) {
      joystickPointerIdRef.current = null;
      setJoystickUI((prev) => ({ ...prev, visible: false, knobX: 0, knobY: 0, isActive: false }));
      onMove(0, 0, lastAimAngleRef.current, false);
    }
    activeButtonPointersRef.current.forEach((actionId) => {
      const found = actions.find((a) => a.id === actionId);
      found?.onPressEnd?.();
    });
    activeButtonPointersRef.current.clear();
    setPressedActions({});
  }, [actions, onMove]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        releaseAllInputs();
      }
    };
    window.addEventListener('blur', releaseAllInputs);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', releaseAllInputs);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [releaseAllInputs]);

  // Dynamic Joystick Pointer Handlers
  const handleZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== null) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    joystickPointerIdRef.current = e.pointerId;
    joystickOriginRef.current = { x: e.clientX, y: e.clientY };

    setJoystickUI({
      visible: true,
      originX: localX,
      originY: localY,
      knobX: 0,
      knobY: 0,
      isActive: false,
    });
    juice.haptic('light');
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();

    const result: JoystickVectorResult = computeJoystickVector(
      joystickOriginRef.current.x,
      joystickOriginRef.current.y,
      e.clientX,
      e.clientY,
      maxRadius,
      layout.deadZone
    );

    if (result.isActive) {
      lastAimAngleRef.current = result.angle;
    }

    setJoystickUI((prev) => ({
      ...prev,
      knobX: result.knobX,
      knobY: result.knobY,
      isActive: result.isActive,
    }));

    onMove(result.vx, result.vy, lastAimAngleRef.current, result.isActive);
  };

  const handleZonePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joystickPointerIdRef.current = null;

    setJoystickUI((prev) => ({
      ...prev,
      visible: false,
      knobX: 0,
      knobY: 0,
      isActive: false,
    }));

    onMove(0, 0, lastAimAngleRef.current, false);
  };

  // Action Button Pointer Handlers (Multi-touch independent from joystick)
  const handleButtonPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    action: TouchActionButtonConfig
  ) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    activeButtonPointersRef.current.set(e.pointerId, action.id);
    setPressedActions((prev) => ({ ...prev, [action.id]: true }));
    juice.haptic(action.isPrimary ? 'medium' : 'light');
    action.onPressStart?.();
  };

  const handleButtonPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    action: TouchActionButtonConfig
  ) => {
    e.stopPropagation();
    activeButtonPointersRef.current.delete(e.pointerId);
    setPressedActions((prev) => ({ ...prev, [action.id]: false }));
    action.onPressEnd?.();
  };

  const renderActionIcon = (iconType?: 'fire' | 'special' | 'dash', size = 22) => {
    switch (iconType) {
      case 'dash':
        return <Flame size={size} />;
      case 'special':
        return <Zap size={size} />;
      case 'fire':
      default:
        return <Crosshair size={size} />;
    }
  };

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 overflow-hidden select-none ${
        forceShow ? 'block' : 'block md:hidden'
      }`}
      style={{ touchAction: 'none' }}
      data-testid="touch-controls-overlay"
    >
      {/* Non-blocking Landscape Orientation Prompt for Action Games on Portrait Mobile */}
      {recommendLandscape && isPortraitMobile && !dismissedLandscapePrompt && (
        <div className="pointer-events-auto absolute top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#07051a]/90 px-3 py-1.5 text-[11px] font-bold text-cyan-200 shadow-lg">
          <Smartphone size={14} className="rotate-90 text-cyan-400 shrink-0" />
          <span className="whitespace-nowrap">Rotate phone for wider arena view</span>
          <button
            type="button"
            aria-label="Dismiss landscape tip"
            onClick={() => setDismissedLandscapePrompt(true)}
            className="ml-1 rounded p-0.5 text-slate-400 hover:text-white"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Main Split Touch Surface */}
      <div
        className={`flex h-full w-full items-end justify-between p-3 sm:p-5 ${
          layout.leftHanded ? 'flex-row-reverse' : 'flex-row'
        }`}
        style={{ opacity: layout.buttonOpacity, touchAction: 'none' }}
      >
        {/* Dynamic Virtual Joystick Touch Zone (Left half default, Right half in Left-Handed mode) */}
        <div
          ref={zoneRef}
          role="application"
          aria-label="Virtual movement joystick zone"
          data-testid="virtual-joystick-zone"
          onPointerDown={handleZonePointerDown}
          onPointerMove={handleZonePointerMove}
          onPointerUp={handleZonePointerUpOrCancel}
          onPointerCancel={handleZonePointerUpOrCancel}
          className="pointer-events-auto relative h-52 w-1/2 select-none"
          style={{ touchAction: 'none' }}
        >
          {/* Floating Joystick Base & Nub (appears under thumb on touch, or resting hint) */}
          <div
            className="pointer-events-none absolute"
            style={{
              left: joystickUI.visible ? `${joystickUI.originX}px` : layout.leftHanded ? 'calc(100% - 76px)' : '76px',
              top: joystickUI.visible ? `${joystickUI.originY}px` : 'calc(100% - 72px)',
              transform: 'translate(-50%, -50%)',
              willChange: 'transform, opacity',
            }}
          >
            {/* Outer Ring */}
            <div
              className={`relative flex items-center justify-center rounded-full border-2 transition-opacity duration-150 ${
                joystickUI.visible
                  ? 'border-cyan-400/80 bg-[#0b0b2b]/80 opacity-100'
                  : 'border-purple-400/35 bg-[#0b0b2b]/50 opacity-75'
              }`}
              style={{
                width: `${maxRadius * 2}px`,
                height: `${maxRadius * 2}px`,
              }}
            >
              {/* Dead-Zone Inner Guide Ring */}
              <div
                className="rounded-full border border-dashed border-white/20"
                style={{
                  width: `${Math.round(maxRadius * 2 * layout.deadZone)}px`,
                  height: `${Math.round(maxRadius * 2 * layout.deadZone)}px`,
                }}
              />

              {/* Moving Thumb Stick Nub (transform only) */}
              <div
                className={`absolute h-11 w-11 rounded-full border-2 transition-colors ${
                  joystickUI.isActive
                    ? 'border-white bg-cyan-400/90 shadow-[0_0_16px_rgba(34,211,238,0.8)]'
                    : 'border-cyan-300/60 bg-purple-500/60'
                }`}
                style={{
                  transform: `translate3d(${joystickUI.knobX}px, ${joystickUI.knobY}px, 0)`,
                  willChange: 'transform',
                }}
              />
            </div>
            {!joystickUI.visible && (
              <span className="mt-1.5 block text-center text-[9px] font-black uppercase tracking-widest text-purple-200/70">
                DRAG MOVE
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons Cluster (Right side default, Left side in Left-Handed mode) */}
        <div
          className={`pointer-events-auto flex items-end gap-3 pb-2 ${
            layout.leftHanded ? 'flex-row-reverse' : 'flex-row'
          }`}
          style={{ touchAction: 'none' }}
        >
          {actions.map((action) => {
            const btnPx = getActionButtonPixelSize(layout.buttonSize, action.isPrimary);
            const progress = Math.max(0, Math.min(1, action.cooldownProgress ?? 1));
            const isReady = action.ready !== undefined ? action.ready : progress >= 0.99;
            const isPressed = Boolean(pressedActions[action.id]);

            // SVG Cooldown Ring Geometry
            const strokeWidth = 3.5;
            const radius = (btnPx - strokeWidth * 2) / 2;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference * (1 - progress);

            const ringColor =
              action.icon === 'dash'
                ? '#f59e0b'
                : action.icon === 'special'
                ? '#a855f7'
                : '#22d3ee';

            return (
              <button
                key={action.id}
                type="button"
                aria-label={action.label}
                data-testid={`touch-action-${action.id}`}
                onPointerDown={(e) => handleButtonPointerDown(e, action)}
                onPointerUp={(e) => handleButtonPointerUp(e, action)}
                onPointerCancel={(e) => handleButtonPointerUp(e, action)}
                style={{
                  width: `${btnPx}px`,
                  height: `${btnPx}px`,
                  minWidth: '56px',
                  minHeight: '56px',
                  touchAction: 'none',
                  transform: isPressed ? 'scale(0.92)' : 'scale(1)',
                  willChange: 'transform, opacity',
                }}
                className={`relative flex flex-col items-center justify-center rounded-full select-none transition-transform duration-100 ${
                  isReady
                    ? 'bg-[#0b0b2b]/90 text-white shadow-[0_0_18px_rgba(7,5,26,0.9)]'
                    : 'bg-[#07051a]/75 text-slate-400 opacity-70'
                }`}
              >
                {/* SVG Cooldown Progress Ring */}
                <svg
                  width={btnPx}
                  height={btnPx}
                  viewBox={`0 0 ${btnPx} ${btnPx}`}
                  className="pointer-events-none absolute inset-0 -rotate-90"
                >
                  <circle
                    cx={btnPx / 2}
                    cy={btnPx / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth={strokeWidth}
                  />
                  <circle
                    cx={btnPx / 2}
                    cy={btnPx / 2}
                    r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>

                {/* Icon + Accessible Label */}
                <span className="relative z-10 flex flex-col items-center justify-center">
                  {renderActionIcon(action.icon, action.isPrimary ? 22 : 18)}
                  <span className="mt-0.5 text-[9px] font-black uppercase tracking-wider leading-none">
                    {action.label}
                  </span>
                  {!isReady && progress < 1 && (
                    <span className="text-[8px] font-mono font-bold text-amber-300 leading-none mt-0.5">
                      {Math.round(progress * 100)}%
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default TouchControls;
