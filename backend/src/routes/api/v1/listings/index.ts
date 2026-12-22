import type { FastifyPluginAsync } from 'fastify'
import { listListingsHandler } from '../../../../features/listings/listings.controller'

const routes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', listListingsHandler)
}
export default routes
