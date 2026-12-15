# Cypress: sign-up email verification

A Cypress test that signs up with a test address, waits for the verification
email with [mailutils.dev](https://mailutils.dev/?utm_source=github&utm_medium=referral&utm_campaign=tutorial-cypress-signup),
types the code from it and checks the sign-up worked. It uses the Cypress
commands from the [`mailutils`](../packages/mailutils) package.

The tutorial that walks through it:
https://mailutils.dev/blog/cypress-email-verification-test?utm_source=github&utm_medium=referral&utm_campaign=tutorial-cypress-signup

| Path | What it is |
| --- | --- |
| `cypress/support/e2e.js` | `import 'mailutils/cypress'`, which adds `cy.mailInbox()`, `cy.waitForEmail()`, `cy.waitForOtp()` and `cy.waitForLink()`. |
| `cypress/e2e/signup.cy.js` | The tests: sign up with the emailed code, and reject a wrong code. |
| `cypress.config.js` | Base URL, and the API key read with `cy.env()`. |

## Run it

You need Node.js 22 or later (Cypress 16 requires it) and a Full access API key
(Account > API keys on mailutils.dev). The tests run against the demo app in
`../demo-app` of the examples repo.

```sh
export MAILUTILS_API_KEY=<your key>

# terminal 1, from the repo root: the demo app on http://localhost:3000
cd demo-app && npm install && npm start

# terminal 2, from the repo root, with MAILUTILS_API_KEY exported again
cd cypress && npm install && npx cypress run
```

If `npx cypress run` says the Cypress binary is missing, run `npx cypress install` once.

| Variable | Default |
| --- | --- |
| `MAILUTILS_API_KEY` | required |
| `MAILUTILS_API_URL` | `https://api.mailutils.dev` |
| `APP_URL` | `http://localhost:3000` |

The tests use the fixed address `signup+e2e@<project>.mailutils.dev` and ask only
for email that arrived after the test started (`since`), so repeated runs don't
use up new `+tags`. Plans limit new tags a month (Free 5, Pro 20, Growth 50, Team
unlimited). Each run sends two emails (one per test). If you run specs in
parallel, give each worker its own fixed tag. `since` uses your machine's clock,
so keep it in sync.

The examples repo uses two inbox names between all its examples (`signup` and `reset`),
which is exactly the Free plan's limit. A third name in the same month is refused (SMTP 452,
"Inbox limit reached"). Reuse a name and vary only the tag.
