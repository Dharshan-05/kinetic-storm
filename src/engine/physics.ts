import { getLevelConfig, MIRROR_ANGLES } from '../levels';
import type {
  InputState,
  LevelConfig,
  LevelId,
  MirrorAngle,
  SimulationState,
} from '../types/game';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

export function nextMirrorAngle(current: MirrorAngle): MirrorAngle {
  const idx = MIRROR_ANGLES.indexOf(current);
  return MIRROR_ANGLES[(idx + 1) % MIRROR_ANGLES.length];
}

export function mirrorAngleDiff(current: MirrorAngle, target: MirrorAngle): number {
  const diff = Math.abs(current - target) % 180;
  return Math.min(diff, 180 - diff);
}

export function createInitialSimulation(levelId: LevelId): SimulationState {
  const config = getLevelConfig(levelId);
  const firstStage = config.stages[0];
  const powerA = Math.round(clamp(config.initialWiper * 100, 5, 95));
  const powerB = 100 - powerA;
  const gustWave = Array.from({ length: 40 }, () => 0.12);
  const stabilityWave = Array.from({ length: 48 }, (_, i) =>
    0.5 + Math.sin(i * 0.4) * 0.08
  );

  return {
    levelId,
    stageIndex: 0,
    elapsedTime: 0,
    timeRemaining: config.timeLimit,

    wiper: config.initialWiper,
    wiperVelocity: 0,
    powerA,
    powerB,

    targetA: firstStage.targetA,
    targetB: 100 - firstStage.targetA,
    tolerance: config.tolerance,
    inBalanceZone: Math.abs(powerA - firstStage.targetA) <= config.tolerance,
    holdProgress: 0,
    stageFlash: 0,

    mirrorA: config.initialMirrorA,
    mirrorB: config.initialMirrorB,
    mirrorAVisual: config.initialMirrorA,
    mirrorBVisual: config.initialMirrorB,
    targetMirrorA: firstStage.targetMirrorA,
    targetMirrorB: firstStage.targetMirrorB,
    mirrorAAligned: config.initialMirrorA === firstStage.targetMirrorA,
    mirrorBAligned: config.initialMirrorB === firstStage.targetMirrorB,

    rpmA: 2400 + powerA * 18,
    rpmB: 2400 + powerB * 18,
    loadA: Math.round(clamp(powerA * 1.15, 10, 99)),
    loadB: Math.round(clamp(powerB * 1.15, 10, 99)),

    turbineAngle: 0,
    turbineSpeed: 1.35,
    wind: firstStage.baseWind,
    gustPhase: 'calm',
    gustIntensity: 0.18,
    gustTimer: firstStage.gustInterval,
    gustWave,

    stability: config.initialStability,
    stabilityWave,
    surgeCooldown: 0,
    surgeActive: 0,
    shakeAmount: 0,

    score: 0,
    balancedTime: 0,
    accuracySamples: 0,
    accuracySum: 0,
    gustsSurvived: 0,
    statusText: firstStage.bannerText,
    advisoryText: computeAdvisory(powerA, firstStage.targetA, config.tolerance, true, true, false),
    outcomeReason: '',
  };
}

export function computeAdvisory(
  powerA: number,
  targetA: number,
  tolerance: number,
  mirrorAAligned: boolean,
  mirrorBAligned: boolean,
  requireMirrors: boolean
): string {
  const diff = powerA - targetA;
  if (Math.abs(diff) > tolerance) {
    return diff > 0 ? 'SHIFT POWER TO MOTOR B' : 'SHIFT POWER TO MOTOR A';
  }
  if (requireMirrors && !mirrorAAligned) {
    return 'ROTATE MIRROR A [Q]';
  }
  if (requireMirrors && !mirrorBAligned) {
    return 'ROTATE MIRROR B [E]';
  }
  return 'TARGET LOCKED — HOLD STEADY';
}

export function triggerMirrorToggle(state: SimulationState, which: 'A' | 'B'): SimulationState {
  if (which === 'A') {
    const mirrorA = nextMirrorAngle(state.mirrorA);
    return {
      ...state,
      mirrorA,
      mirrorAAligned: mirrorA === state.targetMirrorA,
    };
  }
  const mirrorB = nextMirrorAngle(state.mirrorB);
  return {
    ...state,
    mirrorB,
    mirrorBAligned: mirrorB === state.targetMirrorB,
  };
}

