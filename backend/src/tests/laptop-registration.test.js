import { afterEach, describe, expect, it } from 'vitest'
import crypto from 'crypto'
import pool from '../lib/db.js'
import { adminRegisterLaptop, notifyLaptopFound, recoverLaptop, reportLaptopSecurityStatus } from '../controllers/laptop.controller.js'
import { logExit, lookupStudent } from '../controllers/gate.controller.js'

const createdLaptopIds = []
const createdUserIds = []
const createdStudentIds = []

function makeReqRes({ body = {}, user = {} } = {}) {
  const req = { body, user, file: null }
  let statusCode = 200
  let responseBody = null
  const res = {
    status(code) { statusCode = code; return res },
    json(body) { responseBody = body; return res },
    get statusCode() { return statusCode },
    get body() { return responseBody },
  }
  return { req, res }
}

async function makeStudentUser() {
  const id = crypto.randomUUID()
  const suffix = id.slice(0, 8)
  const studentId = `ETS${suffix}/16`
  const userId = crypto.randomUUID()

  await pool.query(
    `INSERT INTO "Student" (id, username, name, email, department, "isActivated")
     VALUES ($1, $2, $3, $4, $5, true)`,
    [studentId, `user_${suffix}`, `Test Student ${suffix}`, `${suffix}@student.test`, 'CS']
  )
  await pool.query(
    `INSERT INTO "User" (id, name, email, password, role, "studentId")
     VALUES ($1, $2, $3, 'hashed', 'STUDENT'::"Role", $4)`,
    [userId, `Test Student ${suffix}`, `${suffix}@user.test`, studentId]
  )

  createdStudentIds.push(studentId)
  createdUserIds.push(userId)
  return { userId, studentId }
}

afterEach(async () => {
  if (createdLaptopIds.length) {
    await pool.query(`DELETE FROM "Notification" WHERE "laptopId" = ANY($1)`, [createdLaptopIds])
    await pool.query(`DELETE FROM "lost_stolen_audit_logs" WHERE "laptopId" = ANY($1)`, [createdLaptopIds])
    await pool.query(`DELETE FROM "Laptop" WHERE id = ANY($1)`, [createdLaptopIds])
    createdLaptopIds.length = 0
  }
  if (createdUserIds.length) {
    await pool.query(`DELETE FROM "User" WHERE id = ANY($1)`, [createdUserIds])
    createdUserIds.length = 0
  }
  if (createdStudentIds.length) {
    await pool.query(`DELETE FROM "Student" WHERE id = ANY($1)`, [createdStudentIds])
    createdStudentIds.length = 0
  }
})

async function makeStudentWithoutAccount() {
  const suffix = crypto.randomUUID().slice(0, 8)
  const studentId = `ETS${suffix}/16`
  await pool.query(
    `INSERT INTO "Student" (id, username, name, department, "isActivated")
     VALUES ($1, $2, $3, $4, false)`,
    [studentId, `user_${suffix}`, `Pending Student ${suffix}`, 'Software Engineering']
  )
  createdStudentIds.push(studentId)
  return { studentId, name: `Pending Student ${suffix}` }
}

function guardRegistration(body, file = null) {
  const { req, res } = makeReqRes({
    user: { id: crypto.randomUUID(), role: 'GUARD' },
    body: { serialNumber: `SN-${crypto.randomUUID()}`, brand: 'Dell', model: 'Latitude', ...body },
  })
  req.file = file
  return { req, res }
}

describe('guard laptop registration', () => {
  it('takes the owner name from the student record, using only the ID', async () => {
    const { studentId } = await makeStudentUser()
    const { req, res } = guardRegistration({ studentId })

    await adminRegisterLaptop(req, res)

    expect(res.statusCode).toBe(201)
    createdLaptopIds.push(res.body.laptop.id)
    expect(res.body.laptop.owner_name).toMatch(/^Test Student /)
    expect(res.body.laptop.registrant_name).toBe(res.body.laptop.owner_name)
    expect(res.body.laptop.photo_url).toBeNull()
  })

  it('ignores a name sent by the client', async () => {
    const { studentId } = await makeStudentUser()
    const { req, res } = guardRegistration({ studentId, name: 'Someone Else' })

    await adminRegisterLaptop(req, res)

    expect(res.statusCode).toBe(201)
    createdLaptopIds.push(res.body.laptop.id)
    expect(res.body.laptop.registrant_name).toMatch(/^Test Student /)
  })

  it('stores the laptop photo when the guard adds one', async () => {
    const { studentId } = await makeStudentUser()
    const { req, res } = guardRegistration({ studentId }, { filename: 'laptop.jpg' })

    await adminRegisterLaptop(req, res)

    expect(res.statusCode).toBe(201)
    createdLaptopIds.push(res.body.laptop.id)
    expect(res.body.laptop.photo_url).toBe('/uploads/laptops/laptop.jpg')
  })

  it('links a student who has not activated yet, typed in lowercase without the slash', async () => {
    const { studentId, name } = await makeStudentWithoutAccount()
    const { req, res } = guardRegistration({ studentId: ` ${studentId.toLowerCase().replace('/', '')} ` })

    await adminRegisterLaptop(req, res)

    expect(res.statusCode).toBe(201)
    createdLaptopIds.push(res.body.laptop.id)
    createdUserIds.push(res.body.laptop.owner_id)
    expect(res.body.laptop.student_id).toBe(studentId)
    expect(res.body.laptop.owner_name).toBe(name)

    const row = await pool.query(`SELECT "isActivated" FROM "Student" WHERE id = $1`, [studentId])
    expect(row.rows[0].isActivated).toBe(false)
  })

  it('rejects an unknown ID and does not create a student for it', async () => {
    const studentId = `ETS${crypto.randomUUID().slice(0, 8)}/16`
    const { req, res } = guardRegistration({ studentId })

    await adminRegisterLaptop(req, res)

    expect(res.statusCode).toBe(404)
    const row = await pool.query(`SELECT 1 FROM "Student" WHERE id = $1`, [studentId])
    expect(row.rows).toHaveLength(0)
  })
})

