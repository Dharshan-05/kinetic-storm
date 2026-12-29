import { describe, expect, it } from 'vitest';
import {
  createInitialSimulation,
  nextMirrorAngle,
  stepSimulation,
  triggerKineticSurge,
  triggerMirrorToggle,
} from './physics';
import type { InputState } from '../types/game';

const idleInput: InputState = {
  left: false,
  right: false,
  pointerActive: false,
  pointerTarget: null,
};

describe('KINETIC STORM physics engine', () => {
  it('initializes Level 1 and Level 2 with valid balanced telemetry', () => {
    const l1 = createInitialSimulation(1);
    const l2 = createInitialSimulation(2);

    expect(l1.powerA + l1.powerB).toBe(100);
    expect(l1.targetA).toBe(45);
    expect(l1.stability).toBeGreaterThan(70);

    expect(l2.powerA + l2.powerB).toBe(100);
    expect(l2.targetA).toBe(35);
    expect(l2.tolerance).toBeLessThan(l1.tolerance);
  });

  it('cycles mirrors strictly in 45° increments', () => {
    expect(nextMirrorAngle(0)).toBe(45);
    expect(nextMirrorAngle(45)).toBe(90);
    expect(nextMirrorAngle(90)).toBe(135);
    expect(nextMirrorAngle(135)).toBe(0);

    let sim = createInitialSimulation(1);
    expect(sim.mirrorA).toBe(45);
    sim = triggerMirrorToggle(sim, 'A');
    expect(sim.mirrorA).toBe(90);
    sim = triggerMirrorToggle(sim, 'B');
    expect(sim.mirrorB).toBe(45);
  });

  it('moves wiper right with momentum when D/ArrowRight is held', () => {
    let sim = createInitialSimulation(1);
    const startWiper = sim.wiper;
    const rightInput: InputState = { ...idleInput, right: true };

    for (let i = 0; i < 12; i++) {
      sim = stepSimulation(sim, rightInput, 0.03, 1.0).state;
    }

    expect(sim.wiper).toBeGreaterThan(startWiper);
    expect(sim.powerA + sim.powerB).toBe(100);
    expect(sim.wiperVelocity).toBeGreaterThan(0);
  });

  it('clamps potentiometer between 5% and 95%', () => {
    let sim = createInitialSimulation(1);
    const dragLow: InputState = { ...idleInput, pointerActive: true, pointerTarget: -0.5 };
    for (let i = 0; i < 60; i++) {
      sim = stepSimulation(sim, dragLow, 0.04, 1.0).state;
    }
    expect(sim.powerA).toBeGreaterThanOrEqual(5);

    const dragHigh: InputState = { ...idleInput, pointerActive: true, pointerTarget: 1.5 };
    for (let i = 0; i < 60; i++) {
      sim = stepSimulation(sim, dragHigh, 0.04, 1.0).state;
    }
    expect(sim.powerA).toBeLessThanOrEqual(95);
  });

  it('triggers Kinetic Surge on cooldown and restores stability', () => {
    let sim = createInitialSimulation(2);
    sim = { ...sim, stability: 50, surgeCooldown: 0 };
    const first = triggerKineticSurge(sim);
    expect(first.triggered).toBe(true);
    expect(first.state.stability).toBeGreaterThan(50);
    expect(first.state.surgeCooldown).toBeGreaterThan(0);

    const second = triggerKineticSurge(first.state);
    expect(second.triggered).toBe(false);
  });

  it('advances holdProgress and reaches stage_up when kept on target', () => {
    let sim = createInitialSimulation(1);
    const lockInput: InputState = {
      ...idleInput,
      pointerActive: true,
      pointerTarget: sim.targetA / 100,
    };

    let sawStageUp = false;
    for (let i = 0; i < 240; i++) {
      const res = stepSimulation(sim, lockInput, 0.03, 1.0);
      sim = res.state;
      if (res.event === 'stage_up') {
        sawStageUp = true;
        break;
      }
    }

    expect(sawStageUp).toBe(true);
    expect(sim.stageIndex).toBe(1);
    expect(sim.score).toBeGreaterThan(0);
  });

  it('triggers defeat when stability drains to 0%', () => {
    let sim = createInitialSimulation(2);
    sim = { ...sim, stability: 6 };
    const farOff: InputState = {
      ...idleInput,
      pointerActive: true,
      pointerTarget: 0.95,
    };

    let outcome = 'none';
    for (let i = 0; i < 200; i++) {
      const res = stepSimulation(sim, farOff, 0.04, 1.0);
      sim = res.state;
      if (res.event === 'defeat') {
        outcome = 'defeat';
        break;
      }
    }

    expect(outcome).toBe('defeat');
    expect(sim.stability).toBe(0);
  });
});
