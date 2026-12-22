require('dotenv').config({ path: require('node:path').join(__dirname, '../.env') })
const { Client } = require('pg')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in backend/.env')
  const adminUrl = new URL(process.env.DATABASE_URL)
  adminUrl.pathname = '/postgres'
  const practiceUrl = new URL(process.env.DATABASE_URL)
  practiceUrl.pathname = '/practice_db'

  const admin = new Client({ connectionString: adminUrl.toString() })
  await admin.connect()
  try {
    const result = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', ['practice_db'])
    if (!result.rowCount) {
      await admin.query('CREATE DATABASE practice_db')
      console.log('Created practice_db')
    }
  } finally { await admin.end() }

  const db = new Client({ connectionString: practiceUrl.toString() })
  await db.connect()
  try {
    await db.query('BEGIN')
    await db.query(readFileSync(join(__dirname, '../sql/practice.sql'), 'utf8'))
    await db.query('COMMIT')
    const counts = await db.query(`
      SELECT 'customers' AS table_name, count(*)::int AS rows FROM customers UNION ALL
      SELECT 'products', count(*)::int FROM products UNION ALL
      SELECT 'orders', count(*)::int FROM orders UNION ALL
      SELECT 'order_items', count(*)::int FROM order_items UNION ALL
      SELECT 'payments', count(*)::int FROM payments
    `)
    console.table(counts.rows)
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally { await db.end() }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
