import { type FastifyPluginAsync } from 'fastify'

const root: FastifyPluginAsync = async (fastify, opts): Promise<void> => {
  fastify.get('/health', async function () {
    return { status: 'ok', timestamp: new Date().toISOString() }
  })
}

export default root
