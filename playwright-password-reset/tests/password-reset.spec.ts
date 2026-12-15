import { test as base, expect, type Page } from '@playwright/test'
import { mailFixtures, type Inbox, type MailFixtures } from 'mailutils/playwright'

// Adds a `mail` client to every test. It reads MAILUTILS_API_KEY.
const test = base.extend<MailFixtures>(mailFixtures)

const oldPassword = 'old-password-123'
const newPassword = 'new-password-456'

// Create the account the test will reset. Needs no email, so it costs no quota.
async function createAccount(page: Page, to: string) {
  await page.goto('/')
  await page.fill('#email', to)
  await page.fill('#password', oldPassword)
  await page.click('#create')
  await expect(page.locator('#result')).toHaveText('Account created.')
}

async function requestResetEmail(page: Page, inbox: Inbox) {
  inbox.reset() // only the email sent from here on counts
  await page.goto('/forgot')
  await page.fill('#email', inbox.address)
  await page.click('#send-link')
  await expect(page.locator('#result')).toContainText('we sent a reset link')
}

test('reset the password from the emailed link', async ({ page, mail }) => {
  // One fixed address, reused on every run. The inbox only waits for email
  // that arrives after reset(), so an earlier run's email never counts.
  const inbox = await mail.inbox('reset+e2e')
  const to = inbox.address

  await createAccount(page, to)
  await requestResetEmail(page, inbox)

  const email = await inbox.waitFor()
  expect(email.subject).toBe('Reset your password')
  const link = email.primary_link!
  expect(link, 'no reset link found in the email').toContain('/reset?token=')

  await page.goto(link)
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
  await page.goto(link)
  await expect(page.locator('#result')).toContainText('invalid or has expired')
})
