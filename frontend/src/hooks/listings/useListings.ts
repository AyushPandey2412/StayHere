'use client'
import { useQuery } from '@tanstack/react-query'
import { getListings } from '@/utils/services/listing.service'
export function useListings() {
  return useQuery({ queryKey: ['listings'], queryFn: getListings })
}
