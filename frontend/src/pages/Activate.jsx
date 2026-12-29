import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import API from '../api/axios'
import AuthPageLayout from '../components/AuthPageLayout'
import { buildPhotoUrl } from '../utils/photoUrl'

const INSTITUTIONAL_EMAIL_RE = /^[a-zA-Z0-9._%+-]+@aastustudents?\.edu\.et$/
// Allow-listed test emails that bypass the institutional-domain check.
const TEST_EMAILS = new Set(['bethelberi@gmail.com'])

const isTestEmail = (val) => {
  const normalized = val.trim().toLowerCase()
  return (
    TEST_EMAILS.has(normalized) ||
    (normalized.startsWith('bethelberi+') && normalized.endsWith('@gmail.com'))
  )
}

const isAllowedEmail = (val) =>
  INSTITUTIONAL_EMAIL_RE.test(val.trim()) || isTestEmail(val)

// Step 1: Enter student ID + institutional email, sends OTP
function StepIdAndEmail({ onSuccess }) {
  const [studentId, setStudentId] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Email availability state: null | 'checking' | 'available' | 'taken' | 'not_institutional'
  const [emailStatus, setEmailStatus] = useState(null)

  useEffect(() => {
    setEmailStatus(null)
    const trimmedEmail = email.trim()
    if (!trimmedEmail) return undefined
    if (!isAllowedEmail(trimmedEmail)) {
      setEmailStatus('not_institutional')
      return undefined
    }

    setEmailStatus('checking')
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await API.get('/auth/check-email', {
          params: { email: trimmedEmail, student_id: studentId.trim() },
        })
        if (!cancelled) {
          setEmailStatus(res.data.available ? 'available' : (res.data.reason || 'taken'))
        }
      } catch {
        if (!cancelled) setEmailStatus(null)
      }
    }, 600)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [email, studentId])

  const emailHint = () => {
    if (emailStatus === 'checking') return { text: 'Checking availability…', tone: '' }
    if (emailStatus === 'available') return { text: 'Email is available', tone: 'is-ok' }
    if (emailStatus === 'taken') return { text: 'Email is already in use', tone: 'is-bad' }
    if (emailStatus === 'not_institutional') return { text: 'Must be an @aastustudent.edu.et or @aastustudents.edu.et address', tone: 'is-bad' }
    return null
  }

  const hint = emailHint()
  const submitBlocked = loading || emailStatus === 'taken' || emailStatus === 'not_institutional' || emailStatus === 'checking'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await API.post('/auth/send-otp', { student_id: studentId, email })
      onSuccess({ student_id: studentId, email })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send verification code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <h1>Activate Account</h1>
      <p className="auth-card__sub">Enter your student ID and institutional email to get started</p>

      {error && <div className="auth-alert" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="f-student-id">Student ID</label>
          <input
            id="f-student-id"
            autoCapitalize="characters"
            spellCheck="false"
            type="text"
            value={studentId}
            onChange={e => setStudentId(e.target.value)}
            placeholder="e.g. ETS023/15"
            required
          />
        </div>
        <div className="auth-field">
          <label htmlFor="f-institutional-email">Institutional Email</label>
          <input
            id="f-institutional-email"
            className={hint?.tone || undefined}
            aria-describedby={hint ? 'activate-email-hint' : undefined}
            autoComplete="email"
            autoCapitalize="none"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="firstname.fathername@aastustudent(s).edu.et"
            required
          />
          {hint && (
            <p id="activate-email-hint" className={`auth-hint ${hint.tone}`}>
              {hint.text}
            </p>
          )}
        </div>
        <button className="pub-btn pub-btn--royal pub-btn--full" type="submit" disabled={submitBlocked}>
          {loading ? 'Sending code...' : 'Send Verification Code'}
        </button>
      </form>

      <p className="auth-links">
        Already activated? <Link to="/login/signin">Sign in</Link>
      </p>
    </>
  )
}

