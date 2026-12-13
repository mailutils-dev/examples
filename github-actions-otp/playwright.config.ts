import { defineConfig } from '@playwright/test'

const baseURL = process.env.APP_URL ?? 'http://localhost:3000'

export default defineConfig({
  testDir: './tests',
  // The email wait can take up to 30 s, so the default 30 s test timeout is too short.
  timeout: 60_000,
  // No retries: a retry would send a second email and use more of your monthly quota.
  retries: 0,
  // One address, one test at a time.
  workers: 1,
  // In CI, print failures as GitHub annotations as well as in the log.
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL },
  // Starts the demo app for the run. In your own repo, change this to however
  // you start your app (or delete it and start the app in a workflow step).
  // The app inherits MAILUTILS_API_KEY from this process's environment.
  webServer: {
    command: 'npm --prefix ../demo-app start',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
