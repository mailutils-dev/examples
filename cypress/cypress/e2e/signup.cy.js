describe('sign up with email verification', () => {
  // Fills in the form with a fixed test address and clicks "Send code".
  // Yields the inbox; it only counts email that arrives after this point, so
  // an email left from an earlier run is never mistaken for this one.
  function requestCode() {
    return cy.mailInbox('signup+e2e').then((inbox) => {
      cy.visit('/')
      cy.get('#email').type(inbox.address)
      cy.get('#send-code').click()
      return cy.wrap(inbox, { log: false })
    })
  }

  it('signs up with the emailed code', () => {
    requestCode().then((inbox) => {
      cy.waitForEmail(inbox).then((email) => {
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
