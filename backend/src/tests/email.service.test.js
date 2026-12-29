import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  resendSend: vi.fn(),
  createTransport: vi.fn(),
  verify: vi.fn(),
  sendMail: vi.fn(),
  Resend: vi.fn(),
}))

vi.mock('resend', () => ({ Resend: mocks.Resend }))
vi.mock('nodemailer', () => ({
  default: { createTransport: mocks.createTransport },
}))

async function loadEmailService() {
  vi.resetModules()
  mocks.Resend.mockImplementation(function () {
    return { emails: { send: mocks.resendSend } }
  })
  mocks.createTransport.mockReturnValue({
    verify: mocks.verify,
    sendMail: mocks.sendMail,
  })
  return import('../lib/email.service.js')
}

afterEach(() => {
  delete process.env.RESEND_API_KEY
  delete process.env.EMAIL_FROM
  delete process.env.SMTP_USER
  delete process.env.SMTP_PASS
  vi.clearAllMocks()
})

describe('email delivery provider', () => {
  it('sends through Resend when configured', async () => {
    process.env.RESEND_API_KEY = 'test-api-key'
    process.env.EMAIL_FROM = 'AASTU <noreply@example.com>'
    mocks.resendSend.mockResolvedValue({ data: { id: 'email-id' }, error: null })
    const { sendOtpEmail } = await loadEmailService()

    await sendOtpEmail('student@example.com', '123456')

    expect(mocks.Resend).toHaveBeenCalledWith('test-api-key')
    expect(mocks.resendSend).toHaveBeenCalledWith(expect.objectContaining({
      from: 'AASTU <noreply@example.com>',
      to: 'student@example.com',
      subject: 'Activate your AASTU account',
    }))
    expect(mocks.createTransport).not.toHaveBeenCalled()
  })

  it('falls back to SMTP when Resend is not configured', async () => {
    process.env.SMTP_USER = 'smtp@example.com'
    process.env.SMTP_PASS = 'smtp-password'
    mocks.verify.mockResolvedValue(true)
    const { sendVerificationEmail } = await loadEmailService()

    await sendVerificationEmail('student@example.com', '654321')

    expect(mocks.createTransport).toHaveBeenCalled()
    expect(mocks.sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'student@example.com',
      subject: 'Your AASTU password reset code',
    }))
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it('reports provider delivery errors instead of silently switching providers', async () => {
    process.env.RESEND_API_KEY = 'test-api-key'
    process.env.EMAIL_FROM = 'AASTU <noreply@example.com>'
    mocks.resendSend.mockResolvedValue({ error: { message: 'Sender is not verified' } })
    const { sendOtpEmail } = await loadEmailService()

    await expect(sendOtpEmail('student@example.com', '123456'))
      .rejects.toThrow('Resend email delivery failed: Sender is not verified')
  })
})
