import { X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function HowToPlayModal() {
  const setModal = useGameStore((s) => s.setModal);

  const controls = [
    { keys: 'A / D  or  ← / →', desc: 'Adjust the momentum-crank potentiometer wiper between Motor A (Cyan) and Motor B (Amber).' },
    { keys: 'MOUSE / TOUCH DRAG', desc: 'Drag the circular dial knob directly along the horizontal track for rapid fine tuning.' },
    { keys: 'Q', desc: 'Rotate Left Mirror A by 45° (0° / 45° / 90° / 135°). You can also click/tap Mirror A.' },
    { keys: 'E', desc: 'Rotate Right Mirror B by 45° (0° / 45° / 90° / 135°). You can also click/tap Mirror B.' },
    { keys: 'SPACE', desc: 'Launch Calibration from menu, or fire Kinetic Surge during play to counter stalling gusts.' },
    { keys: 'ESC', desc: 'Pause / resume active session or close the open modal.' },
    { keys: 'R', desc: 'Instant restart of the current level.' },
  ];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="howto-title">
      <div className="sci-panel sci-panel-cyan modal-card">
        <div className="modal-header">
          <div>
            <h2 id="howto-title" className="modal-title">HOW TO PLAY</h2>
            <p className="modal-subtitle">G0998 Operator Manual</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close How To Play"
            onClick={() => setModal('none')}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: '#cfe0f5', lineHeight: 1.55 }}>
            Divide voltage precisely between <strong style={{ color: 'var(--cyan)' }}>MOTOR A</strong> and{' '}
            <strong style={{ color: 'var(--amber)' }}>MOTOR B</strong> to match the{' '}
            <strong>TARGET SPLIT</strong> at the top of the screen. The potentiometer knob carries{' '}
            <strong>physical momentum</strong>, so feather your movement before gusts push it off target.
            Fill the hold bar to advance through each stage before stability reaches 0%.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {controls.map((c) => (
              <div
                key={c.keys}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 12px',
                  background: 'rgba(13, 25, 44, 0.72)',
                  border: '1px solid rgba(100, 145, 195, 0.22)',
                  borderRadius: 6,
                }}
              >
                <span className="keycap" style={{ minWidth: 138, textAlign: 'center', flexShrink: 0 }}>
                  {c.keys}
                </span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: '#c8daf0', lineHeight: 1.4 }}>
                  {c.desc}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: '10px 14px',
              background: 'rgba(255, 154, 46, 0.09)',
              border: '1px solid rgba(255, 154, 46, 0.35)',
              borderRadius: 6,
              fontFamily: 'var(--font-body)',
              fontSize: 12,
              color: '#f5d9b5',
              lineHeight: 1.45,
            }}
          >
            <strong>PRO TIP:</strong> Watch the <strong>GUST MONITOR</strong> (bottom-left). Red spikes warn
            2.4 seconds before a wind gust or stalling lull hits. Align both triangular mirrors (green pivot
            dot) to minimize drag and unlock faster stability recovery!
          </div>
        </div>
      </div>
    </div>
  );
}
