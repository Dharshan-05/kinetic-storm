# KINETIC STORM — G0998

> **Balance the machine. Survive the storm.**

A futuristic emergency mechanical power-balancing browser game built with **React**, **TypeScript**, **Vite**, **HTML5 Canvas**, **Web Audio API**, and **Zustand**.

## Features

- **Main Menu**: Animated industrial turbine, twin triangular mirrors, storm rain, and working navigation (`START SYSTEM`, `STORM PROTOCOL`, `HOW TO PLAY`, `SETTINGS`).
- **Level 1 — Calibration Mode**: 3-stage guided tutorial introducing the momentum-crank potentiometer, twin-motor balancing, mirror alignment, and wind shifts.
- **Level 2 — Storm Protocol**: 4-stage emergency challenge with tight tolerance (`±4.5%`), mandatory 45° mirror deflection angles, stalling gust lulls, and a countdown timer.
- **Levels 3–20 — Full Storm Campaign**: 18 escalating sectors from `Crosswind Drift` to `Apex Storm` with progressively tighter tolerances (down to `±2.5%`), stronger wind torque, longer 4–5 stage sequences, and higher lull risks.
- **Momentum-Crank Potentiometer**: Physical wiper velocity, damping, gust torque, mouse/touch drag, and keyboard control (`A/D` or `←/→`).
- **Procedural Web Audio Engine**: Ambient sci-fi drone bed, wind noise scaling with intensity, twin motor hums, dial ticks, mirror clanks, gust warnings, and victory/defeat cues.
- **Responsive Sci-Fi HUD**: Motor A/B RPM & load telemetry, segmented wind indicator, live Gust Monitor waveform, live Stability ECG waveform, Pause/Restart/Mute controls.
- **Persistent Settings & Progression**: Audio/sensitivity/motion settings and per-level best scores stored in `localStorage`.

## Controls

| Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Adjust potentiometer wiper (momentum-driven) |
| Mouse / Touch Drag | Drag the dial knob along the track |
| `Q` / `E` (or click/tap mirrors) | Rotate Mirror A / Mirror B by 45° |
| `Space` | Launch Calibration (menu) / Kinetic Surge (gameplay) |
| `Esc` | Pause / resume or close active modal |
| `R` | Instant restart |
| `M` | Toggle audio mute |

## Development

```bash
npm install
npm run dev      # Start dev server at http://localhost:8080
npm test         # Run Vitest unit tests
npm run build    # Type-check and build production bundle to dist/
```

## Architecture

- `SPEC.md` — Reference analysis, design decisions, and gameplay rules.
- `src/types/game.ts` — Shared TypeScript interfaces.
- `src/levels/index.ts` — Levels 1–20 campaign stage definitions.
- `src/engine/physics.ts` — Pure simulation physics (RPM, load, wind, gusts, stability, scoring).
- `src/engine/renderer.ts` — HTML5 Canvas industrial renderer and mirror hit-testing.
- `src/audio/audioEngine.ts` — Procedural Web Audio synthesizer.
- `src/store/useGameStore.ts` — Zustand state store with `localStorage` persistence.
- `src/components/` — MainMenu, GameHUD, Potentiometer, StormProtocolModal, HowToPlayModal, SettingsModal, PauseModal, ResultModal.
- `src/engine/physics.test.ts` — Vitest unit test suite.
