import { test as base, expect } from '@playwright/test'
import { mailFixtures, type MailFixtures } from 'mailutils/playwright'

// Adds a `mail` client to every test. It reads MAILUTILS_API_KEY.
const test = base.extend<MailFixtures>(mailFixtures)

test('sign up with the emailed code', async ({ page, mail }) => {
  // One fixed address for this test, on your project's domain. The inbox only
  // waits for email that arrives after this line, so an email left from an
  // earlier run is never mistaken for this one.
  const inbox = await mail.inbox('signup+e2e')

  await page.goto('/')
  await page.fill('#email', inbox.address)
  await page.click('#send-code')

  // Waits for the email (up to 30 s) and returns the code the API found in it.
  const email = await inbox.waitFor()
  expect(email.subject).toBe('Your sign-up code')

  await page.fill('#code', email.otp!)
  await page.click('#verify')
  await expect(page.locator('#result')).toContainText('is verified')
})
