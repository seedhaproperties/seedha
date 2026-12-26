'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { recordPropertyView, toggleBookmark, usePropertySession } from '@/lib/property-session'
import { api } from '@/lib/api'
import Image from '@/components/common/PropertyImage'
import OwnerChat from '@/components/properties/OwnerChat'
import PropertyComparison from '@/components/properties/PropertyComparison'
import { PageShell } from '@/components/layout/SiteShell'

const gallery = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=88',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85',
  'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85',
]
const property = {
  id: 'sunridge-residences', title: 'Sunridge Residences', location: 'Kokapet, Hyderabad',
  price: '₹1.42 Cr', image: gallery[0], href: '/property/sunridge-residences',
}
const specs = { beds: 3, baths: 2, floor: 5, builtUpArea: '1,865 sq.ft', facing: 'East', parking: 'Covered parking', rate: '₹7,614 / sq.ft' }
const propertyOverview = { type: 'Apartment', furnishing: 'Semi Furnished', condition: 'Ready to Move', builtYear: '2020', floors: '12', balconies: '2' }
const owner = { name: 'Rajesh Kumar', initials: 'RK', role: 'Owner', designation: 'Identity verified owner', response: 'Usually responds within 20 minutes. Member since 2023.', phone: '+91 98534 24560' }

type DetailRow = readonly [label: string, value?: string]
const propertyDetails: DetailRow[] = [
  ['Type', propertyOverview.type], ['Furnishing', propertyOverview.furnishing],
  ['Parking', 'Available'], ['Current Property Condition', propertyOverview.condition],
  ['Facing', specs.facing], ['Built Year', propertyOverview.builtYear],
  ['Total Floors', propertyOverview.floors], ['Balconies', propertyOverview.balconies],
]
const ownerDeclaration: DetailRow[] = [
  ['Owner name', owner.name], ['Posted as', owner.role], ['Ownership', 'Purchased · 2024'],
  ['Loan on property', 'No loan'], ['Property tax paid', 'Yes'], ['Pending dues', 'Yes'], ['Court case', 'None'],
]
const listingGroups: { title: string; rows: DetailRow[] }[] = [
  { title: 'Property information', rows: [
    ['Property type', propertyOverview.type], ['Property area', `${specs.builtUpArea} (listed built-up area)`],
    ['Carpet area'], ['Built-up area', specs.builtUpArea], ['Super built-up area'],
    ['Property age'], ['Floor number', String(specs.floor)], ['Total floors', propertyOverview.floors], ['Property facing', specs.facing], ['Property condition', propertyOverview.condition],
  ] },
  { title: 'Additional property specifications', rows: [
    ['Bedrooms', String(specs.beds)], ['Bathrooms', String(specs.baths)], ['Balconies', propertyOverview.balconies],
    ['Furnishing', propertyOverview.furnishing], ['Parking availability', specs.parking], ['Kitchen'], ['Flooring'],
    ['Water supply'], ['Electricity availability', 'Power backup listed; supply details not provided'],
    ['Other specifications', 'Gated community with landscaped views'],
  ] },
  { title: 'Property pricing information', rows: [
    ['Expected price', property.price], ['Price per square foot', specs.rate], ['Booking amount'],
    ['Maintenance charges'], ['Additional charges'], ['Negotiability'],
  ] },
]

