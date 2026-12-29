import API from './axios'

/**
 * Look up a laptop or guest pass by 8-digit code, student ID, serial number, or guest name.
 * @param {Object} query - { code?: string, studentId?: string, serialNumber?: string, guestName?: string }
 */
export const lookupLaptop = (query) => {
  const params = new URLSearchParams()
  if (query.code) params.append('code', query.code)
  if (query.studentId) params.append('studentId', query.studentId)
  if (query.serialNumber) params.append('serialNumber', query.serialNumber)
  if (query.guestName) params.append('guestName', query.guestName)
  return API.get(`/gate/lookup?${params.toString()}`)
}

/** Find a student record by ID, with the laptops already registered to them. */
export const lookupStudent = (studentId) => API.get('/gate/student', { params: { studentId } })

/**
 * Register a laptop for a student. The owner's details come from the student
 * record, so only the ID is sent. `photo` is an image File or null.
 */
export const registerStudentLaptop = ({ studentId, brand, model, serialNumber, photo }) => {
  const body = new FormData()
  body.append('studentId', studentId)
  body.append('brand', brand)
  body.append('model', model)
  body.append('serialNumber', serialNumber)
  if (photo) body.append('photo', photo)
  return API.post('/laptops/guard-register', body, { headers: { 'Content-Type': 'multipart/form-data' } })
}

/** Verify a PENDING laptop (sets status → VERIFIED). */
export const verifyLaptop = (id) => API.post(`/gate/verify/${id}`)

/** Log an ENTRY event for a VERIFIED laptop. */
export const logEntry = (id) => API.post(`/gate/entry/${id}`)

/** Log an EXIT event for a VERIFIED laptop. */
export const logExit = (id) => API.post(`/gate/exit/${id}`)

/** Block a laptop (sets status → BLOCKED). Optionally include a reason. */
export const blockLaptop = (id, reason) => API.post(`/gate/block/${id}`, { reason: reason || '' })

/** Fetch all gate log records ordered by timestamp descending. */
export const fetchLogs = () => API.get('/gate/logs')

/** Fetch today's gate summary metrics. */
export const fetchTodayStats = () => API.get('/gate/stats/today')

/** Fetch admin/guard notifications. */
export const fetchNotifications = () => API.get('/gate/notifications')

/** Mark all notifications as read. */
export const markNotificationsRead = () => API.post('/gate/notifications/mark-read')

// ── Guest API ────────────────────────────────────────────────────────────────

/** Register a new guest pass (no photo required). */
export const registerGuest = (data) => API.post('/guests/register', data)

/** Log a guest ENTRY event. */
export const guestEntry = (id) => API.post(`/guests/entry/${id}`)

/** Log a guest EXIT event. */
export const guestExit = (id) => API.post(`/guests/exit/${id}`)
