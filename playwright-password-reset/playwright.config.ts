import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  // The wait below can take up to 30 s, so the default 30 s test timeout is too short.
  timeout: 60_000,
  // One address, one test at a time. For parallel workers, give each its own fixed tag (README).
  workers: 1,
  use: { baseURL: process.env.APP_URL ?? 'http://localhost:3000' },
})
