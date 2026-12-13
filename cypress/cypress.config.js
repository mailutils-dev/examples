const { defineConfig } = require('cypress')

module.exports = defineConfig({
  e2e: {
    baseUrl: process.env.APP_URL || 'http://localhost:3000',
    supportFile: 'cypress/support/e2e.js',
    video: false,
  },
  // Read in tests with cy.env(): kept out of the browser until asked for.
  env: {
    MAILUTILS_API_KEY: process.env.MAILUTILS_API_KEY,
  },
  // Not secret: read in tests with Cypress.expose().
  expose: {
    MAILUTILS_API_URL: process.env.MAILUTILS_API_URL,
  },
})
