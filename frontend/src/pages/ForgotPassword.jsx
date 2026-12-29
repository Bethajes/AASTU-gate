import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import API from '../api/axios'
import AuthPageLayout from '../components/AuthPageLayout'

export default function ForgotPassword() {
  const [step, setStep] = useState('email') // 'email' | 'reset'
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSendCode = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await API.post('/auth/forgot-password', { email })
      setStep('reset')
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    if (newPassword !== confirm) return setError('Passwords do not match')
    setLoading(true)
    setError('')
    try {
      await API.post('/auth/reset-password', { email, code, newPassword })
      navigate('/login/signin', { state: { message: 'Password reset successfully. You can now log in.' } })
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthPageLayout>
      <div className="auth-card">
        {step === 'email' ? (
          <>
            <h1>Forgot Password</h1>
            <p className="auth-card__sub">Enter your registered email or student ID to receive a reset code</p>
            {error && <div className="auth-alert" role="alert">{error}</div>}
            <form onSubmit={handleSendCode}>
              <div className="auth-field">
                <label htmlFor="f-email-or-student-id">Email or Student ID</label>
                <input
                  id="f-email-or-student-id"
                  autoCapitalize="none"
                  spellCheck="false"
                  type="text"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your.email@aastustudent.edu.et or ETS023/15"
                  required
                />
              </div>
              <button className="pub-btn pub-btn--royal pub-btn--full" type="submit" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Code'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1>Enter Reset Code</h1>
            <p className="auth-card__sub">Check your registered email for the 6-digit code</p>
            {error && <div className="auth-alert" role="alert">{error}</div>}
            <form onSubmit={handleReset}>
              <div className="auth-field">
                <label htmlFor="f-reset-code">Reset Code</label>
                <input
                  id="f-reset-code"
                  className="auth-code"
                  autoComplete="one-time-code"
                  type="text"
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  inputMode="numeric"
                  maxLength={6}
                  required
                />
              </div>
              <div className="auth-field">
                <label htmlFor="f-new-password">New Password</label>
                <input
                  id="f-new-password"
                  autoComplete="new-password"
                  minLength={6}
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <div className="auth-field">
                <label htmlFor="f-confirm-password">Confirm Password</label>
                <input
                  id="f-confirm-password"
                  autoComplete="new-password"
                  minLength={6}
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <button className="pub-btn pub-btn--royal pub-btn--full" type="submit" disabled={loading}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
            <p className="auth-links">
              <button type="button" onClick={() => { setStep('email'); setError('') }}>
                Resend code
              </button>
            </p>
          </>
        )}

        <p className="auth-links">
          <Link to="/login/signin">Back to sign in</Link>
        </p>
      </div>
    </AuthPageLayout>
  )
}
