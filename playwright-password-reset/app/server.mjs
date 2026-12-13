// A tiny app with sign-up, sign-in and "forgot password", so the test has a
// reset email to read. Users live in memory and passwords are stored in plain
// text: this is a demo, do not copy the app, only the test.
//
// It sends through the mailutils.dev SMTP sandbox, so the email lands in your
// mailutils project instead of a real inbox.
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import nodemailer from 'nodemailer'

const port = Number(process.env.PORT ?? 3000)
const appUrl = process.env.APP_URL ?? `http://localhost:${port}`
const apiKey = process.env.MAILUTILS_API_KEY
if (!apiKey) {
  console.error('Set MAILUTILS_API_KEY to your mailutils.dev API key.')
  process.exit(1)
}

const mail = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? 'smtp.mailutils.dev',
  port: Number(process.env.SMTP_PORT ?? 2525),
  // Never send the API key without TLS. SMTP_INSECURE=true is only for a local
  // mailutils server without a certificate.
  requireTLS: process.env.SMTP_INSECURE !== 'true',
  auth: { user: 'mailutils', pass: apiKey }, // the username is ignored
})

const users = new Map() // email -> password
const resetTokens = new Map() // token -> { email, expires }
const TOKEN_LIFETIME_MS = 30 * 60 * 1000

const page = (body) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>Demo app</title></head><body>${body}</body></html>`
const escape = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

async function form(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  return new URLSearchParams(raw)
}

const signUpForm = `<h1>Create account</h1>
  <form method="post" action="/signup">
    <label>Email <input id="email" name="email" type="email" required></label>
    <label>Password <input id="password" name="password" type="password" required></label>
    <button id="create" type="submit">Create account</button>
  </form>
  <p><a href="/signin">Sign in</a></p>`

const signInForm = (error = '') => `<h1>Sign in</h1>${error}
  <form method="post" action="/signin">
    <label>Email <input id="email" name="email" type="email" required></label>
    <label>Password <input id="password" name="password" type="password" required></label>
    <button id="sign-in" type="submit">Sign in</button>
  </form>
  <p><a id="forgot" href="/forgot">Forgot your password?</a></p>`

createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' })
    res.end(page(body))
  }
  const url = new URL(req.url, appUrl)
  try {
    if (req.method === 'GET' && url.pathname === '/') return send(200, signUpForm)

    // Create (or overwrite) an account. No email check, to keep the demo short.
    if (req.method === 'POST' && url.pathname === '/signup') {
      const f = await form(req)
      users.set(f.get('email') ?? '', f.get('password') ?? '')
      return send(200, `<h1 id="result">Account created.</h1><p><a href="/signin">Sign in</a></p>`)
    }

    if (req.method === 'GET' && url.pathname === '/signin') return send(200, signInForm())
    if (req.method === 'POST' && url.pathname === '/signin') {
      const f = await form(req)
      const email = f.get('email') ?? ''
      if (users.has(email) && users.get(email) === f.get('password')) {
        return send(200, `<h1 id="welcome">Welcome back, ${escape(email)}.</h1>`)
      }
      return send(401, signInForm(`<p id="error">Wrong email or password.</p>`))
    }

    // Step 1: ask for a reset link. Same page text whether or not the account
    // exists. A real app should also send the email in the background (so the
    // response time doesn't give it away) and cancel a user's other reset links
    // when the password changes.
    if (req.method === 'GET' && url.pathname === '/forgot') {
      return send(200, `<h1>Reset your password</h1>
        <form method="post" action="/forgot">
          <label>Email <input id="email" name="email" type="email" required></label>
          <button id="send-link" type="submit">Send reset link</button>
        </form>`)
    }
    if (req.method === 'POST' && url.pathname === '/forgot') {
      const email = (await form(req)).get('email') ?? ''
      if (users.has(email)) {
        const token = randomBytes(24).toString('hex')
        resetTokens.set(token, { email, expires: Date.now() + TOKEN_LIFETIME_MS })
        const link = `${appUrl}/reset?token=${token}`
        await mail.sendMail({
          from: 'Demo app <no-reply@demo-app.example>',
          to: email,
          subject: 'Reset your password',
          text: `Someone asked to reset the password for ${email}.\n\nReset it here (the link works once, for 30 minutes):\n${link}\n\nIf this wasn't you, ignore this email.`,
          html: `<p>Someone asked to reset the password for ${escape(email)}.</p>
            <p><a href="${link}">Reset your password</a></p>
            <p>The link works once, for 30 minutes. If this wasn't you, ignore this email.</p>`,
        })
      }
      return send(200, `<h1 id="result">If that account exists, we sent a reset link.</h1>`)
    }

    // Step 2: the link from the email opens the new-password form.
    if (url.pathname === '/reset') {
      const f = req.method === 'POST' ? await form(req) : null
      const token = url.searchParams.get('token') ?? f?.get('token')
      const entry = resetTokens.get(token ?? '')
      if (!entry || entry.expires < Date.now()) {
        return send(400, `<h1 id="result">This reset link is invalid or has expired.</h1>`)
      }
      if (req.method === 'GET') {
        return send(200, `<h1>Choose a new password</h1>
          <form method="post" action="/reset">
            <input type="hidden" name="token" value="${escape(token)}">
            <label>New password <input id="new-password" name="password" type="password" required></label>
            <button id="save" type="submit">Save password</button>
          </form>`)
      }
      if (req.method === 'POST') {
        users.set(entry.email, f.get('password') ?? '')
        resetTokens.delete(token) // one use only
        return send(200, `<h1 id="result">Password changed.</h1><p><a href="/signin">Sign in</a></p>`)
      }
    }
    send(404, '<h1>Not found</h1>')
  } catch (err) {
    console.error(err)
    send(500, '<h1>Something went wrong</h1>')
  }
}).listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`Demo app on http://localhost:${port}`))