describe('guard student lookup', () => {
  it('returns the student record and their laptops for an ID', async () => {
    const { studentId } = await makeStudentUser()
    const { req, res } = makeReqRes({ user: { role: 'GUARD' } })
    req.query = { studentId: studentId.toLowerCase() }

    await lookupStudent(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body.student).toMatchObject({ student_id: studentId, department: 'CS', is_activated: true })
    expect(res.body.laptops).toEqual([])
  })

  it('returns 404 for an unknown ID', async () => {
    const { req, res } = makeReqRes({ user: { role: 'GUARD' } })
    req.query = { studentId: 'ETS999999999/99' }
    await lookupStudent(req, res)
    expect(res.statusCode).toBe(404)
  })
})

describe('lost and stolen laptop reporting', () => {
  it('lets a student report a laptop as stolen and lets admin recover it', async () => {
    const { userId } = await makeStudentUser()
    const laptopId = crypto.randomUUID()
    await pool.query(
      `INSERT INTO "Laptop" (id, "serialNumber", brand, model, "qrCode", "ownerId", "verificationStatus")
       VALUES ($1, $2, 'Dell', 'XPS', $3, $4, 'VERIFIED'::"VerificationStatus")`,
      [laptopId, `SN-${crypto.randomUUID()}`, Math.floor(10000000 + Math.random() * 90000000).toString(), userId]
    )
    createdLaptopIds.push(laptopId)

    const { req: reportReq, res: reportRes } = makeReqRes({
      user: { id: userId, role: 'STUDENT' },
      body: { status: 'STOLEN', reason: 'Taken from library desk' },
    })
    reportReq.params = { id: laptopId }
    await reportLaptopSecurityStatus(reportReq, reportRes)

    expect(reportRes.statusCode).toBe(200)
    expect(reportRes.body.laptop.security_status).toBe('STOLEN')

    const { req: exitReq, res: exitRes } = makeReqRes({
      user: { id: crypto.randomUUID(), role: 'GUARD' },
    })
    exitReq.params = { laptopId }
    await logExit(exitReq, exitRes)
    expect(exitRes.statusCode).toBe(403)
    expect(exitRes.body.message).toContain('reported stolen')

    const adminId = crypto.randomUUID()
    const { req: recoverReq, res: recoverRes } = makeReqRes({
      user: { id: adminId, role: 'ADMIN' },
      body: { note: 'Returned by campus security' },
    })
    recoverReq.params = { id: laptopId }
    await recoverLaptop(recoverReq, recoverRes)

    expect(recoverRes.statusCode).toBe(200)
    expect(recoverRes.body.laptop.security_status).toBe('ACTIVE')

    const audit = await pool.query(
      `SELECT action, "toStatus" FROM "lost_stolen_audit_logs" WHERE "laptopId" = $1 ORDER BY "createdAt" ASC`,
      [laptopId]
    )
    expect(audit.rows.map(r => `${r.action}:${r.toStatus}`)).toEqual(['REPORT:STOLEN', 'RECOVER:ACTIVE'])
  })

  it('lets a student notify admins when a reported laptop is found', async () => {
    const { userId } = await makeStudentUser()
    const laptopId = crypto.randomUUID()
    await pool.query(
      `INSERT INTO "Laptop" (id, "serialNumber", brand, model, "qrCode", "ownerId", "securityStatus")
       VALUES ($1, $2, 'HP', 'EliteBook', $3, $4, 'LOST')`,
      [laptopId, `SN-${crypto.randomUUID()}`, Math.floor(10000000 + Math.random() * 90000000).toString(), userId]
    )
    createdLaptopIds.push(laptopId)

    const { req, res } = makeReqRes({
      user: { id: userId, role: 'STUDENT' },
      body: { note: 'I found it in the lab.' },
    })
    req.params = { id: laptopId }
    await notifyLaptopFound(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body.laptop.security_status).toBe('ACTIVE')

    const laptop = await pool.query(
      `SELECT "securityStatus", "recoveryNote" FROM "Laptop" WHERE id = $1`,
      [laptopId]
    )
    expect(laptop.rows[0].securityStatus).toBe('ACTIVE')
    expect(laptop.rows[0].recoveryNote).toBe('I found it in the lab.')

    const notification = await pool.query(
      `SELECT type, title, body FROM "Notification" WHERE "laptopId" = $1 ORDER BY "createdAt" DESC LIMIT 1`,
      [laptopId]
    )
    expect(notification.rows[0].type).toBe('LAPTOP_FOUND')
    expect(notification.rows[0].body).toContain('I found it in the lab.')

    const audit = await pool.query(
      `SELECT action, "fromStatus", "toStatus" FROM "lost_stolen_audit_logs" WHERE "laptopId" = $1`,
      [laptopId]
    )
    expect(audit.rows[0]).toMatchObject({ action: 'FOUND', fromStatus: 'LOST', toStatus: 'ACTIVE' })
  })
})
