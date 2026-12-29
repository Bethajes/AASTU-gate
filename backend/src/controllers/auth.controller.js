import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import fs from 'fs'
import pool from '../lib/db.js'
import crypto from 'crypto'
import { isAllowedEmail, isTestEmail, generateOTP, generateOTPExpiry, generateOtpToken, verifyOtpToken } from '../lib/authUtils.js'
import { sendVerificationEmail, sendOtpEmail } from '../lib/email.service.js'

const JWT_SECRET = process.env.JWT_SECRET || 'aastusecretkey123'

const isUndefinedTable = (err) =>
  err && (err.code === '42P01' || /relation .* does not exist/i.test(err.message || ''))

async function findUserByEmail(email) {
  const r = await pool.query(`SELECT * FROM "User" WHERE LOWER("email") = LOWER($1)`, [email])
  return r.rows[0] || null
}

/**
 * Returns true when the email is already owned by another User or Student.
 */
async function emailHasConflict(email, studentId) {
  const result = await pool.query(
    `SELECT "id" FROM "User"
     WHERE LOWER("email") = LOWER($1)
       AND ("studentId" IS NULL OR "studentId" != $2)
     UNION ALL
     SELECT "id" FROM "Student"
     WHERE LOWER("email") = LOWER($1) AND "id" != $2
     LIMIT 1`,
    [email, studentId]
  )
  return result.rows.length > 0
}

/**
 * Test email addresses are reused across activation tests, but User.email and
 * Student.email are unique in the database. When the plain test address is
 * already taken, store it under a unique plus-alias that still delivers to the
 * same test inbox (e.g. bethelberi+ets02315@gmail.com).
 */
