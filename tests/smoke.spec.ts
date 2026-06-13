import { test, expect } from '@playwright/test';

// Phaser.AUTO with SwiftShader WebGL (configured in playwright.config.ts)
test('game loads, connects to server, reaches StartScene', async ({ page }) => {
  const jsErrors: string[] = [];
  page.on('pageerror', e => jsErrors.push(e.message));

  await page.goto('/');
  await page.waitForFunction(
    () => window.__TEST__?.ready === true && window.__TEST__?.sceneKey === 'StartScene',
    { timeout: 15_000 },
  );

  const state = await page.evaluate(() => window.__TEST__!.state());
  expect(state.scene).toBe('StartScene');
  expect(jsErrors).toEqual([]);
});
