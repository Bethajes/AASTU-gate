/**
 * Send a test activation email to verify the configured email provider.
 *
 * Usage:
 *   npm run email:test -- you@example.com
 */
import 'dotenv/config'
import { sendOtpEmail } from '../lib/email.service.js'

const to = process.argv[2]

if (!to) {
  console.error('Usage: npm run email:test -- you@example.com')
  process.exit(1)
}

const provider = process.env.RESEND_API_KEY
  ? 'resend'
  : process.env.SENDGRID_API_KEY
    ? 'sendgrid'
    : process.env.SMTP_USER && process.env.SMTP_PASS
      ? 'smtp'
      : 'none'

console.log(`Provider: ${provider}`)
console.log(`From:     ${process.env.EMAIL_FROM || '(default)'}`)

try {
  await sendOtpEmail(to, '123456')
  console.log(`✅ Test email sent to ${to}`)
} catch (err) {
  console.error('❌ Failed to send test email:', err.message)
  process.exit(1)
}
