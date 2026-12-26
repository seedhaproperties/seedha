'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { toggleBookmark, usePropertySession } from '@/lib/property-session'
import { api } from '@/lib/api'
import Image from '@/components/common/PropertyImage'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'

export type ListingMode = 'buy' | 'rent' | 'flatmates' | 'commercial'

const residentialTypes = ['Apartment', 'Villa', 'House']
const saleTypes = [...residentialTypes, 'Commercial']
const furnishingOptions = ['Unfurnished', 'Semi furnished', 'Fully furnished'] as const
const parkingOptions = ['Available', 'Not available'] as const

type ListingCard = {
  id: number
  title: string
  location: string
  image: string
  price: string
  rent?: string
  meta: string
  tag: string
  type: string
  furnishing?: (typeof furnishingOptions)[number]
  parking?: (typeof parkingOptions)[number]
  room?: { furnishing: string; description: string }
}

const homes: ListingCard[] = [
  {
    id: 1,
    title: 'Aparna Zenon',
    location: 'Puppalaguda, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    price: '₹1.42 Cr',
    rent: '₹42,000 / mo',
    meta: '3 BHK · 1,865 sq.ft · Ready to move',
    tag: 'Owner verified',
    type: 'Apartment',
    furnishing: 'Unfurnished',
    parking: 'Available',
  },
  {
    id: 2,
    title: 'My Home Avatar',
    location: 'Narsingi, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    price: '₹1.18 Cr',
    rent: '₹36,000 / mo',
    meta: '2 BHK · 1,320 sq.ft · Semi furnished',
    tag: 'Zero brokerage',
    type: 'Apartment',
    furnishing: 'Semi furnished',
    parking: 'Available',
  },
  {
    id: 3,
    title: 'Greenwood Villas',
    location: 'Kokapet, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85',
    price: '₹2.65 Cr',
    rent: '₹68,000 / mo',
    meta: '4 BHK · 2,840 sq.ft · Gated community',
    tag: 'Featured',
    type: 'Villa',
    furnishing: 'Fully furnished',
    parking: 'Available',
  },
  {
    id: 4,
    title: 'Olive Heights',
    location: 'Kondapur, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85',
    price: '₹96 L',
    rent: '₹31,000 / mo',
    meta: '2 BHK · 1,180 sq.ft · Fully furnished',
    tag: 'New listing',
    type: 'Apartment',
    furnishing: 'Fully furnished',
    parking: 'Not available',
  },
  {
    id: 5,
    title: 'Skyline County',
    location: 'Tellapur, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1600585152915-d208bec867a1?auto=format&fit=crop&w=1200&q=85',
    price: '₹1.75 Cr',
    rent: '₹49,000 / mo',
    meta: '3 BHK · 2,100 sq.ft · New construction',
    tag: 'Verified',
    type: 'House',
    furnishing: 'Unfurnished',
    parking: 'Available',
  },
  {
    id: 6,
    title: 'The Courtyard',
    location: 'Manikonda, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
    price: '₹88 L',
    rent: '₹28,000 / mo',
    meta: '2 BHK · 1,090 sq.ft · Immediate move-in',
    tag: 'Owner listed',
    type: 'Apartment',
    furnishing: 'Semi furnished',
    parking: 'Not available',
  },
]

const offices: ListingCard[] = [
  {
    id: 11,
    title: 'Nova Business Suites',
    location: 'Financial District, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85',
    price: '₹78,000 / mo',
    meta: 'Office · 1,900 sq.ft · 18 workstations',
    tag: 'Managed office',
    type: 'Office',
  },
  {
    id: 12,
    title: 'Knowledge Park',
    location: 'HITEC City, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85',
    price: '₹1.25 L / mo',
    meta: 'Office · 3,200 sq.ft · Plug & play',
    tag: 'Prime location',
    type: 'Office',
  },
  {
    id: 13,
    title: 'High Street Retail',
    location: 'Jubilee Hills, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=85',
    price: '₹95,000 / mo',
    meta: 'Retail · 1,450 sq.ft · Ground floor',
    tag: 'High footfall',
    type: 'Retail',
  },
  {
    id: 14,
    title: 'Orbit Coworks',
    location: 'Gachibowli, Hyderabad',
    image:
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=85',
    price: '₹7,500 / seat',
    meta: 'Coworking · 12–40 seats · Flexible term',
    tag: 'Ready to occupy',
    type: 'Coworking',
  },
]

