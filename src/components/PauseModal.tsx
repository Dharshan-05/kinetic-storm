import { Layers, Play, RotateCcw, Settings, Home } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function PauseModal() {
  const togglePause = useGameStore((s) => s.togglePause);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const returnToMenu = useGameStore((s) => s.returnToMenu);
  const setModal = useGameStore((s) => s.setModal);
  const sim = useGameStore((s) => s.sim);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div className="sci-panel sci-panel-cyan modal-card modal-card-sm">
        <div className="modal-header" style={{ justifyContent: 'center', textAlign: 'center' }}>
          <div>
            <h2 id="pause-title" className="modal-title">SYSTEM PAUSED</h2>
            <p className="modal-subtitle">Level {sim.levelId} • Stability {Math.round(sim.stability)}%</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="menu-btn menu-btn-cyan" onClick={togglePause} style={{ gap: 8 }}>
            <Play size={15} /> RESUME
          </button>
          <button type="button" className="menu-btn menu-btn-amber" onClick={restartLevel} style={{ gap: 8 }}>
            <RotateCcw size={15} /> RESTART LEVEL
          </button>
          <button type="button" className="menu-btn" onClick={() => setModal('protocol')} style={{ gap: 8 }}>
            <Layers size={15} /> LEVELS (1–20)
          </button>
          <button type="button" className="menu-btn" onClick={() => setModal('settings')} style={{ gap: 8 }}>
            <Settings size={15} /> SETTINGS
          </button>
          <button type="button" className="menu-btn" onClick={returnToMenu} style={{ gap: 8 }}>
            <Home size={15} /> MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}
