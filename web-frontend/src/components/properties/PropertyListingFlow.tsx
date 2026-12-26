import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { FlowCompletion, completionPrimary, completionSecondary } from '@/components/common/FlowCompletion'

type Field = {
  id: string
  label: string
  kind?: 'text' | 'textarea' | 'number' | 'date' | 'tel' | 'email'
  options?: readonly string[]
  wide?: boolean
  min?: number | string
  max?: number
  step?: string
  pattern?: string
  hint?: string
  showWhen?: { field: string; value: string }
}
type Group = { title: string; fields: Field[] }
type Photo = { id: string; file: File }
const yesNo = ['Yes', 'No']
const declarations = ['Yes', 'No', 'Not sure']
const separateMaintenance = 'Charged separately'
const rentalCharges: Field[] = [
  { id: 'deposit', label: 'Expected deposit (₹)', kind: 'number', hint: 'Enter 0 if no deposit is required.' },
  { id: 'monthlyMaintenance', label: 'Monthly maintenance', options: ['Included in rent', separateMaintenance, 'No maintenance charge'] },
  { id: 'maintenanceCost', label: 'Maintenance cost (₹ per month)', kind: 'number', min: 1,
    showWhen: { field: 'monthlyMaintenance', value: separateMaintenance } },
]
const amenityGroups = [
  { title: 'Building essentials', options: ['Lift', 'Power backup', '24-hour water supply', 'Security', 'CCTV', 'Visitor parking'] },
  { title: 'Shared facilities', options: ['Gym', 'Swimming pool', 'Clubhouse', 'Children’s play area', 'Garden', 'EV charging'] },
]
const listingLabels = {
  sell: { title: 'Sell Property', eyebrow: 'Post to sell', preview: 'Sale listing' },
  rent: { title: 'Rent Property', eyebrow: 'Post to rent', preview: 'Rental listing' },
  commercial: { title: 'Commercial Property', eyebrow: 'Post a commercial property', preview: 'Commercial listing' },
  share: { title: 'Share a Flat', eyebrow: 'Find a flatmate', preview: 'Flatshare listing' },
}
type ListingMode = keyof typeof listingLabels
const commercialChoices = [
  { value: 'Sale', label: 'Sell commercial property', description: 'Set an asking price for the property.', icon: 'M3 21h18M5 21V8h5V3h9v18M8 12h.01M14 7h2m-2 4h2m-2 4h2' },
  { value: 'Rent', label: 'Rent commercial property', description: 'Set a monthly rent and availability date.', icon: 'M14 10a4 4 0 1 1 4 4h-3l-2 2h-3v3H7v2H3v-4l7-7h4Zm5-2h.01' },
] as const
const commercialSubtypes: Record<string, readonly string[]> = {
  Office: ['Standalone office', 'Office in a business park', 'Coworking space', 'Other'],
  'Shop / showroom': ['Street-facing shop', 'Mall unit', 'Showroom', 'Other'],
  'Warehouse / godown': ['Standalone warehouse', 'Distribution centre', 'Cold storage', 'Other'],
  'Industrial space': ['Factory', 'Workshop', 'Industrial shed', 'Other'],
  'Commercial plot': ['Vacant plot', 'Plot with structure', 'Other'],
  Other: ['Mixed-use space', 'Other'],
}

function priceFieldId(mode: ListingMode, monthly: boolean) {
  return mode === 'commercial' ? monthly ? 'leasePrice' : 'salePrice' : 'price'
}

