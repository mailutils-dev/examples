# Playwright: test a password-reset email

A Playwright test that asks an app for a password reset, reads the reset link
from the email with [mailutils.dev](https://mailutils.dev/?utm_source=github&utm_medium=referral&utm_campaign=tutorial-playwright-reset),
follows it, sets a new password and signs in. Plain HTTP, no SDK.

The tutorial that walks through it:
https://mailutils.dev/blog/playwright-test-password-reset-email?utm_source=github&utm_medium=referral&utm_campaign=tutorial-playwright-reset

| Path | What it is |
| --- | --- |
| `app/` | A small demo app: sign up, sign in, "forgot password", reset link. Sends mail through the mailutils.dev SMTP sandbox. Demo only: passwords are plain text in memory. |
| `tests/mail.ts` | `projectDomain()` and `waitForEmail()`: `GET /v1/project` and `GET /v1/messages/wait`. |
| `tests/password-reset.spec.ts` | One test: the reset works, the old password stops working, and the link can't be used twice. |

## Run it

You need Node.js 20 or later and a Full access API key
(Account > API keys on mailutils.dev; a Read-only key can't send, a Test key can't read).

```sh
export MAILUTILS_API_KEY=<your key>

# terminal 1, in this folder: the demo app on http://localhost:3000
cd app && npm install && npm start

# terminal 2, in this folder, with MAILUTILS_API_KEY exported again
npm install && npx playwright install chromium && npx playwright test
```

| Variable | Default |
| --- | --- |
| `MAILUTILS_API_KEY` | required (app and tests) |
| `MAILUTILS_API_URL` | `https://api.mailutils.dev` (tests) |
| `APP_URL` | `http://localhost:3000` (tests; also the base of the link in the email) |
| `PORT`, `HOST` | `3000`, `127.0.0.1` (app) |
| `SMTP_HOST`, `SMTP_PORT` | `smtp.mailutils.dev`, `2525` (app) |

The test uses the fixed address `reset+e2e@<project>.mailutils.dev` and ask only for
email that arrived after the test started (`since`), so repeated runs don't use up
new `+tags`. Plans limit new tags a month (Free 5, Pro 20, Growth 50, Team
unlimited). Each run sends one email. If you run tests in parallel, give each
worker its own fixed tag. `since` uses your machine's clock, so keep it in sync.

The examples repo uses two inbox names between all its examples (`signup` and `reset`),
which is exactly the Free plan's limit. A third name in the same month is refused (SMTP 452,
"Inbox limit reached"). Reuse a name and vary only the tag.

Don't publish `test-results/` or `playwright-report/` from a failed run: a network error
writes the request headers, API key included, into them.

MIT license, like the rest of the examples repo.
