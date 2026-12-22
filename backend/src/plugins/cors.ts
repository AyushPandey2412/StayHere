import fp from 'fastify-plugin'
import cors from '@fastify/cors'

export default fp(async (fastify) => {
  const allowedOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000'
  await fastify.register(cors, {
    origin: (origin, callback) => callback(null, !origin || origin === allowedOrigin),
    credentials: true,
  })
})
