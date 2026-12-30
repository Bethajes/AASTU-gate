# Email delivery setup

The API sends two kinds of email:

- **Activation OTP** — `POST /api/auth/send-otp` (student account activation)
- **Password reset code** — `POST /api/auth/forgot-password`

## Why production email fails on Render

Render **free** web services block outbound traffic to SMTP ports `25`, `465`,
and `587`. Gmail SMTP therefore times out, and the API returns
`Failed to send verification email`.

Use an HTTPS email API instead. The backend supports, in priority order:

1. **Brevo** (`BREVO_API_KEY`) — no domain needed
2. **Resend** (`RESEND_API_KEY`) — needs a verified domain
3. **SendGrid** (`SENDGRID_API_KEY`)
4. **SMTP** (`SMTP_USER` / `SMTP_PASS`) — local development only

## Option A — Brevo (no domain needed)

1. Create a free account at <https://www.brevo.com>.
2. Under **Senders**, add the address you will send from and confirm it.
3. Create an API key (not an SMTP key).
4. Set these environment variables on Render:

   ```env
   BREVO_API_KEY=xkeysib-xxxxxxxxxxxxx
   EMAIL_FROM="AASTU ICT Security <your-verified-sender@example.com>"
   ```

   > If Brevo refuses requests from unknown IP addresses, turn that block off
   > under **Security > Authorized IPs**. Render's addresses can change.

## Option B — Resend

1. Create a free account at <https://resend.com>.
2. Add and verify the domain you will send from (DNS records).
3. Create an API key.
4. Set these environment variables on Render:

   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxx
   EMAIL_FROM="AASTU ICT Security <no-reply@your-verified-domain>"
   ```

   > Without a verified domain, Resend only allows sending to the Resend
   > account owner's address via `onboarding@resend.dev`.

## Option C — SendGrid

1. Create a free account at <https://sendgrid.com>.
2. Verify a **Single Sender** (your Gmail address works) or authenticate a
   domain.
3. Create an API key.
4. Set:

   ```env
   SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
   EMAIL_FROM="AASTU ICT Security <your-verified-sender@example.com>"
   ```

## Local development

Local SMTP still works. Keep `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and
`SMTP_PASS` in `backend/.env` (use a Gmail App Password). If an HTTPS provider
key is present, it takes priority over SMTP.

## Verify

Request an activation code from `/activate`. If the request still fails:

- Check the backend logs for `SEND OTP EMAIL ERROR`.
- Confirm the provider's API key is set on the deployed service.
- Confirm `EMAIL_FROM` uses a verified sender/domain.
