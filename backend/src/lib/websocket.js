import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'

let io = null

const getJwtSecret = () => process.env.JWT_SECRET || 'aastusecretkey123'

/**
 * Attach Socket.IO to an HTTP server. Call once from index.js after creating the server.
 * `corsOrigin` mirrors the Express CORS policy (allowlist function or origin list).
 */
export function initWebSocket(httpServer, corsOrigin) {
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
  })

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.query?.token ||
      socket.handshake.headers?.authorization?.split(' ')[1]

    if (!token) {
      return next(new Error('Authentication required'))
    }

    try {
      const decoded = jwt.verify(token, getJwtSecret())
      socket.user = decoded
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    if (!socket.user?.id) return
    socket.join(`user:${socket.user.id}`)
    const role = socket.user.role
    if (role === 'ADMIN') socket.join('admins')
    if (role === 'GUARD') socket.join('guards')
    if (role) socket.join(`role:${role}`)
  })

  return io
}

export function getIo() {
  return io
}

/**
 * Emit an in-app notification to a single user and/or role rooms.
 * Event: notification:new
 */
export function emitNotificationDelivered(payload) {
  if (!io) return
  const event = {
    ...payload,
    timestamp: new Date().toISOString(),
  }
  const notification = event.notification || event

  const roles = Array.isArray(payload.roles) ? payload.roles : []
  const rooms = []
  if (payload.userId) rooms.push(`user:${payload.userId}`)
  for (const role of roles) rooms.push(`role:${role}`)
  if (!rooms.length && payload.userId === undefined && !roles.length) {
    rooms.push('admins', 'guards')
  }

  for (const room of rooms) {
    io.to(room).emit('notification:new', notification)
  }
}
