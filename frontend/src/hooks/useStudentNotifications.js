import { useCallback, useEffect, useMemo, useState } from 'react'
import API from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { formatRelativeTime } from '../utils/time'

function loadReadIds(storageKey) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

/**
 * The student's notifications and which of them they have read.
 *
 * The read state lives on the device: the server's `isRead` flag is shared with
 * the guard and admin dashboards, so it says nothing about the student.
 * Used once in StudentLayout, so the bell and every page agree on the count.
 */
export default function useStudentNotifications() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const storageKey = `studentPortalReadNotifications:${user?.id || 'guest'}`
  const [records, setRecords] = useState([])
  const [readIds, setReadIds] = useState(() => loadReadIds(storageKey))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(
    () =>
      API.get('/laptops/my/notifications')
        .then((res) => {
          setRecords(Array.isArray(res.data) ? res.data : [])
          setError('')
        })
        .catch((err) => setError(err.response?.data?.message || 'Your notifications could not be loaded.'))
        .finally(() => setLoading(false)),
    []
  )

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(() => {
    if (!socket) return undefined
    socket.on('notification:new', reload)
    return () => socket.off('notification:new', reload)
  }, [socket, reload])

  const markRead = useCallback(
    (ids) => {
      const next = new Set([...readIds, ...ids])
      if (next.size === readIds.size) return
      setReadIds(next)
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]))
      } catch {
        /* Storage can be unavailable in private browsing; read state stays in memory. */
      }
    },
    [readIds, storageKey]
  )

  const items = useMemo(
    () =>
      records.map((record) => ({
        id: record.id,
        type: record.type,
        title: record.title,
        message: record.body || record.message || '',
        time: formatRelativeTime(record.createdAt),
        unread: !readIds.has(record.id),
      })),
    [records, readIds]
  )

  return {
    items,
    unreadCount: items.filter((item) => item.unread).length,
    loading,
    error,
    reload,
    markRead,
  }
}