export function triggerKineticSurge(state: SimulationState): { state: SimulationState; triggered: boolean } {
  if (state.surgeCooldown > 0) {
    return { state, triggered: false };
  }
  return {
    triggered: true,
    state: {
      ...state,
      surgeCooldown: 6.5,
      surgeActive: 1.0,
      stability: clamp(state.stability + 9, 0, 100),
      wiperVelocity: state.wiperVelocity * 0.25,
      shakeAmount: Math.max(state.shakeAmount, 0.35),
      rpmA: Math.min(5200, state.rpmA + 380),
      rpmB: Math.min(5200, state.rpmB + 380),
      score: state.score + 75,
    },
  };
}

export interface StepResult {
  state: SimulationState;
  event: 'none' | 'stage_up' | 'gust_warning' | 'gust_hit' | 'lull_hit' | 'victory' | 'defeat';
}

export function stepSimulation(
  prev: SimulationState,
  input: InputState,
  rawDt: number,
  sensitivity: number = 1.0
): StepResult {
  const dt = clamp(rawDt, 0.001, 0.05);
  const config: LevelConfig = getLevelConfig(prev.levelId);
  const stage = config.stages[prev.stageIndex];
  let event: StepResult['event'] = 'none';

  const elapsedTime = prev.elapsedTime + dt;
  const timeRemaining = config.timeLimit > 0 ? Math.max(0, prev.timeRemaining - dt) : 0;

  // --- Wind & Gust Cycle ---
  let gustPhase = prev.gustPhase;
  let gustTimer = prev.gustTimer - dt;
  let gustsSurvived = prev.gustsSurvived;

  if (stage.gustInterval > 0 && gustTimer <= 0) {
    if (gustPhase === 'calm') {
      gustPhase = 'warning';
      gustTimer = 2.4;
      event = 'gust_warning';
    } else if (gustPhase === 'warning') {
      gustPhase = 'gust';
      gustTimer = 3.2;
      event = 'gust_hit';
    } else if (gustPhase === 'gust') {
      gustsSurvived += 1;
      const shouldLull = Math.sin(elapsedTime * 3.7 + prev.stageIndex * 1.9) * 0.5 + 0.5 < stage.lullChance;
      if (shouldLull) {
        gustPhase = 'lull';
        gustTimer = 2.2;
        event = 'lull_hit';
      } else {
        gustPhase = 'calm';
        gustTimer = stage.gustInterval;
      }
    } else {
      gustPhase = 'calm';
      gustTimer = stage.gustInterval;
    }
  }

  const waveWind =
    Math.sin(elapsedTime * 0.9) * stage.windVariance * 0.65 +
    Math.sin(elapsedTime * 2.1 + 1.3) * stage.windVariance * 0.35;

  let windTarget = stage.baseWind + waveWind;
  let gustIntensityTarget = 0.14 + Math.abs(Math.sin(elapsedTime * 1.4)) * 0.08;

  if (gustPhase === 'warning') {
    windTarget += stage.gustStrength * 0.3;
    gustIntensityTarget = 0.55;
  } else if (gustPhase === 'gust') {
    windTarget += stage.gustStrength;
    gustIntensityTarget = 0.95;
  } else if (gustPhase === 'lull') {
    windTarget = Math.max(8, stage.baseWind * 0.32);
    gustIntensityTarget = 0.72;
  }

  const wind = clamp(lerp(prev.wind, windTarget, dt * 2.4), 5, 98);
  const gustIntensity = clamp(lerp(prev.gustIntensity, gustIntensityTarget, dt * 3.2), 0.08, 1);

  // --- Mirrors ---
  const mirrorAAligned = prev.mirrorA === stage.targetMirrorA;
  const mirrorBAligned = prev.mirrorB === stage.targetMirrorB;
  const mirrorAVisual = lerp(prev.mirrorAVisual, prev.mirrorA, Math.min(1, dt * 11));
  const mirrorBVisual = lerp(prev.mirrorBVisual, prev.mirrorB, Math.min(1, dt * 11));
  const mirrorPenaltyA = mirrorAngleDiff(prev.mirrorA, stage.targetMirrorA) / 90;
  const mirrorPenaltyB = mirrorAngleDiff(prev.mirrorB, stage.targetMirrorB) / 90;
  const mirrorPenaltyTotal = (mirrorPenaltyA + mirrorPenaltyB) * 0.5;

  // --- Potentiometer Wiper Physics (Momentum Crank) ---
  let wiper = prev.wiper;
  let wiperVelocity = prev.wiperVelocity;

  if (input.pointerActive && input.pointerTarget !== null) {
    const target = clamp(input.pointerTarget, 0.05, 0.95);
    const springForce = (target - wiper) * 32;
    wiperVelocity += springForce * dt;
    wiperVelocity *= Math.exp(-9.5 * dt);
  } else {
    const kbForce = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 2.15 * sensitivity;
    wiperVelocity += kbForce * dt;

    // Gust torque gently nudges the wiper when off-guard
    if (gustPhase === 'gust') {
      const dir = Math.sin(elapsedTime * 2.3 + prev.stageIndex) >= 0 ? 1 : -1;
      const mirrorMultiplier = 0.75 + mirrorPenaltyTotal * 0.9;
      wiperVelocity += dir * config.windTorqueFactor * mirrorMultiplier * (prev.surgeActive > 0 ? 0.25 : 1) * dt;
    }

    wiperVelocity *= Math.exp(-config.momentumDamping * dt);
  }

  wiper += wiperVelocity * dt;
  if (wiper < 0.05) {
    wiper = 0.05;
    wiperVelocity = Math.max(0, -wiperVelocity * 0.25);
  } else if (wiper > 0.95) {
    wiper = 0.95;
    wiperVelocity = Math.min(0, -wiperVelocity * 0.25);
  }

  const powerA = Math.round(clamp(wiper * 100, 5, 95));
  const powerB = 100 - powerA;

  // --- Motor RPM & Load ---
  const windFactor = gustPhase === 'lull' ? 0.58 : 0.8 + (wind / 100) * 0.5;
  const effA = 1 - mirrorPenaltyA * 0.22;
  const effB = 1 - mirrorPenaltyB * 0.22;
  const surgeBoost = prev.surgeActive > 0 ? 420 : 0;

  const targetRpmA = clamp((1350 + powerA * 32) * windFactor * effA + surgeBoost, 400, 5200);
  const targetRpmB = clamp((1350 + powerB * 32) * windFactor * effB + surgeBoost, 400, 5200);
  const rpmA = Math.round(lerp(prev.rpmA, targetRpmA, dt * 3.8));
  const rpmB = Math.round(lerp(prev.rpmB, targetRpmB, dt * 3.8));

  const targetLoadA = clamp(powerA * 0.98 + (wind * 0.24) + mirrorPenaltyA * 14 - (prev.surgeActive > 0 ? 8 : 0), 8, 99);
  const targetLoadB = clamp(powerB * 0.98 + (wind * 0.24) + mirrorPenaltyB * 14 - (prev.surgeActive > 0 ? 8 : 0), 8, 99);
  const loadA = Math.round(lerp(prev.loadA, targetLoadA, dt * 4.5));
  const loadB = Math.round(lerp(prev.loadB, targetLoadB, dt * 4.5));

  // --- Balance, Stability & Objective Hold ---
  const error = Math.abs(powerA - stage.targetA);
  const powerOk = error <= config.tolerance;
  const mirrorsOk = !stage.requireMirrors || (mirrorAAligned && mirrorBAligned);
  const inBalanceZone = powerOk && mirrorsOk;

  let stability = prev.stability;
  let holdProgress = prev.holdProgress;
  let score = prev.score;
  let balancedTime = prev.balancedTime;
  let stageIndex = prev.stageIndex;
  let stageFlash = Math.max(0, prev.stageFlash - dt * 1.8);
  let targetA = stage.targetA;
  let targetMirrorA = stage.targetMirrorA;
  let targetMirrorB = stage.targetMirrorB;
  let statusText = stage.bannerText;

  if (inBalanceZone) {
    const recovery = config.stabilityRecoveryRate * (mirrorAAligned && mirrorBAligned ? 1.15 : 0.85);
    stability = clamp(stability + recovery * dt, 0, 100);
    holdProgress = clamp(holdProgress + dt / stage.holdDuration, 0, 1);
    balancedTime += dt;
    score += dt * (120 + (mirrorAAligned && mirrorBAligned ? 35 : 0));
  } else {
    const errorSeverity = clamp((error - config.tolerance) / 28, 0.22, 1.8);
    const gustMult = gustPhase === 'gust' ? 1.38 : gustPhase === 'lull' ? 1.28 : 0.85;
    const mirrorDrain = stage.requireMirrors && !mirrorsOk ? 3.2 : mirrorPenaltyTotal * 2.0;
    const surgeShield = prev.surgeActive > 0 ? 0.35 : 1.0;
    const drain = (config.stabilityDrainRate * errorSeverity * gustMult + mirrorDrain) * surgeShield;
    stability = clamp(stability - drain * dt, 0, 100);

    // Slight hold decay when drifting out of zone
    holdProgress = clamp(holdProgress - dt * 0.08, 0, 1);
  }

  // Rolling waveform updates (ECG & Gust Monitor)
  const sampleAcc = clamp(1 - error / 50, 0, 1);
  const accuracySamples = prev.accuracySamples + 1;
  const accuracySum = prev.accuracySum + sampleAcc * 100;

  // Turbine rotation speed coupled to average RPM
  const turbineSpeed = clamp(((rpmA + rpmB) * 0.5) / 1400, 0.45, 4.2);
  const turbineAngle = (prev.turbineAngle + turbineSpeed * dt) % (Math.PI * 2);

  // Cooldowns & camera shake
  const surgeCooldown = Math.max(0, prev.surgeCooldown - dt);
  const surgeActive = Math.max(0, prev.surgeActive - dt * 0.75);
  const targetShake = gustPhase === 'gust' ? 0.28 : gustPhase === 'lull' ? 0.16 : 0;
  const shakeAmount = Math.max(targetShake, prev.shakeAmount - dt * 1.4);

  // Update waveforms at ~20Hz effectively every few frames
  const pushWave = Math.floor(elapsedTime * 22) !== Math.floor(prev.elapsedTime * 22);
  let gustWave = prev.gustWave;
  let stabilityWave = prev.stabilityWave;
  if (pushWave) {
    const gNoise = Math.sin(elapsedTime * 11) * 0.08 + Math.cos(elapsedTime * 19) * 0.05;
    const gSample = clamp(gustIntensity + gNoise, 0.04, 1);
    gustWave = [...prev.gustWave.slice(1), gSample];

    const phase = elapsedTime * (inBalanceZone ? 8 : 13);
    const heartbeat = Math.pow(Math.max(0, Math.sin(phase)), 8) * (inBalanceZone ? 0.42 : 0.65);
    const jitter = (Math.sin(elapsedTime * 29) * 0.08) * (1 - stability / 100);
    const sSample = clamp(0.45 + heartbeat - 0.18 + jitter, 0.05, 0.98);
    stabilityWave = [...prev.stabilityWave.slice(1), sSample];
  }

  // Stage advancement
  if (holdProgress >= 1) {
    if (stageIndex + 1 < config.stages.length) {
      stageIndex += 1;
      const next = config.stages[stageIndex];
      targetA = next.targetA;
      targetMirrorA = next.targetMirrorA;
      targetMirrorB = next.targetMirrorB;
      statusText = next.bannerText;
      holdProgress = 0;
      stageFlash = 1.0;
      stability = clamp(stability + 14, 0, 100);
      score += 500;
      event = 'stage_up';
    } else {
      score += Math.round(stability * 12 + timeRemaining * 15);
      event = 'victory';
    }
  }

  // Defeat conditions
  let outcomeReason = '';
  if (event !== 'victory') {
    if (stability <= 0) {
      event = 'defeat';
      outcomeReason = 'STABILITY DEPLETED — TURBINE STALLED';
    } else if (config.timeLimit > 0 && timeRemaining <= 0) {
      event = 'defeat';
      outcomeReason = 'EMERGENCY TIMER EXPIRED — STORM OVERWHELMED SYSTEM';
    }
  } else {
    outcomeReason = 'ALL TARGET SPLITS STABILIZED';
  }

  // Override status banner during active gust warning / lull
  if (gustPhase === 'warning' && event === 'none') {
    statusText = '⚠ GUST WARNING — BRACE POTENTIOMETER';
  } else if (gustPhase === 'gust' && event === 'none') {
    statusText = '⚠ HIGH GUST ACTIVE — HOLD TARGET SPLIT';
  } else if (gustPhase === 'lull' && event === 'none') {
    statusText = '⚠ STALLING GUST LULL — PRESS [SPACE] SURGE IF LOW';
  }

  const advisoryText = computeAdvisory(
    powerA,
    targetA,
    config.tolerance,
    prev.mirrorA === targetMirrorA,
    prev.mirrorB === targetMirrorB,
    config.stages[stageIndex].requireMirrors
  );

  return {
    event,
    state: {
      ...prev,
      stageIndex,
      elapsedTime,
      timeRemaining,
      wiper,
      wiperVelocity,
      powerA,
      powerB,
      targetA,
      targetB: 100 - targetA,
      tolerance: config.tolerance,
      inBalanceZone,
      holdProgress,
      stageFlash,
      mirrorAVisual,
      mirrorBVisual,
      targetMirrorA,
      targetMirrorB,
      mirrorAAligned: prev.mirrorA === targetMirrorA,
      mirrorBAligned: prev.mirrorB === targetMirrorB,
      rpmA,
      rpmB,
      loadA,
      loadB,
      turbineAngle,
      turbineSpeed,
      wind,
      gustPhase,
      gustIntensity,
      gustTimer,
      gustWave,
      stability,
      stabilityWave,
      surgeCooldown,
      surgeActive,
      shakeAmount,
      score: Math.round(score),
      balancedTime,
      accuracySamples,
      accuracySum,
      gustsSurvived,
      statusText,
      advisoryText,
      outcomeReason,
    },
  };
}
