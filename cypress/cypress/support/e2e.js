// Two custom commands around the mailutils.dev REST API. No SDK: cy.request.
const api = Cypress.expose('MAILUTILS_API_URL') || 'https://api.mailutils.dev'

// Runs fn(headers) with the Authorization header. The key stays out of the
// browser until cy.env() asks for it.
function withKey(fn) {
  return cy.env(['MAILUTILS_API_KEY']).then(({ MAILUTILS_API_KEY }) => {
    if (!MAILUTILS_API_KEY) throw new Error('Set MAILUTILS_API_KEY before running Cypress')
    return fn({ Authorization: `Bearer ${MAILUTILS_API_KEY}` })
  })
}

// Yields your project's email domain, e.g. "acme.mailutils.dev".
Cypress.Commands.add('mailDomain', () =>
  withKey((headers) =>
    cy.request({ url: `${api}/v1/project`, headers, failOnStatusCode: false }),
  )
    .then((res) => {
      expect(res.status, 'GET /v1/project (a 401 means a wrong or missing API key)').to.eq(200)
    })
    .its('body.domain'),
)

// Waits for an email to `to` that arrived after `since` (Unix ms) and yields the
// newest one: { subject, otp, primary_link, links, text, html, ... }.
// The API answers 408 when nothing arrives within `timeout` seconds.
Cypress.Commands.add('waitForEmail', (to, since, timeout = 30) =>
  withKey((headers) =>
    cy.request({
      url: `${api}/v1/messages/wait`,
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
    .its('body'),
)
