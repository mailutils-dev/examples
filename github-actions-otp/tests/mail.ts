// A small helper around GET /v1/messages/wait. No SDK: plain HTTP.
import { expect, type APIRequestContext } from '@playwright/test'

const api = process.env.MAILUTILS_API_URL ?? 'https://api.mailutils.dev'

// Fails with a message that says what to fix, instead of sending an empty header.
export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `${name} is empty. In GitHub Actions, add it under Settings > Secrets and variables > Actions ` +
        `(the key as a secret, the domain as a variable). Secrets are not available to pull requests from forks.`,
    )
  }
  return value
}

type Email = {
  subject: string
  to: string
  otp: string
  primary_link: string
  text?: string
}

// Waits for an email to `to` that arrived after `since` (Unix ms) and returns the
// newest one. The API answers 408 when nothing arrives within `timeout` seconds.
export async function waitForEmail(
  request: APIRequestContext,
  to: string,
  since: number,
  timeout = 30,
): Promise<Email> {
  const res = await request.get(`${api}/v1/messages/wait`, {
    headers: { Authorization: `Bearer ${requireEnv('MAILUTILS_API_KEY')}` },
    params: { to, since, timeout },
    timeout: (timeout + 10) * 1000, // let the API answer 408 before Playwright gives up
  })
  const reason =
    res.status() === 408
      ? `No email to ${to} within ${timeout} s. Either the app did not send it, or it was sent to another address.`
      : res.status() === 401
        ? 'The API rejected MAILUTILS_API_KEY (401). Check the secret.'
        : `GET /v1/messages/wait returned ${res.status()}: ${await res.text()}`
  expect(res.ok(), reason).toBeTruthy()
  return res.json()
}
