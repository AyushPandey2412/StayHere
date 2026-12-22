'use client'
import { useListings } from '@/hooks/listings/useListings'
import Image from 'next/image'

export function HomeView() {
  const { data: listings, isPending, error } = useListings()
  return <main style={{ maxWidth: 1120, margin: '40px auto', padding: 20 }}>
    <h1>Find your stay</h1>
    {isPending && <p>Loading listings...</p>}
    {error && <p>Could not load listings. Check that the backend is running.</p>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
      {listings?.map(listing => <article key={listing.id}>
        {listing.image_url && <Image src={listing.image_url} alt={listing.title} width={400} height={300} unoptimized style={{ width: '100%', height: 'auto', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 12 }} />}
        <h2>{listing.title}</h2>
        <p>{listing.city}, {listing.country}</p>
        <p>{listing.currency} {listing.nightly_price} / night</p>
      </article>)}
    </div>
  </main>
}
