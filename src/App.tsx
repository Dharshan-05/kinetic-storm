import { useEffect, useRef, type MouseEvent } from 'react';
import { audioEngine } from './audio/audioEngine';
import { GameHUD } from './components/GameHUD';
import { HowToPlayModal } from './components/HowToPlayModal';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { StormProtocolModal } from './components/StormProtocolModal';
import { stepSimulation } from './engine/physics';
import { KineticCanvasRenderer } from './engine/renderer';
import { useGameStore } from './store/useGameStore';
import type { InputState } from './types/game';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<KineticCanvasRenderer | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    pointerActive: false,
    pointerTarget: null,
  });

  const screen = useGameStore((s) => s.screen);
  const modal = useGameStore((s) => s.modal);
  const sim = useGameStore((s) => s.sim);

  // Global keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const state = useGameStore.getState();

      if (code === 'Escape') {
        state.togglePause();
        return;
      }
      if (code === 'KeyM') {
        state.toggleMute();
        return;
      }
      if (code === 'KeyR' && (state.screen === 'playing' || state.screen === 'paused' || state.screen === 'victory' || state.screen === 'defeat')) {
        state.restartLevel();
        return;
      }

      if (state.screen === 'menu' && state.modal === 'none' && code === 'Space') {
        state.startLevel(1);
        return;
      }

      if (state.screen === 'playing') {
        audioEngine.unlock();
        if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = true;
        if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = true;
        if (code === 'KeyQ' && !e.repeat) state.toggleMirror('A');
        if (code === 'KeyE' && !e.repeat) state.toggleMirror('B');
        if (code === 'Space' && !e.repeat) state.fireSurge();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main Canvas + Physics Loop
  useEffect(() => {
    const renderer = new KineticCanvasRenderer();
    rendererRef.current = renderer;

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const store = useGameStore.getState();
      let currentSim = store.sim;

      if (store.screen === 'playing') {
        const result = stepSimulation(
          currentSim,
          inputRef.current,
          dt,
          store.settings.sensitivity
        );
        currentSim = result.state;

        if (result.event === 'gust_warning') audioEngine.playWarning();
        else if (result.event === 'stage_up') audioEngine.playStageUp();

        audioEngine.updateTelemetry(true, currentSim.wind, currentSim.rpmA, currentSim.rpmB);

        if (result.event === 'victory' || result.event === 'defeat') {
          store.finishLevel(result.event, currentSim);
        } else {
          store.updateSim(currentSim);
        }
      } else {
        audioEngine.updateTelemetry(false, 20, 0, 0);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        renderer.render(
          ctx,
          window.innerWidth,
          window.innerHeight,
          currentSim,
          store.screen === 'menu',
          dt,
          store.settings
        );
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const store = useGameStore.getState();
    if (store.screen !== 'playing' || !rendererRef.current) return;
    const hit = rendererRef.current.hitTestMirror(e.clientX, e.clientY);
    if (hit) {
      store.toggleMirror(hit);
    }
  };

  return (
    <div className="app-root">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onClick={handleCanvasClick}
        aria-label="Kinetic Storm mechanical simulation canvas"
      />

      {screen === 'menu' && <MainMenu />}
      {screen !== 'menu' && <GameHUD sim={sim} inputRef={inputRef} />}

      {screen === 'paused' && modal === 'none' && <PauseModal />}
      {(screen === 'victory' || screen === 'defeat') && (
        <ResultModal outcome={screen} />
      )}

      {modal === 'protocol' && <StormProtocolModal />}
      {modal === 'howto' && <HowToPlayModal />}
      {modal === 'settings' && <SettingsModal />}
    </div>
  );
}
