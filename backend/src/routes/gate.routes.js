import { Router } from 'express'
import {
  scanLaptop,
  getLogs,
  lookupLaptop,
  lookupStudent,
  getTodayStats,
  verifyLaptop,
  blockLaptop,
  logEntry,
  logExit,
  getNotifications,
  markNotificationsRead,
} from '../controllers/gate.controller.js'
import { protect, allowRoles } from '../middleware/auth.middleware.js'

const router = Router()

// Existing routes (preserved)
router.post('/scan', protect, allowRoles('GUARD'), scanLaptop)
router.get('/logs', protect, allowRoles('ADMIN', 'GUARD'), getLogs)

// New routes — all require GUARD or ADMIN
router.get('/lookup', protect, allowRoles('GUARD', 'ADMIN'), lookupLaptop)
router.get('/student', protect, allowRoles('GUARD', 'ADMIN'), lookupStudent)
router.get('/stats/today', protect, allowRoles('GUARD', 'ADMIN'), getTodayStats)
router.post('/verify/:laptopId', protect, allowRoles('GUARD', 'ADMIN'), verifyLaptop)
router.post('/entry/:laptopId', protect, allowRoles('GUARD', 'ADMIN'), logEntry)
router.post('/exit/:laptopId', protect, allowRoles('GUARD', 'ADMIN'), logExit)
router.post('/block/:laptopId', protect, allowRoles('GUARD', 'ADMIN'), blockLaptop)

// Notifications (guard + admin)
router.get('/notifications', protect, allowRoles('GUARD', 'ADMIN'), getNotifications)
router.post('/notifications/mark-read', protect, allowRoles('GUARD', 'ADMIN'), markNotificationsRead)

export default router
