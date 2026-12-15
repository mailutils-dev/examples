import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient, MailutilsError } from '../src/index.js'
import { mailFixtures } from '../src/playwright.js'

// A fake fetch that records requests and answers from a route table.
function fakeFetch(routes) {
  const calls = []
  const fetch = async (url, init) => {
    url = new URL(url)
    calls.push({ url, init })
    const [status, body] = routes[url.pathname] ?? [404, { error: 'not found' }]
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  }
  return { fetch, calls }
}

const email = { id: 'm1', subject: 'Your sign-up code', to: 'signup+e2e@acme.mailutils.dev', otp: '123456', primary_link: 'https://app/verify?t=1' }

test('inbox() builds the address from the project domain and waits with since', async () => {
  const { fetch, calls } = fakeFetch({
    '/v1/project': [200, { domain: 'acme.mailutils.dev' }],
    '/v1/messages/wait': [200, email],
  })
  const mail = createClient({ apiKey: 'k', fetch })
  const before = Date.now()
  const inbox = await mail.inbox('signup+e2e')
  assert.equal(inbox.address, 'signup+e2e@acme.mailutils.dev')
  assert.equal(await inbox.otp(), '123456')
  assert.equal(await inbox.link(), 'https://app/verify?t=1')

  const wait = calls.find((c) => c.url.pathname === '/v1/messages/wait')
  assert.equal(wait.url.searchParams.get('to'), 'signup+e2e@acme.mailutils.dev')
  assert.equal(wait.url.searchParams.get('timeout'), '30')
  const since = Number(wait.url.searchParams.get('since'))
  assert.ok(since <= before && since >= before - 3000, 'since is now minus the clock allowance')
  assert.equal(wait.init.headers.Authorization, 'Bearer k')
})

test('domain is fetched once and can be set without a request', async () => {
  const { fetch, calls } = fakeFetch({ '/v1/project': [200, { domain: 'acme.mailutils.dev' }] })
  const mail = createClient({ apiKey: 'k', fetch })
  await mail.domain()
  await mail.domain()
  assert.equal(calls.length, 1)

  const fixed = createClient({ apiKey: 'k', fetch, domain: 'x.mailutils.dev' })
  assert.equal(await fixed.domain(), 'x.mailutils.dev')
  assert.equal(calls.length, 1)
})

test('reset() moves since forward', async () => {
  const { fetch } = fakeFetch({})
  const inbox = await createClient({ apiKey: 'k', fetch, domain: 'd' }).inbox('a')
  const first = inbox.since
  await new Promise((r) => setTimeout(r, 5))
  inbox.reset()
  assert.ok(inbox.since > first)
})

test('waitFor() is awaitable and passes filters through', async () => {
  const { fetch, calls } = fakeFetch({ '/v1/messages/wait': [200, email] })
  const mail = createClient({ apiKey: 'k', fetch, apiUrl: 'https://local.test/' })
  const got = await mail.waitFor({ tag: 'e2e', since: new Date(1000), timeout: 5 })
  assert.equal(got.subject, 'Your sign-up code')
  const url = calls[0].url
  assert.equal(url.origin, 'https://local.test')
  assert.equal(url.searchParams.get('tag'), 'e2e')
  assert.equal(url.searchParams.get('since'), '1000')
  assert.equal(url.searchParams.get('timeout'), '5')
  assert.equal(url.searchParams.has('to'), false)
})

test('408 becomes a message that says what to check', async () => {
  const { fetch } = fakeFetch({ '/v1/messages/wait': [408, { error: 'timeout' }] })
  const mail = createClient({ apiKey: 'k', fetch })
  await assert.rejects(mail.waitFor({ to: 'a@b', timeout: 1 }), (err) => {
    assert.ok(err instanceof MailutilsError)
    assert.equal(err.status, 408)
    assert.match(err.message, /No email to a@b within 1 s/)
    return true
  })
})

test('401 says the key is wrong', async () => {
  const { fetch } = fakeFetch({ '/v1/project': [401, { error: 'unauthorized' }] })
  await assert.rejects(createClient({ apiKey: 'bad', fetch }).domain(), /rejected MAILUTILS_API_KEY/)
})

test('a missing key fails before any request', async () => {
  const { fetch, calls } = fakeFetch({})
  const saved = process.env.MAILUTILS_API_KEY
  delete process.env.MAILUTILS_API_KEY
  try {
    await assert.rejects(createClient({ fetch }).project(), /MAILUTILS_API_KEY is empty/)
    assert.equal(calls.length, 0)
  } finally {
    if (saved !== undefined) process.env.MAILUTILS_API_KEY = saved
  }
})

test('otp() fails clearly when the email has no code', async () => {
  const { fetch } = fakeFetch({ '/v1/messages/wait': [200, { ...email, otp: null }] })
  await assert.rejects(createClient({ apiKey: 'k', fetch }).waitFor({ to: 'a@b' }).otp(), /has no one-time code/)
})

test('inbox() rejects a full address', async () => {
  await assert.rejects(createClient({ apiKey: 'k', domain: 'd' }).inbox('a@b'), /part before the @/)
})

test('the Playwright fixture keeps the `{}` pattern Playwright needs', () => {
  assert.match(mailFixtures.mail.toString(), /^async \(\{\}, use\)/)
})
