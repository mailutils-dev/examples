describe('sign up with email verification', () => {
  // One fixed address for every run. `since` picks out this run's email, so an
  // email left from an earlier run is never mistaken for it.
  let to

  before(() => {
    cy.mailDomain().then((domain) => {
      to = `signup+e2e@${domain}`
    })
  })

  // Fills in the form and clicks "Send code". Yields the time just before the click.
  function requestCode() {
    let since
    cy.visit('/')
    cy.get('#email').type(to)
    cy.then(() => {
      since = Date.now() - 2000 // allows 2 s of clock difference with the server
    })
    cy.get('#send-code').click()
    return cy.then(() => since)
  }

  it('signs up with the emailed code', () => {
    requestCode().then((since) => {
      cy.waitForEmail(to, since).then((email) => {
        expect(email.subject).to.eq('Your sign-up code')
        expect(email.otp, 'a 6-digit code was found in the email').to.match(/^\d{6}$/)
        cy.get('#code').type(email.otp)
        cy.get('#verify').click()
        cy.get('#result').should('contain', 'is verified')
      })
    })
  })

  it('rejects a wrong code', () => {
    // The app never generates 000000 (its codes start at 100000), so this needs
    // no email read. The app still sends one email, which counts toward your quota.
    requestCode()
    cy.get('#code').type('000000')
    cy.get('#verify').click()
    cy.get('#result').should('contain', 'Wrong code')
  })
})
