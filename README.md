# mailutils.dev test framework examples

End-to-end tests of an email sign-up with
[mailutils.dev](https://mailutils.dev/?utm_source=github&utm_medium=referral&utm_campaign=examples):
the test signs up with a test address, waits for the email, reads the one-time
code and finishes the sign-up.

| Folder | Framework | Language |
| --- | --- | --- |
| [playwright](playwright) | Playwright | TypeScript |
| [cypress](cypress) | Cypress 16 | JavaScript |
| [selenium-python](selenium-python) | Selenium with pytest | Python |
| [demo-app](demo-app) | A tiny app with a sign-up form, for the tests to run against | Node.js |
| [packages/mailutils](packages/mailutils) | The `mailutils` npm package: a Playwright fixture and Cypress commands the examples use | JavaScript |

Tutorials, each with its own folder:

| Folder | What it tests | Tutorial |
| --- | --- | --- |
| [playwright-password-reset](playwright-password-reset) | Password reset email in Playwright: read the link, set a new password, sign in (has its own small app) | [Test a password reset email in Playwright](https://mailutils.dev/blog/playwright-test-password-reset-email?utm_source=github&utm_medium=referral&utm_campaign=tutorial-playwright-reset) |
| [cypress](cypress) | Sign-up email verification in Cypress: read the code, type it in | [Test sign-up email verification in Cypress](https://mailutils.dev/blog/cypress-email-verification-test?utm_source=github&utm_medium=referral&utm_campaign=tutorial-cypress-signup) |
| [github-actions-otp](github-actions-otp) | Reading an OTP from email in CI, with the [GitHub Actions workflow](.github/workflows/github-actions-otp.yml) | [Read an OTP from email in GitHub Actions](https://mailutils.dev/blog/github-actions-email-otp-test?utm_source=github&utm_medium=referral&utm_campaign=tutorial-ci-otp) |

The JavaScript examples use the [`mailutils`](packages/mailutils) package
(a Playwright fixture and Cypress commands). The Selenium example calls the API
with plain HTTP. The examples install the package from this repo
(`file:../packages/mailutils`), so they always test the current code. Either
way, each test does the same four steps:

1. `GET /v1/project` for your project's email domain, then use the address
   `signup+e2e@<project>.mailutils.dev`, and note the time as `since`.
2. Fill in the sign-up form with that address.
3. `GET /v1/messages/wait?to=<address>&since=<time>`: it waits for this run's
   email (up to 30 s here) and returns it with `otp`, `primary_link` and the body.
4. Type `otp` into the form and check the sign-up worked.

## Run them

You need Node.js 22 or later, and Python 3.10 or later for Selenium.

1. Create a **Full access** API key under Account > API keys on
   [mailutils.dev](https://mailutils.dev/?utm_source=github&utm_medium=referral&utm_campaign=examples).
   The demo app sends with it and the tests read with it. A Read-only key can't
   send, and a Test-environment key can't read.

   ```sh
   git clone https://github.com/mailutils-dev/examples.git && cd examples
   export MAILUTILS_API_KEY=<your key>
   ```

2. Start the demo app. It sends its email through the mailutils.dev SMTP
   sandbox (`smtp.mailutils.dev:2525`, over TLS, with your API key as the
   password).

   ```sh
   cd demo-app && npm install && npm start    # http://localhost:3000
   ```

3. In another terminal, with `MAILUTILS_API_KEY` set, run one of the tests:

   ```sh
   # Playwright
   cd playwright && npm install && npx playwright install chromium && npx playwright test

   # Cypress
   cd cypress && npm install && npx cypress run

   # Selenium (Chrome must be installed; Selenium finds the driver itself)
   cd selenium-python && python -m venv .venv && . .venv/bin/activate \
     && pip install -r requirements.txt && pytest
   ```

   On Windows, activate the venv with `.venv\Scripts\activate` instead.

## Use them with your own app

- Set `APP_URL` to your app (default `http://localhost:3000`).
- Change the selectors (`#email`, `#send-code`, `#code`, `#verify`, `#result`)
  to match your forms.
- Point your app's outgoing mail at the SMTP sandbox in test and staging. Or
  send to your project's domain normally: any address at
  `<project>.mailutils.dev` lands in your project.
- For a magic link instead of a code, open `email.primary_link` in the browser
  instead of typing `email.otp`.

The tests use one fixed address per test, `signup+e2e@…`, and the `since`
filter to pick this run's email. Plans limit how many different `+tags` can
receive mail each month (Free 5, Pro 20, Growth 50, Team unlimited), so a new
random tag on every run would use them up quickly. If tests run in parallel,
give each worker its own fixed tag, such as `signup+e2e-1`. `since` comes from
the machine running the test, so keep its clock in sync (2 s of difference is
allowed).

| Variable | Default |
| --- | --- |
| `MAILUTILS_API_KEY` | required |
| `MAILUTILS_API_URL` | `https://api.mailutils.dev` |
| `APP_URL` | `http://localhost:3000` |
| `PORT`, `HOST` | `3000`, `127.0.0.1` (demo app only; `HOST=0.0.0.0` in Docker) |
| `SMTP_HOST`, `SMTP_PORT` | `smtp.mailutils.dev`, `2525` (demo app only) |

Full API documentation: https://mailutils.dev/docs?utm_source=github&utm_medium=referral&utm_campaign=examples

For AI agents (Claude Code and others), see the mailutils agent skill at
[github.com/mailutils-dev/skills](https://github.com/mailutils-dev/skills).

## License

MIT. See [LICENSE](LICENSE).
