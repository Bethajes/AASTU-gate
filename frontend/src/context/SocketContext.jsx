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

const resolveSocketOrigin = () => {
  const configured = import.meta.env.VITE_API_URL
  if (configured) {
    try {
      return new URL(configured, window.location.origin).origin
    } catch {
      // Fall through to same-origin in local development.
    }
  }
  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') {
      return 'http://localhost:5001'
    }
    return origin
  }
  return 'http://localhost:5000'
}

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth()
  const [socket, setSocket] = useState(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!token || !user) {
      setSocket(null)
      setIsConnected(false)
      return undefined
    }

    const newSocket = io(resolveSocketOrigin(), {
      auth: { token },
      transports: ['websocket'],
    })

    newSocket.on('connect', () => setIsConnected(true))
    newSocket.on('disconnect', () => setIsConnected(false))
    newSocket.on('connect_error', () => setIsConnected(false))

    setSocket(newSocket)

    return () => {
      newSocket.disconnect()
      setSocket(null)
      setIsConnected(false)
    }
  }, [token, user])

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  )
}
