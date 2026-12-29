# KINETIC STORM — G0998 Implementation Specification

## 1. Reference Analysis

### Primary Sources
1. **Main Menu Reference (`media_1798533605351_0b57c463.jpg`)**
   - Full-viewport dark industrial sci-fi scene with deep navy/black sky, diagonal rain streaks, faint distant hills, twin silhouette wind turbines flanking left/right, vertical steel truss towers with cyan (left) and amber (right) horizontal beacon bars, and a perspective grid floor lit cyan on the left and amber on the right.
   - Top-center chamfered header panel with cyan border:
     - Eyebrow: `G0998 // KINETIC POTENTIOMETER SYSTEM`
     - Title: `KINETIC` (white bold italic) + `STORM` (red-coral glowing bold italic)
     - Tagline: `Balance the machine. Survive the storm.`
   - Centerpiece machinery rendered on HTML5 Canvas:
     - Heavy circular riveted turbine with radial fan blades and glowing red-rimmed core (menu idle state).
     - Left triangular mirror panel glowing cyan, mounted on an articulated rod over Motor A's pedestal housing.
     - Right triangular mirror panel glowing amber/orange, mounted on an articulated rod over Motor B's pedestal housing.
     - Diagonal steel strut bars linking the turbine chassis, top cap, and motor pedestals.
     - Curved segmented flexible cables extending outward from both motor pedestals.
   - Bottom-center chamfered dark menu panel with four stacked buttons featuring vertical left accent bars:
     1. `START SYSTEM` (cyan)
     2. `STORM PROTOCOL` (amber)
     3. `HOW TO PLAY` (cyan)
     4. `SETTINGS` (slate/gray)
   - Bottom hint: `PRESS [SPACE] TO LAUNCH CALIBRATION • MOUSE, TOUCH & KEYBOARD`

2. **Gameplay HUD Reference (`media_1798533605426_e995a0d7.jpg`)**
   - Same animated industrial background and centerpiece machinery; in active play, the turbine splits into a **cyan left arc** and **amber right arc** with a bright energy core; segmented cables carry animated energy pulses proportional to Motor A and Motor B power; mirror badges float beneath each mirror (`MIRROR A: 45° [Q]`, `MIRROR B: 0° [E]`).
   - **Top-left**: Back chevron button (`<<`), compact `KINETIC STORM` wordmark and tagline.
   - **Top-center**: `LEVEL 1 / 2` / `Calibration Mode` pill; directly underneath, the `TARGET SPLIT` panel showing `A XX% / B YY%`, dynamic event prompt (e.g., `WIND SHIFT DETECTED — RE-BALANCE TO 45% / 55%`), and a horizontal hold-progress bar.
   - **Top-right**: `WIND` icon + 8-segment cyan intensity meter + percentage, circular Pause (`||`), Restart (`↻`), and `SFX` toggle buttons.
   - **Mid-left**: `MOTOR A` chamfered cyan card — fan icon, `• XX% PWR`, large tabular `RPM`, `LOAD %`, horizontal cyan meter bar with white target tick mark.
   - **Mid-right**: `MOTOR B` chamfered amber card — rotor icon, `• YY% PWR`, large tabular `RPM`, `LOAD %`, horizontal amber meter bar with white target tick mark.
   - **Bottom-center**: `KINETIC POTENTIOMETER` heavy riveted metallic console deck flanked by `<<<` (cyan) and `>>>` (amber) animated arrows, glowing dual-color slider track (cyan left, amber right) with white diamond target marker, circular metallic knurled dial knob with vertical grip slot, diagonal vent louvers left/right, central `XX% / YY%` readout, and keybind hint `DRAG KNOB • A / D OR < / > • MIRRORS: Q / E`.
   - **Bottom-left**: `GUST MONITOR` card with alert triangle, 6 red segmented severity bars, and live gust waveform canvas.
   - **Bottom-right**: `STABILITY` card with live green ECG/oscilloscope waveform canvas, percentage readout, green/amber/red bar, and contextual advisory text (e.g., `SHIFT POWER TO MOTOR B`, `ALIGN MIRROR A [Q]`, `SYSTEM LOCKED — HOLD`).

