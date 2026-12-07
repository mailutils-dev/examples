const api = Cypress.expose('MAILUTILS_API_URL') || 'https://api.mailutils.dev'

describe('sign up', () => {
  it('signs up with the emailed code', () => {
    cy.env(['MAILUTILS_API_KEY']).then(({ MAILUTILS_API_KEY }) => {
      const headers = { Authorization: `Bearer ${MAILUTILS_API_KEY}` }

      // A fresh address for this test run, at your project's domain.
      cy.request({ url: `${api}/v1/project`, headers }).then(({ body: project }) => {
        const to = `signup+${Cypress._.random(1e8)}@${project.domain}`

        cy.visit('/')
        cy.get('#email').type(to)
        cy.get('#send-code').click()

        // Waits for the email to arrive (up to 30 s) and returns it with the code extracted.
        cy.request({
          url: `${api}/v1/messages/wait`,
          qs: { to, timeout: 30 },
          headers,
          timeout: 40000,
        }).then(({ body: email }) => {
          expect(email.subject).to.eq('Your sign-up code')
          cy.get('#code').type(email.otp)
          cy.get('#verify').click()
          cy.get('#result').should('contain', 'is verified')
        })
      })
    })
  })
})
