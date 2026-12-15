// Playwright fixture: gives each test a `mail` client.
//
//   import { test as base, expect } from '@playwright/test'
//   import { mailFixtures } from 'mailutils/playwright'
//   const test = base.extend(mailFixtures)
//
//   test('sign up', async ({ page, mail }) => {
//     const inbox = await mail.inbox('signup+e2e')
//     ...
//     const code = await inbox.otp()
//   })
//
// It doesn't import @playwright/test itself, so it works with whichever
// version your project has.
import { createClient } from './index.js'

export { createClient, MailutilsError } from './index.js'

/** Fixtures for test.extend(), with options passed to createClient(). */
export function mailutilsFixtures(options = {}) {
  return {
    // Playwright reads the first argument's pattern, so it must stay `{}`.
    mail: async ({}, use) => {
      await use(createClient(options))
    },
  }
}

export const mailFixtures = mailutilsFixtures()
