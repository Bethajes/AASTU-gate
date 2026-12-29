import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import pkg from 'pg'
const { Pool } = pkg

// Ensure env vars are loaded before creating the Pool.
// First try standard CWD-based loading.
dotenv.config()

// If not loaded (e.g. running tests from project root), try relative to this file.
if (!process.env.DATABASE_URL && !process.env.DB_PASSWORD && !process.env.DB_HOST) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  dotenv.config({ path: path.resolve(__dirname, '../../.env') })
}

// If no connection information is provided, fail early with a clear message.
if (!process.env.DATABASE_URL && !process.env.DB_PASSWORD && !process.env.DB_HOST) {
  console.error(
    'No database connection configured. Please set DATABASE_URL or DB_HOST/DB_USER/DB_PASSWORD (see backend/.env.example).'
  )
  process.exit(1)
}

function isLocalDatabase(url) {
  try {
    const host = new URL(url).hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '::1'
  } catch {
    return false
  }
}

const connectionString = process.env.DATABASE_URL
const needsSsl = connectionString && !isLocalDatabase(connectionString)

const pool = connectionString
  ? new Pool({
      connectionString,
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    })
  : new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      database: process.env.DB_NAME || 'aastu_gate',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
    })

export default pool
