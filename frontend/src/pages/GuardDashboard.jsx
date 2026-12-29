import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import jsQR from 'jsqr'
import AASTUHeader from '../components/AASTUHeader'
import AASTUFooter from '../components/AASTUFooter'
import { useSocket } from '../context/SocketContext'
import { buildPhotoUrl } from '../utils/photoUrl'
import SafeImage from '../components/ui/SafeImage'
import PhotoPicker from '../components/ui/PhotoPicker'
import { formatGateCode } from '../utils/laptopStatus'
import {
  lookupLaptop,
  lookupStudent,
  registerStudentLaptop,
  verifyLaptop,
  logEntry,
  logExit,
  blockLaptop,
  fetchLogs,
  fetchTodayStats,
  fetchNotifications,
  markNotificationsRead,
  registerGuest,
  guestEntry,
  guestExit,
} from '../api/gate'

// ─── Brand tokens ────────────────────────────────────────────────────────────

const C = {
  navy: '#0033A0',
  navyDark: '#00256F',
  navySoft: '#EBF1FF',
  gold: '#D4A017',
  goldSoft: '#FFF6DA',
  goldBorder: '#EED9A0',
  surface: '#F4F6FA',
  card: '#FFFFFF',
  border: '#DFE6F1',
  borderStrong: '#C9D5E8',
  text: '#12203D',
  textSoft: '#42516E',
  muted: '#5A6883',
  green: '#137A4B',
  greenSoft: '#E7F5EE',
  greenBorder: '#B9E1CD',
  red: '#B42318',
  redSoft: '#FDECEA',
  redBorder: '#F5C2BD',
  amber: '#8A5A00',
  amberSoft: '#FFF4D6',
  amberBorder: '#F0D48A',
  blueSoft: '#E8EFFF',
  mono: "ui-monospace, 'SFMono-Regular', Consolas, monospace",
  font: "'Inter', system-ui, sans-serif",
}

const shadow = {
  card: '0 1px 2px rgba(16, 24, 40, 0.04), 0 12px 32px -20px rgba(16, 24, 40, 0.22)',
}

const TONES = {
  success: { bg: C.greenSoft, color: C.green, border: C.greenBorder },
  danger: { bg: C.redSoft, color: C.red, border: C.redBorder },
  warning: { bg: C.amberSoft, color: C.amber, border: C.amberBorder },
  info: { bg: C.navySoft, color: C.navy, border: '#C3D3F5' },
  neutral: { bg: C.surface, color: C.textSoft, border: C.border },
}

// ─── Icons ───────────────────────────────────────────────────────────────────

const ICON_PATHS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  scan: (
    <>
      <path d="M4 9V6a2 2 0 0 1 2-2h3" />
      <path d="M20 9V6a2 2 0 0 0-2-2h-3" />
      <path d="M4 15v3a2 2 0 0 0 2 2h3" />
      <path d="M20 15v3a2 2 0 0 1-2 2h-3" />
      <path d="M4 12h16" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
  laptop: (
    <>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M2 19h20" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
      <path d="M9.5 12l1.8 1.8 3.4-3.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </>
  ),
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3l9.5 17h-19L12 3z" />
      <path d="M12 9v5" />
      <path d="M12 17.5h.01" />
    </>
  ),
  login: (
    <>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 8l4 4-4 4" />
      <path d="M14 12H3" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M15 8l4 4-4 4" />
      <path d="M19 12H9" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  chevronLeft: <path d="M15 18l-6-6 6-6" />,
  chevronRight: <path d="M9 6l6 6-6 6" />,
  sort: (
    <>
      <path d="M8 9l4-4 4 4" />
      <path d="M16 15l-4 4-4-4" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M3 6h.01" />
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
}

function Icon({ name, size = 18, strokeWidth = 1.8, style }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, display: 'block', ...style }}
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  )
}

// ─── Shared UI primitives ────────────────────────────────────────────────────

function StatusChip({ tone = 'neutral', children }) {
  const palette = TONES[tone] || TONES.neutral
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 6,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.bg,
        color: palette.color,
        fontSize: 14,
        fontWeight: 700,
        lineHeight: 1.3,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
      {children}
    </span>
  )
}

function Alert({ tone = 'info', title, children }) {
  const palette = TONES[tone] || TONES.info
  const icon = tone === 'success' ? 'check' : tone === 'danger' || tone === 'warning' ? 'alert' : 'shield'
  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        padding: '12px 14px',
        borderRadius: 10,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.bg,
        color: palette.color,
        fontSize: 14,
        lineHeight: 1.5,
      }}
    >
      <span style={{ marginTop: 1 }}>
        <Icon name={icon} size={17} />
      </span>
      <div>
        {title && <div style={{ fontWeight: 700, marginBottom: 2 }}>{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  )
}

function Detail({ label, value, mono = false }) {
  return (
    <div>
      <dt style={styles.detailLabel}>{label}</dt>
      <dd style={{ ...styles.detailValue, ...(mono ? styles.mono : {}) }}>{value || '—'}</dd>
    </div>
  )
}

function Spinner({ size = 15 }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        border: '2px solid rgba(255,255,255,0.35)',
        borderTopColor: '#fff',
        display: 'inline-block',
        animation: 'guard-spin 0.7s linear infinite',
        flexShrink: 0,
      }}
    />
  )
}

function FormField({ id, label, error, hint, children }) {
  return (
    <div style={styles.field}>
      <label htmlFor={id} style={styles.fieldLabel}>
        {label} <span style={{ color: C.red }}>*</span>
      </label>
      {children}
      {error ? (
        <span role="alert" style={styles.fieldError}>{error}</span>
      ) : hint ? (
        <span style={styles.fieldHint}>{hint}</span>
      ) : null}
    </div>
  )
}

// ─── QR Scanner ──────────────────────────────────────────────────────────────

function QRScanner({ onDetected, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const scanFrameRef = useRef(null)
  const lastScanRef = useRef(0)
  const onDetectedRef = useRef(onDetected)
  const [cameraError, setCameraError] = useState(() =>
    typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia
      ? 'Camera access is not available in this browser. Use the manual code field instead.'
      : '',
  )
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  const scanFrame = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas || video.readyState < 2 || !video.videoWidth) {
      rafRef.current = requestAnimationFrame(() => scanFrameRef.current?.())
      return
    }

    const now = performance.now()
    if (now - lastScanRef.current >= 160) {
      lastScanRef.current = now
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
      const result = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      })

      if (result?.data) {
        const digits = result.data.match(/\d{8}/)
        if (digits) {
          onDetectedRef.current(digits[0])
          return
        }
      }
    }

    rafRef.current = requestAnimationFrame(() => scanFrameRef.current?.())
  }, [])

  useEffect(() => {
    scanFrameRef.current = scanFrame
  }, [scanFrame])

  useEffect(() => {
    let cancelled = false

    if (!navigator.mediaDevices?.getUserMedia) {
      return undefined
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
          setVideoReady(true)
        }
        rafRef.current = requestAnimationFrame(() => scanFrameRef.current?.())
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError('Camera access was denied. Use the manual code field instead.')
        }
      })

    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [scanFrame])

  if (cameraError) {
    return (
      <div style={styles.scannerFallback}>
        <Alert tone="warning" title="Camera unavailable">{cameraError}</Alert>
        <button type="button" className="guard-btn guard-btn-outline" onClick={onClose}>
          Close scanner
        </button>
      </div>
    )
  }

  return (
    <div style={styles.scannerPanel}>
      <div style={styles.scannerViewport}>
        <video ref={videoRef} style={styles.video} playsInline muted autoPlay />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        <div style={styles.scannerFrame} aria-hidden="true" />
        <div style={styles.scannerHint}>
          <span style={styles.scannerDot} />
          {videoReady ? 'Align the QR code inside the frame' : 'Starting camera…'}
        </div>
      </div>
      <div style={styles.scannerFooter}>
        <span style={{ fontSize: 14, color: C.muted }}>Codes are read on this device.</span>
        <button type="button" className="guard-btn guard-btn-outline guard-btn-sm" onClick={onClose}>
          <Icon name="close" size={15} />
          Stop scanner
        </button>
      </div>
    </div>
  )
}

/** Brings a new result into view; on a phone it often appears below or above the screen. */
function Reveal({ children }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
  }, [])
  return <div ref={ref} className="guard-reveal">{children}</div>
}

// ─── Guest registration ──────────────────────────────────────────────────────

const GUEST_FIELDS = [
  { key: 'guestName', label: 'Full name', placeholder: 'e.g. John Doe', autoComplete: 'name' },
  { key: 'phone', label: 'Phone number', placeholder: 'e.g. +251 911 234 567', autoComplete: 'tel' },
  { key: 'purpose', label: 'Purpose of visit', placeholder: 'e.g. Meeting with the faculty', span: true },
  { key: 'deviceBrand', label: 'Device brand', placeholder: 'e.g. Dell' },
  { key: 'deviceModel', label: 'Device model', placeholder: 'e.g. Latitude 5520' },
  { key: 'serialNumber', label: 'Device serial number', placeholder: 'e.g. SN-DELL-001', span: true },
]

const EMPTY_GUEST = {
  guestName: '',
  phone: '',
  purpose: '',
  deviceBrand: '',
  deviceModel: '',
  serialNumber: '',
}

