const api = Cypress.expose('MAILUTILS_API_URL') || 'https://api.mailutils.dev'

describe('sign up', () => {
  it('signs up with the emailed code', () => {
    cy.env(['MAILUTILS_API_KEY']).then(({ MAILUTILS_API_KEY }) => {
      const headers = { Authorization: `Bearer ${MAILUTILS_API_KEY}` }

      cy.request({ url: `${api}/v1/project`, headers }).then(({ body: project }) => {
        // One fixed address for this test. `since` makes sure we read this run's
        // email, not one from an earlier run (it allows 2 s of clock difference).
        const to = `signup+e2e@${project.domain}`
        let since

        cy.visit('/')
        cy.get('#email').type(to)
        cy.then(() => {
          since = Date.now() - 2000
        })
        cy.get('#send-code').click()

        // Waits for the email to arrive (up to 30 s) and returns it with the code extracted.
        cy.then(() =>
          cy.request({
            url: `${api}/v1/messages/wait`,
            qs: { to, since, timeout: 30 },
            headers,
            timeout: 40000,
          }),
        ).then(({ body: email }) => {
          expect(email.subject).to.eq('Your sign-up code')
          cy.get('#code').type(email.otp)
          cy.get('#verify').click()
          cy.get('#result').should('contain', 'is verified')
        })
      })
    })
  })
})
