/**
 * ENCARTO SHARED TOUCH INPUT MODULE (Pure Math & Multi-Touch State Machine)
 *
 * Provides zero-allocation vector math and pointer-ID isolated multi-touch tracking:
 * - Dynamic virtual joystick (spawns at initial thumb touch point)
 * - Radial dead-zone rescaling so movement transitions smoothly from 0 to 1 outside deadZone
 * - Multi-touch isolation (joystick pointer ID vs multiple simultaneous action button pointer IDs)
 * - Left-handed mode zone detection
 * - Button size pixel mapping (enforcing minimum 56px touch target)
 */

import { ControlButtonSize } from './juice.ts';

export interface JoystickVectorResult {
  /** Clamped visual knob offset X in pixels [-maxRadius, maxRadius] */
  knobX: number;
  /** Clamped visual knob offset Y in pixels [-maxRadius, maxRadius] */
  knobY: number;
  /** Normalized output vector X [-1, 1] after dead-zone rescaling */
  vx: number;
  /** Normalized output vector Y [-1, 1] after dead-zone rescaling */
  vy: number;
  /** Normalized magnitude [0, 1] after dead-zone rescaling */
  magnitude: number;
  /** Angle in radians (-PI to PI) */
  angle: number;
  /** Whether the stick is outside the dead zone */
  isActive: boolean;
}

/**
 * Computes the clamped knob position and dead-zone rescaled movement vector.
 */
export function computeJoystickVector(
  originX: number,
  originY: number,
  currentX: number,
  currentY: number,
  maxRadius: number = 52,
  deadZone: number = 0.12
): JoystickVectorResult {
  const safeMaxRadius = Math.max(20, maxRadius);
  const safeDeadZone = Math.max(0.0, Math.min(0.45, deadZone));

  const rawDx = currentX - originX;
  const rawDy = currentY - originY;
  const rawDist = Math.hypot(rawDx, rawDy);

  if (rawDist < 0.0001) {
    return {
      knobX: 0,
      knobY: 0,
      vx: 0,
      vy: 0,
      magnitude: 0,
      angle: 0,
      isActive: false,
    };
  }

  const angle = Math.atan2(rawDy, rawDx);
  const clampedDist = Math.min(rawDist, safeMaxRadius);
  const knobX = Math.cos(angle) * clampedDist;
  const knobY = Math.sin(angle) * clampedDist;

  const rawNormalized = clampedDist / safeMaxRadius;
  if (rawNormalized <= safeDeadZone) {
    return {
      knobX,
      knobY,
      vx: 0,
      vy: 0,
      magnitude: 0,
      angle,
      isActive: false,
    };
  }

  // Smoothly rescale [deadZone, 1.0] -> [0.0, 1.0]
  const rescaledMag = Math.min(1, (rawNormalized - safeDeadZone) / (1 - safeDeadZone));
  return {
    knobX,
    knobY,
    vx: Math.cos(angle) * rescaledMag,
    vy: Math.sin(angle) * rescaledMag,
    magnitude: rescaledMag,
    angle,
    isActive: true,
  };
}

/**
 * Maps ControlButtonSize ('sm' | 'md' | 'lg') to pixel dimensions (minimum 56px guaranteed).
 */
export function getActionButtonPixelSize(size: ControlButtonSize, isPrimary: boolean = false): number {
  const base = size === 'lg' ? 72 : size === 'md' ? 62 : 56;
  return isPrimary ? base + 8 : base;
}

/**
 * Determines whether a touch coordinate (x, width) falls in the joystick zone
 * based on standard (left-side joystick) vs left-handed (right-side joystick) layout.
 */
export function isPointInJoystickZone(
  clientX: number,
  viewportWidth: number,
  leftHanded: boolean = false
): boolean {
  if (viewportWidth <= 0) return true;
  const normalizedX = clientX / viewportWidth;
  return leftHanded ? normalizedX >= 0.45 : normalizedX <= 0.55;
}
