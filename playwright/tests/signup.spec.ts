import { test, expect } from '@playwright/test'

const api = process.env.MAILUTILS_API_URL ?? 'https://api.mailutils.dev'
const headers = { Authorization: `Bearer ${process.env.MAILUTILS_API_KEY}` }

test('sign up with the emailed code', async ({ page, request }) => {
  const res = await request.get(`${api}/v1/project`, { headers })
  expect(res.ok(), 'Check MAILUTILS_API_KEY').toBeTruthy()
  const project = await res.json()

  // One fixed address for this test. `since` makes sure we read this run's
  // email, not one from an earlier run (it allows 2 s of clock difference).
  const to = `signup+e2e@${project.domain}`
  const since = Date.now() - 2000

  await page.goto('/')
  await page.fill('#email', to)
  await page.click('#send-code')

  // Waits for the email to arrive (up to 30 s) and returns it with the code extracted.
  const wait = await request.get(`${api}/v1/messages/wait`, {
    headers,
    params: { to, since, timeout: 30 },
    timeout: 40_000,
  })
  expect(wait.ok(), 'No email arrived').toBeTruthy()
  const email = await wait.json()
  expect(email.subject).toBe('Your sign-up code')

  await page.fill('#code', email.otp)
  await page.click('#verify')
  await expect(page.locator('#result')).toContainText('is verified')
})