const sharedFlats: ListingCard[] = [
  {
    id: 21,
    title: 'Furnished room at Olive Heights',
    location: 'Kondapur, Hyderabad',
    price: '₹14,000 / mo',
    meta: 'Private room · 2 BHK · Fully furnished',
    tag: 'Flatmate posted',
    type: 'Private room',
    room: { furnishing: 'Fully furnished', description: 'One bedroom with a bed and wardrobe. Share the kitchen and living room with one other resident. Ask about utilities and the deposit before viewing.' },
    image: homes[3].image,
  },
  {
    id: 22,
    title: 'Room near the Financial District',
    location: 'Gachibowli, Hyderabad',
    price: '₹16,500 / mo',
    meta: 'Private room · 3 BHK · Semi furnished',
    tag: 'Flatmate posted',
    type: 'Private room',
    room: { furnishing: 'Semi furnished', description: 'A private bedroom in a three-bedroom flat with shared kitchen and laundry. Check which bedroom furniture is included.' },
    image: homes[1].image,
  },
  {
    id: 23,
    title: 'Twin-share room near HITECH City',
    location: 'Madhapur, Hyderabad',
    price: '₹9,500 / mo',
    meta: 'Shared room · 2 BHK · Fully furnished',
    tag: 'Flatmate posted',
    type: 'Shared room',
    room: { furnishing: 'Fully furnished', description: 'One bed in a two-person bedroom, with a shared bathroom and kitchen. The listed rent is per person.' },
    image: homes[5].image,
  },
]

const forSale: ListingCard[] = [...homes, {
  id: 31,
  title: 'Financial District Office Suite',
  location: offices[0].location,
  image: offices[0].image,
  price: '₹1.55 Cr',
  meta: 'Office · 1,900 sq.ft · Ready to move',
  tag: 'Office for sale',
  type: 'Commercial',
  furnishing: 'Semi furnished',
  parking: 'Available',
}]

const pageCopy: Record<ListingMode, { eyebrow: string; title: string; copy: string }> = {
  buy: {
    eyebrow: 'Homes for sale',
    title: 'A home that feels right, on paper too.',
    copy: 'Explore verified homes with clear ownership details, neighbourhood insights and direct owner conversations.',
  },
  rent: {
    eyebrow: 'Homes for rent',
    title: 'Move into the right place, minus the runaround.',
    copy: 'Search verified rentals, compare options, chat with owners and schedule visits on your time.',
  },
  flatmates: {
    eyebrow: 'Rooms posted by flatmates',
    title: 'Sharing Flat',
    copy: 'Browse private and shared rooms posted by flatmates. Compare monthly rent, location, and what comes with each room.',
  },
  commercial: {
    eyebrow: 'Commercial property',
    title: 'Space that works as hard as you do.',
    copy: 'Find offices, shops and flexible workspaces with practical details and direct conversations.',
  },
}

