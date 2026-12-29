import pool from './db.js'

/**
 * Finds a student in the registry by ID, exactly as a guard might type it:
 * case and surrounding spaces are ignored, and the slash may be left out
 * ("ets0101/15", "ETS010115"). An exact match always wins.
 */
export async function findStudentById(rawId) {
  const studentId = String(rawId ?? '').trim()
  if (!studentId) return null

  const result = await pool.query(
    `SELECT s."id", s."username", s."name", s."department", s."photo", s."isActivated"
     FROM "Student" s
     WHERE LOWER(REPLACE(s."id", '/', '')) = LOWER(REPLACE($1, '/', ''))
     ORDER BY (s."id" = $1) DESC, (LOWER(s."id") = LOWER($1)) DESC
     LIMIT 1`,
    [studentId]
  )
  return result.rows[0] || null
}
