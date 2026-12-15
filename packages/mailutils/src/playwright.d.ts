import type { ClientOptions, MailClient } from './index.js'
export * from './index.js'

/** The fixture type, for base.extend<MailFixtures>(mailFixtures). */
export type MailFixtures = { mail: MailClient }

type MailFixtureObject = {
  mail: (args: object, use: (client: MailClient) => Promise<void>) => Promise<void>
}

export function mailutilsFixtures(options?: ClientOptions): MailFixtureObject
export const mailFixtures: MailFixtureObject
