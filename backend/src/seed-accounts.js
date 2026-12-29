/**
 * Seed / reset the default ADMIN and GUARD login accounts.
 *
 * Unlike the original seed script (which skips existing users), this script
 * always updates the password hash and role for the default accounts, so the
 * documented credentials are guaranteed to work.
 *
 * Set ADMIN_PASSWORD and GUARD_PASSWORD on any public server; the fallbacks are
 * for local development only.
 *
 * Run: npm run seed
 *
 * `npm run seed:missing` runs on every start of the deployed server. It only
 * creates accounts that do not exist yet, so passwords changed later are kept,
 * and it skips an account whose password variable is not set.
 */

import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import pool from './lib/db.js'

const onlyMissing = process.argv.includes('--missing')

const accounts = [
  {
    name: 'System Admin',
    username: 'admin',
    email: 'admin@aastu.edu',
    password: process.env.ADMIN_PASSWORD || 'Admin@1234',
    role: 'ADMIN',
    passwordVariable: 'ADMIN_PASSWORD',
  },
  {
    name: 'Gate Guard',
    username: 'guard',
    email: 'guard@aastu.edu',
    password: process.env.GUARD_PASSWORD || 'Guard@1234',
    role: 'GUARD',
    passwordVariable: 'GUARD_PASSWORD',
  },
]

async function findExistingAccount(account) {
  const byEmail = await pool.query(
    `SELECT "id" FROM "User" WHERE LOWER("email") = LOWER($1) LIMIT 1`,
    [account.email]
  )
  if (byEmail.rows[0]) return byEmail.rows[0]

  const byUsername = await pool.query(
    `SELECT "id" FROM "User" WHERE LOWER("username") = LOWER($1) LIMIT 1`,
    [account.username]
  )
  return byUsername.rows[0] || null
}

async function seedAccount(account) {
  const existing = await findExistingAccount(account)

  if (onlyMissing) {
    if (existing) return
    if (!process.env[account.passwordVariable]) {
      console.warn(`${account.passwordVariable} is not set, so the ${account.username} account was not created.`)
      return
    }
  }

  const hashed = await bcrypt.hash(account.password, 10)

  if (existing) {
    await pool.query(
      `UPDATE "User"
       SET "name" = $1,
           "username" = $2,
           "email" = $3,
           "password" = $4,
           "role" = $5::"Role",
           "isVerified" = true
       WHERE "id" = $6`,
      [account.name, account.username, account.email, hashed, account.role, existing.id]
    )
    console.log(`♻️  Reset ${account.role}: ${account.username}`)
  } else {
    await pool.query(
      `INSERT INTO "User" ("id", "name", "username", "email", "password", "role", "isVerified", "studentId")
       VALUES ($1, $2, $3, $4, $5, $6::"Role", true, NULL)`,
      [crypto.randomUUID(), account.name, account.username, account.email, hashed, account.role]
    )
    console.log(`✅ Created ${account.role}: ${account.username}`)
  }

  // Confirm the stored hash really matches the documented password.
  const check = await pool.query(
    `SELECT "password" FROM "User" WHERE LOWER("username") = LOWER($1) LIMIT 1`,
    [account.username]
  )
  const passwordWorks =
    check.rows[0] && (await bcrypt.compare(account.password, check.rows[0].password))

  if (!passwordWorks) {
    throw new Error(`Password verification failed for ${account.username}`)
  }
}

async function seed() {
  try {
    for (const account of accounts) {
      await seedAccount(account)
    }
  } finally {
    await pool.end()
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