const saleBudgets = ['Under ₹50 L', '₹50 L – ₹1 Cr', '₹1 Cr – ₹2 Cr', 'Above ₹2 Cr']
const rentalBudgets = ['Under ₹35,000', '₹35,000–50,000', 'Above ₹50,000']
const housingFilters = {
  Bedrooms: ['1 BHK', '2 BHK', '3 BHK', '4+ BHK'],
  Availability: ['Ready to move', 'Under construction', 'New launch'],
  'Posted by': ['Owner', 'Builder', 'Verified agent'],
}
const filterGroups = {
  buy: { 'Property type': saleTypes, Furnishing: [...furnishingOptions], Parking: [...parkingOptions], Budget: saleBudgets, ...housingFilters },
  rent: { Budget: rentalBudgets, ...housingFilters },
  flatmates: { Locality: ['Kondapur', 'Gachibowli', 'Madhapur'], 'Room type': ['Private room', 'Shared room'], Furnishing: ['Fully furnished', 'Semi furnished'] },
  commercial: { 'Space type': ['Office', 'Retail', 'Coworking'], Locality: ['Financial District', 'HITEC City', 'Jubilee Hills', 'Gachibowli'] },
} satisfies Record<ListingMode, Record<string, string[]>>

function listedPrice(value: string) {
  const [amount, unit] = value.replace(/[₹,]/g, '').split(' ')
  return Number(amount) * (unit === 'Cr' ? 10_000_000 : unit === 'L' ? 100_000 : 1)
}

function propertyFacets(property: ListingCard, mode: ListingMode, price: number): Record<string, string[]> {
  const bedrooms = property.meta.split(' · ')[0]
  if (mode === 'commercial') return { 'Space type': [property.type], Locality: [property.location.split(',')[0]] }
  if (mode === 'flatmates') return {
    Locality: [property.location.split(',')[0]], 'Room type': [property.type], Furnishing: property.room ? [property.room.furnishing] : [],
  }
  const budget = mode === 'rent'
    ? rentalBudgets[price < 35_000 ? 0 : price <= 50_000 ? 1 : 2]
    : saleBudgets[price < 5_000_000 ? 0 : price < 10_000_000 ? 1 : price <= 20_000_000 ? 2 : 3]
  const availability = /ready to move|immediate move-in/i.test(property.meta) ? ['Ready to move'] :
    /under construction|new construction/i.test(property.meta) ? ['Under construction'] :
    /new launch/i.test(property.meta) ? ['New launch'] : []
  return {
    Budget: [budget],
    Bedrooms: property.type === 'Commercial' ? [] : [/^[4-9] BHK/.test(bedrooms) ? '4+ BHK' : bedrooms],
    Availability: availability,
    'Posted by': /^owner (verified|listed)$/i.test(property.tag) ? ['Owner'] : [],
    ...(mode === 'buy' && {
      'Property type': [property.type],
      Furnishing: property.furnishing ? [property.furnishing] : [],
      Parking: property.parking ? [property.parking] : [],
    }),
  }
}

const listingFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'
const allProperties = { query: '', type: 'All' }

type ListingView = 'auto' | 'desktop' | 'fullscreen'
let selectedView: ListingView = 'auto'
const viewListeners = new Set<() => void>()
function subscribeToView(listener: () => void) {
  viewListeners.add(listener)
  return () => { viewListeners.delete(listener) }
}
function setListingView(view: ListingView) {
  selectedView = view
  viewListeners.forEach((listener) => listener())
}

