import { describe, it, expect } from 'vitest';
import {
  computeJoystickVector,
  getActionButtonPixelSize,
  isPointInJoystickZone,
} from '../utils/touchInput.ts';
import { juice, getComboVisualTier } from '../utils/juice.ts';

describe('Phase 1 Mobile Foundation: Shared Touch Input & Adaptive Juice', () => {
  it('suppresses joystick drift inside the dead zone', () => {
    const res = computeJoystickVector(100, 100, 103, 102, 52, 0.15);
    expect(res.isActive).toBe(false);
    expect(res.vx).toBe(0);
    expect(res.vy).toBe(0);
    expect(res.magnitude).toBe(0);
  });

  it('rescales joystick vector smoothly outside dead zone and clamps knob to maxRadius', () => {
    const full = computeJoystickVector(100, 100, 220, 100, 50, 0.2);
    expect(full.isActive).toBe(true);
    expect(full.knobX).toBeCloseTo(50, 2);
    expect(full.vx).toBeCloseTo(1, 2);

    const mid = computeJoystickVector(100, 100, 130, 100, 50, 0.2);
    expect(mid.isActive).toBe(true);
    expect(mid.magnitude).toBeCloseTo(0.5, 2);
  });

  it('enforces minimum 56px action button touch target across all sizes', () => {
    expect(getActionButtonPixelSize('sm', false)).toBeGreaterThanOrEqual(56);
    expect(getActionButtonPixelSize('md', false)).toBeGreaterThanOrEqual(62);
    expect(getActionButtonPixelSize('lg', false)).toBeGreaterThanOrEqual(72);
    expect(getActionButtonPixelSize('md', true)).toBeGreaterThan(getActionButtonPixelSize('md', false));
  });

  it('swaps joystick zone for left-handed mode', () => {
    expect(isPointInJoystickZone(70, 360, false)).toBe(true);
    expect(isPointInJoystickZone(300, 360, false)).toBe(false);
    expect(isPointInJoystickZone(300, 360, true)).toBe(true);
    expect(isPointInJoystickZone(70, 360, true)).toBe(false);
  });

  it('lowers particle cap in Data Saver or Low Graphics mode and scales adaptively', () => {
    juice.setDataSaver(true);
    expect(juice.getEffectiveParticleCap()).toBeLessThanOrEqual(25);

    juice.setDataSaver(false);
    juice.setGraphicsQuality('low');
    expect(juice.getEffectiveParticleCap()).toBeLessThanOrEqual(25);

    juice.setGraphicsQuality('high');
    expect(juice.getEffectiveParticleCap()).toBe(150);

    // Hit-stop and trauma shake
    juice.setScreenShake(1.0);
    juice.hit(null, 0.85, { x: 100, y: 100 });
    expect(juice.isHitStopped()).toBe(true);
    expect(juice.getTrauma()).toBeGreaterThan(0);
    expect(getComboVisualTier(25).tierName).toBe('HYPER_OVERDRIVE');
  });
});
