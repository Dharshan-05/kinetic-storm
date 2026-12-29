import type { GameSettings, SimulationState } from '../types/game';

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface MirrorHitZones {
  left: { x: number; y: number; r: number };
  right: { x: number; y: number; r: number };
}

export class KineticCanvasRenderer {
  private rain: RainDrop[] = [];
  private sparks: Spark[] = [];
  private bgTurbineAngle = 0;
  private menuCoreTime = 0;
  public mirrorZones: MirrorHitZones = {
    left: { x: 0, y: 0, r: 0 },
    right: { x: 0, y: 0, r: 0 },
  };

  constructor() {
    for (let i = 0; i < 85; i++) {
      this.rain.push({
        x: Math.random(),
        y: Math.random(),
        len: 14 + Math.random() * 24,
        speed: 0.45 + Math.random() * 0.55,
        alpha: 0.08 + Math.random() * 0.14,
      });
    }
  }

  public hitTestMirror(px: number, py: number): 'A' | 'B' | null {
    const dl = Math.hypot(px - this.mirrorZones.left.x, py - this.mirrorZones.left.y);
    if (dl <= this.mirrorZones.left.r) return 'A';
    const dr = Math.hypot(px - this.mirrorZones.right.x, py - this.mirrorZones.right.y);
    if (dr <= this.mirrorZones.right.r) return 'B';
    return null;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    sim: SimulationState,
    isMenu: boolean,
    dt: number,
    settings: GameSettings
  ): void {
    this.menuCoreTime += dt;
    const windSpeed = isMenu ? 0.35 : 0.25 + (sim.wind / 100) * 1.15;
    this.bgTurbineAngle += (isMenu ? 0.32 : 0.3 + (sim.wind / 100) * 1.45) * dt;

    ctx.save();

    // Subtle camera shake during gusts / surge
    if (!isMenu && settings.screenShake && !settings.reducedMotion && sim.shakeAmount > 0.02) {
      const mag = sim.shakeAmount * 4.5;
      ctx.translate(
        (Math.random() - 0.5) * mag,
        (Math.random() - 0.5) * mag
      );
    }

    // 1. Deep navy atmospheric sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#040914');
    sky.addColorStop(0.55, '#081427');
    sky.addColorStop(0.78, '#0c1b33');
    sky.addColorStop(1, '#060c18');
    ctx.fillStyle = sky;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    // Subtle ambient radial glows behind left/right motors
    const cx = w * 0.5;
    const machineY = isMenu ? h * 0.43 : h * 0.42;
    const scale = Math.min(w / 1280, h / 760) * (isMenu ? 1.02 : 0.96);

    const glowA = ctx.createRadialGradient(cx - 210 * scale, machineY + 30 * scale, 10, cx - 210 * scale, machineY + 30 * scale, 340 * scale);
    glowA.addColorStop(0, isMenu ? 'rgba(0, 229, 255, 0.14)' : `rgba(0, 229, 255, ${0.1 + (sim.powerA / 100) * 0.2})`);
    glowA.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = glowA;
    ctx.fillRect(0, 0, w, h);

    const glowB = ctx.createRadialGradient(cx + 210 * scale, machineY + 30 * scale, 10, cx + 210 * scale, machineY + 30 * scale, 340 * scale);
    glowB.addColorStop(0, isMenu ? 'rgba(255, 154, 46, 0.14)' : `rgba(255, 154, 46, ${0.1 + (sim.powerB / 100) * 0.2})`);
    glowB.addColorStop(1, 'rgba(255, 154, 46, 0)');
    ctx.fillStyle = glowB;
    ctx.fillRect(0, 0, w, h);

    // 2. Distant hills & storm haze
    const horizonY = h * 0.74;
    ctx.fillStyle = '#071120';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.quadraticCurveTo(w * 0.18, horizonY - 48 * scale, w * 0.36, horizonY - 12 * scale);
    ctx.quadraticCurveTo(w * 0.54, horizonY + 12 * scale, w * 0.74, horizonY - 38 * scale);
    ctx.quadraticCurveTo(w * 0.9, horizonY - 62 * scale, w, horizonY - 18 * scale);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // 3. Far left & right industrial truss towers
    this.drawTrussTower(ctx, w * 0.055, h * 0.08, 66 * scale, horizonY - h * 0.04, '#00e5ff');
    this.drawTrussTower(ctx, w * 0.945, h * 0.08, 66 * scale, horizonY - h * 0.04, '#ff9a2e');

    // 4. Twin background wind turbines
    this.drawBackgroundTurbine(ctx, cx - 355 * scale, h * 0.31, 210 * scale, horizonY + 10, this.bgTurbineAngle);
    this.drawBackgroundTurbine(ctx, cx + 355 * scale, h * 0.31, 210 * scale, horizonY + 10, -this.bgTurbineAngle * 0.92 + 1.1);

    // 5. Perspective grid floor
    this.drawPerspectiveFloor(ctx, w, h, horizonY, scale);

    // 6. Storm rain streaks
    if (!settings.reducedMotion) {
      this.drawRain(ctx, w, h, dt, windSpeed, isMenu ? 0.2 : sim.gustIntensity);
    }

    // 7. Central Machine Structure
    this.drawMachineStruts(ctx, cx, machineY, scale);
    this.drawSegmentedCable(
      ctx,
      cx - 210 * scale,
      machineY + 105 * scale,
      cx - 385 * scale,
      machineY + 45 * scale,
      scale,
      '#00e5ff',
      isMenu ? 0.15 : sim.powerA / 100,
      isMenu ? 0 : this.menuCoreTime * (1.5 + (sim.powerA / 100) * 4),
      -1
    );
    this.drawSegmentedCable(
      ctx,
      cx + 210 * scale,
      machineY + 105 * scale,
      cx + 385 * scale,
      machineY + 45 * scale,
      scale,
      '#ff9a2e',
      isMenu ? 0.15 : sim.powerB / 100,
      isMenu ? 0 : this.menuCoreTime * (1.5 + (sim.powerB / 100) * 4),
      1
    );

    // Bottom horizontal steel chassis plinth
    this.drawBaseChassis(ctx, cx, machineY, scale);

    // Twin Motor Pedestal Housings
    this.drawMotorPedestal(ctx, cx - 190 * scale, machineY + 128 * scale, scale, '#00e5ff', isMenu ? 0.35 : sim.powerA / 100);
    this.drawMotorPedestal(ctx, cx + 190 * scale, machineY + 128 * scale, scale, '#ff9a2e', isMenu ? 0.35 : sim.powerB / 100);

    // Energy beams from aligned mirrors into central turbine (gameplay)
    const mirrorLX = cx - 212 * scale;
    const mirrorLY = machineY - 60 * scale;
    const mirrorRX = cx + 212 * scale;
    const mirrorRY = machineY - 60 * scale;

    this.mirrorZones = {
      left: { x: mirrorLX, y: mirrorLY, r: 92 * scale },
      right: { x: mirrorRX, y: mirrorRY, r: 92 * scale },
    };

    if (!isMenu) {
      this.drawMirrorBeam(ctx, mirrorLX, mirrorLY, cx, machineY, '#00e5ff', sim.mirrorAAligned, sim.powerA / 100, sim.mirrorAVisual - sim.targetMirrorA);
      this.drawMirrorBeam(ctx, mirrorRX, mirrorRY, cx, machineY, '#ff9a2e', sim.mirrorBAligned, sim.powerB / 100, sim.mirrorBVisual - sim.targetMirrorB);
    }

    // Twin Triangular Mirror Panels
    const leftAngleRad = isMenu ? -0.18 + Math.sin(this.menuCoreTime * 0.45) * 0.04 : ((sim.mirrorAVisual - 45) * Math.PI) / 180;
    const rightAngleRad = isMenu ? 0.18 - Math.sin(this.menuCoreTime * 0.45) * 0.04 : ((sim.mirrorBVisual - 45) * Math.PI) / 180;

    this.drawMirrorArm(ctx, cx - 180 * scale, machineY + 62 * scale, mirrorLX, mirrorLY, scale);
    this.drawMirrorArm(ctx, cx + 180 * scale, machineY + 62 * scale, mirrorRX, mirrorRY, scale);

    this.drawTriangularMirror(ctx, mirrorLX, mirrorLY, 84 * scale, leftAngleRad, '#00e5ff', isMenu ? false : sim.mirrorAAligned, !isMenu);
    this.drawTriangularMirror(ctx, mirrorRX, mirrorRY, 84 * scale, rightAngleRad, '#ff9a2e', isMenu ? false : sim.mirrorBAligned, !isMenu);

    // Central Circular Mechanical Turbine
    this.drawCentralTurbine(ctx, cx, machineY, 118 * scale, sim, isMenu);

    // Particles (sparks around turbine during high wind / surge / balance)
    if (settings.showParticles && !settings.reducedMotion) {
      this.updateAndDrawSparks(ctx, cx, machineY, scale, sim, isMenu, dt);
    }

    // Stage transition flash
    if (!isMenu && sim.stageFlash > 0.01) {
      ctx.fillStyle = `rgba(0, 229, 255, ${sim.stageFlash * 0.18})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Gust vignette pulse
    if (!isMenu && (sim.gustPhase === 'gust' || sim.gustPhase === 'warning')) {
      const pulse = 0.5 + 0.5 * Math.sin(this.menuCoreTime * (sim.gustPhase === 'gust' ? 9 : 4.5));
      const vig = ctx.createRadialGradient(cx, h * 0.5, Math.min(w, h) * 0.34, cx, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(255, 60, 75, 0)');
      vig.addColorStop(1, `rgba(255, 60, 75, ${(sim.gustPhase === 'gust' ? 0.18 : 0.09) * pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawTrussTower(
    ctx: CanvasRenderingContext2D,
    x: number,
    topY: number,
    width: number,
    bottomY: number,
    accent: string
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 50, 78, 0.75)';
    ctx.fillStyle = 'rgba(10, 20, 36, 0.8)';
    ctx.lineWidth = 2;

    const half = width * 0.5;
    // Left and right main columns
    ctx.fillRect(x - half, topY, 10, bottomY - topY);
    ctx.fillRect(x + half - 10, topY, 10, bottomY - topY);

    const step = 48;
    let idx = 0;
    for (let y = topY + 24; y < bottomY; y += step) {
      ctx.beginPath();
      ctx.moveTo(x - half + 8, y);
      ctx.lineTo(x + half - 8, y);
      ctx.stroke();

      // Diagonal brace
      ctx.beginPath();
      ctx.moveTo(x - half + 8, y);
      ctx.lineTo(x + half - 8, y + step);
      ctx.stroke();

      // Accent beacon bars
      if (idx % 3 === 1) {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x - half - 14, y - 3, width + 28, 4);
        ctx.globalAlpha = 1;
      }
      idx++;
    }
    ctx.restore();
  }

  private drawBackgroundTurbine(
    ctx: CanvasRenderingContext2D,
    x: number,
    hubY: number,
    bladeLen: number,
    baseY: number,
    angle: number
  ): void {
    ctx.save();
    // Tower pole
    const poleGrad = ctx.createLinearGradient(x - 10, hubY, x + 10, hubY);
    poleGrad.addColorStop(0, '#0c182a');
    poleGrad.addColorStop(0.5, '#192a44');
    poleGrad.addColorStop(1, '#08101c');
    ctx.fillStyle = poleGrad;
    ctx.beginPath();
    ctx.moveTo(x - 6, hubY);
    ctx.lineTo(x + 6, hubY);
    ctx.lineTo(x + 15, baseY);
    ctx.lineTo(x - 15, baseY);
    ctx.closePath();
    ctx.fill();

    // Blades
    ctx.translate(x, hubY);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(20, 34, 54, 0.72)';
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-2, -bladeLen);
      ctx.lineTo(3, -bladeLen + 8);
      ctx.lineTo(6, -bladeLen * 0.25);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hub
    ctx.fillStyle = '#1b2d47';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPerspectiveFloor(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    scale: number
  ): void {
    ctx.save();
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, '#071222');
    floorGrad.addColorStop(1, '#040912');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Side glowing floor washes
    const leftWash = ctx.createLinearGradient(0, horizonY, w * 0.5, horizonY);
    leftWash.addColorStop(0, 'rgba(0, 229, 255, 0.2)');
    leftWash.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = leftWash;
    ctx.fillRect(0, horizonY, w * 0.5, h - horizonY);

    const rightWash = ctx.createLinearGradient(w * 0.5, horizonY, w, horizonY);
    rightWash.addColorStop(0, 'rgba(255, 154, 46, 0)');
    rightWash.addColorStop(1, 'rgba(255, 154, 46, 0.2)');
    ctx.fillStyle = rightWash;
    ctx.fillRect(w * 0.5, horizonY, w * 0.5, h - horizonY);

    // Perspective lines
    const vanishX = w * 0.5;
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      const bottomX = vanishX + i * 115 * scale;
      ctx.strokeStyle = i < 0 ? 'rgba(0, 229, 255, 0.14)' : i > 0 ? 'rgba(255, 154, 46, 0.14)' : 'rgba(130, 175, 220, 0.12)';
      ctx.beginPath();
      ctx.moveTo(vanishX + i * 24 * scale, horizonY);
      ctx.lineTo(bottomX, h);
      ctx.stroke();
    }

    // Horizontal depth lines
    for (let row = 0; row < 6; row++) {
      const t = Math.pow(row / 6, 1.65);
      const y = horizonY + t * (h - horizonY);
      ctx.strokeStyle = 'rgba(100, 150, 210, 0.12)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Glowing diagonal floor ramps on far left and right
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY - 22 * scale);
    ctx.lineTo(w * 0.14, horizonY + 12 * scale);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 154, 46, 0.55)';
    ctx.beginPath();
    ctx.moveTo(w, horizonY - 22 * scale);
    ctx.lineTo(w * 0.86, horizonY + 12 * scale);
    ctx.stroke();

