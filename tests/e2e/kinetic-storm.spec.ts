import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SHOT_DIR = path.resolve(process.cwd(), 'test-results', 'qa-screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

async function trackErrors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('requestfailed', (req) => {
    // Ignore external font failures if offline; fail on local asset/API failures
    const url = req.url();
    if (url.startsWith('http://localhost:8080')) {
      failedRequests.push(`${req.method()} ${url} (${req.failure()?.errorText})`);
    }
  });

  return { consoleErrors, pageErrors, failedRequests };
}

async function readPowerA(page: Page): Promise<number> {
  const slider = page.getByRole('slider', { name: 'Power distribution potentiometer' });
  const val = await slider.getAttribute('aria-valuenow');
  return Number(val ?? '0');
}

async function readTargetA(page: Page): Promise<number> {
  const text = await page.locator('.hud-target-values .val-a').innerText();
  const match = text.match(/(\d+)/);
  return match ? Number(match[1]) : 50;
}

async function dragPotentiometerTo(page: Page, targetPercent: number) {
  const slider = page.getByRole('slider', { name: 'Power distribution potentiometer' });
  const box = await slider.boundingBox();
  if (!box) throw new Error('Potentiometer slider not visible');
  const clamped = Math.max(5, Math.min(95, targetPercent));
  const x = box.x + (clamped / 100) * box.width;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.5, y);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 6 });
  await page.waitForTimeout(180);
  await page.mouse.up();
}

async function holdSliderAtTargetAndAlignMirrors(page: Page, requireMirrors: boolean) {
  const slider = page.getByRole('slider', { name: 'Power distribution potentiometer' });
  const box = await slider.boundingBox();
  if (!box) throw new Error('Potentiometer slider missing');
  const y = box.y + box.height / 2;

  await page.mouse.move(box.x + box.width * 0.5, y);
  await page.mouse.down();

  try {
    const start = Date.now();
    while (Date.now() - start < 55_000) {
      // Stop if victory or defeat modal appeared
      const resultHeading = page.locator('#result-title');
      if (await resultHeading.isVisible()) {
        return await resultHeading.innerText();
      }

      // Track current target split
      const targetA = await readTargetA(page);
      const tx = box.x + (Math.max(5, Math.min(95, targetA)) / 100) * box.width;
      await page.mouse.move(tx, y, { steps: 2 });

      // Align mirrors when required or helpful
      if (requireMirrors) {
        const badgeA = page.locator('.mirror-badge').first();
        const badgeB = page.locator('.mirror-badge').nth(1);
        const textA = await badgeA.innerText();
        const textB = await badgeB.innerText();
        if (!textA.includes('✓')) {
          await page.keyboard.press('KeyQ');
        }
        if (!textB.includes('✓')) {
          await page.keyboard.press('KeyE');
        }
      }

      // Use Kinetic Surge whenever ready to accelerate/stabilize
      const surgeBtn = page.locator('.surge-pill');
      if (await surgeBtn.isVisible() && (await surgeBtn.isEnabled())) {
        await page.keyboard.press('Space');
      }

      await page.waitForTimeout(180);
    }
    throw new Error('Timed out waiting for level completion modal');
  } finally {
    await page.mouse.up().catch(() => {});
  }
}

