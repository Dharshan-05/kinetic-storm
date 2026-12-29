import { ArrowRight, Home, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import { getLevelConfig, LEVELS } from '../levels';
import { useGameStore } from '../store/useGameStore';
import type { LevelId } from '../types/game';

interface ResultModalProps {
  outcome: 'victory' | 'defeat';
}

export function ResultModal({ outcome }: ResultModalProps) {
  const sim = useGameStore((s) => s.sim);
  const activeLevel = useGameStore((s) => s.activeLevel);
  const startLevel = useGameStore((s) => s.startLevel);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const returnToMenu = useGameStore((s) => s.returnToMenu);

  const level = getLevelConfig(activeLevel);
  const isWin = outcome === 'victory';
  const accuracy =
    sim.accuracySamples > 0
      ? Math.round(sim.accuracySum / sim.accuracySamples)
      : 0;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className={`sci-panel ${isWin ? 'sci-panel-green' : 'sci-panel-red'} modal-card modal-card-sm`}>
        <div className="modal-header" style={{ justifyContent: 'center', textAlign: 'center', flexDirection: 'column', gap: 6 }}>
          {isWin ? (
            <Trophy size={34} color="var(--ok-green)" />
          ) : (
            <ShieldAlert size={34} color="var(--storm-red)" />
          )}
          <h2 id="result-title" className="modal-title" style={{ color: isWin ? 'var(--ok-green)' : 'var(--storm-red)' }}>
            {isWin ? 'SYSTEM STABILIZED' : 'TURBINE STALLED'}
          </h2>
          <p className="modal-subtitle" style={{ color: '#c4d8f2' }}>
            {level.code} — {level.name} • {sim.outcomeReason}
          </p>
        </div>

        <div className="stat-grid">
          <div className="stat-box">
            <div className="stat-box-label">SCORE</div>
            <div className="stat-box-val" style={{ color: 'var(--cyan)' }}>{sim.score}</div>
          </div>
          <div className="stat-box">
            <div className="stat-box-label">ACCURACY</div>
            <div className="stat-box-val" style={{ color: 'var(--ok-green)' }}>{accuracy}%</div>
          </div>
          <div className="stat-box">
            <div className="stat-box-label">TIME</div>
            <div className="stat-box-val">{sim.elapsedTime.toFixed(1)}s</div>
          </div>
          <div className="stat-box">
            <div className="stat-box-label">STABILITY</div>
            <div className="stat-box-val" style={{ color: isWin ? 'var(--ok-green)' : 'var(--storm-red)' }}>
              {Math.round(sim.stability)}%
            </div>
          </div>
        </div>

        <div className="btn-row">
          {isWin && activeLevel < 20 && LEVELS[(activeLevel + 1) as LevelId] && (
            <button
              type="button"
              className="menu-btn menu-btn-amber"
              onClick={() => startLevel((activeLevel + 1) as LevelId)}
              style={{ gap: 8 }}
            >
              {activeLevel === 1 ? 'STORM PROTOCOL' : `NEXT: LEVEL ${activeLevel + 1}`} <ArrowRight size={15} />
            </button>
          )}
          <button
            type="button"
            className="menu-btn menu-btn-cyan"
            onClick={restartLevel}
            style={{ gap: 8 }}
          >
            <RotateCcw size={15} /> {isWin ? 'REPLAY' : 'RETRY'}
          </button>
          <button
            type="button"
            className="menu-btn"
            onClick={returnToMenu}
            style={{ gap: 8 }}
          >
            <Home size={15} /> MENU
          </button>
        </div>
      </div>
    </div>
  );
}
