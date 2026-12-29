export type ScreenId =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'defeat';

export type ModalId =
  | 'none'
  | 'protocol'
  | 'howto'
  | 'settings';

export type LevelId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20;

export type GustPhase = 'calm' | 'warning' | 'gust' | 'lull';

export type MirrorAngle = 0 | 45 | 90 | 135;

export interface StageConfig {
  id: number;
  label: string;
  targetA: number; // percentage 0..100
  targetMirrorA: MirrorAngle;
  targetMirrorB: MirrorAngle;
  holdDuration: number; // seconds to complete stage
  baseWind: number; // 0..100
  windVariance: number; // 0..40
  gustInterval: number; // seconds between gusts (0 = disabled)
  gustStrength: number; // extra wind % during gust
  lullChance: number; // 0..1 probability a gust cycle ends in a stalling lull
  requireMirrors: boolean;
  bannerText: string;
}

export interface LevelConfig {
  id: LevelId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  tolerance: number; // +/- % around targetA considered balanced
  timeLimit: number; // seconds (0 = relaxed / generous)
  initialStability: number; // 0..100
  initialWiper: number; // 0..1
  initialMirrorA: MirrorAngle;
  initialMirrorB: MirrorAngle;
  stabilityDrainRate: number; // base drain per sec when off-target
  stabilityRecoveryRate: number; // base recovery per sec when balanced
  windTorqueFactor: number; // how hard gusts nudge the wiper
  momentumDamping: number; // friction on wiper velocity
  stages: StageConfig[];
}

export interface GameSettings {
  muted: boolean;
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  sensitivity: number; // 0.5..1.8
  reducedMotion: boolean;
  showParticles: boolean;
  screenShake: boolean;
}

export interface SimulationState {
  levelId: LevelId;
  stageIndex: number;
  elapsedTime: number;
  timeRemaining: number; // 0 if level has no hard limit

  // Potentiometer wiper (0..1 maps to powerA 5..95)
  wiper: number;
  wiperVelocity: number;
  powerA: number; // 0..100
  powerB: number; // 0..100

  // Target
  targetA: number;
  targetB: number;
  tolerance: number;
  inBalanceZone: boolean;
  holdProgress: number; // 0..1 within current stage
  stageFlash: number; // 0..1 transient flash when advancing stage

  // Mirrors (discrete 45° targets, smooth visual angles)
  mirrorA: MirrorAngle;
  mirrorB: MirrorAngle;
  mirrorAVisual: number;
  mirrorBVisual: number;
  targetMirrorA: MirrorAngle;
  targetMirrorB: MirrorAngle;
  mirrorAAligned: boolean;
  mirrorBAligned: boolean;

  // Motors
  rpmA: number; // 0..5200
  rpmB: number; // 0..5200
  loadA: number; // 0..100
  loadB: number; // 0..100

  // Turbine & Wind
  turbineAngle: number;
  turbineSpeed: number; // rad/s
  wind: number; // 0..100
  gustPhase: GustPhase;
  gustIntensity: number; // 0..1
  gustTimer: number; // countdown inside current gust phase
  gustWave: number[]; // rolling samples for gust monitor

  // Stability & Surge
  stability: number; // 0..100
  stabilityWave: number[]; // rolling samples for ECG monitor
  surgeCooldown: number; // seconds left before SPACE surge is ready
  surgeActive: number; // 0..1 transient glow timer
  shakeAmount: number; // 0..1 transient camera shake

  // Scoring & Telemetry
  score: number;
  balancedTime: number;
  accuracySamples: number;
  accuracySum: number;
  gustsSurvived: number;
  statusText: string;
  advisoryText: string;
  outcomeReason: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  pointerActive: boolean;
  pointerTarget: number | null; // 0..1 when dragging
}

export interface LevelProgress {
  bestScore: number;
  bestAccuracy: number;
  bestTime: number | null;
  completed: boolean;
}
