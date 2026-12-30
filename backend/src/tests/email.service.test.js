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
  delete process.env.BREVO_API_KEY
  delete process.env.RESEND_API_KEY
  delete process.env.EMAIL_FROM
  delete process.env.RENDER
  delete process.env.SMTP_HOST
  delete process.env.SMTP_USER
  delete process.env.SMTP_PASS
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('email delivery provider', () => {
  it('sends through Brevo, ahead of Resend, when its key is set', async () => {
    process.env.BREVO_API_KEY = 'brevo-key'
    process.env.RESEND_API_KEY = 'test-api-key'
    process.env.EMAIL_FROM = 'AASTU ICT Security <sender@example.com>'
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ messageId: '1' }) })
    vi.stubGlobal('fetch', fetchMock)
    const { sendOtpEmail } = await loadEmailService()

    await sendOtpEmail('student@example.com', '123456')

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect(options.headers['api-key']).toBe('brevo-key')
    expect(JSON.parse(options.body)).toMatchObject({
      sender: { name: 'AASTU ICT Security', email: 'sender@example.com' },
      to: [{ email: 'student@example.com' }],
      textContent: expect.stringContaining('123456'),
    })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it('reports why Brevo refused an email', async () => {
    process.env.BREVO_API_KEY = 'brevo-key'
    process.env.EMAIL_FROM = 'sender@example.com'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 400, json: async () => ({ message: 'Sender is not valid' }),
    }))
    const { sendOtpEmail } = await loadEmailService()

    await expect(sendOtpEmail('student@example.com', '123456'))
      .rejects.toThrow('Brevo rejected the email (400): Sender is not valid')
  })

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

  it('prefers SMTP on our own server and an HTTPS provider on Render', async () => {
    process.env.SMTP_USER = 'smtp@example.com'
    process.env.SMTP_PASS = 'smtp-password'
    process.env.RESEND_API_KEY = 'test-api-key'
    const { getProvider } = await loadEmailService()

    expect(getProvider()).toBe('smtp')
    process.env.RENDER = 'true'
    expect(getProvider()).toBe('resend')
  })

  it('uses a campus mail server that needs no login', async () => {
    process.env.SMTP_HOST = 'mail.example.com'
    process.env.EMAIL_FROM = 'AASTU <gate@example.com>'
    mocks.verify.mockResolvedValue(true)
    const { sendOtpEmail } = await loadEmailService()

    await sendOtpEmail('student@example.com', '123456')

    const config = mocks.createTransport.mock.calls[0][0]
    expect(config).toMatchObject({ host: 'mail.example.com' })
    expect(config).not.toHaveProperty('auth')
    expect(mocks.sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: 'AASTU <gate@example.com>' }))
  })

  it('reports provider delivery errors instead of silently switching providers', async () => {
    process.env.RESEND_API_KEY = 'test-api-key'
    process.env.EMAIL_FROM = 'AASTU <noreply@example.com>'
    mocks.resendSend.mockResolvedValue({ error: { message: 'Sender is not verified' } })
    const { sendOtpEmail } = await loadEmailService()

    await expect(sendOtpEmail('student@example.com', '123456'))
      .rejects.toThrow('Resend rejected the email: Sender is not verified')
  })
})