function listingSteps(mode: ListingMode, lease = false): { title: string; copy: string; groups: Group[] }[] {
  const commercial = mode === 'commercial'
  const share = mode === 'share'
  const monthly = lease || mode === 'rent' || share
  const propertyTypes = commercial ? Object.keys(commercialSubtypes) :
    share ? ['Apartment / flat', 'Independent house', 'Villa', 'Builder floor', 'Other'] :
      ['Apartment / flat', 'Independent house', 'Villa', 'Builder floor', 'Residential plot', 'Other']
  return [
  ...(commercial ? [{ title: 'Sell or rent', copy: 'Choose how you want to list your commercial property.', groups: [] }] : []),
  { title: mode === 'sell' ? 'Basics' : 'Basic', copy: share ? 'Describe the room and the home a flatmate would share.' : `Describe the property and the space a ${monthly ? 'tenant' : 'buyer'} will get.`, groups: [
    { title: 'Property overview', fields: [
      { id: 'type', label: commercial ? 'Commercial property type' : 'Property type', options: propertyTypes },
      ...(commercial ? [{ id: 'subtype', label: 'Property subtype', options: [] }] : []),
      { id: 'title', label: 'Property title', hint: commercial ? 'Include the business space type and locality.' : share ? 'Include the room type, flat size, and locality.' : 'Include the layout and locality.' },
      { id: 'description', label: 'Property description', kind: 'textarea', wide: true },
    ] },
    { title: commercial ? 'Space & features' : 'Rooms & features', fields: [
      ...(!commercial ? [{ id: 'bhk', label: 'BHK', options: ['Studio', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5+ BHK', 'Not applicable'] }] : []),
      ...(share ? [
        { id: 'room', label: 'Room type', options: ['Private room', 'Shared room'] },
        { id: 'spots', label: 'Available spots', kind: 'number' as const, min: 1 },
        { id: 'bathroomType', label: 'Bathroom access', options: ['Private / attached', 'Shared'] },
      ] : []),
      { id: 'bathrooms', label: commercial ? 'Washrooms' : 'Bathrooms', kind: 'number' },
      ...(commercial ? [{ id: 'pantry', label: 'Pantry / cafeteria', options: ['Neither', 'Pantry only', 'Cafeteria only', 'Both'] }] : []),
      ...(!commercial ? [{ id: 'balconies', label: 'Balconies', kind: 'number' as const }] : []),
      { id: 'furnishing', label: 'Furnishing status', options: commercial ? ['Unfurnished / bare shell', 'Semi-furnished / warm shell', 'Fully furnished / fitted', 'Not applicable'] : ['Unfurnished', 'Semi-furnished', 'Fully furnished', 'Not applicable'] },
      { id: 'parking', label: 'Parking availability', options: ['No parking', 'Covered', 'Open', 'Covered and open'] },
      { id: 'age', label: 'Property age', options: ['Under construction', 'New construction', 'Less than 5 years', '5–10 years', '11–20 years', 'More than 20 years', 'Not applicable'] },
      { id: 'floor', label: 'Floor number', kind: 'number', hint: 'Use 0 for ground floor.' },
      { id: 'floors', label: 'Total floors', kind: 'number' },
      { id: 'facing', label: 'Facing direction', options: ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'] },
      { id: 'condition', label: 'Current property condition', options: ['New', 'Well maintained', 'Needs renovation', 'Under construction', 'Not applicable'] },
      { id: 'builtUp', label: 'Super built-up area (sq. ft.)', kind: 'number', step: '0.01' },
      { id: 'carpet', label: 'Carpet area (sq. ft.)', kind: 'number', step: '0.01' },
    ] },
  ] },
  { title: 'Location', copy: 'Add the property address, map position and visiting window.', groups: [
    { title: 'Address', fields: [
      { id: 'city', label: 'City' },
      { id: 'locality', label: 'Locality' },
      { id: 'state', label: 'State' },
      { id: 'pin', label: 'PIN code', pattern: '[1-9][0-9]{5}', hint: 'Enter a 6-digit Indian PIN code.' },
      { id: 'street', label: 'Street / area' },
      { id: 'landmark', label: 'Landmark (optional)' },
    ] },
    ...(mode === 'sell' ? [] : [{ title: 'Google Maps location', fields: [
      { id: 'latitude', label: 'Latitude', kind: 'number', min: -90, max: 90, step: 'any' },
      { id: 'longitude', label: 'Longitude', kind: 'number', min: -180, max: 180, step: 'any' },
    ] }] as Group[]),
    { title: 'Property position', fields: [
      { id: 'position', label: 'Position', options: ['Main road property', 'Corner property', 'Main road & corner property', 'Neither'] },
    ] },
    { title: 'Visit availability', fields: [
      { id: 'visitDays', label: 'Available days', options: ['Every day', 'Weekends', 'Any day (by appointment)'] },
      { id: 'visitFrom', label: 'Visits available from', kind: 'date' },
      { id: 'visitUntil', label: 'Visits available until', kind: 'date' },
    ] },
  ] },
  { title: 'Pricing', copy: lease ? 'Set the expected monthly rent and availability date.' : monthly ? 'Set the monthly amount, any deposit, and the availability date.' : 'Set your asking price and let buyers know when the property is available.', groups: [
    { title: 'Price & availability', fields: [
      { id: priceFieldId(mode, monthly), label: share ? 'Expected monthly rent per person (₹)' : monthly ? 'Expected monthly rent (₹)' : 'Expected price (₹)', kind: 'number', min: 1 },
      ...(monthly && !commercial ? rentalCharges : []),
      ...(!lease ? [{ id: commercial ? 'saleNegotiable' : 'negotiable', label: monthly ? 'Rent is negotiable' : 'Price is negotiable', options: yesNo }] : []),
      { id: commercial ? lease ? 'leaseAvailableFrom' : 'saleAvailableFrom' : 'availableFrom', label: share ? 'Room available from' : 'Property available from', kind: 'date' },
    ] },
  ] },
  { title: 'Amenities', copy: 'Select all the amenities available with this listing.', groups: [] },
  { title: 'Photos', copy: 'If you add photos, the first one will be your cover. You can continue without photos.', groups: [] },
  ...(commercial || !monthly ? [] : [{ title: share ? 'Flatmate preferences' : 'Tenant preferences', copy: 'Add any preferences and house rules that apply. These fields are optional.', groups: [
    { title: share ? 'Flatmate preferences' : 'Tenant preferences', fields: [
      { id: 'preferredTenant', label: share ? 'Preferred flatmate' : 'Preferred tenant', options: share ? ['No preference', 'Working professionals', 'Students'] : ['No preference', 'Families', 'Working professionals', 'Students', 'Company lease'] },
      { id: 'gender', label: 'Gender preference (if applicable)', options: ['No preference', 'Women', 'Men', 'Not applicable'] },
    ] },
    { title: 'House rules', fields: [
      { id: 'pets', label: 'Pets allowed', options: yesNo },
      { id: 'smoking', label: 'Smoking allowed', options: yesNo },
      { id: 'food', label: 'Food preference', options: ['No preference', 'Vegetarian only', 'Non-vegetarian cooking allowed'] },
    ] },
  ] }]),
  { title: share ? 'Contact' : 'Owner', copy: share ? 'Add your contact details and tell flatmates who is posting.' : 'Add the owner’s contact details and declare the property’s ownership status.', groups: [
    { title: share ? 'Listing contact' : 'Owner contact', fields: [
      { id: 'owner', label: share ? 'Contact name' : 'Owner name' },
      { id: 'mobile', label: share ? 'Mobile number' : 'Owner mobile number', kind: 'tel', pattern: '(?:\\+91[ ]?)?[6-9][0-9]{9}', hint: 'Enter a 10-digit Indian mobile number, with or without +91.' },
      { id: 'email', label: share ? 'Email (optional)' : 'Owner email (optional)', kind: 'email' },
    ] },
    ...(share ? [{ title: 'Posting role', fields: [
      { id: 'role', label: 'Posting as', options: ['Current tenant / flatmate', 'Owner', 'Authorised representative'] },
    ] }] : [{ title: 'Ownership declaration', fields: [
      { id: 'role', label: 'Posting as', options: ['Owner', 'Co-owner', 'Authorised representative', 'Broker / agent', 'Builder / developer'] },
      { id: commercial ? monthly ? 'leaseBrokerage' : 'saleBrokerage' : 'brokerage', label: 'Brokerage charges', options: ['No brokerage', 'Fixed fee', monthly ? 'Percentage of monthly rent' : 'Percentage of sale price', 'To be discussed'] },
      { id: 'acquired', label: 'How was the property acquired?', options: ['Purchased', 'Inherited', 'Gifted', 'Self-built', 'Allotted', 'Other'] },
      { id: 'loan', label: 'Loan on property?', options: declarations },
      { id: 'tax', label: 'Property tax paid?', options: declarations },
      ...(lease ? [{ id: 'regularDues', label: 'Are regular property dues up to date?', options: declarations }] : []),
      { id: 'dues', label: 'Any pending property dues?', options: declarations },
      { id: 'court', label: 'Any court case on the property?', options: declarations },
    ] }]),
  ] },
  { title: 'Preview', copy: 'Review the listing before you finish. You can edit any section.', groups: [] },
  ]
}
const stepsByMode = {
  sell: listingSteps('sell'),
  rent: listingSteps('rent'),
  commercial: listingSteps('commercial'),
  commercialLease: listingSteps('commercial', true),
  share: listingSteps('share'),
}

const inputClass = 'min-h-12 w-full rounded-xl border border-seed-line bg-white px-3 py-2 text-sm text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
const buttonClass = 'inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
const secondary = `${buttonClass} border border-seed-line bg-white hover:border-black`
const primary = `${buttonClass} bg-black py-3 text-white hover:bg-neutral-800`
const priceFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

function readGoogleMapPin(link: string) {
  try {
    const url = new URL(link.trim())
    if (url.protocol !== 'https:' || !['www.google.com', 'google.com', 'maps.google.com', 'www.google.co.in', 'google.co.in', 'maps.google.co.in'].includes(url.hostname)) return null
    if (!url.pathname.startsWith('/maps') && !url.hostname.startsWith('maps.')) return null
    const path = decodeURIComponent(url.pathname)
    const place = path.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
    const query = url.searchParams.get('query') ?? url.searchParams.get('q') ?? (path.split('/place/')[1] ?? '').split('/')[0]
    const pair = place ?? query.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (!pair) return null
    const latitude = Number(pair[1])
    const longitude = Number(pair[2])
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
    return { latitude: latitude.toFixed(6), longitude: longitude.toFixed(6) }
  } catch {
    return null
  }
}

function MapPinIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
}

function ListingField({ field, value, onChange }: { field: Field; value: string; onChange: (value: string) => void }) {
  const hintId = useId()
  const props = { className: inputClass, value, 'aria-describedby': field.hint ? hintId : undefined }
  return (
    <label className={`grid min-w-0 content-start gap-2 text-sm font-medium ${field.wide ? 'sm:col-span-2' : ''}`}>
      <span>{field.label}</span>
      {field.options ? (
        <select {...props} disabled={field.options.length === 0} onChange={(event) => onChange(event.target.value)}>
          <option value="">{field.options.length ? 'Select an option' : 'Select a property type first'}</option>
          {field.options.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : field.kind === 'textarea' ? (
        <textarea {...props} rows={4} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...props} type={field.kind ?? 'text'} min={field.min ?? (field.kind === 'number' ? 0 : undefined)} max={field.max}
          step={field.step} pattern={field.pattern} inputMode={field.id === 'pin' ? 'numeric' : undefined}
          onChange={(event) => onChange(event.target.value)} />
      )}
      {field.hint && <span id={hintId} className="font-normal text-seed-muted">{field.hint}</span>}
    </label>
  )
}

function LocalPhoto({ photo, index, remove }: { photo: Photo; index: number; remove?: () => void }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const localUrl = URL.createObjectURL(photo.file)
    setUrl(localUrl)
    return () => URL.revokeObjectURL(localUrl)
  }, [photo.file])
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-seed-line bg-white">
      <div className="relative grid aspect-[4/3] place-items-center bg-seed-paper">
        {url && !failed ? (
          <Image src={url} alt={`Property photo ${index + 1}`} fill unoptimized sizes="(max-width: 640px) 90vw, 320px" className="object-cover" onError={() => setFailed(true)} />
        ) : <span className="px-2 text-center text-sm text-seed-muted">{failed ? 'Photo preview unavailable' : 'Preparing photo preview'}</span>}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-2 p-3 text-sm">
        <span className="min-w-0 break-all">{index === 0 && <strong className="mr-2">Cover</strong>}{photo.file.name}</span>
        {remove && <button type="button" onClick={remove} aria-label={`Remove ${photo.file.name}`} className={`${buttonClass} underline underline-offset-4`}>Remove</button>}
      </figcaption>
    </figure>
  )
}

function ReviewSection({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-seed-line p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        <button type="button" onClick={onEdit} aria-label={`Edit ${title.toLowerCase()}`} className={secondary}>Edit</button>
      </div>
      {children}
    </section>
  )
}

export function PropertyListingFlow({ mode, active, onChangeType }: { mode: ListingMode; active: boolean; onChangeType: () => void }) {
  const [step, setStep] = useState(0)
  const [reached, setReached] = useState(0)
  const [values, setValues] = useState<Record<string, string>>({})
  const [amenities, setAmenities] = useState<string[]>([])
  const [customAmenities, setCustomAmenities] = useState<string[]>([])
  const [amenityDraft, setAmenityDraft] = useState('')
  const [amenityMessage, setAmenityMessage] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [photoMessage, setPhotoMessage] = useState('')
  const [location, setLocation] = useState({ busy: false, message: '' })
  const [pinLink, setPinLink] = useState('')
  const [pinError, setPinError] = useState('')
  const mapInputId = useId()
  const [finished, setFinished] = useState(false)
  const [returnToPreview, setReturnToPreview] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const headingId = useId()
  const photoInput = useRef<HTMLInputElement>(null)
  const photoId = useRef(0)
  const photoHelpId = useId()
  const amenityInput = useRef<HTMLInputElement>(null)
  const amenityStatusId = useId()
  const openNavigation = mode !== 'sell'
  const commercial = mode === 'commercial'
  const lease = commercial && values.intent === 'Rent'
  const monthly = mode === 'rent' || mode === 'share' || lease
  const priceId = priceFieldId(mode, monthly)
  const steps = stepsByMode[lease ? 'commercialLease' : mode]
  const labels = listingLabels[mode]
  const preview = step === steps.length - 1
  const current = steps[step]
  const intentStep = commercial && step === 0
  const formattedPrice = values[priceId] ? `${priceFormat.format(Number(values[priceId]))}${mode === 'share' ? ' / person / month' : monthly ? ' / month' : ''}` : ''
  const availableAmenities = mode === 'commercial' ? [
    amenityGroups[0],
    { title: 'Business facilities', options: ['Service lift', 'Loading bay', 'Fire safety system', 'Central AC', 'Internet ready', 'Reception'] },
  ] : mode === 'share' ? [
    amenityGroups[0],
    { title: 'In the flat', options: ['Wi-Fi', 'Washing machine', 'Kitchen access', 'Refrigerator', 'Air conditioning', 'Study desk'] },
  ] : amenityGroups
  const address = [values.street, values.landmark, values.locality, values.city, [values.state, values.pin].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const coordinates = values.latitude && values.longitude ? `${values.latitude}, ${values.longitude}` : ''
  const mapQuery = coordinates || address
  const mapUrl = mapQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}` : ''
  const setValue = (id: string, value: string) => setValues((previous) => ({
    ...previous,
    ...(commercial && id === 'type' && previous.type !== value ? { subtype: '' } : {}),
    [id]: value,
  }))
  const visibleFields = (fields: Field[]) => fields.filter(({ showWhen }) => !showWhen || values[showWhen.field] === showWhen.value)
  const reviewValue = (id: string) => {
    if (id === priceId) return formattedPrice
    const value = values[id]
    if (value && id === 'deposit') return priceFormat.format(Number(value))
    if (value && id === 'maintenanceCost') return `${priceFormat.format(Number(value))} / month`
    return value
  }

  useEffect(() => {
    if (active) heading.current?.focus()
  }, [active, step, finished])

  function goTo(index: number) {
    setStep(index)
    setReached((previous) => Math.max(previous, index))
    setFinished(false)
  }

  function edit(index: number) {
    setReturnToPreview(true)
    goTo(index)
  }

  function chooseCommercialIntent(intent: (typeof commercialChoices)[number]['value']) {
    setValue('intent', intent)
    goTo(returnToPreview ? steps.length - 1 : 1)
    setReturnToPreview(false)
  }

  function addAmenity() {
    const name = amenityDraft.trim().replace(/\s+/g, ' ')
    const existing = [...availableAmenities.flatMap(({ options }) => options), ...customAmenities]
    if (!name || existing.some((option) => option.toLowerCase() === name.toLowerCase())) {
      setAmenityMessage(name ? 'This amenity is already on the list.' : 'Enter an amenity name to add it.')
    } else {
      setCustomAmenities((previous) => [...previous, name])
      setAmenities((previous) => [...previous, name])
      setAmenityDraft('')
      setAmenityMessage(`Added ${name}.`)
    }
    amenityInput.current?.focus()
  }

  function continueForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preview) {
      setFinished(true)
      return
    }
    goTo(returnToPreview ? steps.length - 1 : step + 1)
    setReturnToPreview(false)
  }

  function locate() {
    const fallback = mode === 'sell' ? 'You can drop a pin in Google Maps instead.' : 'Enter the address or coordinates manually.'
    if (!navigator.geolocation) {
      setLocation({ busy: false, message: `Location is unavailable. ${fallback}` })
      return
    }
    setLocation({ busy: true, message: 'Finding your location…' })
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setValues((previous) => ({ ...previous, latitude: coords.latitude.toFixed(6), longitude: coords.longitude.toFixed(6) }))
      setLocation({ busy: false, message: mode === 'sell' ? 'Map pin set to your current location. Check that it matches the property.' : 'Coordinates added. Confirm they match the property, then enter its address.' })
    }, () => {
      setLocation({ busy: false, message: `Could not get your location. ${fallback}` })
    }, { timeout: 10000 })
  }

  function setMapPin() {
    const point = readGoogleMapPin(pinLink)
    if (!point) {
      setPinError('Paste the full address-bar URL for a dropped pin. If you have a short link, open it in your browser first.')
      return
    }
    setValues((previous) => ({ ...previous, ...point }))
    setPinLink('')
    setPinError('')
    setLocation({ busy: false, message: 'Map pin set. Check the point on the map below.' })
  }

  const mapLink = mapUrl && <a className={`${buttonClass} underline underline-offset-4`} href={mapUrl} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
  const gallery = (editable: boolean) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {photos.map((photo, index) => <LocalPhoto key={photo.id} photo={photo} index={index}
        remove={editable ? () => {
          setPhotos((previous) => previous.filter(({ id }) => id !== photo.id))
          setPhotoMessage('')
          photoInput.current?.focus()
        } : undefined} />)}
    </div>
  )

  if (!active) return null

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
      <nav aria-label={`${labels.title} listing steps`} className="rounded-seed-card border border-seed-line bg-white p-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
        <p className="px-2 pb-2 text-sm font-semibold">{labels.title}</p>
        {openNavigation && <p className="px-2 pb-2 text-sm text-seed-muted">Open any step in any order.</p>}
        <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
          {steps.map(({ title }, index) => (
            <li key={title} aria-current={step === index ? 'step' : undefined}>
              <button type="button" disabled={!openNavigation && index > reached} onClick={() => { setReturnToPreview(false); goTo(index) }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${step === index ? 'bg-black text-white' : 'text-black enabled:hover:bg-seed-paper disabled:text-seed-muted'}`}>
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full border border-current text-xs tabular-nums">{index + 1}</span>
                {title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <section aria-labelledby={headingId} className="min-w-0 rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">{labels.eyebrow} · Step {step + 1} of {steps.length}</p>
          <button type="button" onClick={onChangeType} className={secondary}>Change listing type</button>
        </div>
        {!finished && <>
        <h2 id={headingId} ref={heading} tabIndex={-1} className="mt-3 text-3xl font-medium tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4">
          {intentStep ? 'What do you want to do?' : current.title}
        </h2>
        <p className="mt-intro text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">
          {openNavigation && preview
            ? 'Review what you’ve entered so far. Open any section to add missing details or make changes.'
            : current.copy}
        </p>
        </>}
        {finished ? (
          <FlowCompletion headingId={headingId} headingRef={heading} title="Property review complete" note="Your listing is still a draft. It hasn’t been submitted or published."
            details={[
              ['Listing type', `${labels.title}${commercial && values.intent ? ` · ${values.intent}` : ''}`],
              ['Property', values.title?.trim() || values.type || 'Untitled property'],
              ['Location', address],
              [monthly ? 'Monthly rent' : 'Asking price', formattedPrice],
              ['Photos selected', String(photos.length)],
              ['Status', 'Draft'],
            ]}>
            <button type="button" onClick={() => setFinished(false)} className={completionSecondary}>Back to preview</button>
            <Link href="/services" className={completionPrimary}>Explore services</Link>
          </FlowCompletion>
        ) : intentStep ? (
          <div className="mt-cta grid gap-3 sm:grid-cols-2 lg:mt-cta-desktop">
            {commercialChoices.map(({ value, label, description, icon }) => (
              <button key={value} type="button" onClick={() => chooseCommercialIntent(value)}
                className={`flex min-h-11 flex-col items-start gap-3 rounded-2xl border p-5 text-left hover:border-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${values.intent === value ? 'border-black bg-seed-paper' : 'border-seed-line'}`}>
                <span className="grid size-11 place-items-center rounded-xl bg-black text-white">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6"><path d={icon} /></svg>
                </span>
                <span className="text-lg font-medium">{label}</span>
                <span className="text-sm text-seed-muted">{description}</span>
                {values.intent === value && <span className="text-sm font-medium">Currently selected</span>}
              </button>
            ))}
            <button type="button" className={`${secondary} justify-self-start`} onClick={() => {
              goTo(returnToPreview ? steps.length - 1 : 1)
              setReturnToPreview(false)
            }}>{returnToPreview ? 'Back to preview' : values.intent ? 'Continue' : 'Continue with sale preview'}</button>
          </div>
        ) : (
          <form key={step} noValidate onSubmit={continueForm} className="mt-cta space-y-6 lg:mt-cta-desktop">
            {mode === 'sell' && current.title === 'Location' && (
              <section className="space-y-4 rounded-2xl border border-seed-line bg-seed-paper p-4 sm:p-5" aria-label="Google Maps location">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-seed-line bg-white"><MapPinIcon /></span>
                    <h3 className="text-base font-semibold">Google Maps location</h3>
                  </div>
                  <button type="button" disabled={location.busy} onClick={locate} className={`${primary} disabled:cursor-wait`}>{location.busy ? 'Finding location…' : 'Use current location'}</button>
                </div>
                <p role="status" className="text-sm text-neutral-700">{location.message}</p>
                {coordinates ? (
                  <div className="overflow-hidden rounded-xl border border-seed-line bg-white">
                    <iframe key={coordinates} className="block h-64 w-full border-0" title="Property pin on Google Maps" src={`https://maps.google.com/maps?q=${encodeURIComponent(coordinates)}&z=16&output=embed`} loading="lazy" referrerPolicy="no-referrer" />
                    <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-seed-line px-3">
                      <p className="text-sm font-medium">Property pin set</p>
                      {mapLink}
                      <button type="button" disabled={location.busy} className={`${buttonClass} underline underline-offset-4`} onClick={() => {
                        setValues((previous) => ({ ...previous, latitude: '', longitude: '' }))
                        setLocation({ busy: false, message: 'Map pin removed.' })
                        document.getElementById(mapInputId)?.focus()
                      }}>Remove pin</button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-neutral-700">At the property? Use your device’s location. Otherwise, open Google Maps, drop a pin on the property, and copy the full URL from the address bar.</p>
                )}
                <div>
                  <a className={`${secondary} mb-3`} href={address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : 'https://www.google.com/maps/'} target="_blank" rel="noreferrer">Find a pin in Google Maps ↗</a>
                  <label htmlFor={mapInputId} className="mb-1.5 block text-sm font-medium">Google Maps pin link</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input id={mapInputId} type="url" className={`${inputClass} min-w-0 flex-1 basis-48`} placeholder="Paste the full Google Maps URL" value={pinLink} aria-invalid={Boolean(pinError)} aria-describedby={pinError ? `${mapInputId}-error` : undefined}
                      onChange={(event) => { setPinLink(event.target.value); setPinError('') }} onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); if (!location.busy && pinLink.trim()) setMapPin() }
                      }} />
                    <button type="button" disabled={location.busy || !pinLink.trim()} className={`${secondary} disabled:cursor-not-allowed disabled:text-neutral-600`} onClick={setMapPin}>{coordinates ? 'Update map pin' : 'Set map pin'}</button>
                  </div>
                  {pinError && <p id={`${mapInputId}-error`} role="alert" className="mt-2 text-sm text-red-800">{pinError}</p>}
                </div>
              </section>
            )}
            {current.groups.map(({ title, fields }) => (
              <fieldset key={title} className="min-w-0 space-y-3 border-t border-seed-line pt-3">
                <legend className="pr-3 text-base font-semibold">{title}</legend>
                {title === 'Google Maps location' && (
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" disabled={location.busy} onClick={locate} className={`${secondary} disabled:cursor-wait`}>Use current location</button>
                      {mapLink}
                    </div>
                    <p className="mt-2 text-sm text-seed-muted">Use your device at the property, or enter coordinates manually. Google Maps opens in a new tab.</p>
                    <p role="status" className="mt-1 text-sm">{location.message}</p>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  {visibleFields(fields).map((field) => <ListingField key={field.id}
                    field={field.id === 'subtype' ? { ...field, options: commercialSubtypes[values.type] ?? [] } :
                      field.id === 'visitUntil' ? { ...field, min: values.visitFrom || undefined } : field}
                    value={values[field.id] ?? ''} onChange={(value) => setValue(field.id, value)} />)}
                </div>
              </fieldset>
            ))}
            {current.title === 'Amenities' && (
              <fieldset className="min-w-0 space-y-3 border-t border-seed-line pt-3">
                <legend className="pr-3 text-base font-semibold">Other amenities</legend>
                <div className="flex flex-wrap items-end gap-2">
                  <label className="grid min-w-0 flex-1 basis-48 gap-2 text-sm font-medium">
                    Amenity name
                    <input ref={amenityInput} className={inputClass} value={amenityDraft} maxLength={70} placeholder="Enter a custom amenity"
                      aria-describedby={amenityStatusId} onChange={(event) => { setAmenityDraft(event.target.value); setAmenityMessage('') }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                          event.preventDefault()
                          addAmenity()
                        }
                      }} />
                  </label>
                  <button type="button" onClick={addAmenity} className={secondary}>+ Add amenity</button>
                </div>
                <p id={amenityStatusId} role="status" className="text-sm text-seed-muted">{amenityMessage}</p>
                {customAmenities.length > 0 && (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {customAmenities.map((name) => (
                      <li key={name} className="flex min-w-0 items-center justify-between gap-1 rounded-xl border border-seed-line bg-seed-paper pl-3 text-sm">
                        <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
                        <button type="button" className={`${buttonClass} shrink-0 underline`} aria-label={`Remove ${name}`} onClick={() => {
                          setCustomAmenities((previous) => previous.filter((item) => item !== name))
                          setAmenities((previous) => previous.filter((item) => item !== name))
                          setAmenityMessage(`Removed ${name}.`)
                          amenityInput.current?.focus()
                        }}>Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>
            )}
            {current.title === 'Amenities' && availableAmenities.map(({ title, options }) => (
              <fieldset key={title} className="min-w-0 border-t border-seed-line pt-3">
                <legend className="pr-3 text-base font-semibold">{title}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {options.map((option) => (
                    <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-seed-line px-3 py-2 text-sm font-medium has-checked:border-black has-checked:bg-seed-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black">
                      <input type="checkbox" className="size-4 shrink-0 accent-black" checked={amenities.includes(option)}
                        onChange={(event) => {
                          const checked = event.currentTarget.checked
                          setAmenities((selected) => checked ? [...selected, option] : selected.filter((item) => item !== option))
                        }} />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            {current.title === 'Photos' && (
              <>
                <div className="rounded-2xl border border-dashed border-seed-line bg-seed-paper p-4">
                  <label className="grid gap-2 text-sm font-medium">Add clear property photos
                    <input ref={photoInput} className={`${inputClass} file:mr-2 file:rounded-md file:border-0 file:bg-seed-paper file:px-2 file:py-1`}
                      type="file" accept="image/*" multiple aria-describedby={`${photoHelpId}-hint ${photoHelpId}-status`} onChange={(event) => {
                        const selected = Array.from(event.currentTarget.files ?? [])
                        const images = selected.filter((file) => file.type.startsWith('image/'))
                        const additions = images.map((file) => ({ id: String(photoId.current++), file }))
                        setPhotos((previous) => [...previous, ...additions])
                        setPhotoMessage(images.length < selected.length ? 'Only image files were added.' : '')
                        event.currentTarget.value = ''
                      }} />
                  </label>
                  <p id={`${photoHelpId}-hint`} className="mt-2 text-sm text-seed-muted">{photos.length} selected. Photos stay in this browser session and are not uploaded.</p>
                  <p id={`${photoHelpId}-status`} role="status" className="text-sm font-medium">{photoMessage}</p>
                </div>
                {gallery(true)}
              </>
            )}
            {preview && (
              <>
                <div className="rounded-2xl bg-black p-5 text-white sm:p-6">
                  <p className="text-sm font-medium text-stone-300">{labels.preview}{mode === 'commercial' && values.intent ? ` · ${values.intent}` : ''} · Draft</p>
                  <h3 className="mt-2 break-words text-2xl font-medium">{values.title?.trim() || 'Untitled listing'}</h3>
                  <p className="mt-2 break-words text-xl tabular-nums">{formattedPrice || (monthly ? 'Rent not entered' : 'Price not entered')}</p>
                </div>
                {steps.slice(0, -1).map(({ title, groups }, index) => (
                  <ReviewSection key={title} title={title} onEdit={() => edit(index)}>
                    {commercial && index === 0 ? (
                      <p className="text-sm font-medium">{commercialChoices.find(({ value }) => value === values.intent)?.label ?? 'No option selected'}</p>
                    ) : title === 'Photos' ? (photos.length ? gallery(false) : <p className="text-sm text-seed-muted">No photos selected.</p>) : title === 'Amenities' ? (
                      amenities.length ? (
                        <ul className="flex flex-wrap gap-2">
                          {amenities.map((amenity) => <li key={amenity} className="max-w-full rounded-full border border-seed-line bg-seed-paper px-3 py-1.5 text-sm [overflow-wrap:anywhere]">{amenity}</li>)}
                        </ul>
                      ) : <p className="text-sm text-seed-muted">No amenities selected.</p>
                    ) : (
                      <>
                        <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                          {[
                            ...groups.flatMap(({ fields }) => visibleFields(fields).filter(({ id }) => !['latitude', 'longitude'].includes(id)).map(({ id, label }) =>
                              ({ id, label, value: reviewValue(id) }))),
                            ...(title === 'Location' ? [{ id: 'address', label: 'Full address', value: address }, mode === 'sell'
                              ? { id: 'coordinates', label: 'Map pin', value: coordinates ? 'Pin set' : 'No pin set' }
                              : { id: 'coordinates', label: 'Map coordinates', value: coordinates }] : []),
                          ].map(({ id, label, value }) => (
                            <div key={id} className={`min-w-0 border-t border-seed-line pt-2 text-sm ${['description', 'address'].includes(id) ? 'sm:col-span-2' : ''}`}>
                              <dt className="text-seed-muted">{label}</dt>
                              <dd className="mt-1 whitespace-pre-wrap break-words font-medium">{value?.trim() || 'Not entered'}</dd>
                            </div>
                          ))}
                        </dl>
                        {title === 'Location' && mapLink}
                      </>
                    )}
                  </ReviewSection>
                ))}
                <p className="text-sm text-seed-muted">Your draft stays on this page and won’t be published.</p>
              </>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-seed-line pt-5">
              <button type="button" onClick={() => {
                if (returnToPreview) goTo(steps.length - 1)
                else if (step === 0) onChangeType()
                else goTo(step - 1)
                setReturnToPreview(false)
              }} className={secondary}>{returnToPreview ? 'Back to preview' : '← Back'}</button>
              <button type="submit" className={primary}>{preview ? 'Finish review' : returnToPreview ? 'Review changes' : `Continue to ${steps[step + 1].title.toLowerCase()}`} →</button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
