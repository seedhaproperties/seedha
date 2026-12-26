'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { usePropertySession, type PropertyBookmark } from '@/lib/property-session'
import { api, getAuthToken } from '@/lib/api'
import { startVerification, type Verification } from '@/lib/service-previews'
import { completionPrimary, completionSecondary } from '@/components/common/FlowCompletion'
import PropertyImage from '@/components/common/PropertyImage'
import { ServiceGuide } from '@/components/common/ServiceGuide'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'
import { VerificationReport } from '@/components/services/VerificationReport'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
const input = `mt-1.5 min-h-12 w-full min-w-0 rounded-xl border border-[#8c9488] bg-white px-3 text-base font-normal ${focus}`
const panel = 'rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-6'
const initial = { type: '', unit: '', building: '', locality: '', city: '', pin: '', rent: '', owner: '', mobile: '', email: '', ownership: '' }
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 })
const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const propertyTypes = ['Apartment', 'Independent house', 'Villa', 'Commercial Spaces', 'PG / Room']
const icons = {
  shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4',
  bookmark: 'M6 3h12v18l-6-4-6 4V3Z',
  house: 'm3 11 9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
  addHome: 'm3 11 9-8 9 8M5 10v11h14V10m-10 5h6m-3-3v6',
  photo: 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7m-9 12 5-4 4 4 3-2 6 5M18 3v6m-3-3h6',
  person: 'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
} as const
type Step = 'source' | 'saved' | 'property' | 'review' | 'complete'
type Photo = { url: string; name: string }

const verificationStages = ['Choose a home', 'Home details', 'Verify Details'] as const
const verificationStage: Record<Exclude<Step, 'complete'>, number> = { source: 0, saved: 1, property: 1, review: 2 }

