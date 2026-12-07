// A tiny app with a sign-up form that emails a 6-digit code, so the examples
// have something to test. In your own project, point the tests at your app.
//
// It sends through the mailutils.dev SMTP sandbox, so the email lands in your
// mailutils project instead of a real inbox.
import { createServer } from 'node:http'
import { randomInt } from 'node:crypto'
import nodemailer from 'nodemailer'

const port = Number(process.env.PORT ?? 3000)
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

const codes = new Map() // email -> code

const page = (body) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>Demo app</title></head><body>${body}</body></html>`
const escape = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

async function form(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  return new URLSearchParams(raw)
}

createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' })
    res.end(page(body))
  }
  try {
    if (req.method === 'GET' && req.url === '/') {
      return send(200, `<h1>Sign up</h1>
        <form method="post" action="/signup">
          <label>Email <input id="email" name="email" type="email" required></label>
          <button id="send-code" type="submit">Send code</button>
        </form>`)
    }
    if (req.method === 'POST' && req.url === '/signup') {
      const email = (await form(req)).get('email') ?? ''
      const code = String(randomInt(100000, 1000000))
      codes.set(email, code)
      await mail.sendMail({
        from: 'Demo app <no-reply@demo-app.example>',
        to: email,
        subject: 'Your sign-up code',
        text: `Your code is ${code}. It expires in 10 minutes.`,
      })
      return send(200, `<h1>Check your email</h1>
        <form method="post" action="/verify">
          <input type="hidden" name="email" value="${escape(email)}">
          <label>Code <input id="code" name="code" inputmode="numeric" required></label>
          <button id="verify" type="submit">Verify</button>
        </form>`)
    }
    if (req.method === 'POST' && req.url === '/verify') {
      const f = await form(req)
      const email = f.get('email') ?? ''
      if (codes.get(email) && codes.get(email) === f.get('code')) {
        codes.delete(email)
        return send(200, `<h1 id="result">Welcome! ${escape(email)} is verified.</h1>`)
      }
      return send(400, `<h1 id="result">Wrong code.</h1>`)
    }
    send(404, '<h1>Not found</h1>')
  } catch (err) {
    console.error(err)
    send(500, '<h1>Something went wrong</h1>')
  }
}).listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`Demo app on http://localhost:${port}`))
