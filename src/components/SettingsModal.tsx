import { X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function SettingsModal() {
  const setModal = useGameStore((s) => s.setModal);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="sci-panel sci-panel-cyan modal-card modal-card-sm">
        <div className="modal-header">
          <div>
            <h2 id="settings-title" className="modal-title">SETTINGS</h2>
            <p className="modal-subtitle">Audio, Visuals &amp; Control Tuning</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close Settings"
            onClick={() => setModal('none')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Audio Output</div>
            <div className="setting-desc">Mute or enable all Web Audio synthesis</div>
          </div>
          <button
            type="button"
            className={`toggle-btn ${!settings.muted ? 'toggle-btn-on' : ''}`}
            onClick={() => updateSettings({ muted: !settings.muted })}
          >
            {settings.muted ? 'MUTED' : 'ON'}
          </button>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Master Volume</div>
            <div className="setting-desc">{Math.round(settings.masterVolume * 100)}%</div>
          </div>
          <input
            aria-label="Master Volume"
            className="range-input"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.masterVolume}
            onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Ambient Music</div>
            <div className="setting-desc">{Math.round(settings.musicVolume * 100)}%</div>
          </div>
          <input
            aria-label="Ambient Music Volume"
            className="range-input"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.musicVolume}
            onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value) })}
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">SFX &amp; Alerts</div>
            <div className="setting-desc">{Math.round(settings.sfxVolume * 100)}%</div>
          </div>
          <input
            aria-label="SFX Volume"
            className="range-input"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value) })}
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Keyboard Sensitivity</div>
            <div className="setting-desc">{settings.sensitivity.toFixed(1)}x crank response</div>
          </div>
          <input
            aria-label="Keyboard Sensitivity"
            className="range-input"
            type="range"
            min={0.5}
            max={1.8}
            step={0.1}
            value={settings.sensitivity}
            onChange={(e) => updateSettings({ sensitivity: parseFloat(e.target.value) })}
          />
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Atmospheric Particles</div>
            <div className="setting-desc">Sparks around the central turbine</div>
          </div>
          <button
            type="button"
            className={`toggle-btn ${settings.showParticles ? 'toggle-btn-on' : ''}`}
            onClick={() => updateSettings({ showParticles: !settings.showParticles })}
          >
            {settings.showParticles ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Gust Screen Shake</div>
            <div className="setting-desc">Subtle camera shake on heavy gusts</div>
          </div>
          <button
            type="button"
            className={`toggle-btn ${settings.screenShake ? 'toggle-btn-on' : ''}`}
            onClick={() => updateSettings({ screenShake: !settings.screenShake })}
          >
            {settings.screenShake ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="setting-row" style={{ borderBottom: 'none' }}>
          <div>
            <div className="setting-label">Reduced Motion</div>
            <div className="setting-desc">Disable rain streaks &amp; shake effects</div>
          </div>
          <button
            type="button"
            className={`toggle-btn ${settings.reducedMotion ? 'toggle-btn-on' : ''}`}
            onClick={() => updateSettings({ reducedMotion: !settings.reducedMotion })}
          >
            {settings.reducedMotion ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
}