async function resolveStoredEmail(email, studentId) {
  if (!isTestEmail(email) || !(await emailHasConflict(email, studentId))) {
    return email
  }

  const normalized = String(email).trim().toLowerCase()
  const at = normalized.lastIndexOf('@')
  const local = at > 0 ? normalized.slice(0, at) : normalized
  const domain = at > 0 ? normalized.slice(at + 1) : 'gmail.com'
  const suffix = String(studentId || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  let candidate = `${local}+${suffix || Date.now().toString(36)}@${domain}`

  if (await emailHasConflict(candidate, studentId)) {
    candidate = `${local}+${suffix || 'test'}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}@${domain}`
  }
  return candidate
}

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body
  const userId = req.user.id

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required' })
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' })
  }

  try {
    const result = await pool.query(`SELECT "id", "password" FROM "User" WHERE "id" = $1`, [userId])
    const user = result.rows[0]
    if (!user) return res.status(404).json({ message: 'User not found' })

    const valid = await bcrypt.compare(currentPassword, user.password)
    if (!valid) return res.status(401).json({ message: 'Current password is incorrect' })

    const hashed = await bcrypt.hash(newPassword, 10)
    await pool.query(`UPDATE "User" SET "password" = $1 WHERE "id" = $2`, [hashed, userId])

    return res.json({ message: 'Password changed successfully' })
  } catch (err) {
    console.error('CHANGE PASSWORD ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const checkEmail = async (req, res) => {
  const { email } = req.query
  const studentId = req.query.student_id ? String(req.query.student_id).trim() : null

  if (!email || String(email).trim() === '') {
    return res.status(400).json({ message: 'Email is required' })
  }

  if (!isAllowedEmail(email)) {
    return res.json({ available: false, reason: 'not_institutional' })
  }

  // Allow-listed test emails are always shown as available so the activation
  // flow can be exercised without an existing institutional account.
  if (isTestEmail(email)) {
    return res.json({ available: true })
  }

  try {
    // An email is taken when it belongs to a non-student account or to a
    // different student. A stale row belonging to the same student is reusable.
    const userCheck = await pool.query(
      `SELECT "id" FROM "User"
       WHERE LOWER("email") = LOWER($1)
       ${studentId ? 'AND ("studentId" IS NULL OR "studentId" != $2)' : ''}`,
      studentId ? [email, studentId] : [email]
    )
    if (userCheck.rows.length > 0) {
      return res.json({ available: false, reason: 'taken' })
    }

    const studentCheck = await pool.query(
      `SELECT "id" FROM "Student"
       WHERE LOWER("email") = LOWER($1) AND "isActivated" = true
       ${studentId ? 'AND "id" != $2' : ''}`,
      studentId ? [email, studentId] : [email]
    )
    if (studentCheck.rows.length > 0) {
      return res.json({ available: false, reason: 'taken' })
    }

    return res.json({ available: true })
  } catch (err) {
    console.error('CHECK EMAIL ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const register = async (req, res) => {
  return res.status(410).json({ message: 'Manual student registration is no longer available. Please use the activation flow.' })
}

export const login = async (req, res) => {
  console.log('LOGIN body:', JSON.stringify(req.body), '| content-type:', req.headers?.['content-type'])
  const { email, password, username } = req.body
  const identifier = String(username !== undefined ? username : (email || '')).trim()
  try {
    // --- Username / identifier login path ---
    if (username !== undefined || email !== undefined) {
      if (!identifier || !password) {
        return res.status(401).json({ message: 'Invalid credentials' })
      }

      let user = null
      // Email-shaped identifier: look up by email (case-insensitive)
      if (identifier.includes('@')) {
        user = await findUserByEmail(identifier)
        // attach isActivated + profile for students
        if (user && user.studentId) {
          const sRes = await pool.query(
            `SELECT "isActivated", "photo", "department" FROM "Student" WHERE "id" = $1`,
            [user.studentId]
          )
          if (sRes.rows[0]) {
            user.isActivated = sRes.rows[0].isActivated
            user.studentPhoto = sRes.rows[0].photo
            user.studentDepartment = sRes.rows[0].department
          }
        }
      } else {
        // Normalize student IDs typed with a slash (e.g. "ETS0234/15" -> "ETS023415")
        const normalized = identifier.replace(/\//g, '')
        const userResult = await pool.query(
          `SELECT u.*, s."isActivated" AS "isActivated",
                  s."photo" AS "studentPhoto", s."department" AS "studentDepartment"
           FROM "User" u
           LEFT JOIN "Student" s ON u."studentId" = s."id"
           WHERE LOWER(u.username) = LOWER($1)
              OR LOWER(s.username) = LOWER($1)
              OR LOWER(s.id) = LOWER($1)
              OR LOWER(REPLACE(s.id, '/', '')) = LOWER($2)
              OR LOWER(u.email) = LOWER($1)`,
          [identifier, normalized]
        )
        user = userResult.rows[0]
      }

      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' })
      }
      if (user.role === 'STUDENT' && !user.isActivated) {
        return res.status(401).json({ message: 'Invalid credentials' })
      }

      const valid = await bcrypt.compare(password, user.password)
      if (!valid) return res.status(401).json({ message: 'Invalid credentials' })

      const token = jwt.sign(
        { id: user.id, role: user.role },
        JWT_SECRET,
        { expiresIn: '7d' }
      )
      return res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          role: user.role,
          email: user.email,
          studentId: user.studentId || null,
          photo: user.studentPhoto || null,
          department: user.studentDepartment || null,
        },
      })
    }

    // --- Email login path (GUARD / ADMIN, unchanged) ---
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const user = await findUserByEmail(email)
    if (!user) return res.status(401).json({ message: 'Invalid credentials' })

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' })

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    )
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        email: user.email,
        studentId: user.studentId || null,
        photo: null,
        department: null,
      },
    })
  } catch (err) {
    console.error('LOGIN ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const activateStudent = async (req, res) => {
  const student_id = req.body.student_id ? String(req.body.student_id).trim() : ''
  try {
    if (!student_id) {
      return res.status(400).json({ message: 'student_id is required' })
    }

    const result = await pool.query(
      `SELECT "id", "name", "photo", "department", "username", "isActivated" FROM "Student" WHERE "id" = $1`,
      [student_id]
    )
    const student = result.rows[0]

    if (!student) {
      return res.status(404).json({ message: 'Student not found' })
    }
    if (student.isActivated) {
      return res.status(409).json({ message: 'Account already activated' })
    }

    return res.json({
      name: student.name,
      photo: student.photo,
      department: student.department,
      username: student.username,
    })
  } catch (err) {
    console.error('ACTIVATE STUDENT ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const setPassword = async (req, res) => {
  const { otpToken, password } = req.body
  const student_id = req.body.student_id ? String(req.body.student_id).trim() : ''
  try {
    if (!student_id || String(otpToken || '').trim() === '' || String(password || '').trim() === '') {
      return res.status(400).json({ message: 'student_id, otpToken, and password are required' })
    }

    // Verify the OTP token and ensure it belongs to this student
    const tokenPayload = verifyOtpToken(otpToken)
    if (!tokenPayload || String(tokenPayload.studentId).trim() !== student_id) {
      return res.status(401).json({ message: 'Session expired, please verify your email again' })
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    const result = await pool.query(
      `SELECT "id", "name", "isActivated", "photo" FROM "Student" WHERE "id" = $1`,
      [student_id]
    )
    const student = result.rows[0]

    if (!student) {
      return res.status(404).json({ message: 'Student not found' })
    }
    if (student.isActivated) {
      return res.status(409).json({ message: 'Account already activated' })
    }
    if (!student.photo) {
      return res.status(400).json({ message: 'Please upload your profile photo before activating your account' })
    }

    const hashed = await bcrypt.hash(password, 10)
    const email = tokenPayload.email
    const isTest = isTestEmail(email)
    const storedEmail = await resolveStoredEmail(email, student_id)

    // Check for conflicting email usage in User table.
    // Allow the student to reuse an email that is already linked to their own stale record.
    // Test emails are exempt because they are reused across activation runs.
    const emailUserResult = await pool.query(
      `SELECT "id", "studentId" FROM "User" WHERE LOWER("email") = LOWER($1)`,
      [storedEmail]
    )
    if (!isTest) {
      const conflictingEmailUser = emailUserResult.rows.find(
        (row) => row.studentId && row.studentId !== student_id
      )
      if (conflictingEmailUser || emailUserResult.rows.some((row) => !row.studentId)) {
        return res.status(409).json({ message: 'Email already in use' })
      }
    }

    let existingUser = emailUserResult.rows.find((row) => row.studentId === student_id)
    if (!existingUser) {
      const byStudent = await pool.query(
        `SELECT "id" FROM "User" WHERE "studentId" = $1`,
        [student_id]
      )
      existingUser = byStudent.rows[0]
    }

    let userResult
    if (existingUser) {
      userResult = await pool.query(
        `UPDATE "User"
         SET "name" = $1,
             "email" = $2,
             "password" = $3,
             "role" = 'STUDENT'::"Role",
             "isVerified" = true,
             "verificationCode" = NULL,
             "verificationCodeExpiry" = NULL,
             "studentId" = $4
         WHERE "id" = $5
         RETURNING "id", "name", "role"`,
        [student.name, storedEmail, hashed, student_id, existingUser.id]
      )
    } else {
      const userId = crypto.randomUUID()
      userResult = await pool.query(
        `INSERT INTO "User" ("id", "name", "email", "password", "studentId", "role", "isVerified", "verificationCode", "verificationCodeExpiry")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING "id", "name", "role"`,
        [userId, student.name, storedEmail, hashed, student_id, 'STUDENT', true, null, null]
      )
    }

    await pool.query(
      `UPDATE "Student" SET "isActivated" = true, "email" = $1, "pendingEmail" = NULL, "password_hash" = $2 WHERE "id" = $3`,
      [storedEmail, hashed, student_id]
    )

    return res.status(201).json({
      message: 'Account created successfully. You can now log in.',
      user: userResult.rows[0],
    })
  } catch (err) {
    if (err.code === '23505') {
      if (err.constraint && err.constraint.includes('email')) {
        return res.status(409).json({ message: 'Email already in use' })
      }
      return res.status(409).json({ message: 'Account already exists' })
    }
    console.error('SET PASSWORD ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const sendOtp = async (req, res) => {
  const { email } = req.body
  const student_id = req.body.student_id ? String(req.body.student_id).trim() : ''
  try {
    if (!student_id || !email || String(email).trim() === '') {
      return res.status(400).json({ message: 'student_id and email are required' })
    }

    const studentResult = await pool.query(
      `SELECT "id", "isActivated", "otpSentAt" FROM "Student" WHERE "id" = $1`,
      [student_id]
    )
    const student = studentResult.rows[0]
    if (!student) {
      return res.status(404).json({ message: 'Student not found' })
    }
    if (student.isActivated) {
      return res.status(409).json({ message: 'Account already activated' })
    }

    // Enforce 60-second cooldown between OTP sends
    const COOLDOWN_SECONDS = 60
    if (student.otpSentAt) {
      const secondsSinceLast = (Date.now() - new Date(student.otpSentAt).getTime()) / 1000
      if (secondsSinceLast < COOLDOWN_SECONDS) {
        const waitSeconds = Math.ceil(COOLDOWN_SECONDS - secondsSinceLast)
        return res.status(429).json({
          message: `Please wait ${waitSeconds} second${waitSeconds !== 1 ? 's' : ''} before requesting another code`,
          retryAfter: waitSeconds,
        })
      }
    }

    if (!isAllowedEmail(email)) {
      return res.status(400).json({ message: 'Only AASTU institutional emails are allowed' })
    }

    // Test emails skip the duplicate-account checks so they can always be used
    // to verify the OTP flow.
    if (!isTestEmail(email)) {
      // Check User table for existing account with that email.
      // Allow the same student to reuse the email if it is linked to their own stale account.
      const userCheck = await pool.query(
        `SELECT "id" FROM "User"
         WHERE LOWER("email") = LOWER($1)
         AND ("studentId" IS NULL OR "studentId" != $2)`,
        [email, student_id]
      )
      if (userCheck.rows.length > 0) {
        return res.status(409).json({ message: 'Email already in use' })
      }

      // Check Student table for existing activated record with that email.
      const studentEmailCheck = await pool.query(
        `SELECT "id" FROM "Student"
         WHERE LOWER("email") = LOWER($1) AND "isActivated" = true AND "id" != $2`,
        [email, student_id]
      )
      if (studentEmailCheck.rows.length > 0) {
        return res.status(409).json({ message: 'Email already in use' })
      }
    }

    const code = generateOTP()
    const expiry = generateOTPExpiry(5)

    await pool.query(
      `UPDATE "Student" SET "otpCode" = $1, "otpExpiry" = $2, "pendingEmail" = $3, "otpSentAt" = NOW() WHERE "id" = $4`,
      [code, expiry, email, student_id]
    )

    try {
      await sendOtpEmail(email, code)
    } catch (emailErr) {
      console.error('SEND OTP EMAIL ERROR:', emailErr)

      // Delivery failed, so don't make the student wait out the 60-second
      // cooldown before retrying. Keep the stored code/expiry so a retry
      // simply replaces them.
      await pool
        .query(`UPDATE "Student" SET "otpSentAt" = NULL WHERE "id" = $1`, [student_id])
        .catch((dbErr) => console.error('CLEAR OTP COOLDOWN AFTER EMAIL FAILURE ERROR:', dbErr))

      if (emailErr.code === 'EMAIL_NOT_CONFIGURED' || emailErr.code === 'SMTP_BLOCKED') {
        return res.status(500).json({
          message: 'Email service is not configured. Please contact the administrator.',
        })
      }
      return res.status(500).json({ message: 'Failed to send verification email' })
    }

    return res.status(200).json({ message: 'OTP sent' })
  } catch (err) {
    console.error('SEND OTP ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const verifyOtp = async (req, res) => {
  const { code } = req.body
  const student_id = req.body.student_id ? String(req.body.student_id).trim() : ''
  try {
    if (!student_id || !code || String(code).trim() === '') {
      return res.status(400).json({ message: 'student_id and code are required' })
    }

    const result = await pool.query(
      `SELECT "id", "name", "photo", "department", "username", "isActivated", "otpCode", "otpExpiry", "pendingEmail" FROM "Student" WHERE "id" = $1`,
      [student_id]
    )
    const student = result.rows[0]
    if (!student) {
      return res.status(404).json({ message: 'Student not found' })
    }
    if (student.isActivated) {
      return res.status(409).json({ message: 'Account already activated' })
    }

    if (!student.otpCode || student.otpCode !== String(code)) {
      return res.status(400).json({ message: 'Invalid verification code' })
    }
    if (!student.otpExpiry || new Date(student.otpExpiry) < new Date()) {
      return res.status(400).json({ message: 'Verification code has expired' })
    }

    // Clear OTP fields
    await pool.query(
      `UPDATE "Student" SET "otpCode" = NULL, "otpExpiry" = NULL WHERE "id" = $1`,
      [student_id]
    )

    const otpToken = generateOtpToken(student_id, student.pendingEmail)
    return res.status(200).json({
      otpToken,
      name: student.name,
      photo: student.photo,
      department: student.department,
      username: student.username,
    })
  } catch (err) {
    console.error('VERIFY OTP ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const uploadActivationPhoto = async (req, res) => {
  const student_id = req.body.student_id ? String(req.body.student_id).trim() : ''
  const otpToken = req.body.otpToken

  const cleanup = () => {
    if (req.file?.path) {
      fs.promises.unlink(req.file.path).catch(() => {})
    }
  }

  try {
    if (!student_id || String(otpToken || '').trim() === '') {
      cleanup()
      return res.status(400).json({ message: 'student_id and otpToken are required' })
    }

    const tokenPayload = verifyOtpToken(otpToken)
    if (!tokenPayload || String(tokenPayload.studentId).trim() !== student_id) {
      cleanup()
      return res.status(401).json({ message: 'Session expired, please verify your email again' })
    }

    if (!req.file) {
      return res.status(400).json({ message: 'A profile photo is required' })
    }

    const result = await pool.query(
      `SELECT "id", "isActivated" FROM "Student" WHERE "id" = $1`,
      [student_id]
    )
    const student = result.rows[0]

    if (!student) {
      cleanup()
      return res.status(404).json({ message: 'Student not found' })
    }
    if (student.isActivated) {
      cleanup()
      return res.status(409).json({ message: 'Account already activated' })
    }

    const photo = `/uploads/photos/${req.file.filename}`
    await pool.query(`UPDATE "Student" SET "photo" = $1 WHERE "id" = $2`, [photo, student_id])

    return res.status(201).json({ message: 'Photo uploaded successfully', photo })
  } catch (err) {
    cleanup()
    console.error('UPLOAD ACTIVATION PHOTO ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const forgotPassword = async (req, res) => {
  const { email } = req.body
  try {
    if (!email || String(email).trim() === '') {
      return res.status(400).json({ message: 'Email or Student ID is required' })
    }

    const input = String(email).trim()

    // Look up activated Student by email OR student ID
    const studentResult = await pool.query(
      `SELECT "id", "email" FROM "Student"
       WHERE (LOWER("email") = LOWER($1) OR LOWER("id") = LOWER($1)) AND "isActivated" = true`,
      [input]
    )
    const student = studentResult.rows[0]
    if (!student) {
      return res.status(404).json({ message: 'No activated account found' })
    }

    // Look up linked User
    const userResult = await pool.query(
      `SELECT "id", "email" FROM "User" WHERE "studentId" = $1`,
      [student.id]
    )
    const user = userResult.rows[0]
    if (!user) {
      return res.status(404).json({ message: 'No linked user account found' })
    }

    // Generate 6-digit code with 15-minute expiry
    const code = String(Math.floor(100000 + Math.random() * 900000))
    const expiry = new Date(Date.now() + 15 * 60 * 1000)

    await pool.query(
      `UPDATE "User" SET "verificationCode" = $1, "verificationCodeExpiry" = $2 WHERE "id" = $3`,
      [code, expiry, user.id]
    )

    try {
      await sendVerificationEmail(user.email, code)
    } catch (emailErr) {
      console.error('SEND RESET EMAIL ERROR:', emailErr)

      if (emailErr.code === 'EMAIL_NOT_CONFIGURED' || emailErr.code === 'SMTP_BLOCKED') {
        return res.status(500).json({
          message: 'Email service is not configured. Please contact the administrator.',
        })
      }
      return res.status(500).json({ message: 'Failed to send verification email' })
    }

    res.json({ message: 'Verification code sent to your registered email.' })
  } catch (err) {
    console.error('FORGOT PASSWORD ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}

export const resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body
  try {
    if (!email || String(email).trim() === '') {
      return res.status(400).json({ message: 'Email or Student ID is required' })
    }
    if (!code || String(code).trim() === '') {
      return res.status(400).json({ message: 'Verification code is required' })
    }
    if (!newPassword) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    const input = String(email).trim()

    // Look up Student by email or student ID
    const studentResult = await pool.query(
      `SELECT "id" FROM "Student"
       WHERE (LOWER("email") = LOWER($1) OR LOWER("id") = LOWER($1)) AND "isActivated" = true`,
      [input]
    )
    const student = studentResult.rows[0]
    if (!student) {
      return res.status(404).json({ message: 'Account not found' })
    }

    // Look up linked User and verify code
    const userResult = await pool.query(
      `SELECT "id", "verificationCode", "verificationCodeExpiry" FROM "User" WHERE "studentId" = $1`,
      [student.id]
    )
    const user = userResult.rows[0]
    if (!user) {
      return res.status(400).json({ message: 'Invalid verification code' })
    }

    if (!user.verificationCode || user.verificationCode !== String(code)) {
      return res.status(400).json({ message: 'Invalid or expired verification code' })
    }
    if (!user.verificationCodeExpiry || new Date(user.verificationCodeExpiry) < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired verification code' })
    }

    const hashed = await bcrypt.hash(newPassword, 10)
    await pool.query(
      `UPDATE "User" SET "password" = $1, "verificationCode" = NULL, "verificationCodeExpiry" = NULL WHERE "id" = $2`,
      [hashed, user.id]
    )
    await pool.query(
      `UPDATE "Student" SET "password_hash" = $1 WHERE "id" = $2`,
      [hashed, student.id]
    )

    res.json({ message: 'Password reset successfully. You can now log in.' })
  } catch (err) {
    console.error('RESET PASSWORD ERROR:', err)
    res.status(500).json({ message: 'Server error', error: err.message })
  }
}
