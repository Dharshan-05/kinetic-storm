import { useGameStore } from '../store/useGameStore';

export function MainMenu() {
  const startLevel = useGameStore((s) => s.startLevel);
  const setModal = useGameStore((s) => s.setModal);

  return (
    <div className="menu-overlay" role="main" aria-label="Main Menu">
      <header className="sci-panel sci-panel-cyan menu-header">
        <div className="menu-eyebrow">G0998 // KINETIC POTENTIOMETER SYSTEM</div>
        <h1 className="brand-title">
          <span className="brand-kinetic">KINETIC</span>{' '}
          <span className="brand-storm">STORM</span>
        </h1>
        <p className="menu-tagline">Balance the machine. Survive the storm.</p>
      </header>

      <div className="menu-card-wrap">
        <nav className="sci-panel menu-card" aria-label="Primary menu">
          <button
            type="button"
            className="menu-btn menu-btn-cyan"
            onClick={() => startLevel(1)}
          >
            START SYSTEM
          </button>
          <button
            type="button"
            className="menu-btn menu-btn-amber"
            onClick={() => setModal('protocol')}
          >
            STORM PROTOCOL
          </button>
          <button
            type="button"
            className="menu-btn menu-btn-cyan"
            onClick={() => setModal('howto')}
          >
            HOW TO PLAY
          </button>
          <button
            type="button"
            className="menu-btn"
            onClick={() => setModal('settings')}
          >
            SETTINGS
          </button>
        </nav>

        <div className="menu-footer-hint">
          PRESS [SPACE] TO LAUNCH CALIBRATION • MOUSE, TOUCH &amp; KEYBOARD
        </div>
      </div>
    </div>
  );
}
