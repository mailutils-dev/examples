import { test as base, expect } from '@playwright/test'
import { mailFixtures, type MailFixtures } from 'mailutils/playwright'

// Adds a `mail` client to every test. It reads MAILUTILS_API_KEY, and
// MAILUTILS_PROJECT_DOMAIN (a repository variable) so it needn't look up the domain.
const test = base.extend<MailFixtures>(mailFixtures)

// One fixed address per run. To run jobs in parallel, give each job its own tag
// (MAILUTILS_TAG=ci-1, ci-2, ...): two jobs sharing a tag could read each
// other's code. The inbox name `signup` is shared with the other examples, so
// a Free account stays within its 2 inbox names.
const tag = process.env.MAILUTILS_TAG ?? 'ci'

test('sign up with the code from the email', async ({ page, mail }) => {
  const inbox = await mail.inbox(`signup+${tag}`)

  await page.goto('/')
  await page.fill('#email', inbox.address)
  await page.click('#send-code')

  const code = await inbox.otp()
  expect(code, 'a 6-digit code').toMatch(/^\d{6}$/)

  await page.fill('#code', code)
  await page.click('#verify')
  await expect(page.locator('#result')).toContainText('is verified')
})
