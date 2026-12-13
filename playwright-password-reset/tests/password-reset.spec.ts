import { test, expect } from '@playwright/test'
import { projectDomain, waitForEmail } from './mail'

const oldPassword = 'old-password-123'
const newPassword = 'new-password-456'

// One fixed address, reused on every run. `since` picks out this run's email.
let to: string
test.beforeAll(async ({ request }) => {
  to = `reset+e2e@${await projectDomain(request)}`
})

// Create the account the test will reset. Needs no email, so it costs no quota.
async function createAccount(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.fill('#email', to)
  await page.fill('#password', oldPassword)
  await page.click('#create')
  await expect(page.locator('#result')).toHaveText('Account created.')
}

async function requestResetEmail(page: import('@playwright/test').Page) {
  const since = Date.now() - 2000 // taken before the form is opened; allows 2 s of clock difference
  await page.goto('/forgot')
  await page.fill('#email', to)
  await page.click('#send-link')
  await expect(page.locator('#result')).toContainText('we sent a reset link')
  return since
}

test('reset the password from the emailed link', async ({ page, request }) => {
  await createAccount(page)
  const since = await requestResetEmail(page)

  const email = await waitForEmail(request, to, since)
  expect(email.subject).toBe('Reset your password')
  expect(email.primary_link, 'no reset link found in the email').toContain('/reset?token=')

  await page.goto(email.primary_link)
  await page.fill('#new-password', newPassword)
  await page.click('#save')
  await expect(page.locator('#result')).toHaveText('Password changed.')

  // The new password works...
  await page.goto('/signin')
  await page.fill('#email', to)
  await page.fill('#password', newPassword)
  await page.click('#sign-in')
  await expect(page.locator('#welcome')).toContainText(to)

  // ...and the old one doesn't.
  await page.goto('/signin')
  await page.fill('#email', to)
  await page.fill('#password', oldPassword)
  await page.click('#sign-in')
  await expect(page.locator('#error')).toBeVisible()

  // The same link must not work twice.
  await page.goto(email.primary_link)
  await expect(page.locator('#result')).toContainText('invalid or has expired')
})