export default function ListingExplorer({ mode }: { mode: ListingMode }) {
  const { saved } = usePropertySession()
  const preferredView = useSyncExternalStore(subscribeToView, () => selectedView, () => 'auto' as const)
  const view = mode === 'buy' ? 'auto' : preferredView
  const [compare, setCompare] = useState<number[]>([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [search, setSearch] = useState(allProperties)
  const searchForm = useRef<HTMLFormElement>(null)
  const [sort, setSort] = useState('recommended')
  const [filters, setFilters] = useState<Record<string, string[]>>({})
  const [liveProperties, setLiveProperties] = useState<ListingCard[]>([])
  const [apiLoading, setApiLoading] = useState<boolean>(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const copy = pageCopy[mode]
  const isSharing = mode === 'flatmates'
  const activeCount = Object.values(filters).reduce((total, selected) => total + selected.length, 0)

  useEffect(() => {
    let cancelled = false
    setApiLoading(true)
    setApiError(null)
    api.properties
      .getAll({ listingType: mode })
      .then((res) => {
        if (cancelled) return
        const rows = Array.isArray(res?.properties) ? res.properties : Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
        const filtered = rows.filter((p: any) => {
          const lt = String(p.listingType || '').toLowerCase()
          const pt = String(p.propertyType || '').toLowerCase()
          if (mode === 'flatmates') {
            return lt === 'flatmates' || pt.includes('pg') || pt.includes('hostel') || pt.includes('flatmate')
          }
          return lt === mode
        })
        setLiveProperties(
          filtered.map((p: any, idx: number) => ({
            id: Number(p.id) || idx + 1000,
            title: p.title || 'Property',
            location: p.location || p.city || 'Hyderabad',
            image:
              (Array.isArray(p.images) && p.images[0]) ||
              'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
            price: p.priceLabel || (p.price ? `₹${Number(p.price).toLocaleString('en-IN')}` : 'Price on request'),
            rent: p.priceLabel || undefined,
            meta: [p.bhk ? `${p.bhk} BHK` : null, p.areaSqft ? `${p.areaSqft} sq.ft` : null, p.propertyType].filter(Boolean).join(' · ') || 'Ready to move',
            tag: p.verified ? 'Owner verified' : (p.propertyType || 'Listed'),
            type: p.propertyType || 'Apartment',
            furnishing: p.furnishing || undefined,
            parking: p.parking ? 'Available' : undefined,
          })),
        )
        setApiLoading(false)
      })
      .catch((err: any) => {
        if (!cancelled) {
          setApiError(err?.message || 'Unable to load properties from server.')
          setLiveProperties([])
          setApiLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [mode])

  useEffect(() => {
    const onFullscreenChange = () => setListingView(document.fullscreenElement ? 'fullscreen' : 'desktop')
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  function selectView(next: 'desktop' | 'fullscreen') {
    setListingView(next)
    if (next === 'fullscreen' && !document.fullscreenElement && document.fullscreenEnabled) {
      void document.documentElement.requestFullscreen().catch(() => { /* Keep two columns if the embed blocks fullscreen. */ })
    } else if (next === 'desktop' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => { /* Keep the selected desktop layout. */ })
    }
  }

  const listings = useMemo(() => {
    const matches = (text: string, facets: Record<string, string[]>) =>
      search.query.trim().toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word)) &&
      Object.entries(filters).every(([group, options]) => !options.length || options.some((option) => facets[group]?.includes(option)))
    const direction = sort === 'low' ? 1 : -1
    const source = liveProperties
    const price = (property: ListingCard) => listedPrice(mode === 'rent' ? (property.rent ?? property.price) : property.price)
    const properties = source.filter((item) => (search.type === 'All' || item.type === search.type) &&
      matches(`${item.title} ${item.location} ${item.type} ${item.meta}`, propertyFacets(item, mode, price(item))))
    if (sort !== 'recommended') properties.sort((a, b) => direction * (price(a) - price(b)))
    return properties
  }, [mode, filters, search, sort, liveProperties])
  const resultCount = listings.length
  const resetFilters = () => setFilters({})

  const toggleCompare = (id: number) =>
    setCompare((items) =>
      items.includes(id) ? items.filter((item) => item !== id) : [...items.slice(-2), id],
    )

  return (
    <PageShell>
      <section className="border-b border-seed-line bg-seed-paper">
        <div className="mx-auto max-w-[1480px] px-5 pb-6 pt-section lg:px-8 lg:pb-10 lg:pt-section-desktop">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 className="mt-3 max-w-[760px] text-page-title font-medium tracking-[-.04em] text-black lg:text-page-title-desktop">
            {copy.title}
          </h1>
          <p className="mt-intro max-w-[720px] text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">{copy.copy}</p>
            <form ref={searchForm} role="search" aria-label="Find a property"
              className="mt-cta grid w-full gap-3 rounded-[26px] border border-seed-line bg-white p-3 shadow-seed-card md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)_auto] lg:mt-cta-desktop lg:gap-3.5 lg:p-3.5"
              onSubmit={(event) => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                setSearch({ query: String(data.get('query') ?? ''), type: String(data.get('type') ?? 'All') })
                requestAnimationFrame(() => {
                  const results = document.getElementById('listing-results')
                  results?.focus({ preventScroll: true })
                  results?.scrollIntoView({ block: 'start' })
                })
              }}>
              <div className="flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-seed-line bg-seed-paper px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#234638] lg:min-h-[66px]">
                <button
                  type="button"
                  aria-label="Use my current location"
                  title="Use my current location"
                  onClick={() => {
                    if (typeof navigator === 'undefined' || !navigator.geolocation) return
                    navigator.geolocation.getCurrentPosition(
                      async (pos) => {
                        let detected = 'Hyderabad'
                        try {
                          const res = await fetch(
                            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`,
                          )
                          const data = await res.json()
                          const addr = data?.address || {}
                          detected = addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.state_district || 'Hyderabad'
                        } catch {}
                        const inputEl = searchForm.current?.elements.namedItem('query') as HTMLInputElement | null
                        if (inputEl) inputEl.value = detected
                        setSearch((prev) => ({ ...prev, query: detected }))
                      },
                      () => {},
                      { timeout: 6000 },
                    )
                  }}
                  className="shrink-0 rounded-full p-1 text-neutral-700 transition-colors hover:bg-black/5 hover:text-black"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="size-4"><circle cx="12" cy="12" r="5" /><path d="M12 4v4m0 8v4M4 12h4m8 0h4" /></svg>
                </button>
                <input type="search" name="query" aria-label="Search locality, project or landmark" placeholder="Search locality, project or landmark"
                  className="min-h-11 w-full min-w-0 appearance-none border-0 bg-transparent shadow-none outline-none focus:outline-none focus:ring-0 placeholder:text-seed-muted lg:text-base" />
              </div>
              <select name="type" aria-label={isSharing ? 'Room type' : 'Property type'} defaultValue="All" className={`min-h-14 w-full min-w-0 rounded-xl border border-seed-line bg-seed-paper px-4 text-sm font-medium lg:min-h-[66px] lg:text-base ${listingFocus}`}>
                <option>All</option>
                {(mode === 'buy' ? saleTypes : mode === 'commercial' ? filterGroups.commercial['Space type'] : isSharing ? filterGroups.flatmates['Room type'] : residentialTypes).map((type) => <option key={type}>{type}</option>)}
              </select>
              <button type="submit" className={`min-h-14 rounded-xl bg-black px-6 text-sm font-medium text-white hover:bg-neutral-800 lg:min-h-[66px] lg:px-8 lg:text-base ${listingFocus}`}>{isSharing ? 'Search rooms' : 'Search properties'}</button>
            </form>
        </div>
      </section>

      <section className="mx-auto max-w-[1480px] px-5 pb-section pt-6 lg:px-8 lg:pb-section-desktop lg:pt-10">
        <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} aria-controls="listing-filters"
          className={`mb-4 min-h-11 rounded-full border border-seed-line bg-white px-4 text-sm font-medium hover:border-black lg:hidden ${listingFocus}`}>
          {filtersOpen ? 'Hide filters' : 'Filters'}{activeCount > 0 && ` (${activeCount})`}
        </button>
        <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7 xl:grid-cols-[280px_minmax(0,1fr)]">
          <aside
            id="listing-filters"
            aria-labelledby="listing-filter-title"
            className={`${filtersOpen ? 'block' : 'hidden'} min-w-0 self-start rounded-[22px] border border-seed-line bg-white px-6 py-4 lg:block ${mode !== 'buy' ? 'lg:sticky lg:top-24' : ''}`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-seed-line pb-3">
              <h2 id="listing-filter-title" className="text-base font-medium">Filters</h2>
              <button type="button" onClick={resetFilters} className={`min-h-11 rounded-lg text-sm font-medium hover:underline ${listingFocus}`}>Clear all</button>
            </div>
            <div className="divide-y divide-seed-line">
              {Object.entries(filterGroups[mode]).map(([title, options]) => (
                <div key={title} className="py-4 last:pb-0">
                  <fieldset className="min-w-0">
                    <legend className="pb-1 text-sm font-medium">{title}</legend>
                    {options.map((option) => (
                      <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md text-sm text-seed-muted hover:bg-seed-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#234638]">
                        <input type="checkbox" checked={filters[title]?.includes(option) ?? false}
                          onChange={(event) => {
                            const checked = event.currentTarget.checked
                            setFilters((previous) => {
                              const values = previous[title] ?? []
                              return { ...previous, [title]: checked ? [...values, option] : values.filter((value) => value !== option) }
                            })
                          }} className="size-4 shrink-0 accent-black" />
                        {option}
                      </label>
                    ))}
                  </fieldset>
                </div>
              ))}
            </div>
          </aside>

          <div id="listing-results" tabIndex={-1} className={`min-w-0 scroll-mt-24 rounded-md ${listingFocus}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 aria-live="polite" className="text-base font-medium">
                  {resultCount} {isSharing ? resultCount === 1 ? 'room' : 'rooms' : resultCount === 1 ? 'property' : 'properties'} found
                </h2>
                <p className="mt-1 text-sm text-seed-muted">In Hyderabad and nearby localities</p>
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
              {mode !== 'buy' && <div role="group" aria-label="Listing view" className="hidden items-center gap-1 rounded-full border border-seed-line bg-white p-1 sm:flex">
                {([['desktop', 'Desktop'], ['fullscreen', 'Full screen']] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={view === value} onClick={() => selectView(value)} className={`min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-medium text-seed-muted hover:bg-seed-paper aria-pressed:bg-black aria-pressed:text-white ${listingFocus}`}>{label}</button>
                ))}
              </div>}
              <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort results"
                className={`min-h-11 max-w-full rounded-full border border-[#a8aaa1] bg-white px-3 text-sm font-medium ${listingFocus}`}>
                <option value="recommended">Recommended</option>
                <option value="low">{isSharing ? 'Monthly rent' : 'Listed price'}: Low to high</option>
                <option value="high">{isSharing ? 'Monthly rent' : 'Listed price'}: High to low</option>
              </select>
              </div>
            </div>

          {resultCount === 0 ? (
            <div className="rounded-seed-card border border-seed-line bg-white p-6">
              <p className="text-base font-medium">No matches for these filters</p>
              <p className="mt-2 text-sm text-seed-muted">Try another search or clear the filters to see all results.</p>
              <button type="button" onClick={() => { searchForm.current?.reset(); setSearch(allProperties); resetFilters() }} className={`mt-3 min-h-11 rounded-full bg-black px-4 text-sm font-medium text-white ${listingFocus}`}>Reset filters</button>
            </div>
          ) : (
            <div className={`grid gap-5 sm:grid-cols-2 ${view === 'fullscreen' ? '' : view === 'desktop' ? 'md:grid-cols-3' : 'xl:grid-cols-3 sm:in-[:fullscreen]:grid-cols-2! sm:[@media(display-mode:fullscreen)]:grid-cols-2!'}`}>
              {listings.map((property) => {
                const id = `${mode}-${property.id}`
                const isSaved = saved.some((item) => item.id === id)
                return (
                <article
                  key={property.id}
                  id={`listing-${property.id}`}
                  className="group flex min-w-0 flex-col rounded-seed-card border border-seed-line bg-white p-2 shadow-seed-card hover:border-stone-400 focus-within:border-stone-400"
                >
                  <div className="relative aspect-[4/2.7] overflow-hidden rounded-[1.05rem] bg-stone-200">
                    <Image
                      src={property.image}
                      alt={property.title}
                      fill
                      sizes={view === 'desktop' ? '(min-width: 1024px) 28vw, (min-width: 640px) 50vw, 100vw' : '(min-width: 640px) 50vw, 100vw'}
                      className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
                    />
                    <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-black">
                      {!property.room && '✓ '}{property.tag}
                    </span>
                    <button
                      aria-label={`Save ${property.title}`}
                      aria-pressed={isSaved}
                      onClick={() => toggleBookmark({
                        id, title: property.title, location: property.location, image: property.image,
                        price: mode === 'rent' ? (property.rent ?? property.price) : property.price,
                        href: `/${mode}#listing-${property.id}`,
                      })}
                      className={`absolute right-3 top-3 grid size-11 place-items-center rounded-full text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638] ${
                        isSaved
                          ? 'bg-black text-white'
                          : 'bg-white text-black'
                      }`}
                    >
                      <span aria-hidden="true">{isSaved ? '♥' : '♡'}</span>
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col px-3 pb-2 pt-5 sm:px-4">
                    <h2 className="text-xl font-medium leading-tight tracking-[-.03em]">{property.title}</h2>
                    <p className="mt-1.5 text-sm text-seed-muted">{property.location}</p>
                    <p className="mb-4 mt-3 text-sm leading-6 text-seed-muted">
                      {property.meta}
                    </p>
                    {mode === 'buy' && <p className="mb-4 text-sm leading-6 text-[#505b53]">
                      {property.type}{property.furnishing && !property.meta.includes(property.furnishing) && ` · ${property.furnishing}`}
                      {property.parking && ` · Parking ${property.parking.toLowerCase()}`}
                    </p>}
                    <p className="mt-auto border-t border-seed-line pt-3 text-lg font-medium tracking-[-.03em] tabular-nums">
                      {mode === 'rent' ? (property.rent ?? property.price) : property.price}
                    </p>
                    {property.room ? (
                      <details className="group/details mt-2">
                        <summary className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-black px-3 text-sm font-medium text-white hover:bg-neutral-800 [&::-webkit-details-marker]:hidden ${listingFocus}`}>
                          <span className="group-open/details:hidden">Room details</span><span className="hidden group-open/details:inline">Hide details</span><DirectionArrow />
                        </summary>
                        <p className="mt-3 text-sm leading-6 text-seed-muted">{property.room.description}</p>
                      </details>
                    ) : <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2">
                      <button
                        onClick={() => toggleCompare(property.id)}
                        aria-pressed={compare.includes(property.id)}
                        className={`min-h-11 rounded-lg text-sm font-medium ${listingFocus} ${
                          compare.includes(property.id) ? 'text-black' : 'text-seed-muted'
                        }`}
                      >
                        {compare.includes(property.id) ? '✓ Comparing' : '+ Compare'}
                      </button>
                      {mode === 'buy' && property.type === 'Commercial' ? <details className="w-full">
                        <summary className={`flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-medium underline ${listingFocus}`}>View details</summary>
                        <p className="pb-2 text-sm leading-6 text-[#505b53]">A semi-furnished 1,900 sq.ft office suite in the Financial District with parking.</p>
                      </details> : <Link
                        href="/property/sunridge-residences"
                        className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-black px-3 text-sm font-medium text-white hover:bg-neutral-800 ${listingFocus}`}
                      >
                        View details <DirectionArrow />
                      </Link>}
                    </div>}
                  </div>
                </article>
                )
              })}
            </div>
          )}
          </div>
        </div>
      </section>

      {compare.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between rounded-2xl border border-seed-line bg-white px-5 py-4 text-black shadow-2xl">
          <span className="text-xs font-medium">{compare.length} properties selected</span>
          <button className="rounded-lg bg-black px-4 py-2 text-xs font-medium text-white">
            Compare now
          </button>
        </div>
      )}
    </PageShell>
  )
}