3. **Specification Card (`media_1798533620291_27224fbf.jpg`)**
   - Code: `G0998: Kinetic Potentiometer`
   - Genre: `Emergency`
   - Difficulty: `Hard`
   - Core Mechanic: `momentum-crank potentiometer (slide-driven emergency)`
   - Description: Slide wiper contacts along momentum-crank potentiometer mechanisms to divide voltage precisely between twin motors as mirror panels rotate 45° whenever a switch is toggled, avoiding stalling gust lulls.
   - Level 1 Focus: Controlled tutorial room — master basic potentiometer alignment before stalling gust lulls begin cycling.
   - Level 2 Focus: Complex dual-target challenge — split lanes, rotating mirrors (45° per toggle), stronger wind disturbances, tighter timing.
   - 2D Implementation: Single-screen 2D HTML5 Canvas/JS scene with custom state variables, collisions/alignment zones, and HUD feedback.

---

## 2. Missing Gameplay Rules & Design Decisions

To make the game genuinely challenging, fair, and deeply interactive while honoring the spec:

1. **Momentum-Crank Potentiometer Physics**
   - Player input sets a *desired* wiper force (`-1..+1` via keyboard `A/D` or `←/→`, or direct target position via mouse/touch drag on the dial).
   - The physical wiper has angular **momentum/velocity** and **damping** (configurable feel via sensitivity setting), so whipping the crank causes slight overshoot unless feathered carefully.
   - Power split is `powerA = round(clamp(wiper * 100, 5, 95))`, `powerB = 100 - powerA`.
   - Keyboard `A`/`←` shifts power **toward Motor A** (knob moves left, increasing `powerA` or decreasing? Visually in the reference screenshot: `59% / 41%` has the knob **slightly right of center**, and the cyan bar fills from the left up to the knob, while the amber bar fills from the knob to the right. Moving the knob **right** increases the cyan left bar = more `MOTOR A` power; moving **left** shrinks the cyan bar = more `MOTOR B` power. Wait—let's double-check that! Yes: `59%` cyan is wider than `41%` amber, and the knob is at ~59% from the left. So `wiper = 0..1` maps left-to-right directly to `powerA = 0%..100%`! We will make this crystal-clear: `D / →` moves knob right (more A), `A / ←` moves knob left (more B), and the advisory text always points the right way with animated `<<<` / `>>>` arrows matching the knob direction!).

2. **Mirror Rotation (45° Toggle System)**
   - Each mirror (`A` left, `B` right) cycles through discrete 45° steps when toggled (`Q` for Mirror A, `E` for Mirror B, or clicking/tapping the mirror panel/badge directly on Canvas or HUD).
   - Level 1 introduces mirror alignment gently (`0°`, `45°`, `90°`, `135°` — 4 steps). Starting optimal angle matches the wind; during wind shifts the optimal angle may step by 45°, rewarding the player with reduced wind drag and higher stability recovery.
   - Level 2 enforces dual-lane mirror angles under stronger gusts: misaligned mirrors amplify gust torque against the potentiometer and drain stability faster, visually deflecting energy beams away from the turbine core.

3. **Wind & Gust Lull System**
   - Base wind (`15%–95%`) oscillates smoothly using layered sine waves.
   - Periodic **Gust Warnings** (telegraphed in `GUST MONITOR` 2.5s before impact) ramp wind intensity sharply, shifting the **target split** and nudging the turbine/wiper slightly.
   - **Stalling Gust Lulls** (spec requirement): brief sudden drops in wind pressure that reduce turbine RPM unless the player maintains power balance and mirror alignment—pressing `SPACE` triggers a **Kinetic Surge / Lock Pulse** (brief cooldown) to boost turbine inertia through a lull or stabilize an emergency spike!

4. **Motor RPM, Load & Stability Equations**
   - `rpmA = baseRpm(powerA, wind, mirrorEffA)` smoothly interpolated with inertia (`0..5200 RPM`).
   - `rpmB = baseRpm(powerB, wind, mirrorEffB)` smoothly interpolated (`0..5200 RPM`).
   - `loadA` / `loadB` reflect power draw plus gust strain and mirror drag (`0..100%`).
   - `error = abs(powerA - targetA)`.
   - Within tolerance (`±6%` in L1, `±4%` in L2) **and** mirrors aligned (L2 strictly, L1 bonus): **Stability recovers** and the **Objective Hold Meter** advances!
   - Outside tolerance or during unmitigated gusts: **Stability drains** proportionally to error + gust severity.
   - **Win**: Complete all calibration/storm phases before stability hits `0%` or time expires.
   - **Lose**: Stability reaches `0%` (system stall) or phase timer expires (L2).

5. **Two Distinct Levels**
   - **Level 1 — Calibration Mode**: 3 progressive stages (Steady Align `50/50` → Wind Shift `45/55` → Cycling Gusts `60/40`), forgiving tolerance (`±6%`), gentle wind (20–55%), guided step prompts, no harsh countdown.
   - **Level 2 — Storm Protocol**: 4 dynamic stages with dual-target split lanes (`35/65` → `70/30` → `40/60` → `65/35`), strict mirror 45° deflection requirements, stalling gust lulls, tighter tolerance (`±4.5%`), stronger wind (35–95%), faster target shifts, and a stage timer.

6. **Controls**
   - Mouse drag on potentiometer knob/track (and click mirrors/buttons).
   - Touch drag on potentiometer knob/track (and tap mirrors/buttons).
   - `A` / `ArrowLeft` & `D` / `ArrowRight`: adjust wiper with momentum.
   - `Q` / `E`: rotate Mirror A / Mirror B by 45°.
   - `Space`: launch calibration from menu, OR fire **Kinetic Surge** pulse during gameplay (restores small stability + counters gust torque on cooldown).
   - `Escape`: pause / resume (or close modal).
   - `R`: quick restart during gameplay or result screen.
   - `M`: quick mute toggle.

---

## 3. Architecture

```
src/
├── main.tsx                 # App bootstrap
├── index.css                # Design tokens, chamfered sci-fi panels, responsive rules
├── App.tsx                  # Screen router & global keyboard listener
├── types/
│   └── game.ts              # Shared TypeScript interfaces & constants
├── levels/
│   └── index.ts             # Level 1 & Level 2 configs, stages, and objectives
├── engine/
│   ├── physics.ts           # Pure deterministic physics, RPM, load, wind, stability, scoring
│   ├── renderer.ts          # HTML5 Canvas renderer (bg, rain, turbines, trusses, mirrors, cables, turbine core, sparks)
│   └── input.ts             # Keyboard & pointer/touch controller helpers
├── audio/
│   └── audioEngine.ts       # Procedural Web Audio API synthesizer (music bed, motor hums, wind, clicks, alerts, win/lose)
├── store/
│   └── useGameStore.ts      # Zustand store (screen, settings, progression, telemetry snapshot, HUD actions)
└── components/
    ├── MainMenu.tsx         # Reference-faithful main menu overlay
    ├── StormProtocolModal.tsx # Level select / progression dossier
    ├── HowToPlayModal.tsx   # Interactive controls & mechanics guide
    ├── SettingsModal.tsx    # Working audio, visuals, and control sensitivity settings
    ├── GameHUD.tsx          # Complete gameplay HUD (top bar, Motor A/B, Gust Monitor, Stability ECG)
    ├── Potentiometer.tsx    # Interactive riveted Kinetic Potentiometer deck (mouse/touch/keyboard)
    ├── PauseModal.tsx       # Pause overlay
    └── ResultModal.tsx      # Victory / Failure telemetry debrief & instant restart/next level
```

---

## 4. Development & QA Plan
1. Scaffold Vite + React + TypeScript + Zustand + Vitest + Lucide icons.
2. Implement pure physics engine (`src/engine/physics.ts`) and level configs (`src/levels/index.ts`).
3. Implement procedural Web Audio engine (`src/audio/audioEngine.ts`).
4. Implement high-craft HTML5 Canvas renderer (`src/engine/renderer.ts`).
5. Implement Zustand store (`src/store/useGameStore.ts`).
6. Build all UI screens, HUD, interactive potentiometer, and modals.
7. Run Vitest unit tests covering physics, wind/gusts, mirror alignment, stability, and level win/lose states.
8. Launch dev server and inspect/test every flow in the browser (menu, settings, how-to-play, storm protocol, Level 1, Level 2, pause, restart, win/lose, responsive viewports).
9. Fix any issues discovered, run production build (`npm run build`), commit cleanly, push to `Dharshan-05/kinetic-storm`.