// Step 2: Enter OTP — on success returns student identity data
function StepOtpInput({ studentId, email, onSuccess }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendMsg, setResendMsg] = useState('')
  const [cooldown, setCooldown] = useState(0) // seconds remaining
  const cooldownRef = useRef(null)

  // Start countdown timer
  const startCooldown = (seconds) => {
    setCooldown(seconds)
    clearInterval(cooldownRef.current)
    cooldownRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Kick off a 60s cooldown when the component mounts (OTP was just sent)
  useEffect(() => {
    startCooldown(60)
    return () => clearInterval(cooldownRef.current)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await API.post('/auth/verify-otp', { student_id: studentId, code })
      onSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired code')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResending(true)
    setResendMsg('')
    setError('')
    try {
      await API.post('/auth/send-otp', { student_id: studentId, email })
      setResendMsg('A new code has been sent to your email.')
      startCooldown(60)
    } catch (err) {
      const retryAfter = err.response?.data?.retryAfter
      if (retryAfter) {
        startCooldown(retryAfter)
      }
      setError(err.response?.data?.message || 'Failed to resend code')
    } finally {
      setResending(false)
    }
  }

  return (
    <>
      <h1>Enter Verification Code</h1>
      <p className="auth-card__sub">
        We sent a 6-digit code to <strong>{email}</strong>
      </p>

      {error && <div className="auth-alert" role="alert">{error}</div>}
      {resendMsg && <div className="auth-alert auth-alert--ok" role="status">{resendMsg}</div>}

      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="f-verification-code">Verification Code</label>
          <input
            id="f-verification-code"
            className="auth-code"
            autoComplete="one-time-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            required
          />
        </div>
        <button className="pub-btn pub-btn--royal pub-btn--full" type="submit" disabled={loading}>
          {loading ? 'Verifying...' : 'Submit'}
        </button>
      </form>

      <button
        className="pub-btn pub-btn--outline pub-btn--full"
        onClick={handleResend}
        disabled={resending || cooldown > 0}
        type="button"
      >
        {resending ? 'Resending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
      </button>
    </>
  )
}

// Step 3: Confirm that the record found for this ID is really the student's
function StepConfirmIdentity({ student, onConfirm }) {
  const photoSrc = buildPhotoUrl(student.photo)
  const [photoFailed, setPhotoFailed] = useState(false)

  return (
    <>
      <h1>Confirm Your Identity</h1>
      <p className="auth-card__sub">
        This is the record the university has for {student.student_id}. Check that it is yours.
      </p>

      <div className="auth-identity">
        {photoSrc && !photoFailed ? (
          <img
            src={photoSrc}
            alt={`${student.name} profile`}
            className="auth-identity__photo"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <div className="auth-identity__photo" role="img" aria-label="No photo available">
            {student.name ? student.name.charAt(0).toUpperCase() : '?'}
          </div>
        )}
        <p className="auth-identity__name">{student.name}</p>
        <p className="auth-identity__meta">{student.department}</p>
      </div>

      <button type="button" className="pub-btn pub-btn--royal pub-btn--full" onClick={onConfirm}>
        Confirm &amp; Continue
      </button>
      <p className="auth-hint">
        Something wrong? Ask the campus security office to correct your record before you continue.
      </p>
    </>
  )
}

// Step 4: Set password
function StepSetPassword({ student, otpToken }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError('')
    try {
      await API.post('/auth/set-password', {
        student_id: student.student_id,
        otpToken,
        password,
      })
      const loginRes = await API.post('/auth/login', {
        username: student.username,
        password,
      })
      login(loginRes.data.user, loginRes.data.token)
      navigate('/student')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to set password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <h1>Set Your Password</h1>
      <p className="auth-card__sub">Use at least 6 characters. You will sign in with it every time.</p>

      {error && <div className="auth-alert" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="f-password">Password</label>
          <input
            id="f-password"
            autoComplete="new-password"
            minLength={6}
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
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
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>
        <button className="pub-btn pub-btn--royal pub-btn--full" type="submit" disabled={loading}>
          {loading ? 'Activating...' : 'Activate Account'}
        </button>
      </form>
    </>
  )
}

// Wizard steps:
// 1 = student ID + email input (sends OTP)
// 2 = OTP verification
// 3 = identity confirmation
// 4 = password creation
export default function Activate() {
  const [step, setStep] = useState(1)
  const [credentials, setCredentials] = useState(null)   // { student_id, email }
  const [studentData, setStudentData] = useState(null)   // { name, photo, department, username, otpToken }

  const handleStep1Success = ({ student_id, email }) => {
    setCredentials({ student_id, email })
    setStep(2)
  }

  const handleOtpSuccess = (data) => {
    // data = { otpToken, name, photo, department, username }
    setStudentData({ ...data, student_id: credentials.student_id })
    setStep(3)
  }


  return (
    <AuthPageLayout>
      <div className="auth-card">
        <div className="auth-progress">
          <p className="auth-progress__label">Step {step} of 4</p>
          <div className="auth-progress__bar" aria-hidden="true">
            {[1, 2, 3, 4].map(n => (
              <span key={n} className={step >= n ? 'is-done' : ''} />
            ))}
          </div>
        </div>

        {step === 1 && (
          <StepIdAndEmail onSuccess={handleStep1Success} />
        )}
        {step === 2 && (
          <StepOtpInput
            studentId={credentials.student_id}
            email={credentials.email}
            onSuccess={handleOtpSuccess}
          />
        )}
        {step === 3 && (
          <StepConfirmIdentity student={studentData} onConfirm={() => setStep(4)} />
        )}
        {step === 4 && (
          <StepSetPassword student={studentData} otpToken={studentData.otpToken} />
        )}
      </div>
    </AuthPageLayout>
  )
}
