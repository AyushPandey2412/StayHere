import fp from 'fastify-plugin'
import Redis from 'ioredis'

export default fp(async (fastify) => {
  if (!process.env.REDIS_URL) return
  const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 })
  await redis.connect()
  await redis.ping()
  fastify.addHook('onClose', async () => { await redis.quit() })
})
