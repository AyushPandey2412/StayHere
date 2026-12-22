import { publicAxios } from '@/libs/axios/publicAxios'

export interface ListingCard {
  id: string
  title: string
  city: string
  country: string
  nightly_price: string
  currency: string
  image_url: string | null
}
export async function getListings(): Promise<ListingCard[]> {
  const response = await publicAxios.get<{ data: ListingCard[] }>('/api/v1/listings')
  return response.data.data
}
