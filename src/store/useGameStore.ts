import { create } from 'zustand';
import { audioEngine } from '../audio/audioEngine';
import { LEVEL_IDS } from '../levels';
import {
  createInitialSimulation,
  triggerKineticSurge,
  triggerMirrorToggle,
} from '../engine/physics';
import type {
  GameSettings,
  LevelId,
  LevelProgress,
  ModalId,
  ScreenId,
  SimulationState,
} from '../types/game';

const STORAGE_KEY_SETTINGS = 'kinetic-storm-settings-v1';
const STORAGE_KEY_PROGRESS = 'kinetic-storm-progress-v1';

const defaultSettings: GameSettings = {
  muted: false,
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  sensitivity: 1.0,
  reducedMotion: false,
  showParticles: true,
  screenShake: true,
};

const emptyProgressEntry = (): LevelProgress => ({
  bestScore: 0,
  bestAccuracy: 0,
  bestTime: null,
  completed: false,
});

function createDefaultProgress(): Record<LevelId, LevelProgress> {
  const map = {} as Record<LevelId, LevelProgress>;
  for (let i = 1; i <= 20; i++) {
    map[i as LevelId] = emptyProgressEntry();
  }
  return map;
}

const defaultProgress: Record<LevelId, LevelProgress> = createDefaultProgress();

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

function loadProgress(): Record<LevelId, LevelProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
    if (!raw) return defaultProgress;
    const parsed = JSON.parse(raw) as Partial<Record<LevelId, LevelProgress>>;
    const merged = createDefaultProgress();
    for (const id of LEVEL_IDS) {
      if (parsed[id]) {
        merged[id] = { ...emptyProgressEntry(), ...parsed[id] };
      }
    }
    return merged;
  } catch {
    return defaultProgress;
  }
}

function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function saveProgress(progress: Record<LevelId, LevelProgress>): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

interface GameStore {
  screen: ScreenId;
  modal: ModalId;
  activeLevel: LevelId;
  sim: SimulationState;
  settings: GameSettings;
  progress: Record<LevelId, LevelProgress>;

  setModal: (modal: ModalId) => void;
  startLevel: (levelId: LevelId) => void;
  returnToMenu: () => void;
  togglePause: () => void;
  restartLevel: () => void;
  updateSim: (sim: SimulationState) => void;
  finishLevel: (outcome: 'victory' | 'defeat', finalSim: SimulationState) => void;
  toggleMirror: (which: 'A' | 'B') => void;
  fireSurge: () => void;
  toggleMute: () => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
}

export const useGameStore = create<GameStore>((set, get) => {
  const initialSettings = loadSettings();
  const initialProgress = loadProgress();
  audioEngine.applySettings(initialSettings);

  return {
    screen: 'menu',
    modal: 'none',
    activeLevel: 1,
    sim: createInitialSimulation(1),
    settings: initialSettings,
    progress: initialProgress,

    setModal: (modal) => {
      audioEngine.unlock();
      audioEngine.playClick();
      set({ modal });
    },

    startLevel: (levelId) => {
      audioEngine.unlock();
      audioEngine.playClick();
      set({
        activeLevel: levelId,
        sim: createInitialSimulation(levelId),
        screen: 'playing',
        modal: 'none',
      });
    },

    returnToMenu: () => {
      audioEngine.playClick();
      audioEngine.updateTelemetry(false, 20, 0, 0);
      set({
        screen: 'menu',
        modal: 'none',
      });
    },

    togglePause: () => {
      const { screen, modal } = get();
      if (modal !== 'none') {
        audioEngine.playClick();
        set({ modal: 'none' });
        return;
      }
      if (screen === 'playing') {
        audioEngine.playClick();
        audioEngine.updateTelemetry(false, 15, 0, 0);
        set({ screen: 'paused' });
      } else if (screen === 'paused') {
        audioEngine.playClick();
        set({ screen: 'playing' });
      }
    },

    restartLevel: () => {
      const { activeLevel } = get();
      audioEngine.unlock();
      audioEngine.playClick();
      set({
        sim: createInitialSimulation(activeLevel),
        screen: 'playing',
        modal: 'none',
      });
    },

    updateSim: (sim) => set({ sim }),

    finishLevel: (outcome, finalSim) => {
      const { activeLevel, progress } = get();
      const accuracy =
        finalSim.accuracySamples > 0
          ? Math.round(finalSim.accuracySum / finalSim.accuracySamples)
          : 0;

      if (outcome === 'victory') {
        audioEngine.playVictory();
        const prev = progress[activeLevel];
        const nextLevelProgress: LevelProgress = {
          completed: true,
          bestScore: Math.max(prev.bestScore, finalSim.score),
          bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
          bestTime:
            prev.bestTime === null
              ? finalSim.elapsedTime
              : Math.min(prev.bestTime, finalSim.elapsedTime),
        };
        const updated = { ...progress, [activeLevel]: nextLevelProgress };
        saveProgress(updated);
        set({ sim: finalSim, screen: 'victory', progress: updated });
      } else {
        audioEngine.playDefeat();
        set({ sim: finalSim, screen: 'defeat' });
      }
      audioEngine.updateTelemetry(false, 22, 0, 0);
    },

    toggleMirror: (which) => {
      const { screen, sim } = get();
      if (screen !== 'playing') return;
      audioEngine.unlock();
      audioEngine.playMirrorToggle(which);
      set({ sim: triggerMirrorToggle(sim, which) });
    },

    fireSurge: () => {
      const { screen, sim } = get();
      if (screen !== 'playing') return;
      audioEngine.unlock();
      const result = triggerKineticSurge(sim);
      if (result.triggered) {
        audioEngine.playSurge();
        set({ sim: result.state });
      }
    },

    toggleMute: () => {
      const next = { ...get().settings, muted: !get().settings.muted };
      saveSettings(next);
      audioEngine.unlock();
      audioEngine.applySettings(next);
      set({ settings: next });
    },

    updateSettings: (partial) => {
      const next = { ...get().settings, ...partial };
      saveSettings(next);
      audioEngine.unlock();
      audioEngine.applySettings(next);
      set({ settings: next });
    },
  };
});
