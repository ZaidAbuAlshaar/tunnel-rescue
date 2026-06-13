import { test, expect, Browser } from '@playwright/test';

// Helper: set up a full room (P1 creates, P2 joins, P1 starts)
// Returns { p1, p2, ctx1, ctx2 } — callers must close contexts when done.
async function setupRoom(browser: Browser) {
  const ctx1 = await browser.newContext();
  const ctx2 = await browser.newContext();
  const p1   = await ctx1.newPage();
  const p2   = await ctx2.newPage();

  // Both load the game
  await Promise.all([p1.goto('/'), p2.goto('/')]);

  // Both wait for StartScene
  await Promise.all([
    p1.waitForFunction(() => window.__TEST__?.sceneKey === 'StartScene', { timeout: 15_000 }),
    p2.waitForFunction(() => window.__TEST__?.sceneKey === 'StartScene', { timeout: 15_000 }),
  ]);

  // P1 creates room
  await p1.evaluate(() => window.__TEST__!.commands.createRoom());
  const code = await p1.waitForFunction(
    () => window.__TEST__?.roomCode,
    { timeout: 10_000 },
  ).then(h => h.jsonValue() as Promise<string>);

  // P2 joins
  await p2.evaluate((c) => window.__TEST__!.commands.joinRoom(c), code);

  // P1 waits for partner
  await p1.waitForFunction(() => window.__TEST__?.partnerJoined === true, { timeout: 10_000 });

  // P1 starts game
  await p1.evaluate(() => window.__TEST__!.commands.startGame());

  // Both arrive in GameScene
  await Promise.all([
    p1.waitForFunction(() => window.__TEST__?.sceneKey === 'GameScene', { timeout: 10_000 }),
    p2.waitForFunction(() => window.__TEST__?.sceneKey === 'GameScene', { timeout: 10_000 }),
  ]);

  // Let first snapshots arrive
  await Promise.all([
    p1.waitForFunction(() => (window.__TEST__?.state() as any)?.phase != null, { timeout: 10_000 }),
    p2.waitForFunction(() => (window.__TEST__?.state() as any)?.phase != null, { timeout: 10_000 }),
  ]);

  await p1.waitForTimeout(200);

  return { p1, p2, ctx1, ctx2 };
}

// ── Test 1: room creation and join flow ──────────────────────────────────────

test('P1 creates room, P2 joins, game starts for both', async ({ browser }) => {
  const { p1, p2, ctx1, ctx2 } = await setupRoom(browser);

  const s1 = await p1.evaluate(() => window.__TEST__!.state()) as any;
  const s2 = await p2.evaluate(() => window.__TEST__!.state()) as any;

  expect(s1.scene).toBe('GameScene');
  expect(s2.scene).toBe('GameScene');
  expect(s1.phase).toBe('playing');
  expect(s2.phase).toBe('playing');

  await ctx1.close();
  await ctx2.close();
});

// ── Test 2: movement stays in sync ───────────────────────────────────────────

test("P1 keyboard input moves P1 on both clients", async ({ browser }) => {
  const { p1, p2, ctx1, ctx2 } = await setupRoom(browser);

  const initialY = await p1.evaluate(
    () => (window.__TEST__!.state() as any).players[0].y as number,
  );

  // P1 presses W (up) for 600 ms — server processes at 20 Hz, client predicts
  await p1.keyboard.down('w');
  await p1.waitForTimeout(600);
  await p1.keyboard.up('w');

  // Wait for server tick to reach P2 (at most ~100 ms)
  await p2.waitForTimeout(150);

  const p1viewY = await p1.evaluate(
    () => (window.__TEST__!.state() as any).players[0].y as number,
  );
  const p2viewY = await p2.evaluate(
    () => (window.__TEST__!.state() as any).players[0].y as number,
  );

  // Both clients see P1 moved upward
  expect(p1viewY).toBeLessThan(initialY - 20);
  expect(p2viewY).toBeLessThan(initialY - 20);

  await ctx1.close();
  await ctx2.close();
});

// ── Test 3: disconnect handled gracefully ─────────────────────────────────────

test('P1 disconnect notifies P2', async ({ browser }) => {
  const { p1: _p1, p2, ctx1, ctx2 } = await setupRoom(browser);

  // P1 disconnects abruptly
  await ctx1.close();

  // P2 should receive partnerLeft flag within a few seconds
  await p2.waitForFunction(
    () => window.__TEST__?.partnerLeft === true,
    { timeout: 8_000 },
  );

  const seam = await p2.evaluate(() => window.__TEST__!.partnerLeft);
  expect(seam).toBe(true);

  await ctx2.close();
});
