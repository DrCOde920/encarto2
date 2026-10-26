/**
 * ENCARTO UNIVERSAL GAME FEEL LAYER ("JUICE") & SETTINGS STORE
 *
 * High-performance, zero-allocation game juice module used across all Encarto games:
 * - Hit-stop (40-80ms micro-pause on heavy impacts)
 * - Trauma-based screen shake (quadratic falloff with configurable intensity)
 * - Pooled particles (hard cap of 150 live particles, lowered automatically in Data Saver / Low Graphics)
 * - Adaptive quality (monitors frame delta and scales down particles on frame drops)
 * - Camera easing with velocity look-ahead
 * - Input buffering (100-150ms) and coyote time
 * - Floating damage & score numbers (transform & opacity only)
 * - Impact flash (60ms white tint/brightness flare)
 * - Combo counter with escalating visual intensity
 * - Web Audio synthesized SFX (no external audio assets, +/-5% pitch variation, gesture unlock, master volume + mute)
 * - Mobile haptic feedback (navigator.vibrate with feature detection & settings check)
 * - Data Saver & Controls Layout persistence
 */

import { triggerHaptic, HapticType } from '../haptics.ts';

// ==========================================
// 1. SETTINGS, DATA SAVER & STORAGE
// ==========================================
export type GraphicsQuality = 'auto' | 'low' | 'high';
export type ControlButtonSize = 'sm' | 'md' | 'lg'; // sm=56px, md=64px, lg=72px

export interface ControlsLayoutSettings {
  leftHanded: boolean;
  buttonSize: ControlButtonSize;
  buttonOpacity: number; // 0.4 to 1.0
  deadZone: number;      // 0.05 to 0.30
}

export interface JuiceSettings {
  graphicsQuality: GraphicsQuality;
  dataSaver: boolean;
  screenShake: number;    // 0.0 to 1.0 multiplier (0 = disabled)
  masterVolume: number;   // 0.0 to 1.0
  isMuted: boolean;       // Mute all SFX
  hapticsEnabled: boolean;// Enable navigator.vibrate
  flashEnabled: boolean;  // Impact flashes
  particlesEnabled: boolean;
  controlsLayout: ControlsLayoutSettings;
}

const STORAGE_KEY = 'encarto_juice_settings_v1';

/**
 * Detects whether the browser/device is requesting Data Saver or is on a 2G/3G connection.
 */
export function detectNetworkDataSaver(): { shouldSaveData: boolean; connectionType: string } {
  if (typeof navigator === 'undefined') {
    return { shouldSaveData: false, connectionType: 'unknown' };
  }
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) {
    return { shouldSaveData: false, connectionType: '4g' };
  }
  const saveData = Boolean(conn.saveData);
  const effectiveType = String(conn.effectiveType || '4g').toLowerCase();
  const isSlowNetwork = effectiveType === 'slow-2g' || effectiveType === '2g' || effectiveType === '3g';
  return {
    shouldSaveData: saveData || isSlowNetwork,
    connectionType: effectiveType,
  };
}

export function getDefaultSettings(): JuiceSettings {
  const net = detectNetworkDataSaver();
  return {
    graphicsQuality: 'auto',
    dataSaver: net.shouldSaveData,
    screenShake: 1.0,
    masterVolume: 0.8,
    isMuted: false,
    hapticsEnabled: true,
    flashEnabled: true,
    particlesEnabled: true,
    controlsLayout: {
      leftHanded: false,
      buttonSize: 'md', // 64px (>= 56px min)
      buttonOpacity: 0.85,
      deadZone: 0.12,
    },
  };
}

function loadSettings(): JuiceSettings {
  const defaults = getDefaultSettings();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      controlsLayout: {
        ...defaults.controlsLayout,
        ...(parsed.controlsLayout || {}),
      },
    };
  } catch {
    return defaults;
  }
}

