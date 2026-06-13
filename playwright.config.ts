import { defineConfig } from '@playwright/test';

// SwiftShader args make WebGL work in headless Chromium (no GPU required).
// This lets tests run against Phaser.AUTO (real WebGL renderer) without
// the ?canvas=1 / ?test=1 renderer-switch workarounds.
const swiftShaderArgs = [
  '--enable-unsafe-swiftshader',
  '--use-gl=angle',
  '--use-angle=swiftshader',
];

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
  },
  projects: [{
    name: 'chromium',
    use: {
      browserName: 'chromium',
      launchOptions: { args: swiftShaderArgs },
    },
  }],
  webServer: [
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 30_000,
    },
    {
      command: 'npm run server',
      url: 'http://localhost:3131/health',
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],
});
