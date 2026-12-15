# mailutils

Wait for the emails your app sends in end-to-end tests, and read the one-time
code or link from them. A small client for
[mailutils.dev](https://mailutils.dev/?utm_source=npm&utm_medium=referral&utm_campaign=sdk),
with a Playwright fixture and Cypress commands. No dependencies.

```sh
npm install --save-dev mailutils
export MAILUTILS_API_KEY=<your key>   # Account > API keys on mailutils.dev
```

## Playwright

```ts
import { test as base, expect } from '@playwright/test'
import { mailFixtures, type MailFixtures } from 'mailutils/playwright'

const test = base.extend<MailFixtures>(mailFixtures)

test('sign up with the emailed code', async ({ page, mail }) => {
  const inbox = await mail.inbox('signup+e2e') // signup+e2e@<your project>.mailutils.dev

  await page.goto('/signup')
  await page.fill('#email', inbox.address)
  await page.click('#send-code')

  await page.fill('#code', await inbox.otp())
  await page.click('#verify')
  await expect(page.locator('#result')).toContainText('is verified')
})
```

For a magic link or a reset link, use `await inbox.link()`. For the whole email
(subject, text, html, links), use `await inbox.waitFor()`.

## Cypress

In `cypress/support/e2e.js`:

```js
import 'mailutils/cypress'
```

In `cypress.config.js`, pass the key so `cy.env()` can read it:

```js
env: { MAILUTILS_API_KEY: process.env.MAILUTILS_API_KEY },
```

In a test:

```js
cy.mailInbox('signup+e2e').then((inbox) => {
  cy.visit('/signup')
  cy.get('#email').type(inbox.address)
  cy.get('#send-code').click()
  cy.waitForOtp(inbox).then((code) => cy.get('#code').type(code))
})
```

Commands: `cy.mailDomain()`, `cy.mailInbox(name)`, `cy.waitForEmail(inbox)`,
`cy.waitForOtp(inbox)`, `cy.waitForLink(inbox)`. The `waitFor…` commands also
take `(address, since)` with `since` in Unix ms.

## Any other test runner

```js
import { createClient } from 'mailutils'

const mail = createClient() // reads MAILUTILS_API_KEY
const inbox = await mail.inbox('signup+e2e')
// ...make your app send the email to inbox.address...
const code = await inbox.otp()
```

`mail.waitFor({ to, inbox, tag, q, since, timeout })` waits for any email that
matches, and you can chain `.otp()` or `.link()` on it.

## How waiting works

- An inbox only waits for email that arrives **after it was created**, so an
  email left from an earlier run is never mistaken for this one. If one test
  makes the app send two emails to the same address, call `inbox.reset()` just
  before the action that sends the second one.
- It waits up to 30 seconds by default (`inbox.otp({ timeout: 60 })` for up to
  60). If nothing arrives, the error says which address it waited on.
- Use one fixed address per test, such as `signup+e2e`. If tests run in
  parallel, give each worker its own, such as `signup+e2e-1`.

## Settings

| Option | Environment variable | Default |
| --- | --- | --- |
| `apiKey` | `MAILUTILS_API_KEY` | required |
| `apiUrl` | `MAILUTILS_API_URL` | `https://api.mailutils.dev` |
| `domain` | `MAILUTILS_PROJECT_DOMAIN` | looked up with `GET /v1/project` |

Pass options to `createClient({ ... })`, or to
`mailutilsFixtures({ ... })` for Playwright.

Needs Node.js 18 or later. Full API documentation:
https://mailutils.dev/docs?utm_source=npm&utm_medium=referral&utm_campaign=sdk

## License

MIT
