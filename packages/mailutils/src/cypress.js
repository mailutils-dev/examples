// Cypress commands. Add one line to cypress/support/e2e.js:
//
//   import 'mailutils/cypress'
//
// Then in a test:
//
//   cy.mailInbox('signup+e2e').then((inbox) => {
//     cy.get('#email').type(inbox.address)
//     cy.get('#send-code').click()
//     cy.waitForOtp(inbox).then((code) => cy.get('#code').type(code))
//   })
//
// The API key is read with cy.env(['MAILUTILS_API_KEY']), so set it under
// `env` in cypress.config.js. MAILUTILS_API_URL and MAILUTILS_PROJECT_DOMAIN
// are optional and read with Cypress.expose().

const CLOCK_SLACK_MS = 2000

function apiUrl() {
  return (Cypress.expose('MAILUTILS_API_URL') || 'https://api.mailutils.dev').replace(/\/+$/, '')
}

// Runs fn(headers) with the Authorization header. The key stays out of the
// browser until cy.env() asks for it.
function withKey(fn) {
  return cy.env(['MAILUTILS_API_KEY']).then(({ MAILUTILS_API_KEY }) => {
    if (!MAILUTILS_API_KEY) {
      throw new Error(
        'MAILUTILS_API_KEY is empty. Export it before running Cypress, and add it under `env` in cypress.config.js.',
      )
    }
    return fn({ Authorization: `Bearer ${MAILUTILS_API_KEY}` })
  })
}

// Yields your project's email domain, e.g. "acme.mailutils.dev".
Cypress.Commands.add('mailDomain', () => {
  const fixed = Cypress.expose('MAILUTILS_PROJECT_DOMAIN')
  if (fixed) return cy.wrap(fixed, { log: false })
  return withKey((headers) =>
    cy.request({ url: `${apiUrl()}/v1/project`, headers, failOnStatusCode: false, log: false }),
  )
    .then((res) => {
      expect(res.status, 'GET /v1/project (a 401 means a wrong or missing API key)').to.eq(200)
    })
    .its('body.domain', { log: false })
})

// Yields { address, since } for a test address on your project's domain.
// `since` is now, so only email that arrives after this call counts.
Cypress.Commands.add('mailInbox', (localPart) =>
  cy.mailDomain().then((domain) => ({
    address: `${localPart}@${domain}`,
    since: Date.now() - CLOCK_SLACK_MS,
  })),
)

// Waits for an email and yields the newest one:
// { subject, otp, primary_link, links, text, html, ... }.
// Takes an inbox from cy.mailInbox(), or an address and a `since` (Unix ms).
Cypress.Commands.add('waitForEmail', (inboxOrAddress, since, timeout = 30) => {
  const to = typeof inboxOrAddress === 'string' ? inboxOrAddress : inboxOrAddress.address
  if (typeof inboxOrAddress !== 'string') {
    timeout = typeof since === 'number' ? since : timeout
    since = inboxOrAddress.since
  }
  return withKey((headers) =>
    cy.request({
      url: `${apiUrl()}/v1/messages/wait`,
      qs: { to, since, timeout },
      headers,
      failOnStatusCode: false,
      timeout: (timeout + 10) * 1000, // let the API answer 408 before Cypress gives up
    }),
  )
    .then((res) => {
      const why =
        res.status === 408
          ? `No email to ${to} within ${timeout} s. Did the app send it? Check the inbox at mailutils.dev.`
          : `GET /v1/messages/wait returned ${res.status}: ${JSON.stringify(res.body)}`
      expect(res.status, why).to.eq(200)
    })
    .its('body')
})

// Waits for an email and yields its one-time code.
Cypress.Commands.add('waitForOtp', (inboxOrAddress, since, timeout) =>
  cy.waitForEmail(inboxOrAddress, since, timeout).then((email) => {
    expect(email.otp, `a one-time code in "${email.subject}"`).to.be.a('string').and.not.be.empty
    return email.otp
  }),
)

// Waits for an email and yields its main link.
Cypress.Commands.add('waitForLink', (inboxOrAddress, since, timeout) =>
  cy.waitForEmail(inboxOrAddress, since, timeout).then((email) => {
    expect(email.primary_link, `a link in "${email.subject}"`).to.be.a('string').and.not.be.empty
    return email.primary_link
  }),
)
