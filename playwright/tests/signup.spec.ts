import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const api = process.env.MAILUTILS_API_URL ?? 'https://api.mailutils.dev'
const headers = { Authorization: `Bearer ${process.env.MAILUTILS_API_KEY}` }

test('sign up with the emailed code', async ({ page, request }) => {
  // A fresh address for this test run, at your project's domain.
  const project = await (await request.get(`${api}/v1/project`, { headers })).json()
  const to = `signup+${randomUUID().slice(0, 8)}@${project.domain}`

  await page.goto('/')
  await page.fill('#email', to)
  await page.click('#send-code')

  // Waits for the email to arrive (up to 30 s) and returns it with the code extracted.
  const res = await request.get(`${api}/v1/messages/wait`, {
    headers,
    params: { to, timeout: 30 },
    timeout: 40_000,
  })
  expect(res.ok()).toBeTruthy()
  const email = await res.json()
  expect(email.subject).toBe('Your sign-up code')

  await page.fill('#code', email.otp)
  await page.click('#verify')
  await expect(page.locator('#result')).toContainText('is verified')
})
