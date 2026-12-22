import { QueryTypes } from 'sequelize'
import { sequelize } from '../../config/database'

export interface ListingCard {
  id: string
  title: string
  city: string
  country: string
  nightly_price: string
  currency: string
  image_url: string | null
}

export async function listListingsService(): Promise<ListingCard[]> {
  return sequelize.query<ListingCard>(`
    SELECT l.id, l.title, l.city, l.country, l.nightly_price, l.currency,
      (SELECT image_url FROM listing_images WHERE listing_id = l.id ORDER BY sort_order LIMIT 1) AS image_url
    FROM listings l
    WHERE l.status = 'published'
    ORDER BY l.created_at DESC
    LIMIT 50
  `, { type: QueryTypes.SELECT })
}