test.describe('KINETIC STORM — G0998 Full Browser QA', () => {
  test('Main menu, all modals, audio settings & localStorage persistence', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Verify main menu elements
    await expect(page.getByRole('heading', { name: /KINETIC\s+STORM/i })).toBeVisible();
    await expect(page.locator('canvas.game-canvas')).toBeVisible();
    await expect(page.getByRole('button', { name: 'START SYSTEM' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'LEVELS (1–20)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'HOW TO PLAY' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'SETTINGS' })).toBeVisible();

    await page.screenshot({ path: path.join(SHOT_DIR, '01-main-menu-desktop.png') });

    // HOW TO PLAY modal
    await page.getByRole('button', { name: 'HOW TO PLAY' }).click();
    await expect(page.getByRole('heading', { name: 'HOW TO PLAY' })).toBeVisible();
    await expect(page.getByText(/A \/ D/)).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '02-how-to-play.png') });
    await page.getByRole('button', { name: 'Close How To Play' }).click();
    await expect(page.getByRole('heading', { name: 'HOW TO PLAY' })).toBeHidden();

    // SETTINGS modal + localStorage persistence
    await page.getByRole('button', { name: 'SETTINGS' }).click();
    await expect(page.getByRole('heading', { name: 'SETTINGS' })).toBeVisible();
    await page.getByRole('button', { name: 'ON' }).first().click(); // mute toggle -> MUTED
    await expect(page.getByRole('button', { name: 'MUTED' })).toBeVisible();
    await page.getByLabel('Master Volume').fill('0.5');
    await page.getByLabel('Keyboard Sensitivity').fill('1.4');
    await page.screenshot({ path: path.join(SHOT_DIR, '03-settings.png') });
    await page.getByRole('button', { name: 'Close Settings' }).click();

    // Reload and verify persistence
    await page.reload();
    await page.getByRole('button', { name: 'SETTINGS' }).click();
    await expect(page.getByRole('button', { name: 'MUTED' })).toBeVisible();
    await expect(page.getByLabel('Master Volume')).toHaveValue('0.5');
    await expect(page.getByLabel('Keyboard Sensitivity')).toHaveValue('1.4');
    // Restore audio on
    await page.getByRole('button', { name: 'MUTED' }).click();
    await page.getByRole('button', { name: 'Close Settings' }).click();

    // STORM PROTOCOL modal (20 levels)
    await page.getByRole('button', { name: 'LEVELS (1–20)' }).click();
    await expect(page.getByRole('heading', { name: /STORM PROTOCOL — 20 LEVELS/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Calibration Mode', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Storm Protocol', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Apex Storm', exact: true })).toBeVisible();
    await expect(page.locator('.level-chip')).toHaveCount(20);
    await page.screenshot({ path: path.join(SHOT_DIR, '04-storm-protocol.png') });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: /STORM PROTOCOL — 20 LEVELS/i })).toBeHidden();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('Level 1 controls, HUD telemetry, mirrors, pause/resume/restart/mute', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('button', { name: 'START SYSTEM' }).click();
    await expect(page.getByText('LEVEL 1 / 20')).toBeVisible();
    await expect(page.getByLabel('Motor A Telemetry')).toBeVisible();
    await expect(page.getByLabel('Motor B Telemetry')).toBeVisible();
    await expect(page.getByLabel('Gust Monitor')).toBeVisible();
    await expect(page.getByLabel('System Stability')).toBeVisible();

    await page.screenshot({ path: path.join(SHOT_DIR, '05-level1-gameplay.png') });

    // Verify powerA + powerB = 100 and RPM updates with controls
    const startA = await readPowerA(page);
    const rpmAStart = Number(await page.locator('[aria-label="Motor A Telemetry"] .motor-stat-value').first().innerText());

    // Keyboard Right (D) moves knob right (increases powerA)
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(350);
    await page.keyboard.up('KeyD');
    const afterRight = await readPowerA(page);
    expect(afterRight).toBeGreaterThan(startA);

    // Keyboard Left (ArrowLeft) moves knob left (decreases powerA)
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(550);
    await page.keyboard.up('ArrowLeft');
    const afterLeft = await readPowerA(page);
    expect(afterLeft).toBeLessThan(afterRight);

    // Mouse drag toward 80%
    await dragPotentiometerTo(page, 80);
    await page.waitForTimeout(350);
    const afterDrag = await readPowerA(page);
    expect(afterDrag).toBeGreaterThan(60);

    const rpmAAfter = Number(await page.locator('[aria-label="Motor A Telemetry"] .motor-stat-value').first().innerText());
    expect(rpmAAfter).not.toBe(rpmAStart);

    // Mirror rotation Q/E (45° steps)
    const mirrorABadge = page.locator('.mirror-badge').first();
    const mirrorBBadge = page.locator('.mirror-badge').nth(1);
    const beforeA = await mirrorABadge.innerText();
    const beforeB = await mirrorBBadge.innerText();
    await page.keyboard.press('KeyQ');
    await page.keyboard.press('KeyE');
    await expect(mirrorABadge).not.toHaveText(beforeA);
    await expect(mirrorBBadge).not.toHaveText(beforeB);
    expect(await mirrorABadge.innerText()).toContain('90°');
    expect(await mirrorBBadge.innerText()).toContain('45°');

    // Space triggers Kinetic Surge cooldown
    await page.keyboard.press('Space');
    await expect(page.locator('.surge-pill')).toBeDisabled();

    // Pause / Resume
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'SYSTEM PAUSED' })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '06-paused.png') });
    await page.getByRole('button', { name: 'RESUME' }).click();
    await expect(page.getByRole('heading', { name: 'SYSTEM PAUSED' })).toBeHidden();

    // Mute toggle
    await page.getByRole('button', { name: 'Mute audio' }).click();
    await expect(page.getByRole('button', { name: 'Unmute audio' })).toBeVisible();

    // Restart button resets level to initial mirror angle 45° / 0°
    await page.getByRole('button', { name: 'Restart level' }).click();
    await expect(mirrorABadge).toContainText('45°');
    await expect(mirrorBBadge).toContainText('0°');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('Level 1 full playthrough to VICTORY', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'START SYSTEM' }).click();

    const outcome = await holdSliderAtTargetAndAlignMirrors(page, true);
    expect(outcome).toContain('SYSTEM STABILIZED');
    await page.screenshot({ path: path.join(SHOT_DIR, '07-level1-victory.png') });

    // Confirm progression button to Level 2 exists
    await expect(page.getByRole('button', { name: /STORM PROTOCOL/i })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('Level 1 failure state (stability drain)', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'START SYSTEM' }).click();

    // Drag far off-target (95%) and wait for stability to hit 0%
    const slider = page.getByRole('slider', { name: 'Power distribution potentiometer' });
    const box = await slider.boundingBox();
    if (!box) throw new Error('Slider missing');
    await page.mouse.move(box.x + box.width * 0.95, box.y + box.height / 2);
    await page.mouse.down();

    await expect(page.locator('#result-title')).toHaveText('TURBINE STALLED', { timeout: 25_000 });
    await page.mouse.up();
    await page.screenshot({ path: path.join(SHOT_DIR, '08-level1-defeat.png') });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('Level 2 full playthrough to VICTORY', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'LEVELS (1–20)' }).click();
    await page.getByRole('button', { name: /LAUNCH LEVEL 2$/i }).click();
    await expect(page.getByText('LEVEL 2 / 20')).toBeVisible();

    await page.screenshot({ path: path.join(SHOT_DIR, '09-level2-gameplay.png') });

    const outcome = await holdSliderAtTargetAndAlignMirrors(page, true);
    expect(outcome).toContain('SYSTEM STABILIZED');
    await page.screenshot({ path: path.join(SHOT_DIR, '10-level2-victory.png') });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('Level 2 failure state (stability drain)', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'LEVELS (1–20)' }).click();
    await page.getByRole('button', { name: /LAUNCH LEVEL 2$/i }).click();

    const slider = page.getByRole('slider', { name: 'Power distribution potentiometer' });
    const box = await slider.boundingBox();
    if (!box) throw new Error('Slider missing');
    await page.mouse.move(box.x + box.width * 0.95, box.y + box.height / 2);
    await page.mouse.down();

    await expect(page.locator('#result-title')).toHaveText('TURBINE STALLED', { timeout: 20_000 });
    await page.mouse.up();
    await page.screenshot({ path: path.join(SHOT_DIR, '11-level2-defeat.png') });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('Responsive layout screenshots (Desktop, Tablet, Mobile)', async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = await trackErrors(page);

    // Tablet 768x1024
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await page.getByRole('button', { name: 'START SYSTEM' }).click();
    await expect(page.getByLabel('Kinetic Potentiometer')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOT_DIR, '12-tablet-gameplay.png') });

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'START SYSTEM' })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '13-mobile-menu.png') });
    await page.getByRole('button', { name: 'START SYSTEM' }).click();
    await expect(page.getByLabel('Kinetic Potentiometer')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOT_DIR, '14-mobile-gameplay.png') });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });
});
