import { useRef, type MutableRefObject, type PointerEvent } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { clamp } from '../engine/physics';
import type { InputState, SimulationState } from '../types/game';

interface PotentiometerProps {
  sim: SimulationState;
  inputRef: MutableRefObject<InputState>;
  onSurge: () => void;
}

export function Potentiometer({ sim, inputRef, onSurge }: PotentiometerProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const updatePointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const norm = clamp((clientX - rect.left) / Math.max(1, rect.width), 0.05, 0.95);
    inputRef.current.pointerActive = true;
    inputRef.current.pointerTarget = norm;
    audioEngine.playDialTick(norm);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    audioEngine.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePointer(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!inputRef.current.pointerActive) return;
    updatePointer(e.clientX);
  };

  const handlePointerUp = () => {
    inputRef.current.pointerActive = false;
    inputRef.current.pointerTarget = null;
  };

  const needLeft = sim.powerA > sim.targetA + sim.tolerance;
  const needRight = sim.powerA < sim.targetA - sim.tolerance;
  const knobPct = clamp(sim.wiper * 100, 5, 95);
  const tolLeft = clamp(sim.targetA - sim.tolerance, 0, 100);
  const tolWidth = Math.min(100 - tolLeft, sim.tolerance * 2);

  return (
    <section className="pot-deck-wrap" aria-label="Kinetic Potentiometer">
      <div className="pot-header-strip">
        <span
          className={`pot-arrows ${needLeft ? 'pot-arrows-active' : ''}`}
          style={{ color: 'var(--cyan)' }}
        >
          &lt;&lt;&lt;
        </span>
        <div className="pot-title-plate">KINETIC POTENTIOMETER</div>
        <span
          className={`pot-arrows ${needRight ? 'pot-arrows-active' : ''}`}
          style={{ color: 'var(--amber)' }}
        >
          &gt;&gt;&gt;
        </span>
      </div>

      <div className="pot-chassis">
        <div
          ref={trackRef}
          className="pot-track-area"
          role="slider"
          aria-label="Power distribution potentiometer"
          aria-valuemin={5}
          aria-valuemax={95}
          aria-valuenow={sim.powerA}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div className="pot-track-groove">
            <div className="pot-fill-a" style={{ width: `${knobPct}%` }} />
            <div className="pot-fill-b" style={{ width: `${100 - knobPct}%` }} />
            <div
              className="pot-tolerance-band"
              style={{ left: `${tolLeft}%`, width: `${tolWidth}%` }}
            />
          </div>

          <div
            className="pot-target-diamond"
            style={{ left: `${sim.targetA}%` }}
            title={`Target Split: A ${sim.targetA}% / B ${sim.targetB}%`}
          />

          <div
            className={`pot-knob ${sim.inBalanceZone ? 'pot-knob-locked' : ''}`}
            style={{ left: `${knobPct}%` }}
          >
            <div className="pot-knob-grip" />
          </div>
        </div>

        <div className="pot-bottom-row">
          <div className="pot-vents" aria-hidden="true">
            <span className="pot-vent" />
            <span className="pot-vent" />
            <span className="pot-vent" />
            <span className="pot-vent" />
          </div>

          <div className="pot-readout">
            <div className="pot-pcts">
              <span style={{ color: 'var(--cyan)' }}>{sim.powerA}%</span>
              <span style={{ color: '#6b84a4', margin: '0 8px' }}>/</span>
              <span style={{ color: 'var(--amber)' }}>{sim.powerB}%</span>
            </div>
            <div className="pot-hint">
              DRAG KNOB • A / D OR &lt; / &gt; • MIRRORS: Q / E
              <button
                type="button"
                className={`surge-pill ${sim.surgeCooldown > 0 ? 'surge-pill-cool' : ''}`}
                onClick={onSurge}
                disabled={sim.surgeCooldown > 0}
                title="Trigger Kinetic Surge (Space)"
              >
                {sim.surgeCooldown > 0 ? `SURGE ${sim.surgeCooldown.toFixed(1)}S` : 'SPACE: SURGE'}
              </button>
            </div>
          </div>

          <div className="pot-vents" aria-hidden="true">
            <span className="pot-vent" />
            <span className="pot-vent" />
            <span className="pot-vent" />
            <span className="pot-vent" />
          </div>
        </div>
      </div>
    </section>
  );
}