function VerificationSteps({ step }: { step: Exclude<Step, 'complete'> }) {
  return <aside aria-label="Verification progress" className="h-fit min-w-0 rounded-seed-card border border-seed-line bg-white p-3 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-15rem)] lg:self-start lg:overflow-y-auto lg:p-4">
    <p className="px-2 pb-2 text-sm font-semibold">Verification steps</p>
    <ol className="grid grid-cols-3 gap-1 lg:grid-cols-1">
      {verificationStages.map((label, index) => {
        const current = verificationStage[step] === index
        return <li key={label} aria-current={current ? 'step' : undefined} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-lg px-1 py-2 text-center text-sm font-medium sm:flex-row sm:gap-2 sm:px-2 sm:text-left ${current ? 'bg-black text-white' : 'text-seed-muted'}`}>
          <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full border border-current text-xs">{index + 1}</span>
          <span>{label}</span>
        </li>
      })}
    </ol>
  </aside>
}

function Icon({ name, className = 'size-5' }: { name: keyof typeof icons; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>
}

function IconTile({ name }: { name: keyof typeof icons }) {
  return <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e2ebdf] text-[#234638]"><Icon name={name} /></span>
}

function Cover({ src, alt, className }: { src: string; alt: string; className: string }) {
  return <div className={`relative overflow-hidden rounded-xl bg-seed-paper ${className}`}>
    <PropertyImage src={src} alt={alt} fill sizes="160px" className="object-cover" />
  </div>
}

const choices = [
  { id: 'saved', title: 'Select from saved properties', copy: 'Choose a rental home from your shortlist', icon: 'bookmark' },
  { id: 'manual', title: 'Add a flat or house for rent', copy: 'Enter the address, photos and owner details', icon: 'addHome' },
] as const

const propertyFields = [
  { name: 'unit', label: 'Flat / house no. (optional)', maxLength: 35, placeholder: 'e.g. 402' },
  { name: 'building', label: 'Building name (optional)', maxLength: 100, placeholder: 'Building name' },
  { name: 'locality', label: 'Locality / area', maxLength: 100, placeholder: 'e.g. Kondapur' },
  { name: 'city', label: 'City', maxLength: 80, placeholder: 'Hyderabad' },
  { name: 'pin', label: 'PIN code', inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 6, pattern: '[1-9][0-9]{5}', placeholder: '6 digits' },
  { name: 'rent', label: 'Monthly rent (₹)', type: 'number', inputMode: 'decimal', min: 1, step: '0.01', placeholder: 'e.g. 18000' },
] as const

const ownerFields = [
  { name: 'owner', label: 'Owner name', maxLength: 100, placeholder: 'Full name' },
  { name: 'mobile', label: 'Owner mobile number', type: 'tel', inputMode: 'tel', maxLength: 14, placeholder: '10-digit number' },
  { name: 'email', label: 'Owner email', type: 'email', maxLength: 254, placeholder: 'Optional' },
  { name: 'ownership', label: 'Ownership', maxLength: 100, placeholder: 'e.g. Purchased' },
] as const

const reportSections = [
  { icon: 'person', title: 'Owner details', copy: 'Identity, contact information and the owner’s authority to rent out the home.' },
  { icon: 'house', title: 'Property details', copy: 'Property ownership, available records and key rental details.' },
] as const
const reportSteps = [
  { icon: 'house', title: 'Choose a home', copy: 'Pick a saved rental or add an address.' },
  { icon: 'shield', title: 'Review the checks', copy: 'See what gets checked about the owner, home and available records.' },
  { icon: 'time', title: 'Read the report', copy: 'See how the findings are presented.' },
] as const

function RadioCard({ name, value, checked, onChange, children }: {
  name: string; value: string; checked: boolean; onChange: () => void; children: ReactNode
}) {
  return <label className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl border p-4 hover:border-[#234638] ${checked ? 'border-[#234638] bg-[#edf2e8]' : 'border-seed-line bg-white'}`}>
    {children}
    <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className={`ml-auto size-5 shrink-0 accent-[#234638] ${focus}`} />
  </label>
}

function Intro({ title, children }: { title: string; children: ReactNode }) {
  return <div className={`${panel} flex items-start gap-4`}>
    <IconTile name="shield" />
    <div><p className="text-lg font-semibold leading-snug">{title}</p><p className="mt-2 text-sm leading-6 text-seed-muted">{children}</p></div>
  </div>
}

export function OwnerVerification() {
  const [hasPaidAccess, setHasPaidAccess] = useState(false)
  useEffect(() => {
    if (!getAuthToken()) return
    api.ownerBackground
      .checkAccess()
      .then((res) => setHasPaidAccess(Boolean(res?.paid)))
      .catch(() => {})
  }, [])
  const { saved } = usePropertySession()
  const [step, setStep] = useState<Step>('source')
  const [source, setSource] = useState<'saved' | 'manual' | null>(null)
  const [selection, setSelection] = useState('')
  const [property, setProperty] = useState<PropertyBookmark | null>(null)
  const [reviewFrom, setReviewFrom] = useState<'source' | 'saved' | 'property'>('source')
  const [details, setDetails] = useState(initial)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [photoError, setPhotoError] = useState('')
  const [report, setReport] = useState<Verification | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const photoUrls = useRef(new Set<string>())
  const rentals = saved.filter(({ href }) => /^\/(?:rent|flatmates)(?:[/?#]|$)/.test(href))
  const selected = rentals.find(({ id }) => id === selection)

  useEffect(() => {
    const urls = photoUrls.current
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); urls.clear() }
  }, [])

  useEffect(() => {
    if (step !== 'source') heading.current?.focus()
  }, [step])

  function move(next: Step) {
    setPhotoError('')
    setStep(next)
    if (next === 'source') requestAnimationFrame(() => heading.current?.focus())
  }

  function openReview(from: 'source' | 'saved' | 'property', listing: PropertyBookmark | null = null) {
    setReport(null)
    setProperty(listing)
    setReviewFrom(from)
    move('review')
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    openReview('property')
  }

  const includeDraft = reviewFrom === 'property'
  const draft = includeDraft ? details : initial
  const location = property?.location || [draft.unit, draft.building, draft.locality, draft.city, draft.pin].map((value) => value.trim()).filter(Boolean).join(', ')
  const rentAmount = Number(draft.rent)
  const price = property?.price || (Number.isFinite(rentAmount) && rentAmount > 0 ? `${rupees.format(rentAmount)} / month` : '')
  const shownPhoto = property?.image || (includeDraft ? photos[0]?.url : undefined)
  const title = property?.title || draft.type || (location || price || shownPhoto ? 'Rental home' : 'No home selected')
  const declared = [
    ['Property ID', property?.id],
    ['Property type', draft.type || property?.title.match(/independent house|apartment|flat|villa|room/i)?.[0]],
    ['Owner name', draft.owner], ['Owner mobile number', draft.mobile], ['Owner email', draft.email],
    ['Property location', location], ['Ownership information', draft.ownership],
  ] as const
  const headings = {
    source: 'Which home do you want verified?', saved: 'Choose a saved rental home',
    property: 'Add a flat or house', review: 'Verify Details',
  }
  function openVerificationPreview() {
    if (!report) {
      setReport(startVerification({
        title: title === 'No home selected' ? 'Apartment' : title, location,
        ...(reviewFrom !== 'source' && { declared: [
          ['Submitted by', property ? 'Saved rental home' : 'New rental home'], ['Posted as', 'Owner'], ['Owner', draft.owner.trim()],
          ['Phone Number', draft.mobile.trim()], ['Mail', draft.email.trim()], ['Ownership', draft.ownership.trim()],
        ] }),
      }))
    }
    move('complete')
  }
  if (step === 'complete' && report) return <PageShell><main className="mx-auto max-w-[800px] px-5 py-6 sm:px-8">
    <VerificationReport report={report} onBack={() => move('review')} />
    <div className="mt-3 flex flex-wrap justify-center gap-2"><Link href="/profile#services" className={completionSecondary}>My Services</Link><Link href="/services" className={completionSecondary}>All services</Link></div>
  </main></PageShell>
  return <PageShell>
    <main>
      <header className="border-b border-seed-line bg-seed-paper">
        <div className="mx-auto max-w-[1080px] px-5 py-5 sm:px-8 sm:py-7">
          {step === 'source' ? <Link href="/services" className={completionSecondary}>← All services</Link> :
            <button type="button" className={completionSecondary} onClick={() => move(step === 'complete' ? 'review' : step === 'review' ? reviewFrom : 'source')}>← Back</button>}
          <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">Verify Owner</h1>
        </div>
      </header>
      <section id="service-form" aria-label="Verify Owner form" className={`mx-auto scroll-mt-24 px-5 py-6 sm:px-8 ${step === 'complete' ? 'max-w-[800px]' : 'grid max-w-[1080px] gap-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8'}`}>
        {step !== 'complete' && <VerificationSteps step={step} />}
        <div key={step} className="min-w-0 space-y-4 motion-safe:animate-seed-rise">
        {step === 'source' && <Intro title="Know what to check before you rent">Walk through the owner, property and rental details a verification report covers.</Intro>}
        {step !== 'complete' && <h2 id="verification-step" ref={heading} tabIndex={-1} className={`scroll-mt-28 rounded-sm text-2xl font-medium tracking-tight sm:text-3xl ${focus}`}>{headings[step]}</h2>}
        {step === 'source' && <div role="radiogroup" aria-labelledby="verification-step" className="grid gap-3">
          {choices.map(({ id, title, copy, icon }) => <RadioCard key={id} name="source" value={id} checked={source === id} onChange={() => setSource(id)}>
            <IconTile name={icon} />
            <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="mt-1 block text-sm text-seed-muted">{id === 'saved' && !rentals.length ? 'No saved rental homes yet' : copy}</span></span>
          </RadioCard>)}
        </div>}
        {step === 'saved' && (rentals.length ? <div role="radiogroup" aria-labelledby="verification-step" className="grid gap-3">
          {rentals.map((item) => <RadioCard key={item.id} name="saved-home" value={item.id} checked={selection === item.id} onChange={() => setSelection(item.id)}>
            <Cover src={item.image} alt="" className="size-16 shrink-0 sm:size-20" />
            <span className="min-w-0 [overflow-wrap:anywhere]"><span className="block font-semibold">{item.title}</span><span className="mt-1 block text-sm text-seed-muted">{item.location}</span><span className="mt-1 block text-sm font-medium">{item.price}</span></span>
          </RadioCard>)}
        </div> : <div className={panel}>
          <IconTile name="bookmark" />
          <h3 className="mt-3 font-semibold">No saved rental homes</h3>
          <p className="mt-1 text-sm leading-6 text-seed-muted">Add a rental here or <Link href="/rent" className={`inline-flex min-h-11 items-center underline ${focus}`}>save one from Rent</Link> to use its details.</p>
          <button type="button" className={`mt-3 w-full ${completionPrimary}`} onClick={() => { setSource('manual'); move('property') }}>Add a flat or house</button>
        </div>)}
        {step === 'property' && <form id="verification-draft" method="post" noValidate onSubmit={advance} className="grid gap-4">
          <section className={panel}>
            <h3 className="text-lg font-semibold">Flat or house details</h3>
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">Property type</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {propertyTypes.map((type) => <label key={type} className="cursor-pointer">
                  <input type="radio" name="type" value={type} checked={details.type === type} onChange={() => setDetails({ ...details, type })} className="peer sr-only" />
                  <span className="inline-flex min-h-11 items-center rounded-full border border-seed-line px-4 text-sm peer-checked:border-[#234638] peer-checked:bg-[#234638] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">{type}</span>
                </label>)}
              </div>
            </fieldset>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {propertyFields.map(({ label, name, ...attributes }) => <label key={name} className={`min-w-0 text-sm font-semibold ${name === 'locality' || name === 'rent' ? 'sm:col-span-2' : ''}`}>{label}
                <input {...attributes} name={name} className={input} value={details[name]} onChange={(e) => setDetails({ ...details, [name]: e.target.value })} />
              </label>)}
            </div>
          </section>
          <section className={panel}>
            <h3 className="text-lg font-semibold">Photos (up to 6)</h3>
            <p id="photo-help" className="mt-1 text-sm leading-6 text-seed-muted">JPG, PNG or WebP, up to 5 MB each.</p>
            <input ref={photoInput} id="verification-photos" type="file" multiple accept={photoTypes.join(',')} aria-describedby="photo-help" className="peer sr-only" onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? [])
              event.currentTarget.value = ''
              if (!files.length) return
              if (photos.length + files.length > 6) { setPhotoError('Choose up to six photos in total.'); return }
              if (files.some((file) => !photoTypes.includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024)) { setPhotoError('Choose JPG, PNG or WebP photos up to 5 MB each.'); return }
              setPhotoError('')
              setPhotos([...photos, ...files.map((file) => {
                const url = URL.createObjectURL(file)
                photoUrls.current.add(url)
                return { url, name: file.name }
              })])
            }} />
            <label htmlFor="verification-photos" className="mt-3 flex min-h-24 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#8c9488] bg-seed-paper p-3 text-center text-sm font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"><Icon name="photo" /> Add photos ({photos.length}/6)</label>
            {photoError && <p role="alert" className="mt-2 text-sm text-red-800">{photoError}</p>}
            {!!photos.length && <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map((photo) => <li key={photo.url} className="min-w-0">
              <Cover src={photo.url} alt={photo.name} className="aspect-[4/3]" />
              <button type="button" aria-label={`Remove ${photo.name}`} className={`mt-1 w-full ${completionSecondary}`} onClick={() => {
                URL.revokeObjectURL(photo.url)
                photoUrls.current.delete(photo.url)
                setPhotos(photos.filter(({ url }) => url !== photo.url))
                setPhotoError('')
                photoInput.current?.focus()
              }}>Remove</button>
            </li>)}</ul>}
          </section>
          <section className={panel}>
            <h3 className="text-lg font-semibold">Owner details</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {ownerFields.map(({ label, name, ...attributes }) => <label key={name} className="min-w-0 text-sm font-semibold">{label}
                <input {...attributes} name={name} className={input} value={details[name]} onChange={(e) => setDetails({ ...details, [name]: e.target.value })} />
              </label>)}
            </div>
          </section>
        </form>}
        {step === 'review' && <>
          <Intro title="Know your landlord and the home before you rent">See how a report would check the owner’s identity, property ownership and available records so you can make a more informed rental decision.</Intro>
          <section className={`${panel} flex items-center gap-4`} aria-label="Selected home">
            {shownPhoto ? <Cover src={shownPhoto} alt="Selected rental home" className="size-20 shrink-0 sm:size-24" /> : <IconTile name="house" />}
            <div className="min-w-0 [overflow-wrap:anywhere]"><h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-seed-muted">{location || 'No address provided'}</p>
              {price && <p className="mt-1 text-sm font-medium">{price}</p>}
            </div>
          </section>
          <div>
            <button type="button" onClick={openVerificationPreview} className={completionPrimary}>
              {report ? 'Return to verification steps' : 'See verification steps'} <DirectionArrow />
            </button>
          </div>
          <section aria-labelledby="report-includes">
            <h3 id="report-includes" className="mb-3 text-lg font-semibold">What the report covers</h3>
            <div className="grid gap-3 sm:grid-cols-2">{reportSections.map(({ icon, title, copy }) => <div key={title} className={`${panel} flex items-start gap-3`}>
              <IconTile name={icon} /><div><h4 className="font-semibold">{title}</h4><p className="mt-1 text-sm leading-6 text-seed-muted">{copy}</p></div>
            </div>)}</div>
          </section>
          <section className={panel}>
            <h3 className="text-lg font-semibold">How it works</h3>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">{reportSteps.map(({ icon, title, copy }) => <li key={title} className="flex items-start gap-3 sm:flex-col">
              <IconTile name={icon} /><div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-seed-muted">{copy}</p></div>
            </li>)}</ol>
          </section>
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-semibold">Declared by the owner</h3><span className="rounded-full bg-[#fff2cf] px-3 py-1 text-xs font-semibold text-[#674509]">Not yet verified</span></div>
            <p className="mt-2 text-sm leading-6 text-seed-muted">Compare any owner-submitted information with the findings from a verified report. Listing and draft details shown here are unverified.</p>
            <dl className="mt-3 divide-y divide-seed-line">{declared.map(([label, value]) => <div key={label} className="grid gap-1 py-2.5 text-sm sm:grid-cols-2">
              <dt className="text-seed-muted">{label}</dt><dd className="font-medium [overflow-wrap:anywhere]">{value?.trim() || 'Not provided'}</dd>
            </div>)}</dl>
          </section>
        </>}
        {(step === 'source' || step === 'saved' || step === 'property') && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-seed-line pt-5">
          <button type={step === 'property' ? 'submit' : 'button'} form={step === 'property' ? 'verification-draft' : undefined}
            onClick={() => {
              if (step === 'source') {
                if (source) move(source === 'saved' ? 'saved' : 'property')
                else openReview('source')
              }
              if (step === 'saved') openReview('saved', selected)
            }} className={`ml-auto ${completionPrimary}`}>
            Continue <DirectionArrow />
          </button>
        </div>}
        </div>
      </section>
      {step === 'source' && <ServiceGuide service="verification" />}
    </main>
  </PageShell>
}