const iconPaths = {
  lift: 'M4 3h16v18H4zM12 7v10m-3-7 3-3 3 3m-6 4 3 3 3-3',
  shield: 'M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10zM9 12l2 2 4-4',
  parking: 'M4 3h16v18H4zM9 17V7h4a3 3 0 0 1 0 6H9',
  power: 'M13 2 4 14h7l-1 8 10-12h-7l1-8z',
  play: 'M3 21h18M5 21l4-17h6l4 17M8 9h8m-6 0v7m4-7v7m-5 0h6',
  club: 'M3 10l9-6 9 6M5 9v11h14V9M10 20v-6h4v6',
  camera: 'M3 7h12v10H3zM15 10l6-3v10l-6-3',
  pool: 'M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0M8 13V6a2 2 0 0 1 4 0v1m3 6V6a2 2 0 0 1 4 0v1M8 9h7',
  gym: 'M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12',
  pet: 'M6 11h.01M10 7h.01m4 0h.01m4 4h.01M12 12c-2 0-5 4-5 6 0 3 4 1 5 1s5 2 5-1c0-2-3-6-5-6z',
  school: 'm2 10 10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5m4-2v6',
  hospital: 'M4 4h16v16H4zM12 8v8m-4-4h8',
  shopping: 'M4 8h16l1 12H3zM8 9V6a4 4 0 0 1 8 0v3',
  road: 'M8 3 4 21m12-18 4 18M12 4v3m0 4v2m0 4v3',
  metro: 'M5 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v13H5zM5 11h14M8 17l-3 5m11-5 3 5M9 14h.01m6 0h.01',
  phone: 'M8 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a13 13 0 0 1-6-6l2-2-2-5z',
  copy: 'M8 8h12v13H8zM16 8V3H3v13h5',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
}
type IconName = keyof typeof iconPaths
const amenities: { name: string; icon: IconName; unconfirmed?: boolean }[] = [
  { name: 'Lift\u00a0\u00a0\u00a0', icon: 'lift' }, { name: '24×7 security', icon: 'shield' },
  { name: specs.parking, icon: 'parking' }, { name: 'Power backup', icon: 'power' },
  { name: 'Visitor parking\u00a0\u00a0\u00a0', icon: 'parking' }, { name: 'Children’s play area', icon: 'play' },
  { name: 'Clubhouse', icon: 'club' }, { name: 'CCTV\u00a0\u00a0\u00a0', icon: 'camera' },
  { name: 'Swimming pool', icon: 'pool' }, { name: 'Gymnasium', icon: 'gym' }, { name: 'Pet friendly', icon: 'pet' },
]
const nearbyPlaces: { name: string; icon: IconName; distance: string }[] = [
  { name: 'Schools', icon: 'school', distance: '0.5 km' },
  { name: 'Hospitals', icon: 'hospital', distance: '0.5 km' },
  { name: 'Shopping & commercial areas', icon: 'shopping', distance: '0.5 km' },
  { name: 'Outer Ring Road', icon: 'road', distance: '2.5 km' },
  { name: 'Metro', icon: 'metro', distance: '1.5 km' },
]
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'

function DetailIcon({ name }: { name: IconName }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-[18px] shrink-0">
      <path d={iconPaths[name]} />
    </svg>
  )
}

function DetailRows({ rows }: { rows: readonly DetailRow[] }) {
  return (
    <dl className="divide-y divide-seed-line border-t border-seed-line">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 text-sm [overflow-wrap:anywhere] sm:gap-6">
          <dt className="text-seed-muted">{label}</dt>
          <dd className="font-medium">{value ?? 'Not provided'}</dd>
        </div>
      ))}
    </dl>
  )
}