function saveSettings(settings: JuiceSettings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

// ==========================================
// 2. SYNTHESIZED WEB AUDIO (No audio files)
// ==========================================
export type JuiceSFXType =
  | 'click'
  | 'attack'
  | 'hit'
  | 'heavy_hit'
  | 'player_hurt'
  | 'dash'
  | 'nitro'
  | 'countdown_beep'
  | 'countdown_go'
  | 'victory'
  | 'defeat'
  | 'pickup'
  | 'special'
  | 'false_start';

class JuiceAudioManager {
  private ctx: AudioContext | null = null;
  private isUnlocked = false;

  constructor() {
    this.setupUnlockListeners();
  }

  private setupUnlockListeners() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.initContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.isUnlocked = true;
      ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((evt) => {
        window.removeEventListener(evt, unlock);
      });
    };

    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((evt) => {
      window.addEventListener(evt, unlock, { once: true, passive: true });
    });
  }

  public initContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getJitteredPitch(baseFreq: number, variationRatio = 0.05): number {
    const factor = 1 + (Math.random() * 2 - 1) * variationRatio;
    return Math.max(20, baseFreq * factor);
  }

  public play(type: JuiceSFXType, settings: JuiceSettings, customVolumeMultiplier = 1.0) {
    if (settings.isMuted || settings.masterVolume <= 0) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const baseVol = Math.max(0, Math.min(1, settings.masterVolume * customVolumeMultiplier));

    try {
      const t = ctx.currentTime;

      switch (type) {
        case 'click': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(this.getJitteredPitch(1150), t);
          osc.frequency.exponentialRampToValueAtTime(580, t + 0.025);
          gain.gain.setValueAtTime(0.12 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.025);
          break;
        }

        case 'attack': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(this.getJitteredPitch(420), t);
          osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
          gain.gain.setValueAtTime(0.15 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.005, t + 0.09);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.09);
          break;
        }

        case 'hit': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(this.getJitteredPitch(190), t);
          osc.frequency.exponentialRampToValueAtTime(45, t + 0.1);
          gain.gain.setValueAtTime(0.24 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.005, t + 0.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.1);
          break;
        }

        case 'heavy_hit': {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();
          osc1.type = 'sawtooth';
          osc1.frequency.setValueAtTime(this.getJitteredPitch(140), t);
          osc1.frequency.exponentialRampToValueAtTime(30, t + 0.16);
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(this.getJitteredPitch(90), t);
          osc2.frequency.exponentialRampToValueAtTime(25, t + 0.22);
          gain.gain.setValueAtTime(0.35 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + 0.16);
          osc2.stop(t + 0.22);
          break;
        }

        case 'player_hurt': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(this.getJitteredPitch(220), t);
          osc.frequency.exponentialRampToValueAtTime(65, t + 0.16);
          gain.gain.setValueAtTime(0.26 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.005, t + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.16);
          break;
        }

        case 'dash': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(this.getJitteredPitch(520), t);
          osc.frequency.exponentialRampToValueAtTime(180, t + 0.13);
          gain.gain.setValueAtTime(0.16 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.005, t + 0.13);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.13);
          break;
        }

        case 'nitro': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(this.getJitteredPitch(120), t);
          osc.frequency.linearRampToValueAtTime(this.getJitteredPitch(420), t + 0.25);
          gain.gain.setValueAtTime(0.22 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.005, t + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.28);
          break;
        }

        case 'countdown_beep': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(this.getJitteredPitch(880, 0.01), t);
          gain.gain.setValueAtTime(0.18 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.12);
          break;
        }

        case 'countdown_go': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(this.getJitteredPitch(1760, 0.01), t);
          gain.gain.setValueAtTime(0.26 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.35);
          break;
        }

        case 'victory': {
          const freqs = [523.25, 659.25, 783.99, 1046.5];
          freqs.forEach((freq, i) => {
            if (!ctx) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const noteStart = t + i * 0.1;
            const jittered = this.getJitteredPitch(freq, 0.01);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(jittered, noteStart);
            gain.gain.setValueAtTime(0.18 * baseVol, noteStart);
            gain.gain.exponentialRampToValueAtTime(0.002, noteStart + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(noteStart);
            osc.stop(noteStart + 0.35);
          });
          break;
        }

        case 'defeat':
        case 'false_start': {
          const freqs = type === 'false_start' ? [260, 180] : [329.63, 261.63, 220.0];
          freqs.forEach((freq, i) => {
            if (!ctx) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const noteStart = t + i * 0.13;
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, noteStart);
            gain.gain.setValueAtTime(0.15 * baseVol, noteStart);
            gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.32);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(noteStart);
            osc.stop(noteStart + 0.32);
          });
          break;
        }

        case 'pickup': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(this.getJitteredPitch(660), t);
          osc.frequency.exponentialRampToValueAtTime(1320, t + 0.1);
          gain.gain.setValueAtTime(0.15 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.1);
          break;
        }

        case 'special': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, t);
          osc.frequency.linearRampToValueAtTime(880, t + 0.18);
          osc.frequency.exponentialRampToValueAtTime(110, t + 0.32);
          gain.gain.setValueAtTime(0.25 * baseVol, t);
          gain.gain.exponentialRampToValueAtTime(0.002, t + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.32);
          break;
        }
      }
    } catch {
      // Safe fallback
    }
  }
}

