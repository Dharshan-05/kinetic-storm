import { CheckCircle2, Play, X, Zap } from 'lucide-react';
import { LEVEL_IDS, LEVELS, TOTAL_LEVELS } from '../levels';
import { useGameStore } from '../store/useGameStore';

export function StormProtocolModal() {
  const setModal = useGameStore((s) => s.setModal);
  const startLevel = useGameStore((s) => s.startLevel);
  const progress = useGameStore((s) => s.progress);

  const ids = LEVEL_IDS;
  const clearedCount = ids.filter((id) => progress[id]?.completed).length;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="protocol-title">
      <div className="sci-panel sci-panel-amber modal-card modal-card-wide">
        <div className="modal-header">
          <div>
            <h2 id="protocol-title" className="modal-title">
              STORM PROTOCOL — {TOTAL_LEVELS} LEVELS
            </h2>
            <p className="modal-subtitle" style={{ color: 'var(--amber)' }}>
              Sector Selection &amp; Progression • {clearedCount} / {TOTAL_LEVELS} Cleared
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

        <div className="level-quick-grid" aria-label="Quick level jump">
          {ids.map((id) => {
            const done = progress[id]?.completed;
            return (
              <button
                key={id}
                type="button"
                className={`level-chip ${done ? 'level-chip-done' : id === 1 ? 'level-chip-cyan' : ''}`}
                onClick={() => startLevel(id)}
                title={`Level ${id}: ${LEVELS[id].name}`}
              >
                {id}
              </button>
            );
          })}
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
                  <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 16 }}>
                    {level.name}
                  </h3>
                  <div style={{ fontSize: 11, color: '#9ab3d1', marginTop: 2 }}>
                    {level.subtitle} • {level.stages.length} Phases • ±{level.tolerance}%
                  </div>
                </div>

                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 11.5, color: '#b7cbe4', lineHeight: 1.4 }}>
                  {level.description}
                </p>

                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#d5e6fb', fontFamily: 'var(--font-display)' }}>
                  <div>
                    <span style={{ color: '#7d98b8', fontSize: 9, display: 'block' }}>BEST</span>
                    {stats.bestScore}
                  </div>
                  <div>
                    <span style={{ color: '#7d98b8', fontSize: 9, display: 'block' }}>ACC</span>
                    {stats.bestAccuracy > 0 ? `${stats.bestAccuracy}%` : '—'}
                  </div>
                  <div>
                    <span style={{ color: '#7d98b8', fontSize: 9, display: 'block' }}>TIME</span>
                    {stats.bestTime !== null ? `${stats.bestTime.toFixed(1)}s` : '—'}
                  </div>
                </div>

                <button
                  type="button"
                  className={`menu-btn ${isAmber ? 'menu-btn-amber' : 'menu-btn-cyan'}`}
                  onClick={() => startLevel(id)}
                  style={{ gap: 8, marginTop: 'auto' }}
                >
                  {isAmber ? <Zap size={15} /> : <Play size={15} />}
                  LAUNCH {id === 1 ? 'LEVEL 1' : `LEVEL ${id}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
