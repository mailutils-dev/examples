# Read an OTP from email in GitHub Actions

A Playwright test that signs up in the demo app, reads the 6-digit code from the
email with [mailutils.dev](https://mailutils.dev/?utm_source=github&utm_medium=referral&utm_campaign=tutorial-ci-otp),
and a GitHub Actions workflow that runs it with the API key in a repository secret
and the project domain in a repository variable.

The tutorial that walks through it:
https://mailutils.dev/blog/github-actions-email-otp-test?utm_source=github&utm_medium=referral&utm_campaign=tutorial-ci-otp

## Where the workflow lives

GitHub only runs workflows from `.github/workflows/` at the **root of a repository**, so
the workflow for this folder is [`.github/workflows/github-actions-otp.yml`](../.github/workflows/github-actions-otp.yml)
at the root of this repo. Its paths assume this repo's layout: `demo-app/` and
`github-actions-otp/` side by side. In your own repo, keep the workflow at the root and
change or delete the `paths:` filters and the `working-directory` lines, change the
`webServer` command in `playwright.config.ts`, and delete the demo-app install step.

## Set up

1. In the repo: Settings > Secrets and variables > Actions.
   - Secret `MAILUTILS_API_KEY`: a Full access key from mailutils.dev (Account > API keys).
   - Variable `MAILUTILS_PROJECT_DOMAIN`: your project's email domain, for example `acme.mailutils.dev`.
     It isn't sensitive, so it's a variable: it then stays readable in error messages.
2. Push, or run the workflow by hand from the Actions tab (`workflow_dispatch`).

Pull requests from forks get no secrets from GitHub, so the workflow skips them.

The workflow doesn't upload `test-results/`, and you shouldn't either: on a network error
Playwright writes the request headers, API key included, into it.

## Run it on your machine

From the root of the examples repo:

```sh
export MAILUTILS_API_KEY=<your key> MAILUTILS_PROJECT_DOMAIN=<project>.mailutils.dev
(cd demo-app && npm install)
cd github-actions-otp && npm install && npx playwright install chromium && npx playwright test
```

Playwright starts `../demo-app` for the run (see `webServer` in the config). The test
uses the address `signup+ci@<project>.mailutils.dev`, so the examples repo uses only two
inbox names in total (`signup` and `reset`), which is the Free plan's limit.
