export interface Email {
  id: string
  subject: string
  to: string
  from?: string
  /** The one-time code found in the email, if any. */
  otp?: string
  initial_password?: string
  /** The main link in the email, such as a verify or reset link. */
  primary_link?: string
  links?: { url: string; text?: string; kind: string }[]
  text?: string
  html?: string
  [key: string]: unknown
}

export interface ClientOptions {
  /** Defaults to the MAILUTILS_API_KEY environment variable. */
  apiKey?: string
  /** Defaults to MAILUTILS_API_URL, then https://api.mailutils.dev. */
  apiUrl?: string
  /** Your project's domain. Defaults to MAILUTILS_PROJECT_DOMAIN, then GET /v1/project. */
  domain?: string
  fetch?: typeof fetch
}

export interface WaitFilter {
  /** The exact address. */
  to?: string
  inbox?: string
  tag?: string
  /** Full-text search. */
  q?: string
  /** Only email received after this time (Unix ms or a Date). */
  since?: number | Date
  /** Seconds to wait, up to 60. Default 30. */
  timeout?: number
}

/** A promise for an email, with shortcuts for its code and link. */
export interface EmailRequest extends PromiseLike<Email> {
  catch<T = never>(onRejected?: (reason: unknown) => T | PromiseLike<T>): Promise<Email | T>
  finally(onFinally?: () => void): Promise<Email>
  /** The one-time code. Throws if the email has none. */
  otp(): Promise<string>
  /** The main link. Throws if the email has none. */
  link(): Promise<string>
}

export interface Inbox {
  /** The full address, such as signup+e2e@acme.mailutils.dev. */
  readonly address: string
  /** Unix ms. Email received before this is ignored. */
  readonly since: number
  /** Only wait for email that arrives from now on. Call it before your app sends the next email. */
  reset(): void
  waitFor(options?: Omit<WaitFilter, 'to'>): EmailRequest
  otp(options?: Omit<WaitFilter, 'to'>): Promise<string>
  link(options?: Omit<WaitFilter, 'to'>): Promise<string>
}

export interface MailClient {
  readonly apiUrl: string
  domain(): Promise<string>
  project(): Promise<{ domain: string; [key: string]: unknown }>
  waitFor(filter?: WaitFilter): EmailRequest
  /** A test address on your domain: inbox('signup+e2e') is signup+e2e@<domain>. */
  inbox(localPart: string): Promise<Inbox>
}

export class MailutilsError extends Error {
  status?: number
}

export function createClient(options?: ClientOptions): MailClient
