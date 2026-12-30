/**
 * Send a test activation email to verify the configured email provider.
 *
 * Usage:
 *   npm run email:test -- you@example.com
 */
import 'dotenv/config'
import { getProvider, sendOtpEmail } from '../lib/email.service.js'

const to = process.argv[2]

if (!to) {
  console.error('Usage: npm run email:test -- you@example.com')
  process.exit(1)
}

const provider = getProvider() || 'none'

console.log(`Provider: ${provider}`)
console.log(`From:     ${process.env.EMAIL_FROM || '(default)'}`)

try {
  await sendOtpEmail(to, '123456')
  console.log(`✅ Test email sent to ${to}`)
} catch (err) {
  console.error('❌ Failed to send test email:', err.message)
  process.exit(1)
}
