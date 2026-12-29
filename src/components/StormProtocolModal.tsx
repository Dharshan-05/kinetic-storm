import { CheckCircle2, Play, X, Zap } from 'lucide-react';
import { LEVEL_IDS, LEVELS } from '../levels';
import { useGameStore } from '../store/useGameStore';

export function StormProtocolModal() {
  const setModal = useGameStore((s) => s.setModal);
  const startLevel = useGameStore((s) => s.startLevel);
  const progress = useGameStore((s) => s.progress);

  const ids = LEVEL_IDS;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="protocol-title">
      <div className="sci-panel sci-panel-amber modal-card">
        <div className="modal-header">
          <div>
            <h2 id="protocol-title" className="modal-title">STORM PROTOCOL</h2>
            <p className="modal-subtitle" style={{ color: 'var(--amber)' }}>
              Sector Selection &amp; Progression
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close Storm Protocol"
            onClick={() => setModal('none')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="protocol-grid">
          {ids.map((id) => {
            const level = LEVELS[id];
            const stats = progress[id] ?? {
              bestScore: 0,
              bestAccuracy: 0,
              bestTime: null,
              completed: false,
            };
            const isAmber = id >= 2;
            return (
              <div
                key={id}
                className="protocol-card"
                style={{
                  borderColor: isAmber
                    ? 'rgba(255, 154, 46, 0.45)'
                    : 'rgba(0, 229, 255, 0.45)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.14em',
                      color: isAmber ? 'var(--amber)' : 'var(--cyan)',
                    }}
                  >
                    {level.code}
                  </span>
                  {stats.completed && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--ok-green)',
                      }}
                    >
                      <CheckCircle2 size={14} /> CLEARED
                    </span>
                  )}
                </div>

                <div>
                  <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>
                    {level.name}
                  </h3>
                  <div style={{ fontSize: 12, color: '#9ab3d1', marginTop: 2 }}>
                    {level.subtitle} • {level.stages.length} Phases • ±{level.tolerance}% Tolerance
                  </div>
                </div>

                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 12, color: '#b7cbe4', lineHeight: 1.45 }}>
                  {level.description}
                </p>

                <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#d5e6fb', fontFamily: 'var(--font-display)' }}>
                  <div>
                    <span style={{ color: '#7d98b8', fontSize: 9, display: 'block' }}>BEST SCORE</span>
                    {stats.bestScore}
                  </div>
                  <div>
                    <span style={{ color: '#7d98b8', fontSize: 9, display: 'block' }}>ACCURACY</span>
                    {stats.bestAccuracy > 0 ? `${stats.bestAccuracy}%` : '—'}
                  </div>
                  <div>
                    <span style={{ color: '#7d98b8', fontSize: 9, display: 'block' }}>BEST TIME</span>
                    {stats.bestTime !== null ? `${stats.bestTime.toFixed(1)}s` : '—'}
                  </div>
                </div>

                <button
                  type="button"
                  className={`menu-btn ${isAmber ? 'menu-btn-amber' : 'menu-btn-cyan'}`}
                  onClick={() => startLevel(id)}
                  style={{ gap: 8 }}
                >
                  {isAmber ? <Zap size={15} /> : <Play size={15} />}
                  LAUNCH {id === 1 ? 'CALIBRATION' : `LEVEL ${id}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