// ==========================================
// 3. ZERO-ALLOCATION PARTICLE POOL + ADAPTIVE QUALITY
// ==========================================
const MAX_PARTICLES = 150;

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'square' | 'spark';
}

class ParticlePool {
  private particles: Particle[] = [];
  private liveCount = 0;

  constructor() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#38bdf8',
        alpha: 1,
        life: 0,
        maxLife: 300,
        shape: 'circle',
      });
    }
  }

  public burst(
    x: number,
    y: number,
    options: {
      type?: 'hit' | 'dash' | 'explosion' | 'pickup';
      count?: number;
      color?: string;
      speed?: number;
      size?: number;
    } = {},
    maxAllowedCap: number = MAX_PARTICLES,
    qualityMultiplier: number = 1.0
  ) {
    const requestedCount = Math.max(1, Math.round((options.count ?? 12) * qualityMultiplier));
    const effectiveCap = Math.min(MAX_PARTICLES, maxAllowedCap);
    const count = Math.min(requestedCount, effectiveCap - this.liveCount);
    if (count <= 0) return;

    const baseColor =
      options.color ??
      (options.type === 'hit'
        ? '#facc15'
        : options.type === 'dash'
        ? '#38bdf8'
        : options.type === 'explosion'
        ? '#ef4444'
        : '#a855f7');

    const speedMultiplier = options.speed ?? (options.type === 'explosion' ? 240 : 140);
    const baseSize = options.size ?? 3;

    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;

        const angle = Math.random() * Math.PI * 2;
        const speed = (0.3 + Math.random() * 0.7) * speedMultiplier;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;

        p.color = baseColor;
        p.size = baseSize * (0.6 + Math.random() * 0.8);
        p.alpha = 1.0;
        p.life = 0;
        p.maxLife = 200 + Math.random() * 250;
        p.shape = options.type === 'dash' ? 'spark' : 'circle';

        spawned++;
        this.liveCount++;
      }
    }
  }

  public update(dtSeconds: number) {
    if (this.liveCount === 0) return;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (p.active) {
        p.life += dtSeconds * 1000;
        if (p.life >= p.maxLife) {
          p.active = false;
          this.liveCount--;
          continue;
        }

        p.x += p.vx * dtSeconds;
        p.y += p.vy * dtSeconds;
        p.vx *= 0.94;
        p.vy *= 0.94;

        const progress = p.life / p.maxLife;
        p.alpha = Math.max(0, 1 - progress);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D) {
    if (this.liveCount === 0) return;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.shape === 'spark') {
        ctx.fillRect(p.x - p.size, p.y - p.size * 0.5, p.size * 2, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public getLiveCount() {
    return this.liveCount;
  }
}

// ==========================================
// 4. TRAUMA-BASED SCREEN SHAKE
// ==========================================
class TraumaShake {
  private trauma = 0;
  private maxOffset = 18;
  private maxRoll = 0.035;
  private decayRate = 1.6;

  public addTrauma(amount: number) {
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  public setTrauma(amount: number) {
    this.trauma = Math.max(0, Math.min(1.0, amount));
  }

  public update(dtSeconds: number): { x: number; y: number; rotation: number; shake: number } {
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - this.decayRate * dtSeconds);
    }
    if (this.trauma <= 0.001) {
      return { x: 0, y: 0, rotation: 0, shake: 0 };
    }

    const shake = this.trauma * this.trauma;
    const x = (Math.random() * 2 - 1) * this.maxOffset * shake;
    const y = (Math.random() * 2 - 1) * this.maxOffset * shake;
    const rotation = (Math.random() * 2 - 1) * this.maxRoll * shake;

    return { x, y, rotation, shake };
  }

  public getTrauma(): number {
    return this.trauma;
  }
}

// ==========================================
// 5. INPUT BUFFERING & COYOTE TIME
// ==========================================
export class InputBuffer<TAction extends string = string> {
  private bufferedActions = new Map<TAction, number>();
  private readonly bufferWindowMs: number;

  constructor(bufferWindowMs = 130) {
    this.bufferWindowMs = bufferWindowMs;
  }

  public press(action: TAction) {
    this.bufferedActions.set(action, performance.now());
  }

  public consume(action: TAction): boolean {
    const timestamp = this.bufferedActions.get(action);
    if (!timestamp) return false;

    const now = performance.now();
    if (now - timestamp <= this.bufferWindowMs) {
      this.bufferedActions.delete(action);
      return true;
    }

    this.bufferedActions.delete(action);
    return false;
  }

  public isBuffered(action: TAction): boolean {
    const timestamp = this.bufferedActions.get(action);
    if (!timestamp) return false;
    return performance.now() - timestamp <= this.bufferWindowMs;
  }

  public clear() {
    this.bufferedActions.clear();
  }
}

export class CoyoteTimer {
  private lastGroundedTime = 0;
  private readonly coyoteWindowMs: number;

  constructor(coyoteWindowMs = 120) {
    this.coyoteWindowMs = coyoteWindowMs;
  }

  public setGrounded(isGrounded: boolean) {
    if (isGrounded) {
      this.lastGroundedTime = performance.now();
    }
  }

  public canAction(): boolean {
    return performance.now() - this.lastGroundedTime <= this.coyoteWindowMs;
  }
}

// ==========================================
// 6. FLOATING DAMAGE / SCORE NUMBERS
// ==========================================
export interface FloatingNumber {
  id: number;
  x: number;
  y: number;
  text: string;
  isCrit: boolean;
  color?: string;
  startTime: number;
  duration: number;
}

let floatingNumberSeq = 0;

// ==========================================
// 7. CAMERA EASING WITH VELOCITY LOOK-AHEAD
// ==========================================
export interface CameraState {
  x: number;
  y: number;
  lookAheadX: number;
  lookAheadY: number;
}

export function updateCameraLookAhead(
  currentCamera: CameraState,
  targetX: number,
  targetY: number,
  vx: number,
  vy: number,
  dtSeconds: number,
  config = {
    lookAheadFactor: 0.18,
    lerpSpeed: 7.5,
    maxLookAhead: 70,
  }
): CameraState {
  let desiredLookX = vx * config.lookAheadFactor;
  let desiredLookY = vy * config.lookAheadFactor;

  const dist = Math.hypot(desiredLookX, desiredLookY);
  if (dist > config.maxLookAhead) {
    desiredLookX = (desiredLookX / dist) * config.maxLookAhead;
    desiredLookY = (desiredLookY / dist) * config.maxLookAhead;
  }

  const blend = 1 - Math.exp(-config.lerpSpeed * dtSeconds);
  const lookAheadX = currentCamera.lookAheadX + (desiredLookX - currentCamera.lookAheadX) * blend;
  const lookAheadY = currentCamera.lookAheadY + (desiredLookY - currentCamera.lookAheadY) * blend;

  const desiredCamX = targetX + lookAheadX;
  const desiredCamY = targetY + lookAheadY;

  const x = currentCamera.x + (desiredCamX - currentCamera.x) * blend;
  const y = currentCamera.y + (desiredCamY - currentCamera.y) * blend;

  return { x, y, lookAheadX, lookAheadY };
}

// ==========================================
// 8. COMBO COUNTER ESCALATING TIERS
// ==========================================
export interface ComboVisualTier {
  tierName: string;
  scale: number;
  color: string;
  badgeBg: string;
  glow: string;
  title: string;
}

export function getComboVisualTier(combo: number): ComboVisualTier {
  if (combo <= 0) {
    return {
      tierName: 'NONE',
      scale: 1.0,
      color: '#94a3b8',
      badgeBg: 'bg-slate-800/80',
      glow: 'none',
      title: '',
    };
  }
  if (combo < 5) {
    return {
      tierName: 'INITIATING',
      scale: 1.05,
      color: '#38bdf8',
      badgeBg: 'bg-cyan-950/80 border-cyan-400/50',
      glow: '0 0 10px rgba(56,189,248,0.4)',
      title: 'HIT!',
    };
  }
  if (combo < 10) {
    return {
      tierName: 'SURGE',
      scale: 1.15,
      color: '#a855f7',
      badgeBg: 'bg-purple-950/90 border-purple-400/60',
      glow: '0 0 18px rgba(168,85,247,0.55)',
      title: 'COMBO STRIKE!',
    };
  }
  if (combo < 20) {
    return {
      tierName: 'RAMPAGE',
      scale: 1.25,
      color: '#f97316',
      badgeBg: 'bg-orange-950/90 border-orange-400/80',
      glow: '0 0 25px rgba(249,115,22,0.7)',
      title: 'BURNING RAMPAGE!',
    };
  }
  return {
    tierName: 'HYPER_OVERDRIVE',
    scale: 1.38,
    color: '#ec4899',
    badgeBg: 'bg-gradient-to-r from-pink-950 via-purple-950 to-indigo-950 border-pink-400',
    glow: '0 0 35px rgba(236,72,153,0.85)',
    title: 'MAX OVERDRIVE!!',
  };
}

// ==========================================
// 9. THE CORE UNIFIED JUICE SINGLETON
// ==========================================
class JuiceEngine {
  private settings: JuiceSettings;
  private audio: JuiceAudioManager;
  private particlePool: ParticlePool;
  private traumaShake: TraumaShake;

  // Adaptive quality tracking (rolling average frame delta in ms)
  private avgFrameDeltaMs = 16.6;
  private adaptiveQualityScale = 1.0;

  // Hit-stop state
  private hitStopUntil = 0;

  // Active floating damage numbers
  private floatingNumbers: FloatingNumber[] = [];

  // Listeners for UI state syncing
  private listeners = new Set<() => void>();

  constructor() {
    this.settings = loadSettings();
    this.audio = new JuiceAudioManager();
    this.particlePool = new ParticlePool();
    this.traumaShake = new TraumaShake();
  }

  // --- SETTINGS & ADAPTIVE QUALITY MANAGEMENT ---
  public getSettings(): JuiceSettings {
    return {
      ...this.settings,
      controlsLayout: { ...this.settings.controlsLayout },
    };
  }

  public updateSettings(partial: Partial<JuiceSettings>) {
    this.settings = {
      ...this.settings,
      ...partial,
      controlsLayout: {
        ...this.settings.controlsLayout,
        ...(partial.controlsLayout || {}),
      },
    };
    saveSettings(this.settings);
    this.notify();
  }

  public updateControlsLayout(partial: Partial<ControlsLayoutSettings>) {
    this.updateSettings({
      controlsLayout: {
        ...this.settings.controlsLayout,
        ...partial,
      },
    });
  }

  public toggleMute(): boolean {
    this.updateSettings({ isMuted: !this.settings.isMuted });
    return this.settings.isMuted;
  }

  public setScreenShake(intensity: number) {
    this.updateSettings({ screenShake: Math.max(0, Math.min(1.0, intensity)) });
  }

  public setMasterVolume(vol: number) {
    this.updateSettings({ masterVolume: Math.max(0, Math.min(1.0, vol)) });
  }

  public setHaptics(enabled: boolean) {
    this.updateSettings({ hapticsEnabled: enabled });
  }

  public setDataSaver(enabled: boolean) {
    this.updateSettings({ dataSaver: enabled });
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.updateSettings({ graphicsQuality: quality });
  }

  /**
   * Records frame delta to adaptively scale down particle bursts on low-end Android devices
   */
  public recordFrameDelta(dtSeconds: number) {
    const dtMs = Math.min(100, Math.max(4, dtSeconds * 1000));
    this.avgFrameDeltaMs = this.avgFrameDeltaMs * 0.92 + dtMs * 0.08;
    if (this.settings.graphicsQuality === 'low' || this.settings.dataSaver) {
      this.adaptiveQualityScale = 0.3;
    } else if (this.settings.graphicsQuality === 'high') {
      this.adaptiveQualityScale = 1.0;
    } else {
      // 'auto' mode: degrade gracefully if average frame time exceeds 22ms (<45fps)
      if (this.avgFrameDeltaMs > 28) {
        this.adaptiveQualityScale = 0.35;
      } else if (this.avgFrameDeltaMs > 21) {
        this.adaptiveQualityScale = 0.65;
      } else {
        this.adaptiveQualityScale = 1.0;
      }
    }
  }

  public getEffectiveParticleCap(): number {
    if (!this.settings.particlesEnabled) return 0;
    if (this.settings.dataSaver || this.settings.graphicsQuality === 'low') return 25;
    if (this.settings.graphicsQuality === 'auto') {
      return Math.round(MAX_PARTICLES * this.adaptiveQualityScale);
    }
    return MAX_PARTICLES;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  // --- HIT-STOP ---
  public hitStop(durationMs = 60) {
    const clamped = Math.max(40, Math.min(120, durationMs));
    this.hitStopUntil = performance.now() + clamped;
  }

  public isHitStopped(): boolean {
    return performance.now() < this.hitStopUntil;
  }

  // --- TRAUMA SHAKE ---
  public shake(amount = 0.3) {
    if (this.settings.screenShake <= 0) return;
    this.traumaShake.addTrauma(amount * this.settings.screenShake);
  }

  public getShakeOffsets(dtSeconds: number) {
    return this.traumaShake.update(dtSeconds);
  }

  public getTrauma(): number {
    return this.traumaShake.getTrauma();
  }

  // --- AUDIO SFX ---
  public sfx(type: JuiceSFXType, volumeMultiplier = 1.0) {
    this.audio.play(type, this.settings, volumeMultiplier);
  }

  public initAudio() {
    this.audio.initContext();
  }

  // --- HAPTICS ---
  public haptic(type: HapticType = 'light') {
    if (!this.settings.hapticsEnabled) return false;
    return triggerHaptic(type);
  }

  // --- IMPACT FLASH ---
  public flash(
    target: HTMLElement | { setTint?: (c: number) => void; clearTint?: () => void } | null,
    durationMs = 60
  ) {
    if (!target || !this.settings.flashEnabled) return;

    if ('style' in (target as HTMLElement)) {
      const el = target as HTMLElement;
      const prevFilter = el.style.filter;
      el.style.filter = 'brightness(3) contrast(1.4)';
      setTimeout(() => {
        el.style.filter = prevFilter;
      }, durationMs);
    } else if (typeof (target as any).setTint === 'function') {
      const sprite = target as any;
      sprite.setTint(0xffffff);
      setTimeout(() => {
        if (typeof sprite.clearTint === 'function') {
          sprite.clearTint();
        }
      }, durationMs);
    }
  }

  // --- PARTICLES ---
  public burst(
    x: number,
    y: number,
    options?: {
      type?: 'hit' | 'dash' | 'explosion' | 'pickup';
      count?: number;
      color?: string;
      speed?: number;
      size?: number;
    }
  ) {
    const cap = this.getEffectiveParticleCap();
    if (cap <= 0) return;
    this.particlePool.burst(x, y, options, cap, this.adaptiveQualityScale);
  }

  public updateParticles(dtSeconds: number) {
    this.recordFrameDelta(dtSeconds);
    this.particlePool.update(dtSeconds);
  }

  public renderParticles(ctx: CanvasRenderingContext2D) {
    this.particlePool.render(ctx);
  }

  public getLiveParticleCount(): number {
    return this.particlePool.getLiveCount();
  }

  // --- FLOATING DAMAGE & SCORE NUMBERS ---
  public spawnFloatingNumber(
    x: number,
    y: number,
    text: string | number,
    isCrit = false,
    color?: string
  ) {
    const item: FloatingNumber = {
      id: ++floatingNumberSeq,
      x,
      y,
      text: String(text),
      isCrit,
      color: color ?? (isCrit ? '#f43f5e' : '#facc15'),
      startTime: performance.now(),
      duration: isCrit ? 900 : 700,
    };
    this.floatingNumbers.push(item);
    const maxFloats = this.settings.dataSaver ? 10 : 30;
    if (this.floatingNumbers.length > maxFloats) {
      this.floatingNumbers.shift();
    }
    this.notify();
  }

  public getActiveFloatingNumbers(): FloatingNumber[] {
    const now = performance.now();
    this.floatingNumbers = this.floatingNumbers.filter((f) => now - f.startTime < f.duration);
    return this.floatingNumbers;
  }

  // --- UNIFIED HIGH-LEVEL "HIT" CALL ---
  public hit(
    target:
      | HTMLElement
      | { setTint?: (c: number) => void; clearTint?: () => void; x?: number; y?: number }
      | null,
    power = 0.5,
    coords?: { x: number; y: number }
  ) {
    const normalizedPower = Math.max(0.1, Math.min(1.0, power));

    // 1. Impact Flash
    this.flash(target as any, 60);

    // 2. Screen Shake
    this.shake(0.25 * normalizedPower + 0.1);

    // 3. Audio SFX
    if (normalizedPower >= 0.7) {
      this.sfx('heavy_hit', 1.0 + (normalizedPower - 0.7));
    } else {
      this.sfx('hit', 0.8 + normalizedPower * 0.4);
    }

    // 4. Haptic Feedback
    if (normalizedPower >= 0.75) {
      this.haptic('heavy');
    } else if (normalizedPower >= 0.4) {
      this.haptic('medium');
    } else {
      this.haptic('light');
    }

    // 5. Hit-stop for heavy hits (40-80ms)
    if (normalizedPower >= 0.65) {
      const stopDuration = Math.round(40 + (normalizedPower - 0.65) * 110);
      this.hitStop(Math.min(80, stopDuration));
    }

    // 6. Particle Burst
    let px = coords?.x;
    let py = coords?.y;
    if (px === undefined && target && 'x' in target && typeof (target as any).x === 'number') {
      px = (target as any).x;
      py = (target as any).y;
    }
    if (px !== undefined && py !== undefined) {
      this.burst(px, py, {
        type: normalizedPower >= 0.7 ? 'explosion' : 'hit',
        count: Math.round(8 + normalizedPower * 14),
        color: normalizedPower >= 0.7 ? '#f43f5e' : '#facc15',
      });
    }
  }

  // --- CONVENIENCE HELPERS ---
  public dash(target?: HTMLElement | null, coords?: { x: number; y: number }) {
    this.sfx('dash');
    this.haptic('light');
    this.shake(0.15);
    if (coords) {
      this.burst(coords.x, coords.y, { type: 'dash', count: 8, color: '#38bdf8' });
    }
  }

  public nitro(amount = 0.25) {
    this.sfx('nitro');
    this.shake(amount);
    this.haptic('medium');
  }

  public countdownBeep(isGo = false) {
    if (isGo) {
      this.sfx('countdown_go');
      this.haptic('heavy');
      this.shake(0.35);
    } else {
      this.sfx('countdown_beep');
      this.haptic('light');
    }
  }

  public victory() {
    this.sfx('victory');
    this.haptic('success');
    this.shake(0.4);
  }

  public defeat() {
    this.sfx('defeat');
    this.haptic('error');
    this.shake(0.3);
  }
}

export const juice = new JuiceEngine();
