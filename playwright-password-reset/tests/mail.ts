// A small helper around GET /v1/messages/wait. No SDK: plain HTTP.
import { expect, type APIRequestContext } from '@playwright/test'

const api = process.env.MAILUTILS_API_URL ?? 'https://api.mailutils.dev'
const headers = { Authorization: `Bearer ${process.env.MAILUTILS_API_KEY}` }

type Email = {
  subject: string
  to: string
  otp: string
  primary_link: string
  links: { url: string; text?: string; kind: string }[]
  text?: string
  html?: string
}

// Your project's email domain, e.g. "acme.mailutils.dev".
export async function projectDomain(request: APIRequestContext): Promise<string> {
  const res = await request.get(`${api}/v1/project`, { headers })
  expect(res.ok(), `GET /v1/project returned ${res.status()}: check MAILUTILS_API_KEY`).toBeTruthy()
  return (await res.json()).domain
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
    headers,
    params: { to, since, timeout },
    timeout: (timeout + 10) * 1000, // let the API answer 408 before Playwright gives up
  })
  expect(
    res.ok(),
    res.status() === 408
      ? `No email to ${to} within ${timeout} s. Did the app send it? Check the inbox at mailutils.dev.`
      : `GET /v1/messages/wait returned ${res.status()}: ${await res.text()}`,
  ).toBeTruthy()
  return res.json()
}
