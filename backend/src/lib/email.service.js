import nodemailer from 'nodemailer'

/**
 * Email delivery for the AASTU Laptop Gate Pass system.
 *
 * Provider priority (first configured wins):
 *   1. SMTP through Nodemailer (SMTP_HOST/SMTP_USER/SMTP_PASS) — used on our own server
 *   2. Brevo    (BREVO_API_KEY)
 *   3. Resend   (RESEND_API_KEY)
 *   4. SendGrid (SENDGRID_API_KEY)
 *
 * Render free web services block outbound traffic to SMTP ports 25, 465 and
 * 587, so SMTP is skipped there when an HTTPS provider is configured.
 */

let smtpTransporterCache = null

/** A login, or a host alone for a campus mail server that needs no login. */
function hasSmtp() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env
  return Boolean(SMTP_USER ? SMTP_PASS : SMTP_HOST && !SMTP_PASS && process.env.EMAIL_FROM)
}

export function getProvider() {
  const smtpReady = hasSmtp()
  if (smtpReady && !process.env.RENDER) return 'smtp'
  if (process.env.BREVO_API_KEY) return 'brevo'
  if (process.env.RESEND_API_KEY) return 'resend'
  if (process.env.SENDGRID_API_KEY) return 'sendgrid'
  if (smtpReady) return 'smtp'
  return null
}

function getFromAddress() {
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM

  const provider = getProvider()
  if (provider === 'resend') {
    // Resend's onboarding sender works without domain verification, but it can
    // only deliver to the Resend account owner. Set EMAIL_FROM to a verified
    // domain for real student emails.
    return 'AASTU ICT Security <onboarding@resend.dev>'
  }
  if (provider === 'sendgrid') {
    // SendGrid requires a verified Single Sender / domain.
    return 'AASTU ICT Security <no-reply@aastu.edu.et>'
  }
  return `"AASTU ICT Security" <${process.env.SMTP_USER}>`
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com'
  const port = parseInt(process.env.SMTP_PORT || '587', 10)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  const secure = process.env.SMTP_SECURE === 'true' || port === 465

  return {
    host,
    port,
    secure,
    pool: true,
    ...(user ? { auth: { user, pass } } : {}),
    connectionTimeout: 10000, // 10 seconds
    greetingTimeout: 10000,
    socketTimeout: 10000,
    ...(user && !secure ? { requireTLS: true } : {}),
  }
}

async function getSmtpTransporter() {
  if (!smtpTransporterCache) {
    const transporter = nodemailer.createTransport(getSmtpConfig())
    await transporter.verify()
    smtpTransporterCache = transporter
  }
  return smtpTransporterCache
}

/** Splits "Name <address>" into the form Brevo expects. */
function parseSender(from) {
  const match = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/)
  if (!match) return { email: from.trim() }
  return { ...(match[1] ? { name: match[1] } : {}), email: match[2].trim() }
}

async function sendViaBrevo(message) {
  if (!process.env.EMAIL_FROM) {
    throw Object.assign(new Error('Set EMAIL_FROM to a sender verified in Brevo.'), {
      code: 'EMAIL_NOT_CONFIGURED',
    })
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: parseSender(process.env.EMAIL_FROM),
      to: [{ email: message.to }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    }),
    signal: AbortSignal.timeout(10000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(`Brevo rejected the email (${response.status}): ${data.message || 'unknown error'}`)
  }
  return data
}

async function sendViaResend(message) {
  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)
  const { data, error } = await resend.emails.send({
    from: getFromAddress(),
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  })

  if (error) {
    throw new Error(`Resend rejected the email: ${error.message || JSON.stringify(error)}`)
  }
  return data
}

async function sendViaSendGrid(message) {
  const { default: sgMail } = await import('@sendgrid/mail')
  sgMail.setApiKey(process.env.SENDGRID_API_KEY)
  const [response] = await sgMail.send({
    from: getFromAddress(),
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  })
  return response
}

async function sendViaSmtp(message) {
  const transporter = await getSmtpTransporter()
  return transporter.sendMail({
    from: getFromAddress(),
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  })
}

export async function sendEmail(message) {
  const provider = getProvider()

  if (!provider) {
    throw Object.assign(
      new Error(
        'No email provider configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS (see DEPLOYMENT.md).'
      ),
      { code: 'EMAIL_NOT_CONFIGURED' }
    )
  }

  // SMTP is blocked on Render's free tier. Warn loudly instead of waiting for
  // the connection to time out silently in production.
  if (provider === 'smtp' && process.env.RENDER) {
    throw Object.assign(
      new Error(
        'SMTP is blocked on Render free web services. Set BREVO_API_KEY, RESEND_API_KEY or SENDGRID_API_KEY ' +
          'and EMAIL_FROM instead of SMTP credentials.'
      ),
      { code: 'SMTP_BLOCKED' }
    )
  }

  if (provider === 'brevo') return sendViaBrevo(message)
  if (provider === 'resend') return sendViaResend(message)
  if (provider === 'sendgrid') return sendViaSendGrid(message)
  return sendViaSmtp(message)
}

function buildOtpEmail(code) {
  return {
    subject: 'Activate your AASTU account',
    text: `Your activation code is: ${code}\n\nThis code expires in 5 minutes.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#0033A0">Activate your AASTU account</h2>
        <p>Use the code below to verify your institutional email address:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0033A0;padding:16px 0">${code}</div>
        <p style="color:#666;font-size:13px">This code expires in 5 minutes. If you did not request this, ignore this email.</p>
      </div>
    `,
  }
}

function buildVerificationEmail(code) {
  return {
    subject: 'Your AASTU password reset code',
    text: `Your password reset code is: ${code}\n\nThis code expires in 15 minutes.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#0033A0">AASTU Password Reset</h2>
        <p>Use the code below to reset your password:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0033A0;padding:16px 0">${code}</div>
        <p style="color:#666;font-size:13px">This code expires in 15 minutes. If you did not request a reset, ignore this email.</p>
      </div>
    `,
  }
}

/**
 * Sends an OTP activation email.
 * Used during the student account activation flow.
 */
export async function sendOtpEmail(to, code) {
  await sendEmail({ to, ...buildOtpEmail(code) })
}

/**
 * Sends a password-reset code email.
 */
export async function sendVerificationEmail(to, code) {
  await sendEmail({ to, ...buildVerificationEmail(code) })
}
