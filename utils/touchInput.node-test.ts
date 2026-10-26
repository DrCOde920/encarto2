import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeJoystickVector,
  getActionButtonPixelSize,
  isPointInJoystickZone,
} from './touchInput.ts';
import { juice, detectNetworkDataSaver, getComboVisualTier } from './juice.ts';

test('computeJoystickVector returns zero vector inside dead zone', () => {
  const res = computeJoystickVector(100, 100, 104, 103, 52, 0.15);
  assert.equal(res.isActive, false);
  assert.equal(res.vx, 0);
  assert.equal(res.vy, 0);
  assert.equal(res.magnitude, 0);
});

test('computeJoystickVector rescales smoothly outside dead zone and clamps to maxRadius', () => {
  // Full right pull beyond maxRadius (100px pull on 50px radius)
  const fullRight = computeJoystickVector(100, 100, 200, 100, 50, 0.2);
  assert.equal(fullRight.isActive, true);
  assert.equal(Math.round(fullRight.knobX), 50);
  assert.equal(Math.round(fullRight.knobY), 0);
  assert.equal(fullRight.vx, 1);
  assert.equal(fullRight.magnitude, 1);

  // Halfway between deadZone (0.2 -> 10px) and maxRadius (50px) => 30px offset => 0.5 magnitude
  const halfRight = computeJoystickVector(100, 100, 130, 100, 50, 0.2);
  assert.equal(halfRight.isActive, true);
  assert.ok(Math.abs(halfRight.magnitude - 0.5) < 0.001);
  assert.ok(Math.abs(halfRight.vx - 0.5) < 0.001);
});

test('getActionButtonPixelSize enforces minimum 56px size across all layouts', () => {
  assert.ok(getActionButtonPixelSize('sm', false) >= 56);
  assert.ok(getActionButtonPixelSize('md', false) >= 56);
  assert.ok(getActionButtonPixelSize('lg', false) >= 56);
  assert.ok(getActionButtonPixelSize('sm', true) > getActionButtonPixelSize('sm', false));
});

test('isPointInJoystickZone swaps side in left-handed mode', () => {
  assert.equal(isPointInJoystickZone(80, 360, false), true);
  assert.equal(isPointInJoystickZone(300, 360, false), false);
  assert.equal(isPointInJoystickZone(300, 360, true), true);
  assert.equal(isPointInJoystickZone(80, 360, true), false);
});

test('juice adaptive quality and Data Saver lower particle cap', () => {
  juice.setDataSaver(true);
  assert.equal(juice.getEffectiveParticleCap(), 25);
  juice.setDataSaver(false);
  juice.setGraphicsQuality('high');
  assert.equal(juice.getEffectiveParticleCap(), 150);
  assert.equal(getComboVisualTier(12).tierName, 'RAMPAGE');
  assert.equal(typeof detectNetworkDataSaver().shouldSaveData, 'boolean');
});
