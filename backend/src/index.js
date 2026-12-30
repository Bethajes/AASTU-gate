import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'
import { getProvider } from './lib/email.service.js'
import { initWebSocket } from './lib/websocket.js'
import authRoutes from './routes/auth.routes.js'
import laptopRoutes from './routes/laptop.routes.js'
import gateRoutes from './routes/gate.routes.js'
import guestRoutes from './routes/guest.routes.js'
import studentRoutes from './routes/student.routes.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Without it anyone could forge a sign-in, so the server will not start.')
  process.exit(1)
}

const emailProvider = getProvider()
if (!emailProvider) {
  console.warn('[email] Email is not configured, so students cannot get their codes. Set the SMTP_ values.')
} else {
  console.log(`[email] Sending through ${emailProvider}`)
}
if (process.env.BREVO_API_KEY && !process.env.EMAIL_FROM) {
  console.warn('[email] BREVO_API_KEY is set but EMAIL_FROM is not. Set it to your verified Brevo sender.')
}
if (process.env.SENDGRID_API_KEY && !process.env.EMAIL_FROM) {
  console.warn(
    '[email] SENDGRID_API_KEY is set but EMAIL_FROM is not. Set EMAIL_FROM to your ' +
      'verified SendGrid Single Sender address.'
  )
}
if (process.env.RESEND_API_KEY && !process.env.EMAIL_FROM) {
  console.warn(
    '[email] RESEND_API_KEY is set but EMAIL_FROM is not. Using onboarding@resend.dev, ' +
      'which can only deliver to the Resend account owner.'
  )
}

const app = express()

// Number of proxies in front of the API. Rate limits then count each visitor
// instead of treating everyone behind the proxy as one address.
const trustedProxies = Number(process.env.TRUST_PROXY || (process.env.RENDER ? 1 : 0))
if (trustedProxies > 0) app.set('trust proxy', trustedProxies)

const defaultOrigins = ['https://aastu-gate.vercel.app']
const envOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const allowedOrigins = new Set([...defaultOrigins, ...envOrigins])

// Allow any local development origin (Vite may switch between 5173, 5174, ...).
const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

const isAllowedOrigin = (origin) =>
  !origin || allowedOrigins.has(origin) || isLocalDevOrigin(origin)

const corsOriginCheck = (origin, callback) => {
  // Requests without an Origin header (curl, server-to-server) are allowed.
  if (isAllowedOrigin(origin)) {
    return callback(null, true)
  }
  return callback(new Error(`Origin not allowed by CORS: ${origin}`))
}

app.use(
  cors({
    origin: corsOriginCheck,
    credentials: true
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded photos
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

app.use('/api/auth', authRoutes)
app.use('/api/laptops', laptopRoutes)
app.use('/api/gate', gateRoutes)
app.use('/api/guests', guestRoutes)
app.use('/api/students', studentRoutes)

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.get('/api/_auth_routes', (req, res) => {
  const stack = authRoutes?.stack || []
  const routes = []
  for (const layer of stack) {
    if (layer?.route?.path) {
      const methods = Object.keys(layer.route.methods || {}).filter(Boolean)
      routes.push({ path: layer.route.path, methods })
    }
  }
  res.json({ count: routes.length, routes })
})

app.get('/api/_routes', (req, res) => {
  const router = app.router || app._router
  const stack = router?.stack || []

  const routes = []
  for (const layer of stack) {
    if (!layer) continue
    if (layer.route?.path) {
      const methods = Object.keys(layer.route.methods || {}).filter(Boolean)
      routes.push({ path: layer.route.path, methods })
      continue
    }
    // Mounted routers: layer.handle.stack contains route layers
    const mount = layer.regexp && layer.handle?.stack ? layer : null
    if (mount) {
      const mountPath = layer?.path || layer?.route?.path
      for (const sub of layer.handle.stack) {
        if (sub?.route?.path) {
          const methods = Object.keys(sub.route.methods || {}).filter(Boolean)
          routes.push({ path: `${mountPath || ''}${sub.route.path}`, methods })
        }
      }
    }
  }

  res.json({ count: routes.length, routes })
})

app.get('/', (req, res) => res.json({ message: 'AASTU Gate Pass API running' }))

// Upload problems (wrong type, too large) reach the client as a readable JSON
// message instead of Express's default HTML error page.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'File is too large. Images can be up to 5 MB.' })
  }
  if (err?.name === 'MulterError' || /^Only .+ allowed/.test(err?.message || '')) {
    return res.status(400).json({ message: err.message })
  }
  console.error('UNHANDLED ERROR:', err)
  res.status(err?.status || 500).json({ message: 'Something went wrong. Please try again.' })
})

const PORT = process.env.PORT || 5000
const server = http.createServer(app)
initWebSocket(server, corsOriginCheck)
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`)
})