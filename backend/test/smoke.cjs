require('dotenv').config()
const assert = require('node:assert/strict')
const Fastify = require('fastify')
const app = require('../dist/app').default
const { Client } = require('pg')

async function main() {
  const server = Fastify()
  server.register(app)
  try {
    await server.ready()
    const health = await server.inject('/health')
    assert.equal(health.statusCode, 200)
    const listings = await server.inject('/api/v1/listings')
    assert.equal(listings.statusCode, 200)
    assert.ok(Array.isArray(listings.json().data))
    const origin = process.env.FRONTEND_ORIGIN || 'http://localhost:3000'
    const preflight = await server.inject({ method: 'OPTIONS', url: '/api/v1/listings', headers: {
      origin, 'access-control-request-method': 'GET'
    } })
    assert.equal(preflight.statusCode, 204)
    assert.equal(preflight.headers['access-control-allow-origin'], origin)
    const crossOriginGet = await server.inject({ method: 'GET', url: '/api/v1/listings', headers: { origin } })
    assert.equal(crossOriginGet.headers['access-control-allow-origin'], origin)
    const disallowed = await server.inject({ method: 'OPTIONS', url: '/api/v1/listings', headers: {
      origin: 'http://untrusted.example', 'access-control-request-method': 'GET'
    } })
    assert.equal(disallowed.headers['access-control-allow-origin'], undefined)
    console.log('Health and listings endpoints passed')
    console.log('CORS preflight and origin checks passed')
  } finally { await server.close() }

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query('BEGIN')
    const guest = await db.query(`INSERT INTO users (email, password_hash, full_name) VALUES ('smoke@example.com', 'test', 'Smoke Test') RETURNING id`)
    const listingId = '11111111-1111-4111-8111-111111111111'
    const params = [listingId, guest.rows[0].id, '2030-01-10', '2030-01-12']
    await db.query(`INSERT INTO bookings (listing_id, guest_id, check_in, check_out, guest_count, nightly_price, cleaning_fee, total_price, currency)
      VALUES ($1, $2, $3, $4, 1, 4500, 0, 9000, 'INR')`, params)
    let rejected = false
    try {
      await db.query(`INSERT INTO bookings (listing_id, guest_id, check_in, check_out, guest_count, nightly_price, cleaning_fee, total_price, currency)
        VALUES ($1, $2, $3, $4, 1, 4500, 0, 9000, 'INR')`, params)
    } catch (error) { rejected = error.code === '23P01' }
    assert.equal(rejected, true, 'Overlapping booking must be rejected')
    console.log('Booking overlap guard passed')
  } finally {
    await db.query('ROLLBACK')
    await db.end()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