function ListingDisclosure({ title, rows }: { title: string; rows: readonly DetailRow[] }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="rounded-seed-card border border-seed-line bg-white">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((value) => !value)} className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-seed-card px-4 py-3 text-left text-base font-medium hover:bg-seed-paper sm:px-5 ${focusRing}`}>
          {title}
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`size-5 shrink-0 ${open ? 'rotate-180' : ''}`}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </h3>
      <div id={panelId} hidden={!open} className="px-4 pb-2 sm:px-5">
        <DetailRows rows={rows} />
      </div>
    </div>
  )
}

function OwnerProfile() {
  const phoneText = useRef<HTMLSpanElement>(null)
  const [copyStatus, setCopyStatus] = useState('')

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(owner.phone)
      setCopyStatus('Phone number copied.')
    } catch {
      const selection = window.getSelection()
      if (selection && phoneText.current) {
        const range = document.createRange()
        range.selectNodeContents(phoneText.current)
        selection.removeAllRanges()
        selection.addRange(range)
        setCopyStatus('Automatic copy unavailable. Use your device’s copy command to copy the selected number.')
      } else {
        setCopyStatus('Automatic copy unavailable. Select and copy the number manually.')
      }
    }
  }

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-seed-line bg-seed-paper p-4 sm:p-5">
        <h3 className="text-base font-medium">Owner profile</h3>
        <div className="mt-3 flex items-center gap-4">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-seed-paper">
            <Image src="/images/sunridge-owner.png" alt="" fill sizes="64px" className="object-cover" />
          </span>
          <div className="min-w-0">
            <p className="text-lg font-medium">{owner.name}</p>
            <p className="mt-0.5 text-sm text-seed-muted">{owner.role}</p>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-seed-muted">{owner.response}</p>
      </section>
      <section className="rounded-xl border border-seed-line bg-white p-4 sm:p-5">
        <h3 className="text-base font-medium">Contact information</h3>
        <div className="mt-3 flex items-center gap-3 border-t border-seed-line pt-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-seed-paper"><DetailIcon name="phone" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-seed-muted">Phone</p>
            <span ref={phoneText} className="mt-0.5 block select-text text-sm font-medium tabular-nums sm:text-base">{owner.phone}</span>
          </div>
          <button type="button" aria-label="Copy phone number" onClick={copyPhone} className={`grid size-11 shrink-0 place-items-center rounded-xl border border-seed-line hover:bg-seed-paper ${focusRing}`}>
            <DetailIcon name="copy" />
          </button>
        </div>
        <div className="mt-3 flex items-center gap-3 border-t border-seed-line pt-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-seed-paper"><DetailIcon name="mail" /></span>
          <div className="min-w-0">
            <p className="text-sm text-seed-muted">Email</p>
            <p className="mt-0.5 text-sm font-medium sm:text-base">Not provided</p>
          </div>
        </div>
        <p role="status" className={copyStatus ? 'mt-3 text-sm text-seed-muted' : 'sr-only'}>{copyStatus}</p>
      </section>
    </div>
  )
}

function OwnerDetails() {
  const [expanded, setExpanded] = useState(false)

  return (
    <section id="owner-details" tabIndex={-1} className="mt-5 scroll-mt-24 rounded-[28px] bg-[#eaedf4] p-5 text-slate-900 sm:p-7">
      <h2 className="text-xl font-medium sm:text-2xl">Owner Details</h2>
      <div className="mt-5 flex flex-wrap items-center gap-4 sm:gap-5">
        <span className="relative size-16 shrink-0 overflow-hidden rounded-full bg-white sm:size-20">
          <Image src="/images/sunridge-owner.png" alt="" fill sizes="(min-width: 640px) 80px, 64px" className="object-cover" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-medium sm:text-2xl">{owner.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span aria-hidden="true" className="tracking-wider text-amber-700">★★★★★</span>
            <span className="text-sm text-slate-600 sm:text-base">Verified owner</span>
          </div>
        </div>
        <button type="button" aria-expanded={expanded} aria-controls="owner-profile-details" onClick={() => setExpanded((open) => !open)} className={`min-h-12 w-full rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 sm:w-auto sm:text-base ${focusRing}`}>
          {expanded ? 'Hide details' : 'View details'}
        </button>
      </div>
      <div id="owner-profile-details" hidden={!expanded} className="mt-4">
        {expanded && <OwnerProfile />}
      </div>
    </section>
  )
}

export default function PropertyDetail() {
  const [liveProperty, setLiveProperty] = useState<any | null>(null)
  useEffect(() => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    const id = params?.get('id')
    if (id) {
      api.properties.getById(id).then(setLiveProperty).catch(() => {})
    } else {
      api.properties
        .getAll({ limit: 1 })
        .then((res) => {
          const rows = Array.isArray(res?.properties) ? res.properties : Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
          if (rows[0]) setLiveProperty(rows[0])
        })
        .catch(() => {})
    }
  }, [])
  const { saved: bookmarks } = usePropertySession()
  const saved = bookmarks.some(({ id }) => id === property.id)
  const [modal, setModal] = useState<'visit' | null>(null)
  const chatPanel = useRef<HTMLDialogElement>(null)
  const [submitted, setSubmitted] = useState(false)
  useEffect(() => recordPropertyView(property), [])

  return (
    <PageShell>
      <main>
        <div className="mx-auto max-w-[1480px] px-5 py-6 lg:px-8">
          <p className="text-xs text-seed-muted">Home / Buy / Kokapet / Sunridge Residences</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-[1.7fr_1fr]">
            <div className="relative min-h-[340px] overflow-hidden rounded-2xl lg:min-h-[510px]">
              <Image
                src={gallery[0]}
                alt="Sunridge Residences exterior"
                fill
                priority
                sizes="70vw"
                className="object-cover"
              />
              <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-2 text-[10px] font-medium text-black">
                ✓ Owner & property verified
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              {gallery.slice(1).map((image, index) => (
                <div key={image} className="relative min-h-40 overflow-hidden rounded-2xl">
                  <Image
                    src={image}
                    alt={`Sunridge Residences interior ${index + 1}`}
                    fill
                    sizes="35vw"
                    className="object-cover"
                  />
                  {index === 1 && (
                    <button className="absolute bottom-4 right-4 rounded-lg bg-black px-4 py-2 text-[10px] font-medium text-white">
                      View all 18 photos
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
            <div>
              <div className="flex flex-col justify-between gap-cta border-b border-seed-line pb-7 md:flex-row lg:gap-cta-desktop">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-seed-line bg-white px-3 py-1.5 text-[9px] font-medium uppercase tracking-wider text-black">
                      For sale
                    </span>
                    <span className="text-[10px] font-medium text-seed-muted">
                      Posted 2 days ago
                    </span>
                  </div>
                  <h1 className="mt-4 text-page-title font-medium tracking-[-.04em] text-black lg:text-page-title-desktop">
                    Sunridge Residences
                  </h1>
                  <p className="mt-intro text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">
                    Kokapet, Hyderabad · Near Outer Ring Road
                  </p>
                </div>
                <div className="shrink-0 md:text-right">
                  <p className="text-3xl font-medium text-black">{property.price}</p>
                  <p className="mt-1 text-xs text-seed-muted">{specs.rate}</p>
                  <div className="mt-4 flex flex-wrap gap-2 md:justify-end">
                    <button
                      onClick={() => toggleBookmark(property)}
                      aria-pressed={saved}
                      aria-label="Save Sunridge Residences"
                      className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638] ${
                        saved ? 'border-black bg-black text-white' : 'border-seed-line bg-white'
                      }`}
                    >
                      {saved ? '♥ Saved' : '♡ Save'}
                    </button>
                    <button className="rounded-lg border border-seed-line bg-white px-3 py-2 text-xs font-medium">
                      Share
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-b border-seed-line py-7 sm:grid-cols-4">
                {[
                  [`${specs.beds} Beds`, 'Bedrooms'],
                  [`${specs.baths} Baths`, 'Bathrooms'],
                  [specs.builtUpArea, 'Built-up area'],
                  [`${specs.floor}th Floor`, `of ${propertyOverview.floors} floors`],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-xl border border-seed-line bg-white p-4">
                    <strong className="block text-sm">{value}</strong>
                    <span className="mt-1 block text-sm text-seed-muted">{label}</span>
                  </div>
                ))}
              </div>

              <section className="border-b border-seed-line py-6 lg:py-10">
                <h2 className="text-xl font-medium">Property Details</h2>
                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 rounded-seed-card bg-white p-4 sm:gap-x-8 sm:gap-y-7 sm:p-6">
                  {propertyDetails.map(([label, value]) => (
                    <div key={label} className="min-w-0 [overflow-wrap:anywhere]">
                      <dt className="text-sm leading-snug text-seed-muted sm:text-lg">{label}</dt>
                      <dd className="mt-1 text-base font-medium leading-snug text-slate-900 sm:text-xl">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="border-b border-seed-line py-6 lg:py-10">
                <h2 className="text-xl font-medium">About this property</h2>
                <p className="mt-intro max-w-3xl text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">
                  A thoughtfully designed 3 BHK in a low-density gated community with generous
                  natural light, wide balconies and calm landscaped views. The home is owner-listed,
                  document-verified and available for immediate possession.
                </p>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-seed-muted">
                  The east-facing home has {specs.builtUpArea} of built-up space and covered parking. The community is near the Outer Ring Road in Kokapet, with schools and healthcare in the surrounding area.
                </p>
                <details className="mt-3">
                  <summary className={`inline-flex min-h-11 cursor-pointer items-center rounded-md text-sm font-medium underline underline-offset-4 ${focusRing}`}>Read full description</summary>
                  <p className="mt-2 text-sm leading-6 text-seed-muted">
                    Shared facilities listed for the community include a swimming pool, clubhouse, gym and children’s play area. The listing also notes 24×7 security and power backup.
                  </p>
                </details>
              </section>

              <section className="border-b border-seed-line py-6 lg:py-10">
                <h2 className="text-xl font-medium">Complete listing details</h2>
                <div className="mt-5 grid gap-3">
                  {listingGroups.map(({ title, rows }) => (
                    <ListingDisclosure key={title} title={title} rows={rows} />
                  ))}
                </div>
              </section>

              <section className="border-b border-seed-line py-6 lg:py-10">
                <h2 className="text-xl font-medium">Amenities</h2>
                <ul className="mt-5 flex flex-wrap gap-2.5">
                  {amenities.map(({ name, icon, unconfirmed }) => (
                    <li key={name} className="inline-flex max-w-full items-center gap-2 rounded-full border border-seed-line bg-white px-3 py-2.5 text-sm font-medium">
                      <DetailIcon name={icon} />
                      <span>{name}{unconfirmed && <span className="font-normal text-seed-muted"> · Not confirmed</span>}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="border-b border-seed-line py-6 lg:py-10">
                <div className="rounded-[28px] border border-[#d8e8fc] bg-[#fbfcff] p-5 text-slate-900 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <h2 className="text-xl font-medium sm:text-2xl">Owner Declaration</h2>
                    <span className="rounded-full bg-white px-4 py-1.5 text-sm font-medium">Declared by owner</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">Information provided by the person who posted this property.</p>
                  <dl className="mt-4 divide-y divide-white">
                    {ownerDeclaration.map(([label, value]) => (
                      <div key={label} className="grid grid-cols-2 gap-3 py-3.5 text-sm [overflow-wrap:anywhere] sm:gap-6 sm:py-4 sm:text-lg">
                        <dt className="text-slate-600">{label}</dt>
                        <dd className="text-right font-medium">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <OwnerDetails />
              </section>

              <section className="border-b border-seed-line py-6 lg:py-10">
                <h2 className="text-xl font-medium">Nearby Places</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {nearbyPlaces.map(({ name, icon, distance }) => (
                    <li key={name} className="flex min-w-0 items-start gap-3 rounded-xl border border-seed-line bg-white p-4">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-seed-paper"><DetailIcon name={icon} /></span>
                      <div className="min-w-0 text-sm">
                        <p className="font-medium">{name}</p>
                        <p className="mt-1 text-seed-muted">Distance - {distance}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="py-6 lg:py-10">
                <h2 className="text-xl font-medium">Location & neighbourhood</h2>
                <div className="mt-5 grid min-h-64 place-items-center rounded-2xl border border-seed-line bg-white text-center">
                  <div>
                    <span className="text-3xl">⌖</span>
                    <p className="mt-2 text-sm font-medium">Kokapet, Hyderabad</p>
                    <p className="mt-1 text-sm text-seed-muted">Neighbourhood overview</p>
                  </div>
                </div>
              </section>
            </div>

            <aside className="h-fit rounded-seed-card border border-seed-line bg-white p-6 shadow-seed-card lg:sticky lg:top-24">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-seed-line bg-seed-paper text-sm font-medium text-black">
                  {owner.initials}
                </div>
                <div>
                  <p className="text-lg font-medium tracking-[-.03em]">{owner.name}</p>
                  <p className="mt-1 text-sm text-seed-muted">
                    ✓ {owner.designation}
                  </p>
                </div>
              </div>
              <p className="mt-5 rounded-xl border border-seed-line bg-seed-paper p-3 text-sm leading-6 text-seed-muted">
                {owner.response}
              </p>
              <button
                onClick={() => setModal('visit')}
                className="mt-cta w-full rounded-xl bg-black py-3.5 text-sm font-medium text-white lg:mt-cta-desktop"
              >
                Book a free visit
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-controls="owner-chat"
                onClick={() => chatPanel.current?.showModal()}
                className={`mt-2 min-h-11 w-full rounded-xl border border-seed-line py-3.5 text-sm font-medium text-black ${focusRing}`}
              >
                Chat with owner
              </button>
              <div className="mt-5 border-t border-seed-line pt-5">
                <PropertyComparison />
              </div>
            </aside>
          </div>
        </div>
      </main>

      <OwnerChat panel={chatPanel} name={owner.name} phone={owner.phone} />

      {modal && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-black">
                  Schedule a visit
                </p>
                <h2 className="mt-1 text-xl font-medium">
                  When would you like to visit?
                </h2>
              </div>
              <button
                onClick={() => {
                  setModal(null)
                  setSubmitted(false)
                }}
                className="text-xl"
              >
                ×
              </button>
            </div>
            {submitted ? (
              <div className="py-12 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-seed-line bg-seed-paper text-2xl text-black">
                  ✓
                </span>
                <h3 className="mt-4 text-lg font-medium">Visit requests unavailable</h3>
                <p className="mt-2 text-sm text-seed-muted">The owner hasn’t been contacted.</p>
              </div>
            ) : (
              <div className="mt-6">
                <div className="grid grid-cols-3 gap-2">
                  {['Today', 'Tomorrow', 'Sat, 18'].map((day) => (
                    <button
                      key={day}
                      className="rounded-xl border border-seed-line px-3 py-3 text-xs font-medium focus:border-black focus:bg-seed-paper"
                    >
                      {day}
                    </button>
                  ))}
                </div>
                <select className="mt-3 h-12 w-full rounded-xl border border-seed-line px-3 text-sm outline-none">
                  <option>10:00 AM – 11:00 AM</option>
                  <option>12:00 PM – 1:00 PM</option>
                  <option>4:00 PM – 5:00 PM</option>
                </select>
                <input
                  placeholder="Your mobile number"
                  className="mt-3 h-12 w-full rounded-xl border border-seed-line px-3 text-sm outline-none"
                />
                <button
                  onClick={() => setSubmitted(true)}
                  className="mt-4 w-full rounded-xl bg-black py-3.5 text-sm font-medium text-white"
                >
                  Request visit
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </PageShell>
  )
}
