require('dotenv').config()
const { Client } = require('pg')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { hash } = require('bcryptjs')

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in backend/.env first')
  const target = new URL(process.env.DATABASE_URL)
  const databaseName = decodeURIComponent(target.pathname.slice(1))
  if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(databaseName)) throw new Error('Use a simple database name')

  const adminUrl = new URL(process.env.DATABASE_URL)
  adminUrl.pathname = '/postgres'
  const admin = new Client({ connectionString: adminUrl.toString() })
  await admin.connect()
  try {
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName])
    if (!exists.rowCount) {
      await admin.query(`CREATE DATABASE "${databaseName}"`)
      console.log(`Created database ${databaseName}`)
    }
  } finally { await admin.end() }

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query('BEGIN')
    await db.query(readFileSync(join(__dirname, '../sql/schema.sql'), 'utf8'))
    for (const [slug, label] of [
      ['wifi', 'Wi-Fi'], ['kitchen', 'Kitchen'], ['parking', 'Parking'],
      ['air-conditioning', 'Air conditioning'], ['washer', 'Washer'],
      ['pool', 'Pool'], ['workspace', 'Workspace'], ['pets-allowed', 'Pets allowed']
    ]) {
      await db.query('INSERT INTO amenities (slug, label) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET label = EXCLUDED.label', [slug, label])
    }
    if (process.env.SEED_DEMO === 'true') {
      const email = 'host@example.com'
      const passwordHash = await hash('DemoHost123!', 12)
      const host = await db.query(`
        INSERT INTO users (email, password_hash, full_name, role)
        VALUES ($1, $2, 'Demo Host', 'host')
        ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
        RETURNING id
      `, [email, passwordHash])
      const id = '11111111-1111-4111-8111-111111111111'
      await db.query(`
        INSERT INTO listings (id, host_id, title, description, property_type, status, address_line,
          city, region, country, max_guests, bedrooms, beds, bathrooms, nightly_price, currency)
        VALUES ($1, $2, 'Sunny apartment in Goa', 'A comfortable demo stay near the beach.',
          'apartment', 'published', 'Demo address', 'Panaji', 'Goa', 'India', 4, 2, 2, 1.0, 4500, 'INR')
        ON CONFLICT (id) DO NOTHING
      `, [id, host.rows[0].id])
      await db.query(`
        INSERT INTO listing_images (listing_id, image_url, alt_text, sort_order)
        VALUES ($1, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267', 'Apartment interior', 0)
        ON CONFLICT (listing_id, sort_order) DO NOTHING
      `, [id])
      console.log('Demo host: host@example.com / DemoHost123! (development only)')
    }
    await db.query('COMMIT')
    console.log('Schema and seed data are ready')
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally { await db.end() }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