    ctx.restore();
  }

  private drawRain(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    dt: number,
    windSpeed: number,
    gustIntensity: number
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(165, 220, 255, 0.25)';
    ctx.lineWidth = 1;
    const slant = 0.28 + gustIntensity * 0.45;
    for (const drop of this.rain) {
      drop.y += drop.speed * (0.8 + windSpeed * 0.5) * dt;
      drop.x -= drop.speed * slant * 0.35 * dt;
      if (drop.y > 1.05) {
        drop.y = -0.05;
        drop.x = Math.random() * 1.2;
      }
      if (drop.x < -0.05) drop.x = 1.05;

      const x = drop.x * w;
      const y = drop.y * h;
      ctx.globalAlpha = drop.alpha * (0.65 + gustIntensity * 0.65);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - drop.len * slant, y + drop.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMachineStruts(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number
  ): void {
    ctx.save();
    // Top vertical support pillar
    const pillarW = 46 * scale;
    const pillarGrad = ctx.createLinearGradient(cx - pillarW / 2, cy, cx + pillarW / 2, cy);
    pillarGrad.addColorStop(0, '#0f1a2b');
    pillarGrad.addColorStop(0.5, '#253954');
    pillarGrad.addColorStop(1, '#0f1a2b');
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(cx - pillarW / 2, cy - 165 * scale, pillarW, 330 * scale);
    ctx.strokeStyle = '#334d6e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - pillarW / 2, cy - 165 * scale, pillarW, 330 * scale);

    // Top cyan cap beacon
    ctx.fillStyle = '#00e5ff';
    ctx.globalAlpha = 0.75;
    ctx.fillRect(cx - 10 * scale, cy - 162 * scale, 20 * scale, 32 * scale);
    ctx.globalAlpha = 1;

    // Diagonal frame bars
    const struts: Array<[number, number, number, number]> = [
      [cx, cy - 140 * scale, cx - 220 * scale, cy - 95 * scale],
      [cx, cy - 140 * scale, cx + 220 * scale, cy - 95 * scale],
      [cx - 95 * scale, cy + 50 * scale, cx - 210 * scale, cy + 120 * scale],
      [cx + 95 * scale, cy + 50 * scale, cx + 210 * scale, cy + 120 * scale],
    ];
    ctx.strokeStyle = '#2a3f5c';
    ctx.lineWidth = 8 * scale;
    ctx.lineCap = 'round';
    for (const [x1, y1, x2, y2] of struts) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4c678a';
    ctx.lineWidth = 2 * scale;
    for (const [x1, y1, x2, y2] of struts) {
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 1.5 * scale);
      ctx.lineTo(x2, y2 - 1.5 * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSegmentedCable(
    ctx: CanvasRenderingContext2D,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    scale: number,
    color: string,
    powerNorm: number,
    phase: number,
    side: -1 | 1
  ): void {
    ctx.save();
    const cp1x = startX + side * 80 * scale;
    const cp1y = startY + 28 * scale;
    const cp2x = endX - side * 42 * scale;
    const cp2y = endY + 55 * scale;

    // Outer dark conduit
    ctx.strokeStyle = '#0c1524';
    ctx.lineWidth = 30 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.stroke();

    // Metallic ribbed segments
    const segments = 15;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const u = 1 - t;
      const x = u * u * u * startX + 3 * u * u * t * cp1x + 3 * u * t * t * cp2x + t * t * t * endX;
      const y = u * u * u * startY + 3 * u * u * t * cp1y + 3 * u * t * t * cp2y + t * t * t * endY;
      const dx =
        3 * u * u * (cp1x - startX) +
        6 * u * t * (cp2x - cp1x) +
        3 * t * t * (endX - cp2x);
      const dy =
        3 * u * u * (cp1y - startY) +
        6 * u * t * (cp2y - cp1y) +
        3 * t * t * (endY - cp2y);
      const ang = Math.atan2(dy, dx);

      const pulse = 0.5 + 0.5 * Math.sin(phase - i * 0.65);
      const glow = powerNorm > 0.05 ? Math.pow(pulse, 2.2) * (0.25 + powerNorm * 0.75) : 0;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = '#1b2b42';
      ctx.strokeStyle = '#334d6e';
      ctx.lineWidth = 1.2 * scale;
      ctx.fillRect(-5 * scale, -14 * scale, 10 * scale, 28 * scale);
      ctx.strokeRect(-5 * scale, -14 * scale, 10 * scale, 28 * scale);

      if (glow > 0.05) {
        ctx.fillStyle = color;
        ctx.globalAlpha = Math.min(0.95, glow);
        ctx.shadowColor = color;
        ctx.shadowBlur = 12 * scale;
        ctx.fillRect(-2.8 * scale, -11 * scale, 5.6 * scale, 22 * scale);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawBaseChassis(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number
  ): void {
    ctx.save();
    const y = cy + 162 * scale;
    const bw = 540 * scale;
    const bh = 24 * scale;

    ctx.fillStyle = '#0e1929';
    ctx.strokeStyle = '#2d4563';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, y, bw, bh, 6 * scale);
    ctx.fill();
    ctx.stroke();

    // Subtle specular line
    ctx.strokeStyle = 'rgba(130, 195, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cx - bw / 2 + 12 * scale, y + 3 * scale);
    ctx.lineTo(cx + bw / 2 - 12 * scale, y + 3 * scale);
    ctx.stroke();
    ctx.restore();
  }

  private drawMotorPedestal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    accent: string,
    powerNorm: number
  ): void {
    ctx.save();
    // Red-framed top heatsink coil cap
    ctx.fillStyle = '#142236';
    ctx.strokeStyle = '#ff4b5c';
    ctx.lineWidth = 1.6 * scale;
    ctx.fillRect(x - 54 * scale, y - 42 * scale, 108 * scale, 16 * scale);
    ctx.strokeRect(x - 54 * scale, y - 42 * scale, 108 * scale, 16 * scale);

    // Fin ticks
    for (let i = -4; i <= 4; i++) {
      ctx.fillStyle = '#324866';
      ctx.fillRect(x + i * 11 * scale - 2 * scale, y - 39 * scale, 4 * scale, 10 * scale);
    }

    // Trapezoidal housing
    const bodyGrad = ctx.createLinearGradient(x, y - 26 * scale, x, y + 36 * scale);
    bodyGrad.addColorStop(0, '#1e3048');
    bodyGrad.addColorStop(0.55, '#121f31');
    bodyGrad.addColorStop(1, '#09111c');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#355073';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(x - 76 * scale, y - 26 * scale);
    ctx.lineTo(x + 76 * scale, y - 26 * scale);
    ctx.lineTo(x + 88 * scale, y + 36 * scale);
    ctx.lineTo(x - 88 * scale, y + 36 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing horizontal energy bar
    ctx.save();
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12 * scale;
    ctx.globalAlpha = 0.55 + powerNorm * 0.45;
    ctx.fillRect(x - 62 * scale, y + 10 * scale, 124 * scale * Math.max(0.2, powerNorm), 5 * scale);
    ctx.restore();

    // Corner rivets
    ctx.fillStyle = '#536f94';
    const rivets = [-64, -32, 0, 32, 64];
    for (const rx of rivets) {
      ctx.beginPath();
      ctx.arc(x + rx * scale, y - 14 * scale, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMirrorArm(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    scale: number
  ): void {
    ctx.save();
    ctx.strokeStyle = '#2c415e';
    ctx.lineWidth = 9 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#54739a';
    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  private drawMirrorBeam(
    ctx: CanvasRenderingContext2D,
    mx: number,
    my: number,
    tx: number,
    ty: number,
    color: string,
    aligned: boolean,
    powerNorm: number,
    angleOffsetDeg: number
  ): void {
    ctx.save();
    const dx = tx - mx;
    const dy = ty - my;
    const rad = aligned ? 0 : ((angleOffsetDeg * Math.PI) / 180) * 0.45;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const ex = mx + dx * cos - dy * sin;
    const ey = my + dx * sin + dy * cos;

    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = aligned ? 18 : 8;
    ctx.globalAlpha = aligned ? 0.35 + powerNorm * 0.4 : 0.14;
    ctx.lineWidth = aligned ? 6 + powerNorm * 6 : 2.5;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    if (aligned) {
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTriangularMirror(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    angleRad: number,
    accent: string,
    aligned: boolean,
    showStatusRing: boolean
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);

    const drawTri = (r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Outer frame glow
    ctx.save();
    drawTri(radius);
    const glassGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    glassGrad.addColorStop(0, `${accent}55`);
    glassGrad.addColorStop(0.5, 'rgba(18, 34, 56, 0.85)');
    glassGrad.addColorStop(1, `${accent}33`);
    ctx.fillStyle = glassGrad;
    ctx.shadowColor = accent;
    ctx.shadowBlur = aligned || !showStatusRing ? 22 : 10;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Inner beveled triangle
    drawTri(radius * 0.82);
    ctx.strokeStyle = aligned ? '#ffffffaa' : `${accent}88`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle glass reflection sheen
    ctx.save();
    drawTri(radius * 0.78);
    ctx.clip();
    const sheen = ctx.createLinearGradient(-radius, -radius, radius * 0.4, radius * 0.4);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();

    // Center pivot hub
    ctx.fillStyle = '#0c1626';
    ctx.strokeStyle = aligned ? '#2ee68a' : accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = aligned ? '#2ee68a' : '#dbe9ff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawCentralTurbine(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    sim: SimulationState,
    isMenu: boolean
  ): void {
    ctx.save();
    ctx.translate(cx, cy);

    // Drop shadow behind turbine
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#0c1626';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Outer riveted metal casing
    const casingGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.3, 0, 0, r);
    casingGrad.addColorStop(0, '#1f324c');
    casingGrad.addColorStop(0.75, '#132136');
    casingGrad.addColorStop(1, '#09111e');
    ctx.fillStyle = casingGrad;
    ctx.strokeStyle = '#3b567a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Outer bezel rivets
    const boltCount = 16;
    for (let i = 0; i < boltCount; i++) {
      const a = (i * Math.PI * 2) / boltCount;
      ctx.fillStyle = '#5f7da3';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r * 0.9), Math.sin(a) * (r * 0.9), r * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual-energy split glow ring (Gameplay)
    if (!isMenu) {
      const ringR = r * 0.78;
      ctx.save();
      ctx.lineWidth = r * 0.085;
      ctx.lineCap = 'round';

      // Left Cyan Arc (Motor A)
      ctx.strokeStyle = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 18;
      const arcSpanA = (sim.powerA / 100) * Math.PI * 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, Math.PI * 0.6, Math.PI * 0.6 + arcSpanA);
      ctx.stroke();

      // Right Amber Arc (Motor B)
      ctx.strokeStyle = '#ff9a2e';
      ctx.shadowColor = '#ff9a2e';
      ctx.shadowBlur = 18;
      const arcSpanB = (sim.powerB / 100) * Math.PI * 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, Math.PI * 0.4 - arcSpanB, Math.PI * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    // Inner recessed chamber
    ctx.fillStyle = '#070e19';
    ctx.strokeStyle = '#283f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating turbine blades
    ctx.save();
    ctx.rotate(isMenu ? this.menuCoreTime * 0.55 : sim.turbineAngle);
    const bladeCount = 8;
    for (let i = 0; i < bladeCount; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / bladeCount);
      ctx.fillStyle = i % 2 === 0 ? '#243a59' : '#182840';
      ctx.beginPath();
      ctx.moveTo(-r * 0.06, -r * 0.14);
      ctx.lineTo(-r * 0.12, -r * 0.64);
      ctx.lineTo(r * 0.08, -r * 0.64);
      ctx.lineTo(r * 0.05, -r * 0.14);
      ctx.closePath();
      ctx.fill();

      // Edge highlight
      if (!isMenu && (i % 2 === 0)) {
        ctx.fillStyle = i < 4 ? 'rgba(0, 229, 255, 0.55)' : 'rgba(255, 154, 46, 0.55)';
        ctx.fillRect(-r * 0.02, -r * 0.58, r * 0.035, r * 0.3);
      }
      ctx.restore();
    }
    ctx.restore();

    // Core emitter
    if (isMenu) {
      const pulse = 0.75 + Math.sin(this.menuCoreTime * 2.6) * 0.25;
      ctx.save();
      ctx.strokeStyle = '#ff4b5c';
      ctx.shadowColor = '#ff4b5c';
      ctx.shadowBlur = 16 * pulse;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#180d14';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      const coreColor = sim.surgeActive > 0.1 ? '#ffffff' : sim.inBalanceZone ? '#2ee68a' : '#00e5ff';
      const coreR = r * (0.17 + sim.surgeActive * 0.08);
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR * 1.9);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.35, coreColor);
      coreGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, coreR * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private updateAndDrawSparks(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    sim: SimulationState,
    isMenu: boolean,
    dt: number
  ): void {
    const spawnChance = isMenu ? 0.12 : 0.25 + sim.gustIntensity * 0.55 + sim.surgeActive * 0.8;
    if (this.sparks.length < 48 && Math.random() < spawnChance) {
      const angle = Math.random() * Math.PI * 2;
      const dist = (105 + Math.random() * 140) * scale;
      const isLeft = Math.cos(angle) < 0;
      this.sparks.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist * 0.65,
        vx: (Math.random() - 0.5) * 45,
        vy: -18 - Math.random() * 38,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.9,
        color: isLeft ? '#00e5ff' : '#ff9a2e',
        size: 1.5 + Math.random() * 2,
      });
    }

    ctx.save();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const alpha = (1 - s.life / s.maxLife) * 0.7;
      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
