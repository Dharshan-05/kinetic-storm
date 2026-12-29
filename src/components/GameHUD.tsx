import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  AlertTriangle,
  ChevronsLeft,
  Fan,
  Pause,
  Radiation,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { getLevelConfig } from '../levels';
import { useGameStore } from '../store/useGameStore';
import type { InputState, SimulationState } from '../types/game';
import { Potentiometer } from './Potentiometer';

interface MiniWaveProps {
  samples: number[];
  color: string;
  glow: string;
}

function MiniWaveCanvas({ samples, color, glow }: MiniWaveProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(130, 175, 220, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    ctx.beginPath();
    samples.forEach((v, idx) => {
      const x = (idx / Math.max(1, samples.length - 1)) * w;
      const y = h - 3 - v * (h - 6);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }, [samples, color, glow]);

  return <canvas ref={ref} width={180} height={32} className="mini-wave-canvas" />;
}

interface GameHUDProps {
  sim: SimulationState;
  inputRef: MutableRefObject<InputState>;
}

export function GameHUD({ sim, inputRef }: GameHUDProps) {
  const returnToMenu = useGameStore((s) => s.returnToMenu);
  const togglePause = useGameStore((s) => s.togglePause);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleMirror = useGameStore((s) => s.toggleMirror);
  const fireSurge = useGameStore((s) => s.fireSurge);
  const muted = useGameStore((s) => s.settings.muted);

  const level = getLevelConfig(sim.levelId);
  const stage = level.stages[sim.stageIndex];
  const windSegsOn = Math.round((sim.wind / 100) * 8);
  const gustBarsOn = Math.round(sim.gustIntensity * 6);
  const stabRounded = Math.round(sim.stability);
  const stabColor =
    stabRounded >= 60 ? '#2ee68a' : stabRounded >= 35 ? '#ff9a2e' : '#ff4b5c';

  return (
    <>
      {/* Mirror floating interactive badges positioned under each triangular mirror */}
      <div className="mirror-badges-layer">
        <button
          type="button"
          className={`mirror-badge ${sim.mirrorAAligned ? 'mirror-badge-aligned' : ''}`}
          style={{
            left: 'calc(50% - min(18vw, 225px))',
            top: 'calc(44% + min(5vh, 36px))',
            color: sim.mirrorAAligned ? 'var(--ok-green)' : 'var(--cyan)',
          }}
          onClick={() => toggleMirror('A')}
          title={`Target: ${stage.targetMirrorA}°`}
        >
          MIRROR A: {sim.mirrorA}° [Q]{sim.mirrorAAligned ? ' ✓' : ` → ${stage.targetMirrorA}°`}
        </button>

        <button
          type="button"
          className={`mirror-badge ${sim.mirrorBAligned ? 'mirror-badge-aligned' : ''}`}
          style={{
            left: 'calc(50% + min(18vw, 225px))',
            top: 'calc(44% + min(5vh, 36px))',
            color: sim.mirrorBAligned ? 'var(--ok-green)' : 'var(--amber)',
          }}
          onClick={() => toggleMirror('B')}
          title={`Target: ${stage.targetMirrorB}°`}
        >
          MIRROR B: {sim.mirrorB}° [E]{sim.mirrorBAligned ? ' ✓' : ` → ${stage.targetMirrorB}°`}
        </button>
      </div>

      <div className="hud-layer">
        {/* TOP ROW */}
        <header className="hud-top-row">
          {/* Top-Left Brand + Back */}
          <div className="sci-panel hud-brand-bar">
            <button
              type="button"
              className="hud-back-btn"
              onClick={returnToMenu}
              aria-label="Return to main menu"
              title="Main Menu"
            >
              <ChevronsLeft size={18} />
            </button>
            <div>
              <div className="brand-title">
                <span className="brand-kinetic">KINETIC</span>{' '}
                <span className="brand-storm">STORM</span>
              </div>
              <div className="hud-brand-tag">Balance the machine. Survive the storm.</div>
            </div>
          </div>

          {/* Top-Center Level & Target Split */}
          <div className="hud-center-stack">
            <div className="sci-panel hud-level-pill">
              <div className="hud-level-code">
                {level.code}
                {level.timeLimit > 0 && (
                  <span style={{ color: sim.timeRemaining < 18 ? 'var(--storm-red)' : '#9ab4d4', marginLeft: 10, fontSize: 12 }}>
                    {Math.ceil(sim.timeRemaining)}s
                  </span>
                )}
              </div>
              <div className="hud-level-sub">
                {level.name} • {stage.label}
              </div>
            </div>

            <div className={`sci-panel ${sim.inBalanceZone ? 'sci-panel-green' : 'sci-panel-cyan'} hud-target-panel`}>
              <div className="hud-target-label">TARGET SPLIT:</div>
              <div className="hud-target-values">
                <span className="val-a">A {sim.targetA}%</span>
                <span className="sep">/</span>
                <span className="val-b">B {sim.targetB}%</span>
              </div>
              <div
                className="hud-target-status"
                style={{
                  color:
                    sim.gustPhase === 'gust' || sim.gustPhase === 'warning' || sim.gustPhase === 'lull'
                      ? '#ff9aa4'
                      : sim.inBalanceZone
                      ? 'var(--ok-green)'
                      : '#d6e6fa',
                }}
              >
                {sim.statusText}
              </div>
              <div className="hold-progress-track" aria-label="Stage lock progress">
                <div
                  className="hold-progress-fill"
                  style={{ width: `${Math.round(sim.holdProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Top-Right Wind & Utility Buttons */}
          <div className="sci-panel hud-wind-bar">
            <div className="wind-label-wrap">
              <Wind size={16} color="var(--cyan)" />
              <span>WIND</span>
            </div>
            <div className="wind-segments" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  className={`wind-seg ${
                    i < windSegsOn
                      ? sim.gustPhase === 'gust'
                        ? 'wind-seg-warn'
                        : 'wind-seg-on'
                      : ''
                  }`}
                />
              ))}
            </div>
            <div className="wind-pct" style={{ color: sim.gustPhase === 'gust' ? 'var(--storm-red)' : '#f2f7ff' }}>
              {Math.round(sim.wind)}%
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={togglePause}
              aria-label="Pause game"
              title="Pause (ESC)"
            >
              <Pause size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={restartLevel}
              aria-label="Restart level"
              title="Restart (R)"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className={`icon-btn ${muted ? 'icon-btn-active' : ''}`}
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute (M)' : 'Mute (M)'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </header>

        {/* MID ROW: Motor A & Motor B Telemetry Cards */}
        <div className="hud-mid-row">
          <aside className="sci-panel sci-panel-cyan motor-card" aria-label="Motor A Telemetry">
            <div className="motor-head">
              <span className="motor-title" style={{ color: 'var(--cyan)' }}>
                <Fan size={16} /> MOTOR A
              </span>
              <span className="motor-pwr-chip" style={{ color: 'var(--cyan)' }}>
                <span className="motor-dot" style={{ background: 'var(--cyan)' }} />
                {sim.powerA}% PWR
              </span>
            </div>
            <div className="motor-stat-row">
              <span className="motor-stat-label">RPM</span>
              <span className="motor-stat-value">{sim.rpmA}</span>
            </div>
            <div className="motor-stat-row">
              <span className="motor-stat-label">LOAD</span>
              <span className="motor-stat-value motor-stat-value-sm">{sim.loadA}%</span>
            </div>
            <div className="motor-meter">
              <div
                className="motor-meter-fill"
                style={{
                  width: `${sim.powerA}%`,
                  background: 'linear-gradient(90deg, #008eb3, var(--cyan))',
                  boxShadow: '0 0 10px var(--cyan-glow)',
                }}
              />
              <span className="motor-meter-target" style={{ left: `${sim.targetA}%` }} />
            </div>
          </aside>

          <aside className="sci-panel sci-panel-amber motor-card" aria-label="Motor B Telemetry">
            <div className="motor-head">
              <span className="motor-title" style={{ color: 'var(--amber)' }}>
                <Radiation size={16} /> MOTOR B
              </span>
              <span className="motor-pwr-chip" style={{ color: 'var(--amber)' }}>
                <span className="motor-dot" style={{ background: 'var(--amber)' }} />
                {sim.powerB}% PWR
              </span>
            </div>
            <div className="motor-stat-row">
              <span className="motor-stat-label">RPM</span>
              <span className="motor-stat-value">{sim.rpmB}</span>
            </div>
            <div className="motor-stat-row">
              <span className="motor-stat-label">LOAD</span>
              <span className="motor-stat-value motor-stat-value-sm">{sim.loadB}%</span>
            </div>
            <div className="motor-meter">
              <div
                className="motor-meter-fill"
                style={{
                  width: `${sim.powerB}%`,
                  background: 'linear-gradient(90deg, #b85f00, var(--amber))',
                  boxShadow: '0 0 10px var(--amber-glow)',
                }}
              />
              <span className="motor-meter-target" style={{ left: `${sim.targetB}%` }} />
            </div>
          </aside>
        </div>

        {/* BOTTOM ROW: Gust Monitor + Kinetic Potentiometer + Stability */}
        <footer className="hud-bottom-row">
          <aside className="sci-panel sci-panel-red gust-card" aria-label="Gust Monitor">
            <div className="gust-head">
              <AlertTriangle size={18} color="var(--storm-red)" />
              <span className="gust-title">
                {sim.gustPhase === 'warning'
                  ? 'GUST INCOMING'
                  : sim.gustPhase === 'gust'
                  ? 'GUST ACTIVE!'
                  : sim.gustPhase === 'lull'
                  ? 'STALLING LULL'
                  : 'GUST MONITOR'}
              </span>
            </div>
            <div className="gust-bars" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  key={i}
                  className={`gust-bar ${i < gustBarsOn ? 'gust-bar-on' : ''}`}
                />
              ))}
            </div>
            <MiniWaveCanvas
              samples={sim.gustWave}
              color="#ff4b5c"
              glow="rgba(255, 75, 92, 0.7)"
            />
          </aside>

          <Potentiometer sim={sim} inputRef={inputRef} onSurge={fireSurge} />

          <aside className="sci-panel sci-panel-green stability-card" aria-label="System Stability">
            <div className="stability-top">
              <span className="stability-label">STABILITY</span>
              <span className="stability-value" style={{ color: stabColor }}>
                {stabRounded}%
              </span>
            </div>
            <MiniWaveCanvas
              samples={sim.stabilityWave}
              color={stabColor}
              glow={stabColor}
            />
            <div className="stability-bar-bg">
              <div
                className="stability-bar-fill"
                style={{
                  width: `${stabRounded}%`,
                  background: stabColor,
                  boxShadow: `0 0 10px ${stabColor}`,
                }}
              />
            </div>
            <div className="stability-advisory" style={{ color: sim.inBalanceZone ? 'var(--ok-green)' : '#ffd166' }}>
              {sim.advisoryText}
            </div>
          </aside>
        </footer>
      </div>
    </>
  );
}
