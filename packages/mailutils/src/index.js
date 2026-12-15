// mailutils: wait for the emails your app sends in tests, and read the code or
// link from them. A thin client for the mailutils.dev REST API, with no
// dependencies. Needs Node.js 18 or later (it uses the built-in fetch).

const DEFAULT_API_URL = 'https://api.mailutils.dev'

// Allows for a small clock difference between the test machine and the server.
const CLOCK_SLACK_MS = 2000

export class MailutilsError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'MailutilsError'
    this.status = status
  }
}

function env(name) {
  return typeof process !== 'undefined' ? process.env?.[name] : undefined
}

/**
 * Creates a client. The key and API URL default to the MAILUTILS_API_KEY and
 * MAILUTILS_API_URL environment variables.
 */
export function createClient(options = {}) {
  const apiUrl = (options.apiUrl ?? env('MAILUTILS_API_URL') ?? DEFAULT_API_URL).replace(/\/+$/, '')
  const fetchImpl = options.fetch ?? globalThis.fetch
  let domainPromise

  function apiKey() {
    const key = options.apiKey ?? env('MAILUTILS_API_KEY')
    if (!key) {
      throw new MailutilsError(
        'MAILUTILS_API_KEY is empty. Create a key under Account > API keys on mailutils.dev. ' +
          'In GitHub Actions, add it under Settings > Secrets and variables > Actions. ' +
          'Secrets are not available to pull requests from forks.',
      )
    }
    return key
  }

  async function get(path, params = {}, timeoutMs = 30_000) {
    const url = new URL(apiUrl + path)
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    }
    const res = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${apiKey()}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (res.ok) return res.json()
    const body = await res.text().catch(() => '')
    if (res.status === 401) {
      throw new MailutilsError('The API rejected MAILUTILS_API_KEY (401). Check the key.', 401)
    }
    throw new MailutilsError(`GET ${path} returned ${res.status}: ${body}`, res.status)
  }

  /** Your project's email domain, such as "acme.mailutils.dev". Fetched once. */
  function domain() {
    if (options.domain ?? env('MAILUTILS_PROJECT_DOMAIN')) {
      return Promise.resolve(options.domain ?? env('MAILUTILS_PROJECT_DOMAIN'))
    }
    domainPromise ??= get('/v1/project').then((p) => p.domain)
    domainPromise.catch(() => (domainPromise = undefined))
    return domainPromise
  }

  /** The full project, from GET /v1/project. */
  function project() {
    return get('/v1/project')
  }

  /**
   * Waits for an email that matches the filter and returns the newest one.
   * `since` is Unix ms or a Date; `timeout` is in seconds (the API allows up to 60).
   */
  function waitFor(filter = {}) {
    const { timeout = 30, since, ...rest } = filter
    const params = {
      ...rest,
      since: since instanceof Date ? since.getTime() : since,
      timeout,
    }
    const promise = get('/v1/messages/wait', params, (timeout + 10) * 1000).catch((err) => {
      if (err instanceof MailutilsError && err.status === 408) {
        const who = filter.to ?? Object.entries(rest).map(([k, v]) => `${k}=${v}`).join(', ')
        throw new MailutilsError(
          `No email to ${who || 'the project'} within ${timeout} s. ` +
            'Either the app did not send it, or it went to another address. Check the inbox at mailutils.dev.',
          408,
        )
      }
      throw err
    })
    return emailRequest(promise, filter.to)
  }

  /**
   * A test address on your project's domain, such as inbox('signup+e2e') for
   * signup+e2e@acme.mailutils.dev. It only waits for email that arrives after
   * it was created, or after the last reset().
   */
  async function inbox(localPart) {
    if (!localPart || localPart.includes('@')) {
      throw new MailutilsError(`inbox() takes the part before the @, such as "signup+e2e". Got "${localPart}".`)
    }
    const address = `${localPart}@${await domain()}`
    let since = Date.now() - CLOCK_SLACK_MS
    return {
      address,
      get since() {
        return since
      },
      /** Only wait for email that arrives from now on. Call it before your app sends the next email. */
      reset() {
        since = Date.now() - CLOCK_SLACK_MS
      },
      waitFor(opts = {}) {
        return waitFor({ since, ...opts, to: address })
      },
      otp(opts) {
        return this.waitFor(opts).otp()
      },
      link(opts) {
        return this.waitFor(opts).link()
      },
    }
  }

  return { apiUrl, domain, project, waitFor, inbox }
}

// A promise for an email, with shortcuts for the parts tests usually need.
function emailRequest(promise, to) {
  const where = to ? ` to ${to}` : ''
  return {
    then: (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected),
    catch: (onRejected) => promise.catch(onRejected),
    finally: (onFinally) => promise.finally(onFinally),
    async otp() {
      const email = await promise
      if (!email.otp) {
        throw new MailutilsError(`The email${where} ("${email.subject}") has no one-time code the API could find.`)
      }
      return email.otp
    },
    async link() {
      const email = await promise
      if (!email.primary_link) {
        throw new MailutilsError(`The email${where} ("${email.subject}") has no link the API could find.`)
      }
      return email.primary_link
    },
  }
}
