import nodemailer from 'nodemailer'
import { Resend } from 'resend'

/**
 * Email delivery for the AASTU Laptop Gate Pass system.
 *
 * Provider priority (first configured wins):
 *   1. Resend   (RESEND_API_KEY)      — HTTPS API, works on Render free tier
 *   2. SendGrid (SENDGRID_API_KEY)    — HTTPS API, works on Render free tier
 *   3. SMTP     (SMTP_USER/SMTP_PASS) — local development only
 *
 * Render free web services block outbound traffic to SMTP ports 25, 465 and
 * 587, so an HTTPS provider (Resend/SendGrid) is required in production.
 */

let smtpTransporterCache = null

function getProvider() {
  if (process.env.RESEND_API_KEY) return 'resend'
  if (process.env.SENDGRID_API_KEY) return 'sendgrid'
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return 'smtp'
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

function getEmailProvider() {
  if (process.env.RESEND_API_KEY) {
    return 'resend'
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return 'smtp'
  }

  throw new Error(
    'Configure RESEND_API_KEY and EMAIL_FROM, or configure SMTP_USER and SMTP_PASS for email delivery'
  )
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com'
  const port = parseInt(process.env.SMTP_PORT || '587', 10)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (!user || !pass) {
    throw new Error('SMTP_USER and SMTP_PASS must be configured for SMTP email delivery')
  }

  const secure = process.env.SMTP_SECURE === 'true' || port === 465

  return {
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10000, // 10 seconds
    greetingTimeout: 10000,
    socketTimeout: 10000,
    ...(secure ? {} : { requireTLS: true }),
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
        'No email provider configured. Set RESEND_API_KEY (recommended) or SENDGRID_API_KEY, ' +
          'or SMTP_USER/SMTP_PASS for local development.'
      ),
      { code: 'EMAIL_NOT_CONFIGURED' }
    )
  }

  // SMTP is blocked on Render's free tier. Warn loudly instead of waiting for
  // the connection to time out silently in production.
  if (provider === 'smtp' && process.env.RENDER) {
    throw Object.assign(
      new Error(
        'SMTP is blocked on Render free web services. Set RESEND_API_KEY (or SENDGRID_API_KEY) ' +
          'and EMAIL_FROM instead of SMTP credentials.'
      ),
      { code: 'SMTP_BLOCKED' }
    )
  }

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