function GuestRegistrationForm({ onSuccess }) {
  const [form, setForm] = useState(EMPTY_GUEST)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [issuedPass, setIssuedPass] = useState(null)
  const [copied, setCopied] = useState(false)

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await registerGuest(form)
      setIssuedPass(response.data.guestPass)
      setForm(EMPTY_GUEST)
      setCopied(false)
      onSuccess?.()
    } catch (err) {
      setError(err.response?.data?.message || 'Guest registration failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const copyCode = async () => {
    if (!issuedPass?.guestCode) return
    try {
      await navigator.clipboard.writeText(issuedPass.guestCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div>
      {error && (
        <div style={{ marginBottom: 18 }}>
          <Alert tone="danger" title="Registration failed">{error}</Alert>
        </div>
      )}

      {issuedPass && (
        <Reveal key={issuedPass.guestCode}><div style={styles.issuedPanel} className="guard-issued">
          <div style={styles.issuedIcon}>
            <Icon name="check" size={20} strokeWidth={2.2} />
          </div>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <div style={styles.issuedTitle}>Guest pass issued</div>
            <p style={styles.issuedCopy}>
              Share this 8-digit code with the guest. It is used to record entry and exit at the gate.
            </p>
          </div>
          <div style={styles.issuedCode}>{issuedPass.guestCode}</div>
          <button type="button" className="guard-btn guard-btn-outline guard-btn-sm" onClick={copyCode}>
            <Icon name="copy" size={15} />
            {copied ? 'Copied' : 'Copy code'}
          </button>
        </div></Reveal>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="guard-form-grid" style={styles.formGrid}>
          {GUEST_FIELDS.map(({ key, label, placeholder, autoComplete, span }) => (
            <div key={key} style={span ? { gridColumn: '1 / -1' } : undefined}>
              <FormField id={`guest-${key}`} label={label}>
                <input
                  id={`guest-${key}`}
                  className="guard-input"
                  style={styles.input}
                  placeholder={placeholder}
                  autoComplete={autoComplete}
                  value={form[key]}
                  onChange={(e) => update(key, e.target.value)}
                  required
                />
              </FormField>
            </div>
          ))}
        </div>

        <div style={styles.formFooter}>
          <p style={styles.formHint}>
            The pass is issued under your officer account and logged in the gate activity record.
          </p>
          <button type="submit" className="guard-btn guard-btn-primary" disabled={loading}>
            {loading ? <Spinner /> : <Icon name="user" size={16} />}
            {loading ? 'Registering…' : 'Register guest'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ─── Guest record ────────────────────────────────────────────────────────────

function GuestCard({ guest, onRefresh }) {
  const [actionLoading, setActionLoading] = useState(null)
  const [actionMsg, setActionMsg] = useState('')
  const [actionError, setActionError] = useState('')

  const doAction = async (type, apiFn) => {
    setActionLoading(type)
    setActionMsg('')
    setActionError('')
    try {
      await apiFn(guest.id)
      setActionMsg(type === 'entry' ? 'Entry recorded successfully.' : 'Exit recorded successfully.')
      onRefresh?.()
    } catch (err) {
      setActionError(err.response?.data?.message || `${type === 'entry' ? 'Entry' : 'Exit'} could not be recorded.`)
    } finally {
      setActionLoading(null)
    }
  }

  const status = guest.verification_status
  const blocked = status === 'BLOCKED'

  return (
    <section style={styles.card} className="guard-card guard-fade">
      <header style={styles.cardHeader} className="guard-card-header">
        <div>
          <h2 style={styles.cardTitle}>Guest details</h2>
          <p style={styles.cardSubtitle}>Temporary campus access issued to a visitor and their device.</p>
        </div>
        <div style={styles.chipRow}>
          <StatusChip tone={blocked ? 'danger' : 'success'}>{blocked ? 'Blocked' : 'Verified'}</StatusChip>
          <StatusChip tone={guest.is_in_campus ? 'info' : 'neutral'}>
            {guest.is_in_campus ? 'On campus' : 'Off campus'}
          </StatusChip>
        </div>
      </header>

      {actionMsg && <div style={{ marginBottom: 16 }}><Alert tone="success">{actionMsg}</Alert></div>}
      {actionError && <div style={{ marginBottom: 16 }}><Alert tone="danger" title="Action failed">{actionError}</Alert></div>}
      {blocked && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone="danger" title="Access denied">
            This guest pass is blocked. No entry or exit is permitted.
          </Alert>
        </div>
      )}

      <dl className="guard-detail-grid" style={styles.detailGrid}>
        <Detail label="Guest name" value={guest.guest_name} />
        <Detail label="Phone" value={guest.phone} />
        <Detail label="Purpose" value={guest.purpose} />
        <Detail label="Gate code" value={guest.guest_code} mono />
        <Detail label="Device brand" value={guest.device_brand} />
        <Detail label="Device model" value={guest.device_model} />
        <Detail label="Serial number" value={guest.serial_number} mono />
        <Detail label="Registered by" value={guest.registered_by_name} />
      </dl>

      {!blocked && (
        <div className="guard-action-bar" style={styles.actionBar}>
          <p style={styles.actionHint}>
            Entry and exit events are recorded against your officer account.
          </p>
          <div style={styles.actions} className="guard-actions">
            <button
              type="button"
              className="guard-btn guard-btn-primary"
              style={styles.actionButton}
              onClick={() => doAction('entry', guestEntry)}
              disabled={!!actionLoading || guest.is_in_campus}
              title={guest.is_in_campus ? 'Guest is already on campus' : undefined}
            >
              <Icon name="login" size={16} />
              {actionLoading === 'entry' ? 'Logging…' : 'Allow Entry'}
            </button>
            <button
              type="button"
              className="guard-btn guard-btn-outline"
              style={{ ...styles.actionButton, color: C.amber, borderColor: C.amberBorder }}
              onClick={() => doAction('exit', guestExit)}
              disabled={!!actionLoading || !guest.is_in_campus}
              title={!guest.is_in_campus ? 'Guest is not on campus' : undefined}
            >
              <Icon name="logout" size={16} />
              {actionLoading === 'exit' ? 'Logging…' : 'Allow Exit'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

// ─── Guard laptop registration ───────────────────────────────────────────────

const LAPTOP_FIELDS = [
  { name: 'brand', label: 'Brand', placeholder: 'e.g. Dell', message: 'Enter the brand.' },
  { name: 'model', label: 'Model', placeholder: 'e.g. XPS 15', message: 'Enter the model.' },
  {
    name: 'serialNumber',
    label: 'Serial number',
    placeholder: 'e.g. 5CD1234ABC',
    message: 'Enter the serial number.',
    span: true,
  },
]

const EMPTY_LAPTOP = { brand: '', model: '', serialNumber: '' }

/** The guard enters a student ID; everything else about the owner comes from the database. */
function GuardRegisterLaptopForm() {
  const [studentId, setStudentId] = useState('')
  const [owner, setOwner] = useState(null)
  const [finding, setFinding] = useState(false)
  const [findError, setFindError] = useState('')
  const [form, setForm] = useState(EMPTY_LAPTOP)
  const [photo, setPhoto] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [registered, setRegistered] = useState(null)

  const reset = () => {
    setStudentId('')
    setOwner(null)
    setFindError('')
    setForm(EMPTY_LAPTOP)
    setPhoto(null)
    setErrors({})
    setApiError('')
    setRegistered(null)
  }

  const handleFind = async (e) => {
    e.preventDefault()
    const value = studentId.trim()
    if (!value) {
      setFindError('Enter the student ID.')
      return
    }
    setFinding(true)
    setFindError('')
    try {
      const response = await lookupStudent(value)
      setOwner(response.data)
    } catch (err) {
      setFindError(err.response?.data?.message || 'The student could not be looked up. Try again.')
    } finally {
      setFinding(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    const nextErrors = {}
    LAPTOP_FIELDS.forEach(({ name, message }) => {
      if (!form[name].trim()) nextErrors[name] = message
    })
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    setSubmitting(true)
    try {
      const response = await registerStudentLaptop({
        studentId: owner.student.student_id,
        brand: form.brand.trim(),
        model: form.model.trim(),
        serialNumber: form.serialNumber.trim(),
        photo,
      })
      setRegistered(response.data)
    } catch (err) {
      setApiError(err.response?.data?.message || 'Laptop registration failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (registered) {
    return (
      <Reveal>
        <div style={styles.issuedPanel} className="guard-issued">
          <div style={styles.issuedIcon}>
            <Icon name="check" size={20} strokeWidth={2.2} />
          </div>
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <div style={styles.issuedTitle}>Laptop registered to {owner.student.full_name}</div>
            <p style={styles.issuedCopy}>
              {registered.laptop?.brand} {registered.laptop?.model}, serial {registered.laptop?.serial_number}.
              Look it up and verify it before its first entry.
            </p>
          </div>
          <div>
            <div style={styles.issuedCodeLabel}>Gate code</div>
            <div style={styles.issuedCode}>{formatGateCode(registered.qrCodeNumber)}</div>
          </div>
        </div>
        <button type="button" className="guard-btn guard-btn-primary" onClick={reset}>
          Register another laptop
        </button>
      </Reveal>
    )
  }

  if (!owner) {
    return (
      <form onSubmit={handleFind} noValidate>
        <FormField
          id="laptop-studentId"
          label="Student ID"
          error={findError}
          hint="The name, department and photo come from the student record."
        >
          <div style={styles.searchRow}>
            <input
              id="laptop-studentId"
              className="guard-input"
              style={{ ...styles.input, flex: '1 1 220px', ...(findError ? { border: `1.5px solid ${C.red}` } : {}) }}
              placeholder="e.g. ETS0123/14"
              autoComplete="off"
              autoCapitalize="characters"
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value)
                setFindError('')
              }}
              aria-invalid={findError ? 'true' : undefined}
            />
            <button type="submit" className="guard-btn guard-btn-primary guard-search-button" disabled={finding}>
              {finding ? <Spinner /> : <Icon name="user" size={16} />}
              {finding ? 'Finding…' : 'Find student'}
            </button>
          </div>
        </FormField>
      </form>
    )
  }

  const { student, laptops = [] } = owner

  return (
    <div>
      <div style={styles.ownerCard}>
        <SafeImage
          src={buildPhotoUrl(student.photo)}
          alt={student.full_name}
          style={styles.ownerPhoto}
          fallback={
          <div style={{ ...styles.ownerPhoto, display: 'grid', placeItems: 'center', color: C.muted }}>
            <Icon name="user" size={30} />
          </div>
          }
        />
        <div style={{ flex: '1 1 160px', minWidth: 0 }}>
          <div style={styles.ownerName}>{student.full_name}</div>
          <div style={styles.ownerMeta}>{student.student_id}</div>
          {student.department && <div style={styles.ownerMeta}>{student.department}</div>}
          {!student.photo && <div style={{ ...styles.ownerMeta, color: C.amber }}>No photo on record. Check the ID card.</div>}
        </div>
        <button type="button" className="guard-btn guard-btn-outline" onClick={reset} disabled={submitting}>
          Change student
        </button>
      </div>

      {laptops.length > 0 && (
        <p style={{ ...styles.formHint, marginBottom: 16 }}>
          Already registered: {laptops.map((item) => `${item.brand} ${item.model} (${item.serial_number})`).join(', ')}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="guard-form-grid" style={styles.formGrid}>
          {LAPTOP_FIELDS.map(({ name, label, placeholder, span }) => (
            <div key={name} style={span ? { gridColumn: '1 / -1' } : undefined}>
              <FormField id={`laptop-${name}`} label={label} error={errors[name]}>
                <input
                  id={`laptop-${name}`}
                  name={name}
                  className="guard-input"
                  style={{ ...styles.input, ...(errors[name] ? { border: `1.5px solid ${C.red}` } : {}) }}
                  placeholder={placeholder}
                  autoComplete="off"
                  value={form[name]}
                  onChange={handleChange}
                  aria-invalid={errors[name] ? 'true' : undefined}
                />
              </FormField>
            </div>
          ))}
          <div style={{ gridColumn: '1 / -1' }}>
            <PhotoPicker label="Laptop photo" value={photo} onChange={setPhoto} disabled={submitting} />
          </div>
        </div>

        {apiError && (
          <div style={{ marginTop: 18 }}>
            <Alert tone="danger" title="Registration failed">{apiError}</Alert>
          </div>
        )}

        <div style={styles.formFooter}>
          <button type="submit" className="guard-btn guard-btn-primary guard-submit" disabled={submitting}>
            {submitting ? <Spinner /> : <Icon name="laptop" size={16} />}
            {submitting ? 'Registering…' : 'Register laptop'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ─── Block reason modal ──────────────────────────────────────────────────────

function BlockReasonModal({ laptop, onConfirm, onCancel }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      setError('A reason is required before a laptop can be blocked.')
      return
    }
    onConfirm(reason.trim())
  }

  return (
    <div style={styles.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="block-laptop-title">
      <div style={styles.modalBox}>
        <div style={styles.modalHeader}>
          <span style={styles.modalIcon}>
            <Icon name="lock" size={20} />
          </span>
          <div>
            <h3 id="block-laptop-title" style={styles.modalTitle}>Block laptop</h3>
            <p style={styles.modalSubtitle}>
              {laptop?.brand} {laptop?.model} · <span style={styles.mono}>{laptop?.serial_number}</span>
            </p>
          </div>
        </div>

        <p style={styles.modalDescription}>
          Blocking prevents all future entry and exit events for this device. This action is recorded and the
          security administrator is notified.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="block-reason" style={styles.fieldLabel}>Reason for blocking</label>
          <textarea
            id="block-reason"
            className="guard-input"
            style={{ ...styles.textarea, ...(error ? { border: `1.5px solid ${C.red}` } : {}) }}
            placeholder="e.g. Serial number does not match the registered device."
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setError('')
            }}
            rows={3}
            autoFocus
            aria-invalid={error ? 'true' : undefined}
          />
          {error && <p role="alert" style={styles.fieldError}>{error}</p>}

          <div style={styles.modalActions}>
            <button type="button" className="guard-btn guard-btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="guard-btn guard-btn-danger">
              <Icon name="lock" size={15} />
              Block laptop
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const VERIFICATION_META = {
  VERIFIED: { label: 'Verified', tone: 'success' },
  BLOCKED: { label: 'Blocked', tone: 'danger' },
  PENDING: { label: 'Pending verification', tone: 'warning' },
}

const SECURITY_META = {
  STOLEN: { label: 'Stolen', tone: 'danger' },
  LOST: { label: 'Lost', tone: 'warning' },
  ACTIVE: { label: 'Active', tone: 'success' },
}

function formatActivity(value) {
  const date = new Date(value)
  return {
    date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    time: date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  }
}

function ActionBadge({ action }) {
  const meta = action === 'ENTRY'
    ? { tone: 'success', label: 'Entry' }
    : action === 'EXIT'
      ? { tone: 'warning', label: 'Exit' }
      : { tone: 'danger', label: 'Denied' }
  const palette = TONES[meta.tone]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 9px',
        borderRadius: 5,
        backgroundColor: palette.bg,
        color: palette.color,
        fontSize: 14,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'currentColor' }} />
      {meta.label}
    </span>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function GuardDashboard() {
  const { socket, isConnected } = useSocket()
  const [activeTab, setActiveTab] = useState('scan')
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState('code')
  const [record, setRecord] = useState(null)
  const [guestList, setGuestList] = useState([])
  const [studentLaptops, setStudentLaptops] = useState([])
  const [lookupError, setLookupError] = useState('')
  const [searching, setSearching] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [actionMsg, setActionMsg] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [logs, setLogs] = useState([])
  const [lastSynced, setLastSynced] = useState(null)
  const [showScanner, setShowScanner] = useState(false)
  const [blockReasonModal, setBlockReasonModal] = useState(false)
  const [liveTime, setLiveTime] = useState(new Date())
  const [tableFilter, setTableFilter] = useState('all')
  const [sortKey, setSortKey] = useState('time')
  const [sortDirection, setSortDirection] = useState('desc')
  const [tablePage, setTablePage] = useState(1)
  const [todayStats, setTodayStats] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [markingRead, setMarkingRead] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setLiveTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!notificationsOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setNotificationsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [notificationsOpen])

  const loadLogs = useCallback(async () => {
    try {
      const response = await fetchLogs()
      setLogs(Array.isArray(response.data) ? response.data : [])
      setLastSynced(new Date())
    } catch {
      /* The activity panel remains usable with the last known data. */
    }
  }, [])

  const loadStats = useCallback(async () => {
    if (typeof fetchTodayStats !== 'function') return
    try {
      const response = await fetchTodayStats()
      setTodayStats(response.data || null)
    } catch {
      /* Fall back to metrics derived from the loaded gate log. */
    }
  }, [])

  const loadNotifications = useCallback(async () => {
    if (typeof fetchNotifications !== 'function') return
    try {
      const response = await fetchNotifications()
      setNotifications(Array.isArray(response.data) ? response.data : [])
    } catch {
      /* The notification drawer stays usable with the last known data. */
    }
  }, [])

  useEffect(() => {
    loadLogs()
    loadStats()
    loadNotifications()
  }, [loadLogs, loadStats, loadNotifications])

  useEffect(() => {
    if (!socket) return undefined
    const handleNewNotification = (payload) => {
      if (payload?.id) {
        setNotifications((current) => {
          if (current.some((item) => item.id === payload.id)) return current
          return [payload, ...current].slice(0, 50)
        })
      } else {
        loadNotifications()
      }
    }
    socket.on('notification:new', handleNewNotification)
    return () => socket.off('notification:new', handleNewNotification)
  }, [socket, loadNotifications])

  const actionItems = [
    {
      id: 'scan',
      icon: 'search',
      label: 'Check laptop',
      copy: 'Find a gate code, student ID, serial number, or guest name.',
    },
    {
      id: 'register',
      icon: 'user',
      label: 'Guest pass',
      copy: 'Issue a temporary gate pass for a visitor.',
    },
    {
      id: 'registerLaptop',
      icon: 'laptop',
      label: 'Register laptop',
      copy: 'Add a laptop for a student.',
    },
  ]

  const filterButtons = [
    { id: 'all', label: 'All activity' },
    { id: 'entry', label: 'Entry' },
    { id: 'exit', label: 'Exit' },
    { id: 'guest', label: 'Guests' },
    { id: 'laptop', label: 'Laptops' },
    { id: 'today', label: 'Today' },
  ]

  const searchValidation = useMemo(() => {
    const value = query.trim()
    if (!value) return { valid: false, message: 'Enter a gate code, student ID, serial number, or guest name.' }
    if (searchType === 'code') {
      return /^\d{8}$/.test(value)
        ? { valid: true, message: '8-digit gate code recognised.' }
        : { valid: false, message: 'Gate codes contain exactly 8 digits.' }
    }
    if (searchType === 'studentId') {
      return value.length >= 5
        ? { valid: true, message: 'Student ID format looks valid.' }
        : { valid: false, message: 'Enter at least 5 characters.' }
    }
    if (searchType === 'serialNumber') {
      return value.length >= 3
        ? { valid: true, message: 'Ready to search serial number.' }
        : { valid: false, message: 'Enter at least 3 characters of the serial number.' }
    }
    return value.length >= 3
      ? { valid: true, message: 'Ready to search guest records.' }
      : { valid: false, message: 'Enter at least 3 characters of the guest name.' }
  }, [query, searchType])

  const logStats = useMemo(() => {
    const today = new Date().toDateString()
    const todayLogs = logs.filter((log) => new Date(log.scanned_at).toDateString() === today)
    return {
      entries: todayLogs.filter((log) => log.action === 'ENTRY').length,
      exits: todayLogs.filter((log) => log.action === 'EXIT').length,
      guests: todayLogs.filter((log) => log.type === 'guest').length,
      denied: logs.filter((log) => log.action === 'DENIED').length,
    }
  }, [logs])

  const stats = useMemo(
    () => ({
      entries: todayStats?.entriesToday ?? logStats.entries,
      exits: todayStats?.exitsToday ?? logStats.exits,
      guests: logStats.guests,
      denied: logStats.denied,
    }),
    [todayStats, logStats],
  )

  const unreadNotifications = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications],
  )

  const sortedLogs = useMemo(() => {
    const filtered = logs.filter((log) => {
      if (tableFilter === 'entry') return log.action === 'ENTRY'
      if (tableFilter === 'exit') return log.action === 'EXIT'
      if (tableFilter === 'guest') return log.type === 'guest'
      if (tableFilter === 'laptop') return log.type !== 'guest'
      if (tableFilter === 'today') {
        return new Date(log.scanned_at).toDateString() === new Date().toDateString()
      }
      return true
    })

    return filtered.sort((a, b) => {
      const direction = sortDirection === 'asc' ? 1 : -1
      if (sortKey === 'guard') {
        return direction * (a.scanned_by_name || '').localeCompare(b.scanned_by_name || '')
      }
      if (sortKey === 'owner') {
        const nameA = a.type === 'guest' ? a.guest_name : a.owner_name
        const nameB = b.type === 'guest' ? b.guest_name : b.owner_name
        return direction * (nameA || '').localeCompare(nameB || '')
      }
      return direction * (new Date(a.scanned_at) - new Date(b.scanned_at))
    })
  }, [logs, sortKey, sortDirection, tableFilter])

  const pageSize = 7
  const pageCount = Math.max(1, Math.ceil(sortedLogs.length / pageSize))
  const currentPage = Math.min(tablePage, pageCount)
  const displayedLogs = useMemo(
    () => sortedLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [sortedLogs, currentPage],
  )

  const handleSearch = async (e) => {
    e?.preventDefault()
    const value = query.trim()
    if (!value) return
    setSearching(true)
    setLookupError('')
    setRecord(null)
    setGuestList([])
    setStudentLaptops([])
    setActionMsg('')
    setActionError('')
    try {
      const params = searchType === 'code'
        ? { code: value }
        : searchType === 'studentId'
          ? { studentId: value }
          : searchType === 'serialNumber'
            ? { serialNumber: value }
            : { guestName: value }
      const response = await lookupLaptop(params)

      if (response.data.type === 'guestList') {
        if (response.data.results.length === 0) {
          setLookupError('No guests found with that name.')
        } else {
          setGuestList(response.data.results)
        }
      } else if (response.data.laptops?.length > 1) {
        setStudentLaptops(response.data.laptops)
      } else {
        setRecord(response.data)
      }
    } catch (err) {
      setLookupError(err.response?.data?.message || 'No record found.')
    } finally {
      setSearching(false)
    }
  }

  // Fetch again so a laptop opened from the list always shows its current state.
  const selectLaptop = async (laptop) => {
    setLookupError('')
    try {
      const response = await lookupLaptop({ code: laptop.qr_code })
      setRecord(response.data)
    } catch (err) {
      setRecord(null)
      setLookupError(err.response?.data?.message || 'The laptop could not be opened.')
    }
  }

  const handleQRDetected = (code) => {
    setShowScanner(false)
    setSearchType('code')
    setQuery(code)
    setSearching(true)
    setLookupError('')
    setRecord(null)
    setGuestList([])
    setStudentLaptops([])
    setActionMsg('')
    setActionError('')
    lookupLaptop({ code })
      .then((response) => setRecord(response.data))
      .catch((err) => setLookupError(err.response?.data?.message || 'No record found.'))
      .finally(() => setSearching(false))
  }

  const doLaptopAction = async (type, apiFn, reason) => {
    if (!record) return
    setActionLoading(type)
    setActionMsg('')
    setActionError('')
    try {
      await apiFn(record.id, reason)
      const params = record.qr_code
        ? { code: record.qr_code }
        : record.serial_number
          ? { serialNumber: record.serial_number }
          : { studentId: record.student_id }
      const response = await lookupLaptop(params)
      setRecord(response.data)
      setStudentLaptops((current) =>
        current.map((item) => (item.id === record.id ? { ...item, ...response.data } : item)),
      )
      const label = type === 'verify' ? 'Laptop verified successfully.'
        : type === 'entry' ? 'Entry recorded successfully.'
          : type === 'exit' ? 'Exit recorded successfully.'
            : 'Laptop blocked successfully.'
      setActionMsg(label)
      loadLogs()
      loadStats()
    } catch (err) {
      setActionError(err.response?.data?.message || 'The action could not be completed.')
    } finally {
      setActionLoading(null)
    }
  }

  const refreshRecord = async () => {
    if (!record) return
    try {
      const params = record.type === 'guest'
        ? { code: record.guest_code }
        : record.qr_code
          ? { code: record.qr_code }
          : record.serial_number
            ? { serialNumber: record.serial_number }
            : { studentId: record.student_id }
      const response = await lookupLaptop(params)
      setRecord(response.data)
      loadLogs()
    } catch {
      /* Keep the last known record visible. */
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await loadLogs()
      loadStats()
      loadNotifications()
      if (record) await refreshRecord()
    } finally {
      setRefreshing(false)
    }
  }

  const handleMarkNotificationsRead = async () => {
    if (typeof markNotificationsRead !== 'function') return
    setMarkingRead(true)
    try {
      await markNotificationsRead()
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
    } catch {
      /* Leave unread badges intact when the request fails. */
    } finally {
      setMarkingRead(false)
    }
  }

  const formatNotificationDate = (value) => {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const sortBy = (key) => {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDirection('desc')
  }

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    setActionMsg('')
    setActionError('')
    if (tab !== 'scan') setShowScanner(false)
  }

  const status = record?.verification_status
  const verification = VERIFICATION_META[status] || VERIFICATION_META.PENDING
  const securityStatus = record?.security_status || 'ACTIVE'
  const security = SECURITY_META[securityStatus] || SECURITY_META.ACTIVE
  const recordOnCampus = Boolean(record?.is_in_campus)

  return (
    <div style={styles.shell} className="guard-shell">
      <style>{`

        @keyframes guard-spin { to { transform: rotate(360deg); } }
        @keyframes guard-fade {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: none; }
        }

        .guard-reveal { scroll-margin-top: 76px; }
        .guard-shell * { box-sizing: border-box; }
        .guard-shell button { font-family: inherit; }
        .guard-shell input, .guard-shell textarea { font-family: inherit; }
        .guard-shell ::selection { background: rgba(0, 51, 160, 0.16); }

        .guard-nav-item { transition: background-color .16s ease, color .16s ease, box-shadow .16s ease; }
        .guard-nav-item:hover { background: ${C.navySoft}; color: ${C.navy}; }
        .guard-nav-item.is-active:hover { background: ${C.navy}; color: #fff; }

        .guard-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          height: 48px;
          padding: 0 18px;
          border: 1px solid transparent;
          border-radius: 9px;
          font-size: 14px;
          font-weight: 700;
          line-height: 1;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color .16s ease, border-color .16s ease, transform .16s ease, box-shadow .16s ease;
        }
        .guard-btn-primary {
          background: ${C.navy};
          border-color: ${C.navy};
          color: #fff;
          box-shadow: 0 6px 16px -8px rgba(0, 51, 160, 0.55);
        }
        .guard-btn-primary:hover:not(:disabled) {
          background: ${C.navyDark};
          border-color: ${C.navyDark};
          box-shadow: 0 10px 20px -10px rgba(0, 51, 160, 0.6);
        }
        .guard-btn-outline { background: ${C.card}; border-color: ${C.borderStrong}; color: ${C.navy}; }
        .guard-btn-outline:hover:not(:disabled) { border-color: ${C.navy}; background: ${C.navySoft}; }
        .guard-btn-danger { background: ${C.card}; border-color: ${C.redBorder}; color: ${C.red}; }
        .guard-btn-danger:hover:not(:disabled) { background: ${C.redSoft}; border-color: ${C.red}; }
        .guard-btn-sm { height: 40px; padding: 0 13px; border-radius: 8px; font-size: 13px; gap: 5px; }
        .guard-btn:hover:not(:disabled) { transform: translateY(-1px); }
        .guard-btn:active:not(:disabled) { transform: translateY(0); }
        .guard-btn:disabled { opacity: .48; cursor: not-allowed; transform: none; box-shadow: none; }
        .guard-btn:focus-visible,
        .guard-nav-item:focus-visible,
        .guard-filter:focus-visible,
        .guard-segment:focus-visible,
        .guard-link-button:focus-visible {
          outline: 2px solid ${C.gold};
          outline-offset: 2px;
        }

        .guard-input:focus {
          border-color: ${C.navy} !important;
          box-shadow: 0 0 0 3px rgba(0, 51, 160, 0.12) !important;
          outline: none;
        }

        .guard-filter { background: ${C.card}; border-color: ${C.border}; color: ${C.textSoft}; transition: background-color .16s ease, border-color .16s ease, color .16s ease; }
        .guard-filter:hover { border-color: ${C.navy}; color: ${C.navy}; }
        .guard-filter.is-active { background: ${C.navy}; border-color: ${C.navy}; color: #fff; }
        .guard-filter.is-active:hover { color: #fff; }

        .guard-segment { transition: background-color .16s ease, color .16s ease, box-shadow .16s ease; }
        .guard-segment:hover { color: ${C.navy}; }

        .guard-row:hover { background: #F8FAFD; }
        .guard-result-item:hover { background: ${C.navySoft}; }
        .guard-fade { animation: guard-fade .24s ease; }

        .guard-table tbody tr:last-child td { border-bottom: none; }

        @media (max-width: 1120px) {
          .guard-layout { grid-template-columns: minmax(0, 1fr) !important; }
          .guard-sidebar { position: static !important; padding: 6px !important; }
          .guard-nav { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .guard-nav-item { align-items: center !important; }
          .guard-side-note { display: none !important; }
        }

        @media (max-width: 860px) {
          .guard-band-inner { padding: 16px !important; }
          .guard-layout { padding: 14px 14px 32px !important; gap: 14px !important; }
          .guard-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; order: 1; }
          .guard-log { order: 2; }
          .guard-card { padding: 16px !important; }
          .guard-search-button { flex: 1 1 auto; }
          .guard-nav-copy, .guard-page-description, .guard-stat-hint { display: none !important; }
        }

        @media (max-width: 620px) {
          .guard-clock { display: none; }
          .guard-band-inner { padding: 10px 16px !important; flex-wrap: nowrap !important; align-items: center !important; }
          .guard-nav-item { flex-direction: column; justify-content: center; gap: 4px !important; padding: 8px 4px !important; text-align: center !important; }
          .guard-nav-item > span:first-child { width: 28px !important; height: 28px !important; background: none !important; }
          .guard-card-header { margin-bottom: 14px !important; }
          .guard-segmented { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .guard-filters { flex-wrap: nowrap !important; overflow-x: auto; margin: 0 -16px 14px !important; padding: 0 16px 4px; }
          .guard-filters > * { flex: 0 0 auto; }
          .guard-form-grid { grid-template-columns: minmax(0, 1fr) !important; }
          .guard-form-grid > div { grid-column: auto !important; }
          .guard-detail-grid { gap: 12px 14px !important; }
          .guard-action-bar { align-items: stretch !important; }
          .guard-actions { width: 100%; display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .guard-actions .guard-btn { width: 100%; padding: 0 8px; }
          .guard-actions .guard-btn-danger:last-child:nth-child(odd) { grid-column: 1 / -1; }
          .guard-submit { width: 100%; }
          .guard-photos { width: 100%; }
          .guard-photos figure { flex: 1 1 0; width: auto !important; }
          .guard-photos img,
          .guard-photo-placeholder { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; }
          .guard-issued { align-items: flex-start !important; }

          /* The log becomes a list: owner and device on the left, event and time on the right. */
          .guard-table { display: block !important; min-width: 0 !important; }
          .guard-table thead { display: none; }
          .guard-table tbody { display: block; }
          .guard-row {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 2px 12px;
            padding: 11px 13px;
            border-bottom: 1px solid ${C.border};
          }
          .guard-row:last-child { border-bottom: 0; }
          .guard-row td { padding: 0 !important; border: 0 !important; overflow-wrap: anywhere; }
          .guard-td-owner { grid-area: 1 / 1; }
          .guard-td-event { grid-area: 1 / 2; justify-self: end; }
          .guard-td-device { grid-area: 2 / 1; }
          .guard-td-when { grid-area: 2 / 2; justify-self: end; }
          .guard-td-when > div { flex-direction: row !important; align-items: baseline; gap: 6px !important; }
          .guard-td-officer { grid-area: 3 / 1 / auto / -1; font-size: 13px !important; }
          .guard-table tr:not(.guard-row), .guard-table tr:not(.guard-row) td { display: block; }
        }
      `}</style>

      <AASTUHeader subtitle="Guard Operations" />

      <div style={styles.pageBand}>
        <div style={styles.pageBandInner} className="guard-band-inner">
          <div>
            <h1 style={styles.pageTitle}>Guard console</h1>
            <p style={styles.pageDescription} className="guard-page-description">
              Verify registered laptops, issue guest passes, and keep an accurate record of every entry and
              exit at the gate.
            </p>
          </div>

          <div style={styles.pageMeta} className="guard-page-meta">
            <div style={styles.clockBox} className="guard-clock">
              <div style={styles.clockLabel}>Local time</div>
              <div style={styles.clockValue}>{liveTime.toLocaleTimeString('en-GB')}</div>
              <div style={styles.clockDate}>
                {liveTime.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
            </div>
            <button
              type="button"
              className="guard-btn guard-btn-outline guard-btn-sm"
              style={styles.notificationButton}
              onClick={() => setNotificationsOpen(true)}
              aria-label={
                unreadNotifications > 0
                  ? `Notifications, ${unreadNotifications} unread`
                  : 'Notifications'
              }
            >
              <Icon name="bell" size={17} />
              {unreadNotifications > 0 && (
                <span style={styles.notificationBadge}>
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
            <div
              style={{
                ...styles.systemBox,
                ...(isConnected
                  ? {}
                  : { borderColor: C.border, backgroundColor: C.surface, color: C.textSoft }),
              }}
            >
              <span
                style={{
                  ...styles.onlineDot,
                  ...(isConnected ? {} : { backgroundColor: C.muted, boxShadow: 'none' }),
                }}
              />
              {isConnected ? 'Live' : 'Offline'}
            </div>
          </div>
        </div>
      </div>

      <div style={styles.layout} className="guard-layout">
        <aside style={styles.sidebar} className="guard-sidebar">
          <nav style={styles.nav} className="guard-nav" aria-label="Guard workspace">
            {actionItems.map((item) => {
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`guard-nav-item${active ? ' is-active' : ''}`}
                  style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }}
                  onClick={() => handleTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                >
                  <span style={{ ...styles.navIcon, ...(active ? styles.navIconActive : {}) }}>
                    <Icon name={item.icon} size={17} />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={styles.navItemLabel}>{item.label}</span>
                    <span
                      className="guard-nav-copy"
                      style={{
                        ...styles.navItemCopy,
                        ...(active ? { color: 'rgba(255,255,255,0.68)' } : {}),
                      }}
                    >
                      {item.copy}
                    </span>
                  </span>
                </button>
              )
            })}
          </nav>

          <div style={styles.sideNote} className="guard-side-note">
            <span style={{ color: '#8A5A00', marginTop: 1 }}>
              <Icon name="shield" size={18} />
            </span>
            <div>
              <div style={styles.sideNoteTitle}>Verification reminder</div>
              <p style={styles.sideNoteText}>
                Match the owner photo and serial number before approving any device movement.
              </p>
            </div>
          </div>
        </aside>

        <main style={styles.main}>
          {activeTab === 'scan' && (
            <>
              <div style={styles.statGrid} className="guard-stat-grid">
                <StatCard
                  label="Entries today"
                  value={stats.entries}
                  hint="Devices and guests admitted"
                  icon="login"
                  tone="success"
                />
                <StatCard
                  label="Exits today"
                  value={stats.exits}
                  hint="Devices and guests released"
                  icon="logout"
                  tone="warning"
                />
                <StatCard
                  label="Guest scans today"
                  value={stats.guests}
                  hint="Visitor gate movements"
                  icon="user"
                  tone="info"
                />
                <StatCard
                  label="Denied attempts"
                  value={stats.denied}
                  hint="Rejected at the gate, all time"
                  icon="alert"
                  tone="danger"
                />
              </div>

              <section style={styles.card} className="guard-card">
                <header style={styles.cardHeader} className="guard-card-header">
                  <div>
                    <h2 style={styles.cardTitle}>Laptop & guest lookup</h2>
                    <p style={styles.cardSubtitle}>
                      Scan the QR code, or search by number, student ID, serial or guest name.
                    </p>
                  </div>
                </header>

                <div style={styles.segmented} className="guard-segmented" role="group" aria-label="Search by">
                  {[
                    { id: 'code', label: 'Gate code' },
                    { id: 'studentId', label: 'Student ID' },
                    { id: 'serialNumber', label: 'Serial' },
                    { id: 'guestName', label: 'Guest name' },
                  ].map(({ id, label }) => {
                    const selected = searchType === id
                    return (
                      <button
                        key={id}
                        type="button"
                        className="guard-segment"
                        style={{ ...styles.segment, ...(selected ? styles.segmentActive : {}) }}
                        onClick={() => {
                          setSearchType(id)
                          setGuestList([])
                          setStudentLaptops([])
                          setRecord(null)
                          setLookupError('')
                        }}
                        aria-pressed={selected}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>

                <form onSubmit={handleSearch} style={styles.searchForm}>
                  <div style={styles.searchRow} className="guard-search-row">
                    <div style={styles.searchField}>
                      <span style={styles.searchIcon}>
                        <Icon name="search" size={18} />
                      </span>
                      <input
                        className="guard-input"
                        style={styles.searchInput}
                        aria-label="Lookup query"
                        placeholder={
                          searchType === 'code'
                            ? 'e.g. 48271935'
                            : searchType === 'studentId'
                              ? 'e.g. ETS0123/14'
                              : searchType === 'serialNumber'
                                ? 'e.g. SN-DELL-001'
                                : 'e.g. John Doe'
                        }
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        inputMode={searchType === 'code' ? 'numeric' : 'text'}
                      />
                    </div>

                    <button
                      className="guard-btn guard-btn-primary guard-search-button"
                      style={styles.searchButton}
                      type="submit"
                      disabled={searching || !searchValidation.valid}
                    >
                      {searching ? <Spinner /> : <Icon name="search" size={16} />}
                      {searching ? 'Searching…' : 'Search'}
                    </button>

                    {searchType !== 'guestName' && (
                      <button
                        type="button"
                        className="guard-btn guard-btn-outline guard-search-button"
                        style={styles.searchButton}
                        onClick={() => setShowScanner((visible) => !visible)}
                      >
                        <Icon name="scan" size={16} />
                        Scan QR
                      </button>
                    )}
                  </div>

                  <div
                    style={{
                      ...styles.searchHelper,
                      color: searchValidation.valid ? C.green : C.muted,
                    }}
                  >
                    <Icon name={searchValidation.valid ? 'check' : 'search'} size={14} />
                    {searchValidation.message}
                  </div>
                </form>

                {showScanner && (
                  <QRScanner onDetected={handleQRDetected} onClose={() => setShowScanner(false)} />
                )}

                {blockReasonModal && record && (
                  <BlockReasonModal
                    laptop={record}
                    onConfirm={(reason) => {
                      setBlockReasonModal(false)
                      doLaptopAction('block', blockLaptop, reason)
                    }}
                    onCancel={() => setBlockReasonModal(false)}
                  />
                )}

                {lookupError && (
                  <div style={{ marginTop: 16 }}>
                    <Alert tone="warning" title="No match found">{lookupError}</Alert>
                  </div>
                )}

                {studentLaptops.length > 0 && (
                  <div style={styles.resultList}>
                    <div style={styles.resultListHeader}>
                      {studentLaptops[0].student_full_name || studentLaptops[0].owner_name} has{' '}
                      {studentLaptops.length} laptops. Choose the one at the gate.
                    </div>
                    {studentLaptops.map((laptop) => {
                      const meta = VERIFICATION_META[laptop.verification_status] || VERIFICATION_META.PENDING
                      const reported = SECURITY_META[laptop.security_status]
                      const chip = reported && laptop.security_status !== 'ACTIVE' ? reported : meta
                      return (
                        <button
                          key={laptop.id}
                          type="button"
                          className="guard-result-item"
                          style={styles.resultListItem}
                          aria-pressed={record?.id === laptop.id}
                          onClick={() => {
                            setActionMsg('')
                            setActionError('')
                            selectLaptop(laptop)
                          }}
                        >
                          <span style={{ minWidth: 0 }}>
                            <span style={styles.resultListName}>{laptop.brand} {laptop.model}</span>
                            <span style={styles.resultListMeta}>Serial {laptop.serial_number}</span>
                          </span>
                          <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
                        </button>
                      )
                    })}
                  </div>
                )}

                {guestList.length > 0 && (
                  <div style={styles.resultList}>
                    <div style={styles.resultListHeader}>
                      {guestList.length} guest{guestList.length !== 1 ? 's' : ''} found, choose one to open the
                      pass.
                    </div>
                    {guestList.map((guest) => (
                      <button
                        key={guest.id}
                        type="button"
                        className="guard-result-item"
                        style={styles.resultListItem}
                        onClick={() => {
                          setRecord({ ...guest, type: 'guest' })
                          setGuestList([])
                        }}
                      >
                        <span style={{ minWidth: 0 }}>
                          <span style={styles.resultListName}>{guest.guest_name}</span>
                          <span style={styles.resultListMeta}>
                            {guest.device_brand} · Code <span style={styles.monoInline}>{guest.guest_code}</span>
                          </span>
                        </span>
                        <StatusChip tone={guest.is_in_campus ? 'info' : 'neutral'}>
                          {guest.is_in_campus ? 'On campus' : 'Off campus'}
                        </StatusChip>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {record?.type === 'guest' && (
                <Reveal key={record.id}>
                  <GuestCard guest={record} onRefresh={refreshRecord} />
                </Reveal>
              )}

              {record?.type === 'laptop' && (
                <Reveal key={record.id}><section style={styles.card} className="guard-card guard-fade">
                  <header style={styles.cardHeader} className="guard-card-header">
                    <div>
                      <h2 style={styles.cardTitle}>Laptop verification</h2>
                      <p style={styles.cardSubtitle}>
                        Confirm that the physical device matches the registered owner and serial number.
                      </p>
                    </div>
                    <div style={styles.chipRow}>
                      <StatusChip tone={verification.tone}>{verification.label}</StatusChip>
                      <StatusChip tone={security.tone}>{security.label}</StatusChip>
                      <StatusChip tone={recordOnCampus ? 'info' : 'neutral'}>
                        {recordOnCampus ? 'On campus' : 'Off campus'}
                      </StatusChip>
                    </div>
                  </header>

                  {actionMsg && <div style={{ marginBottom: 16 }}><Alert tone="success">{actionMsg}</Alert></div>}
                  {actionError && <div style={{ marginBottom: 16 }}><Alert tone="danger" title="Action failed">{actionError}</Alert></div>}

                  {status === 'BLOCKED' && (
                    <div style={{ marginBottom: 16 }}>
                      <Alert tone="danger" title="Access denied">
                        This laptop is blocked. No entry or exit is permitted.
                      </Alert>
                    </div>
                  )}

                  {securityStatus === 'STOLEN' && (
                    <div style={{ marginBottom: 16 }}>
                      <Alert tone="danger" title="Security alert">
                        This laptop is reported stolen. Exit approval is not permitted.
                        {record.report_reason ? <div style={styles.alertReason}>Reason: {record.report_reason}</div> : null}
                      </Alert>
                    </div>
                  )}

                  {securityStatus === 'LOST' && (
                    <div style={{ marginBottom: 16 }}>
                      <Alert tone="warning" title="Reported lost">
                        This laptop is currently reported lost.
                        {record.report_reason ? <div style={styles.alertReason}>Reason: {record.report_reason}</div> : null}
                      </Alert>
                    </div>
                  )}

                  <div style={styles.resultBody} className="guard-result-body">
                    <div style={styles.photos} className="guard-photos">
                      <figure style={styles.figure}>
                        <SafeImage
                          src={buildPhotoUrl(record.photo_url)}
                          alt={`${record.brand || 'Registered'} laptop`}
                          style={styles.photo}
                          fallback={
                          <div style={styles.photoPlaceholder} className="guard-photo-placeholder">
                            <Icon name="laptop" size={28} />
                          </div>
                          }
                        />
                        <figcaption style={styles.figCaption}>Laptop photo</figcaption>
                      </figure>
                      <figure style={styles.figure}>
                        <SafeImage
                          src={buildPhotoUrl(record.student_photo_url)}
                          alt={`${record.owner_name || 'Registered'} student`}
                          style={styles.photo}
                          fallback={
                          <div style={styles.photoPlaceholder} className="guard-photo-placeholder">
                            <Icon name="user" size={28} />
                          </div>
                          }
                        />
                        <figcaption style={styles.figCaption}>Owner photo</figcaption>
                      </figure>
                    </div>

                    <div style={styles.detailsWrap}>
                      <dl className="guard-detail-grid" style={styles.detailGrid}>
                        <Detail label="Owner" value={record.student_full_name || record.owner_name} />
                        <Detail label="Student ID" value={record.student_id} />
                        <Detail label="Email" value={record.owner_email} />
                        <Detail label="Phone" value={record.registrant_phone} />
                        <Detail label="Brand" value={record.brand} />
                        <Detail label="Model" value={record.model} />
                        <Detail label="Serial number" value={record.serial_number} mono />
                        <Detail label="Verified by" value={record.verified_by_name} />
                        {record.reported_at && (
                          <Detail
                            label="Reported at"
                            value={new Date(record.reported_at).toLocaleString('en-GB')}
                          />
                        )}
                      </dl>
                    </div>
                  </div>

                  <div className="guard-action-bar" style={styles.actionBar}>
                    <p style={styles.actionHint}>
                      {status === 'PENDING'
                        ? 'Match the owner photo and serial number before verifying this device.'
                        : status === 'VERIFIED'
                          ? 'Entry and exit events are attributed to your officer account.'
                          : 'This device is blocked. Contact the security office to resolve it.'}
                    </p>

                    <div style={styles.actions} className="guard-actions">
                      {status === 'PENDING' && (
                        <button
                          type="button"
                          className="guard-btn guard-btn-primary"
                          style={styles.actionButton}
                          onClick={() => doLaptopAction('verify', verifyLaptop)}
                          disabled={!!actionLoading}
                        >
                          <Icon name="check" size={16} />
                          {actionLoading === 'verify' ? 'Verifying…' : 'Verify Laptop'}
                        </button>
                      )}

                      {status === 'VERIFIED' && (
                        <>
                          <button
                            type="button"
                            className="guard-btn guard-btn-primary"
                            style={styles.actionButton}
                            onClick={() => doLaptopAction('entry', logEntry)}
                            disabled={!!actionLoading || recordOnCampus}
                            title={recordOnCampus ? 'Laptop is already on campus' : undefined}
                          >
                            <Icon name="login" size={16} />
                            {actionLoading === 'entry' ? 'Logging…' : 'Allow Entry'}
                          </button>
                          <button
                            type="button"
                            className="guard-btn guard-btn-outline"
                            style={{ ...styles.actionButton, color: C.amber, borderColor: C.amberBorder }}
                            onClick={() => doLaptopAction('exit', logExit)}
                            disabled={!!actionLoading || securityStatus === 'STOLEN' || !recordOnCampus}
                            title={
                              securityStatus === 'STOLEN'
                                ? 'Exit is not permitted for a stolen laptop'
                                : !recordOnCampus
                                  ? 'Laptop is not on campus'
                                  : undefined
                            }
                          >
                            <Icon name="logout" size={16} />
                            {actionLoading === 'exit' ? 'Logging…' : 'Allow Exit'}
                          </button>
                        </>
                      )}

                      {(status === 'PENDING' || status === 'VERIFIED') && (
                        <button
                          type="button"
                          className="guard-btn guard-btn-danger"
                          style={styles.actionButton}
                          onClick={() => setBlockReasonModal(true)}
                          disabled={!!actionLoading}
                        >
                          <Icon name="lock" size={15} />
                          {actionLoading === 'block' ? 'Blocking…' : 'Block Laptop'}
                        </button>
                      )}
                    </div>
                  </div>
                </section></Reveal>
              )}
            </>
          )}

          {(activeTab === 'register' || activeTab === 'registerLaptop') && (
            <section style={styles.card} className="guard-card guard-fade">
              <header style={styles.cardHeader} className="guard-card-header">
                <div>
                  <h2 style={styles.cardTitle}>
                    {activeTab === 'register' ? 'Guest pass registration' : 'Laptop registration'}
                  </h2>
                  <p style={styles.cardSubtitle}>
                    {activeTab === 'register'
                      ? 'Issue a temporary gate pass for a visitor and their device.'
                      : 'Enter the student ID, check the person, then add the laptop.'}
                  </p>
                </div>
              </header>

              {activeTab === 'register' ? (
                <GuestRegistrationForm onSuccess={loadLogs} />
              ) : (
                <GuardRegisterLaptopForm />
              )}
            </section>
          )}

          <section style={styles.card} className="guard-card guard-log">
            <header style={styles.cardHeader} className="guard-card-header">
              <div>
                <h2 style={styles.cardTitle}>Gate activity log</h2>
                <p style={styles.cardSubtitle}>Every entry and exit recorded at the gate, newest first.</p>
              </div>
              <button
                type="button"
                className="guard-btn guard-btn-outline guard-btn-sm"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <Icon
                  name="refresh"
                  size={15}
                  style={refreshing ? { animation: 'guard-spin .8s linear infinite' } : undefined}
                />
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </button>
            </header>

            <div style={styles.filterBar} className="guard-filters">
              {filterButtons.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`guard-filter${tableFilter === filter.id ? ' is-active' : ''}`}
                  style={styles.filterButton}
                  onClick={() => {
                    setTableFilter(filter.id)
                    setTablePage(1)
                  }}
                  aria-pressed={tableFilter === filter.id}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div style={styles.tableWrap}>
              <table style={styles.table} className="guard-table">
                <thead>
                  <tr>
                    <th scope="col" style={styles.th}>Event</th>
                    <th
                      scope="col"
                      style={styles.th}
                      aria-sort={
                        sortKey === 'time'
                          ? sortDirection === 'asc' ? 'ascending' : 'descending'
                          : 'none'
                      }
                    >
                      <button type="button" style={styles.thButton} onClick={() => sortBy('time')}>
                        Date & time
                        <Icon name="sort" size={12} />
                      </button>
                    </th>
                    <th
                      scope="col"
                      style={styles.th}
                      aria-sort={
                        sortKey === 'guard'
                          ? sortDirection === 'asc' ? 'ascending' : 'descending'
                          : 'none'
                      }
                    >
                      <button type="button" style={styles.thButton} onClick={() => sortBy('guard')}>
                        Officer
                        <Icon name="sort" size={12} />
                      </button>
                    </th>
                    <th
                      scope="col"
                      style={styles.th}
                      aria-sort={
                        sortKey === 'owner'
                          ? sortDirection === 'asc' ? 'ascending' : 'descending'
                          : 'none'
                      }
                    >
                      <button type="button" style={styles.thButton} onClick={() => sortBy('owner')}>
                        Owner / guest
                        <Icon name="sort" size={12} />
                      </button>
                    </th>
                    <th scope="col" style={styles.th}>Device</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedLogs.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={styles.emptyCell}>
                        <div style={styles.emptyIcon}>
                          <Icon name="list" size={22} />
                        </div>
                        <div style={styles.emptyTitle}>No gate activity to show</div>
                        <p style={styles.emptyText}>
                          Records will appear here as laptops and guest passes move through the gate.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    displayedLogs.map((log, index) => {
                      const isGuest = log.type === 'guest'
                      const when = formatActivity(log.scanned_at)
                      const owner = isGuest ? log.guest_name : log.owner_name
                      const device = isGuest
                        ? log.guest_brand || 'Guest device'
                        : [log.brand, log.serial_number].filter(Boolean).join(' · ') || '—'

                      return (
                        <tr
                          key={log.id || `${log.scanned_at}-${index}`}
                          className="guard-row"
                          style={index % 2 === 1 ? styles.rowAlt : undefined}
                        >
                          <td className="guard-td-event" style={styles.td}>
                            <div style={styles.eventCell}>
                              <ActionBadge action={log.action} />
                              {isGuest && (
                                <span style={styles.guestTag}>
                                  <Icon name="user" size={11} />
                                  Guest
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="guard-td-when" style={styles.td}>
                            <div style={styles.timeCell}>
                              <span style={styles.timeDate}>{when.date}</span>
                              <span style={styles.timeValue}>{when.time}</span>
                            </div>
                          </td>
                          <td className="guard-td-officer" style={styles.td}>{log.scanned_by_name || '—'}</td>
                          <td className="guard-td-owner" style={{ ...styles.td, color: C.text, fontWeight: 600 }}>{owner || '—'}</td>
                          <td className="guard-td-device" style={styles.td}>{device}</td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>


            <div style={styles.pagination}>
              <span style={styles.pageInfo}>
                {sortedLogs.length === 0
                  ? '0 records'
                  : `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, sortedLogs.length)} of ${sortedLogs.length}`}
                {lastSynced ? ` · Synced ${lastSynced.toLocaleTimeString('en-GB')}` : ''}
              </span>
              <div style={styles.pageActions}>
                <button
                  type="button"
                  className="guard-btn guard-btn-outline guard-btn-sm"
                  onClick={() => setTablePage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                >
                  <Icon name="chevronLeft" size={14} />
                  Previous
                </button>
                <span style={styles.pageStatus}>Page {currentPage} of {pageCount}</span>
                <button
                  type="button"
                  className="guard-btn guard-btn-outline guard-btn-sm"
                  onClick={() => setTablePage((page) => Math.min(pageCount, page + 1))}
                  disabled={currentPage === pageCount}
                >
                  Next
                  <Icon name="chevronRight" size={14} />
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      <AASTUFooter />

      {notificationsOpen && (
        <div
          style={styles.notificationOverlay}
          role="presentation"
          onClick={() => setNotificationsOpen(false)}
        >
          <aside
            style={styles.notificationDrawer}
            role="dialog"
            aria-modal="true"
            aria-label="Notifications"
            onClick={(event) => event.stopPropagation()}
          >
            <header style={styles.notificationHeader}>
              <div>
                <h2 style={styles.notificationTitle}>Notifications</h2>
                <p style={styles.notificationSubtitle}>
                  {unreadNotifications > 0
                    ? `${unreadNotifications} unread notification${unreadNotifications === 1 ? '' : 's'}`
                    : 'You are all caught up.'}
                </p>
              </div>
              <button
                type="button"
                className="guard-btn guard-btn-outline guard-btn-sm"
                onClick={() => setNotificationsOpen(false)}
                aria-label="Close notifications"
              >
                <Icon name="close" size={15} />
              </button>
            </header>

            <div style={styles.notificationToolbar}>
              <button
                type="button"
                className="guard-btn guard-btn-outline guard-btn-sm"
                onClick={handleMarkNotificationsRead}
                disabled={markingRead || unreadNotifications === 0}
              >
                <Icon name="check" size={14} />
                {markingRead ? 'Marking…' : 'Mark all as read'}
              </button>
            </div>

            <div style={styles.notificationList}>
              {notifications.length === 0 ? (
                <div style={styles.notificationEmpty}>
                  <div style={styles.emptyIcon}>
                    <Icon name="bell" size={22} />
                  </div>
                  <div style={styles.emptyTitle}>No notifications</div>
                  <p style={styles.emptyText}>
                    Reports and verification updates will appear here as they happen.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <article
                    key={notification.id}
                    style={{
                      ...styles.notificationItem,
                      ...(notification.isRead ? {} : styles.notificationItemUnread),
                    }}
                  >
                    <div style={styles.notificationItemTop}>
                      <strong style={styles.notificationItemTitle}>
                        {notification.title || 'Notification'}
                      </strong>
                      {!notification.isRead && <span style={styles.notificationUnreadDot} />}
                    </div>
                    <p style={styles.notificationItemBody}>{notification.body || ''}</p>
                    <span style={styles.notificationItemTime}>
                      {formatNotificationDate(notification.createdAt)}
                    </span>
                  </article>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, hint, icon, tone }) {
  const palette = TONES[tone] || TONES.info
  return (
    <div style={styles.statCard} className="guard-stat">
      <div style={styles.statTop}>
        <span style={styles.statLabel}>{label}</span>
        <span
          style={{
            ...styles.statIcon,
            backgroundColor: palette.bg,
            color: palette.color,
            border: `1px solid ${palette.border}`,
          }}
        >
          <Icon name={icon} size={16} />
        </span>
      </div>
      <div style={styles.statValue}>{value}</div>
      <div style={styles.statHint} className="guard-stat-hint">{hint}</div>
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = {
  shell: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: C.surface,
    color: C.text,
    fontFamily: C.font,
    WebkitFontSmoothing: 'antialiased',
  },

  pageBand: {
    background: 'linear-gradient(180deg, #FFFFFF 0%, #FBFCFE 100%)',
    borderBottom: `1px solid ${C.border}`,
  },
  pageBandInner: {
    width: '100%',
    maxWidth: 1320,
    margin: '0 auto',
    padding: '24px 28px 22px',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 24,
    flexWrap: 'wrap',
  },
  pageTitle: {
    margin: '8px 0 0',
    fontSize: 'clamp(24px, 3vw, 31px)',
    lineHeight: 1.15,
    fontWeight: 700,
    letterSpacing: '-0.02em',
    color: C.text,
  },
  pageDescription: {
    margin: '8px 0 0',
    maxWidth: 620,
    fontSize: 14,
    lineHeight: 1.6,
    color: C.textSoft,
  },
  pageMeta: { display: 'flex', alignItems: 'center', gap: 10 },
  clockBox: {
    padding: '9px 14px',
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    backgroundColor: C.card,
    minWidth: 168,
  },
  clockLabel: {
    fontSize: 14,
    fontWeight: 700,
    color: C.muted,
  },
  clockValue: {
    marginTop: 2,
    fontSize: 20,
    lineHeight: 1.2,
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums',
    letterSpacing: '0.02em',
    color: C.text,
  },
  clockDate: { marginTop: 1, fontSize: 14, color: C.textSoft },
  systemBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '9px 13px',
    border: `1px solid ${C.greenBorder}`,
    borderRadius: 10,
    backgroundColor: C.greenSoft,
    color: C.green,
    fontSize: 14,
    fontWeight: 600,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    backgroundColor: C.green,
    boxShadow: '0 0 0 3px rgba(19, 122, 75, 0.14)',
  },
  notificationButton: {
    position: 'relative',
    padding: '0 12px',
    minHeight: 42,
  },
  notificationBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    padding: '0 4px',
    borderRadius: 999,
    backgroundColor: C.red,
    color: '#fff',
    fontSize: 11,
    fontWeight: 700,
    display: 'grid',
    placeItems: 'center',
    border: '2px solid #fff',
  },
  notificationOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 700,
    display: 'flex',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(9, 16, 31, 0.4)',
  },
  notificationDrawer: {
    width: 'min(420px, 100%)',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: C.card,
    boxShadow: '-16px 0 40px rgba(9, 16, 31, 0.18)',
    animation: 'guard-fade .2s ease',
  },
  notificationHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    padding: '20px 20px 14px',
    borderBottom: `1px solid ${C.border}`,
  },
  notificationTitle: { margin: '4px 0 0', fontSize: 18, fontWeight: 700, color: C.text },
  notificationSubtitle: { margin: '4px 0 0', fontSize: 14, color: C.muted },
  notificationToolbar: {
    padding: '10px 20px',
    borderBottom: `1px solid ${C.border}`,
    backgroundColor: '#FBFCFE',
  },
  notificationList: { flex: 1, overflowY: 'auto' },
  notificationItem: {
    padding: '14px 20px',
    borderBottom: `1px solid ${C.border}`,
    backgroundColor: C.card,
  },
  notificationItemUnread: { backgroundColor: C.navySoft },
  notificationItemTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notificationItemTitle: { fontSize: 14, fontWeight: 700, color: C.text },
  notificationItemBody: { margin: '5px 0 0', fontSize: 14, lineHeight: 1.55, color: C.textSoft },
  notificationItemTime: {
    display: 'block',
    marginTop: 7,
    fontSize: 14,
    fontWeight: 600,
    letterSpacing: '0.03em',
    color: C.muted,
  },
  notificationUnreadDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    backgroundColor: C.navy,
    flexShrink: 0,
  },
  notificationEmpty: { padding: '48px 24px', textAlign: 'center' },

  layout: {
    width: '100%',
    maxWidth: 1320,
    margin: '0 auto',
    padding: '22px 28px 40px',
    display: 'grid',
    gridTemplateColumns: '272px minmax(0, 1fr)',
    gap: 22,
    alignItems: 'start',
    flex: 1,
    boxSizing: 'border-box',
  },
  sidebar: {
    position: 'sticky',
    top: 92,
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    padding: 14,
    backgroundColor: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    boxShadow: shadow.card,
  },
  nav: { display: 'flex', flexDirection: 'column', gap: 5 },
  navItem: {
    width: '100%',
    display: 'flex',
    alignItems: 'flex-start',
    gap: 11,
    padding: '10px 10px',
    border: '1px solid transparent',
    borderRadius: 10,
    backgroundColor: 'transparent',
    color: C.textSoft,
    textAlign: 'left',
    cursor: 'pointer',
  },
  navItemActive: {
    backgroundColor: C.navy,
    color: '#fff',
    boxShadow: '0 10px 22px -12px rgba(0, 51, 160, 0.6)',
  },
  navIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    display: 'grid',
    placeItems: 'center',
    backgroundColor: C.surface,
    color: C.navy,
    flexShrink: 0,
  },
  navIconActive: { backgroundColor: 'rgba(255,255,255,0.14)', color: C.gold },
  navItemLabel: { display: 'block', fontSize: 14, fontWeight: 700, lineHeight: 1.25 },
  navItemCopy: { display: 'block', marginTop: 2, fontSize: 14, lineHeight: 1.4, color: C.muted },
  sideNote: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 9,
    padding: 12,
    borderRadius: 10,
    border: `1px solid ${C.goldBorder}`,
    backgroundColor: C.goldSoft,
  },
  sideNoteTitle: { fontSize: 14, fontWeight: 700, color: '#6B4700' },
  sideNoteText: { margin: '4px 0 0', fontSize: 14, lineHeight: 1.5, color: '#7A5A12' },

  main: { display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 },

  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: 12,
  },
  statCard: {
    padding: '15px 16px 14px',
    backgroundColor: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    boxShadow: shadow.card,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  statTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statLabel: {
    fontSize: 14,
    fontWeight: 700,
    color: C.muted,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
  },
  statValue: {
    fontSize: 27,
    lineHeight: 1,
    fontWeight: 700,
    letterSpacing: '-0.02em',
    color: C.text,
    fontVariantNumeric: 'tabular-nums',
  },
  statHint: { fontSize: 14, lineHeight: 1.4, color: C.muted },

  card: {
    padding: 22,
    backgroundColor: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    boxShadow: shadow.card,
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
    marginBottom: 18,
  },
  cardTitle: { margin: 0, fontSize: 18, lineHeight: 1.3, fontWeight: 700, letterSpacing: '-0.01em', color: C.text },
  cardSubtitle: { margin: '5px 0 0', fontSize: 14, lineHeight: 1.55, color: C.textSoft },
  chipRow: { display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' },

  segmented: {
    display: 'inline-flex',
    flexWrap: 'wrap',
    gap: 3,
    padding: 3,
    marginBottom: 14,
    backgroundColor: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: 9,
  },
  segment: {
    minHeight: 42,
    padding: '7px 13px',
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderRadius: 7,
    backgroundColor: 'transparent',
    color: C.textSoft,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
  segmentActive: {
    backgroundColor: C.card,
    borderColor: C.border,
    color: C.navy,
    boxShadow: '0 1px 3px rgba(16, 24, 40, 0.08)',
  },

  searchForm: { display: 'flex', flexDirection: 'column', gap: 8 },
  searchRow: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'stretch' },
  searchField: { position: 'relative', flex: '1 1 280px', minWidth: 0, display: 'flex', alignItems: 'center' },
  searchIcon: { position: 'absolute', left: 14, display: 'flex', color: C.muted, pointerEvents: 'none' },
  searchInput: {
    width: '100%',
    height: 48,
    padding: '0 14px 0 42px',
    border: `1.5px solid ${C.borderStrong}`,
    borderRadius: 9,
    backgroundColor: C.card,
    color: C.text,
    fontSize: 14,
    outline: 'none',
    transition: 'border-color .16s ease, box-shadow .16s ease',
  },
  searchButton: {},
  searchHelper: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    minHeight: 18,
    fontSize: 14,
    fontWeight: 500,
  },

  resultList: {
    marginTop: 16,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    overflow: 'hidden',
  },
  resultListHeader: {
    padding: '9px 14px',
    backgroundColor: C.surface,
    borderBottom: `1px solid ${C.border}`,
    fontSize: 14,
    fontWeight: 700,
    color: C.muted,
  },
  resultListItem: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '12px 14px',
    border: 'none',
    borderBottom: `1px solid ${C.border}`,
    backgroundColor: C.card,
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'background-color .16s ease',
  },
  resultListName: { display: 'block', fontSize: 14, fontWeight: 700, color: C.text },
  resultListMeta: { display: 'block', overflowWrap: 'anywhere', marginTop: 2, fontSize: 14, color: C.muted },
  monoInline: { fontFamily: C.mono, color: C.navy, fontWeight: 600 },

  resultBody: { display: 'flex', gap: 22, flexWrap: 'wrap' },
  photos: { display: 'flex', gap: 12, flexWrap: 'wrap', alignContent: 'flex-start' },
  figure: { margin: 0, width: 148, flexShrink: 0 },
  photo: {
    display: 'block',
    width: 148,
    height: 148,
    objectFit: 'cover',
    borderRadius: 10,
    border: `1px solid ${C.border}`,
    backgroundColor: C.surface,
  },
  photoPlaceholder: {
    width: 148,
    height: 148,
    display: 'grid',
    placeItems: 'center',
    borderRadius: 10,
    border: `1px dashed ${C.borderStrong}`,
    backgroundColor: C.surface,
    color: C.muted,
  },
  figCaption: { marginTop: 6, fontSize: 14, fontWeight: 600, color: C.muted, textAlign: 'center' },
  detailsWrap: { flex: '1 1 340px', minWidth: 0 },
  detailGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '13px 20px',
    margin: 0,
  },
  detailLabel: {
    margin: 0,
    marginBottom: 3,
    fontSize: 14,
    fontWeight: 700,
    color: C.muted,
  },
  detailValue: {
    margin: 0,
    fontSize: 14,
    lineHeight: 1.5,
    fontWeight: 500,
    color: C.text,
    overflowWrap: 'anywhere',
  },
  mono: { fontFamily: C.mono, color: C.navy, fontWeight: 600, letterSpacing: '0.02em' },
  alertReason: { marginTop: 5, fontSize: 14, fontWeight: 600 },

  actionBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    flexWrap: 'wrap',
    marginTop: 20,
    paddingTop: 16,
    borderTop: `1px solid ${C.border}`,
  },
  actionHint: { margin: 0, flex: '1 1 280px', fontSize: 14, lineHeight: 1.55, color: C.muted },
  actions: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  actionButton: { fontSize: 14 },

  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 15 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  fieldLabel: { fontSize: 14, fontWeight: 600, color: C.text },
  input: {
    width: '100%',
    height: 48,
    padding: '0 12px',
    border: `1.5px solid ${C.borderStrong}`,
    borderRadius: 8,
    backgroundColor: C.card,
    color: C.text,
    fontSize: 14,
    outline: 'none',
    transition: 'border-color .16s ease, box-shadow .16s ease',
  },
  textarea: {
    width: '100%',
    minHeight: 92,
    padding: '10px 12px',
    border: `1.5px solid ${C.borderStrong}`,
    borderRadius: 8,
    backgroundColor: C.card,
    color: C.text,
    fontSize: 14,
    lineHeight: 1.55,
    outline: 'none',
    resize: 'vertical',
  },
  fieldError: { display: 'block', margin: '5px 0 0', fontSize: 14, fontWeight: 500, color: C.red },
  fieldHint: { display: 'block', margin: '5px 0 0', fontSize: 14, color: C.muted },
  formFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
    marginTop: 20,
    paddingTop: 16,
    borderTop: `1px solid ${C.border}`,
  },
  formHint: { margin: 0, flex: '1 1 300px', fontSize: 14, lineHeight: 1.55, color: C.muted },

  ownerCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    flexWrap: 'wrap',
    marginBottom: 16,
    padding: 14,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    backgroundColor: C.surface,
  },
  ownerPhoto: {
    width: 84,
    height: 84,
    flexShrink: 0,
    objectFit: 'cover',
    borderRadius: 10,
    border: `1px solid ${C.border}`,
    backgroundColor: C.card,
  },
  ownerName: { fontSize: 17, fontWeight: 700, lineHeight: 1.3, color: C.text, overflowWrap: 'anywhere' },
  ownerMeta: { marginTop: 2, fontSize: 14, color: C.textSoft },

  issuedPanel: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    flexWrap: 'wrap',
    marginBottom: 20,
    padding: 16,
    border: `1px solid ${C.greenBorder}`,
    borderRadius: 10,
    backgroundColor: C.greenSoft,
  },
  issuedIcon: {
    width: 38,
    height: 38,
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    backgroundColor: C.green,
    color: '#fff',
    flexShrink: 0,
  },
  issuedTitle: { fontSize: 14, fontWeight: 700, color: '#0B5B38' },
  issuedCopy: { margin: '3px 0 0', fontSize: 14, lineHeight: 1.5, color: '#276749' },
  issuedCodeLabel: {
    marginBottom: 4,
    fontSize: 14,
    fontWeight: 700,
    color: '#276749',
  },
  issuedCode: {
    padding: '7px 12px',
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    backgroundColor: C.card,
    color: C.navy,
    fontFamily: C.mono,
    fontSize: 19,
    fontWeight: 600,
    lineHeight: 1.3,
    whiteSpace: 'nowrap',
  },

  scannerFallback: {
    marginTop: 14,
    padding: 16,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    backgroundColor: C.surface,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 12,
  },
  scannerPanel: {
    marginTop: 14,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0B1220',
  },
  scannerViewport: {
    position: 'relative',
    width: '100%',
    aspectRatio: '16 / 9',
    maxHeight: 360,
    backgroundColor: '#0B1220',
    overflow: 'hidden',
  },
  video: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  scannerFrame: {
    position: 'absolute',
    top: '18%',
    bottom: '18%',
    left: '31%',
    right: '31%',
    border: '2px solid rgba(255,255,255,0.8)',
    borderRadius: 12,
    boxShadow: '0 0 0 9999px rgba(5, 10, 20, 0.32)',
    pointerEvents: 'none',
  },
  scannerHint: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    padding: '6px 10px',
    borderRadius: 7,
    backgroundColor: 'rgba(9, 16, 31, 0.78)',
    color: '#fff',
    fontSize: 14,
    fontWeight: 500,
  },
  scannerDot: { width: 6, height: 6, borderRadius: '50%', backgroundColor: C.gold },
  scannerFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    padding: '9px 13px',
    backgroundColor: C.card,
    borderTop: `1px solid ${C.border}`,
  },

  filterBar: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  filterButton: {
    height: 40,
    padding: '0 14px',
    borderWidth: 1,
    borderStyle: 'solid',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },

  tableWrap: {
    overflowX: 'auto',
    border: `1px solid ${C.border}`,
    borderRadius: 10,
  },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: 720 },
  th: {
    padding: '10px 14px',
    textAlign: 'left',
    backgroundColor: '#F7F9FC',
    borderBottom: `1px solid ${C.border}`,
    color: C.muted,
    fontSize: 14,
    fontWeight: 700,
    whiteSpace: 'nowrap',
  },
  thButton: {
    all: 'unset',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    color: 'inherit',
    fontSize: 'inherit',
    fontWeight: 'inherit',
    letterSpacing: 'inherit',
    textTransform: 'inherit',
    cursor: 'pointer',
  },
  td: {
    padding: '11px 14px',
    borderBottom: `1px solid ${C.border}`,
    color: C.textSoft,
    fontSize: 14,
    verticalAlign: 'middle',
  },
  rowAlt: { backgroundColor: '#FBFCFE' },
  eventCell: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  guestTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '3px 7px',
    borderRadius: 5,
    border: `1px solid #C3D3F5`,
    backgroundColor: C.navySoft,
    color: C.navy,
    fontSize: 14,
    fontWeight: 700,
    whiteSpace: 'nowrap',
  },
  timeCell: { display: 'flex', flexDirection: 'column', gap: 1 },
  timeDate: { fontSize: 14, fontWeight: 600, color: C.muted },
  timeValue: { fontSize: 14, fontWeight: 600, color: C.text, fontVariantNumeric: 'tabular-nums' },
  emptyCell: { padding: '40px 16px', textAlign: 'center' },
  emptyIcon: {
    width: 44,
    height: 44,
    margin: '0 auto 10px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    backgroundColor: C.surface,
    border: `1px solid ${C.border}`,
    color: C.muted,
  },
  emptyTitle: { fontSize: 14, fontWeight: 700, color: C.text },
  emptyText: { margin: '4px auto 0', maxWidth: 360, fontSize: 14, lineHeight: 1.55, color: C.muted },

  pagination: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    marginTop: 14,
  },
  pageInfo: { fontSize: 14, color: C.muted },
  pageActions: { display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  pageStatus: { fontSize: 14, fontWeight: 600, color: C.textSoft, padding: '0 3px' },

  modalOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(9, 16, 31, 0.55)',
    backdropFilter: 'blur(2px)',
  },
  modalBox: {
    width: '100%',
    maxWidth: 440,
    padding: 22,
    borderRadius: 14,
    backgroundColor: C.card,
    border: `1px solid ${C.border}`,
    boxShadow: '0 24px 60px rgba(9, 16, 31, 0.3)',
    animation: 'guard-fade .2s ease',
  },
  modalHeader: { display: 'flex', alignItems: 'flex-start', gap: 11, marginBottom: 12 },
  modalIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    display: 'grid',
    placeItems: 'center',
    backgroundColor: C.redSoft,
    border: `1px solid ${C.redBorder}`,
    color: C.red,
    flexShrink: 0,
  },
  modalTitle: { margin: 0, fontSize: 16, fontWeight: 700, color: C.text },
  modalSubtitle: { margin: '3px 0 0', fontSize: 14, color: C.textSoft },
  modalDescription: { margin: '0 0 14px', fontSize: 14, lineHeight: 1.55, color: C.muted },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 16,
  },
}

