/// <reference types="cypress" />
import type { Email } from './index.js'

export interface CypressInbox {
  address: string
  since: number
}

declare global {
  namespace Cypress {
    interface Chainable {
      /** Your project's email domain, such as "acme.mailutils.dev". */
      mailDomain(): Chainable<string>
      /** A test address on your domain; only email that arrives after this call counts. */
      mailInbox(localPart: string): Chainable<CypressInbox>
      waitForEmail(inbox: CypressInbox, timeout?: number): Chainable<Email>
      waitForEmail(address: string, since: number, timeout?: number): Chainable<Email>
      waitForOtp(inbox: CypressInbox, timeout?: number): Chainable<string>
      waitForOtp(address: string, since: number, timeout?: number): Chainable<string>
      waitForLink(inbox: CypressInbox, timeout?: number): Chainable<string>
      waitForLink(address: string, since: number, timeout?: number): Chainable<string>
    }
  }
}
