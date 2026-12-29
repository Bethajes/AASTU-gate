import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

const SOCKET_FALLBACK = { socket: null, isConnected: false }

// Safe outside a SocketProvider (used by isolated unit tests and shared pages).
export const useSocket = () => {
  const context = useContext(SocketContext)
  return context || SOCKET_FALLBACK
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

// Same rule as api/axios.js: local development always talks to the local
// backend, even though VITE_API_URL points at the deployed one.
const resolveSocketOrigin = () => {
  if (LOCAL_HOSTNAMES.has(window.location.hostname)) return 'http://localhost:5001'
  const configured = import.meta.env.VITE_API_URL || 'https://aastu-gate-backend-i3nw.onrender.com/api'
  return new URL(configured, window.location.origin).origin
}

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth()
  const userId = user?.id
  const [socket, setSocket] = useState(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!token || !userId) return undefined

    const newSocket = io(resolveSocketOrigin(), {
      auth: { token },
      transports: ['websocket'],
    })

    newSocket.on('connect', () => {
      setSocket(newSocket)
      setIsConnected(true)
    })
    newSocket.on('disconnect', () => setIsConnected(false))
    newSocket.on('connect_error', () => setIsConnected(false))

    return () => {
      newSocket.disconnect()
      setSocket(null)
      setIsConnected(false)
    }
  }, [token, userId])

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  )
}
