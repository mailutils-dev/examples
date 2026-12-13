import { test, expect } from '@playwright/test'
import { requireEnv, waitForEmail } from './mail'

// Your project's email domain, e.g. "acme.mailutils.dev" (a repository variable).
// One fixed address per run. To run jobs in parallel, give each job its own tag
// (MAILUTILS_TAG=ci-1, ci-2, ...): two jobs sharing a tag could read each
// other's code. The inbox name `signup` is shared with the other examples, so
// a Free account stays within its 2 inbox names.
let to: string
test.beforeAll(() => {
  requireEnv('MAILUTILS_API_KEY')
  to = `signup+${process.env.MAILUTILS_TAG ?? 'ci'}@${requireEnv('MAILUTILS_PROJECT_DOMAIN')}`
})

test('sign up with the code from the email', async ({ page, request }) => {
  await page.goto('/')
  await page.fill('#email', to)

  const since = Date.now() - 2000 // allows 2 s of clock difference with the server
  await page.click('#send-code')

  const email = await waitForEmail(request, to, since)
  expect(email.otp, 'the email had no code the API could find').toMatch(/^\d{6}$/)

  await page.fill('#code', email.otp)
  await page.click('#verify')
  await expect(page.locator('#result')).toContainText('is verified')
})
