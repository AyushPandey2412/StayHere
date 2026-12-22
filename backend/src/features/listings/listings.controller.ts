import type { FastifyReply, FastifyRequest } from 'fastify'
import { listListingsService } from './listings.service'

export async function listListingsHandler(_request: FastifyRequest, reply: FastifyReply) {
  const listings = await listListingsService()
  return reply.send({ data: listings })
}
