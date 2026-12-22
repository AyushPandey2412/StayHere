import fp from 'fastify-plugin'
import { sequelize } from '../config/database'

export default fp(async (fastify) => {
  await sequelize.authenticate()
  fastify.addHook('onClose', async () => { await sequelize.close() })
})
