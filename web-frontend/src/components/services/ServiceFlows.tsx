'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'
import { PropertyListingFlow } from '@/components/properties/PropertyListingFlow'
import { FlowCompletion, completionPrimary } from '@/components/common/FlowCompletion'
import { ServiceGuide } from '@/components/common/ServiceGuide'

const serviceCards = [
  {
    title: 'Home loans',
    copy: 'Share your loan requirements and choose a preferred bank in three steps.',
    href: '/home-loans',
    mark: '01',
  },
  {
    title: 'Rental agreement',
    copy: 'Set rental terms, add landlord and tenant details, and preview delivery costs.',
    href: '/rental-agreement',
    mark: '02',
  },
  {
    title: 'Property management',
    copy: 'Choose tenant, rent, maintenance and inspection support for your property.',
    href: '/property-management',
    mark: '03',
  },
  {
    title: 'Tenant Visiting Guide',
    copy: 'Prepare your property details and review a plan for showing the home to prospective tenants.',
    href: '/visit-guide',
    mark: '04',
  },
  {
    title: 'Verify Owner',
    copy: 'Choose a saved home or add a rental property and prepare the owner details for review.',
    href: '/verification',
    mark: '05',
  },
  {
    title: 'Post a property',
    copy: 'List a sale, rental, commercial property or shared room in a few clear steps.',
    href: '/post-property',
    mark: '06',
  },
]

export function ServicesHub() {
  return (
    <PageShell>
      <section className="bg-black text-white">
        <div className="mx-auto max-w-[1320px] px-5 py-section lg:px-8 lg:py-section-desktop">
          <p className="text-sm font-medium uppercase tracking-[.12em] text-stone-300">
            Seedha services
          </p>
          <h1 className="mt-5 max-w-3xl text-page-title font-medium tracking-[-.05em] lg:text-page-title-desktop">
            Property support, without ten different phone calls.
          </h1>
          <p className="mt-intro max-w-2xl text-intro text-seed-line lg:mt-intro-desktop lg:text-intro-desktop">
            From paperwork and loans to verification and day-to-day management, every flow is
            designed to tell you what happens next.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1320px] px-5 py-section lg:px-8 lg:py-section-desktop">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {serviceCards.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="group flex min-h-[280px] flex-col rounded-seed-card border border-seed-line bg-white p-6 shadow-seed-card hover:border-stone-400 sm:p-7"
            >
              <span className="grid size-10 place-items-center rounded-full border border-seed-line bg-seed-paper text-xs font-medium tabular-nums">{service.mark}</span>
              <h2 className="mt-7 text-2xl font-medium tracking-[-.04em]">
                {service.title}
              </h2>
              <p className="mt-intro flex-1 text-sm leading-6 text-seed-muted lg:mt-intro-desktop">{service.copy}</p>
              <span className="mt-cta flex items-center justify-between border-t border-seed-line pt-3 text-sm font-medium lg:mt-cta-desktop">
                Start service
                <span className="grid size-11 place-items-center rounded-full border border-seed-line group-hover:border-black group-hover:bg-black group-hover:text-white"><DirectionArrow /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="border-t border-seed-line bg-seed-paper">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-section lg:grid-cols-3 lg:px-8 lg:py-section-desktop">
          {[
            ['Buying a property?', 'Use Home loans to think through your borrowing budget, then review what verification can and cannot tell you about a specific property before committing.'],
            ['Getting ready to rent?', 'Use Rental agreement to organise the terms you have discussed. If you are listing your own place, start with Post a property and prepare your photos, costs, and move-in dates.'],
            ['Managing a place you own?', 'Choose Visit guide when you need support showing a property, or explore Property management for recurring needs such as rent collection, inspections, and maintenance.'],
          ].map(([title, copy]) => (
            <div key={title}>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-seed-line bg-white text-black">
                ✓
              </span>
              <h3 className="mt-4 text-base font-medium">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-seed-muted">{copy}</p>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  )
}

type FlowKind = 'management' | 'guide' | 'verification' | 'post'

const listingOptions = [
  { id: 'sell', title: 'Sell Property', description: 'Find a buyer for your home, apartment, or residential plot.', iconTone: 'bg-[#d9e9fc] text-[#15263d]', icon: 'M3 11 12 3l9 8M5 10v11h14V10m-9 11v-6h4v6' },
  { id: 'rent', title: 'Rent Property', description: 'Find a tenant for an entire home or apartment.', iconTone: 'bg-[#eee8fb] text-[#6716b7]', icon: 'M14 10a4 4 0 1 1 4 4h-3l-2 2h-3v3H7v2H3v-4l7-7h4Zm5-2h.01' },
  { id: 'commercial', title: 'Commercial Property', description: 'Sell or lease an office, shop, warehouse, or other business space.', iconTone: 'bg-[#fff1c3] text-[#96440a]', icon: 'M3 21h18M5 21V8h5V3h9v18M8 11h.01M8 15h.01M14 7h2m-2 4h2m-2 4h2m-2 6v-3h2v3' },
  { id: 'share', title: 'Share a Flat', description: 'List a room or shared space to find a flatmate.', iconTone: 'bg-[#fce5f0] text-[#a10e55]', icon: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7-5a3 3 0 0 1 0 6M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1m2-6a5 5 0 0 1 4 5v1' },
] as const
type ListingType = (typeof listingOptions)[number]['id']

function ListingChoices({ value, onChange }: { value: ListingType | ''; onChange: (value: ListingType) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-cta text-intro text-seed-muted lg:mb-cta-desktop lg:text-intro-desktop">Choose the type of property you want to list.</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {listingOptions.map(({ id, title, description, icon, iconTone }) => {
          const selected = value === id
          return (
            <label key={id} className={`relative flex min-w-0 cursor-pointer flex-col gap-3 rounded-2xl border p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black sm:p-5 ${selected ? 'border-black bg-seed-paper' : 'border-seed-line bg-white hover:border-black'}`}>
              <input type="radio" name="listing-type" value={id} checked={selected} onChange={() => onChange(id)}
                aria-labelledby={`listing-title-${id}`} aria-describedby={`listing-description-${id}`} className="sr-only" />
              <span className="flex items-center justify-between gap-2">
                <span className={`grid size-11 place-items-center rounded-xl ${iconTone}`}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="size-6"><path d={icon} /></svg>
                </span>
                <span aria-hidden="true" className={`grid size-6 place-items-center rounded-full border text-sm ${selected ? 'border-black bg-black text-white' : 'border-stone-400 bg-white'}`}>{selected ? '✓' : ''}</span>
              </span>
              <span id={`listing-title-${id}`} className="text-lg font-medium leading-snug tracking-tight">{title}</span>
              <span id={`listing-description-${id}`} className="text-sm leading-6 text-seed-muted">{description}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

const flowContent: Record<
  FlowKind,
  { eyebrow: string; title: string; copy: string; steps: string[]; button: string }
> = {
  management: {
    eyebrow: 'Property management',
    title: 'Choose the support your property needs.',
    copy: 'Tell us about the property and select exactly what Seedha should manage for you.',
    steps: ['Property', 'Support', 'Owner', 'Review'],
    button: 'Continue to support',
  },
  guide: {
    eyebrow: 'Home visit guide',
    title: 'Your property can be shown, even when you are away.',
    copy: 'Put together the property and visit details a local guide would need to arrange a showing.',
    steps: ['Property', 'Visit details', 'Owner', 'Review'],
    button: 'Continue to visit details',
  },
  verification: {
    eyebrow: 'Background verification',
    title: 'Verify before you commit.',
    copy: 'Work through the owner and property details you have and learn what to check before you commit.',
    steps: ['Property source', 'Details', 'Documents', 'Review'],
    button: 'Continue to details',
  },
  post: {
    eyebrow: 'Post property',
    title: 'Post your property.',
    copy: 'Start by choosing what you want to list.',
    steps: ['Listing type'],
    button: 'Continue to basics',
  },
}

export function ServiceFlow({ kind }: { kind: FlowKind }) {
  const [step, setStep] = useState(0)
  const [complete, setComplete] = useState(false)
  const [listingType, setListingType] = useState<ListingType | ''>('')
  const [selection, setSelection] = useState<string[]>([])
  const [contactDetails, setContactDetails] = useState<Record<string, string>>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const isPost = kind === 'post'
  const content = flowContent[kind]
  const options =
    kind === 'management'
      ? [
          'Tenant management',
          'Rent collection',
          'Maintenance coordination',
          'Property inspection',
          'Tenant & vacancy management',
        ]
      : kind === 'guide'
        ? ['Apartment', 'Independent house', 'Villa', 'Commercial space']
        : ['Property found on Seedha', 'Property found outside Seedha']

  const moveTo = (nextStep: number) => {
    setStep(nextStep)
    if (isPost && nextStep === 0) requestAnimationFrame(() => heading.current?.focus())
  }

  const next = () => {
    if (step < content.steps.length - 1) moveTo(step + 1)
    else {
      setComplete(true)
      requestAnimationFrame(() => heading.current?.focus())
    }
  }

  return (
    <PageShell>
      <section className="border-b border-seed-line bg-seed-paper">
        <div className="mx-auto max-w-[1080px] px-5 pb-6 pt-section lg:px-8 lg:pb-10 lg:pt-section-desktop">
          <Link href="/services" className="inline-flex min-h-11 items-center rounded-full border border-seed-line px-4 text-sm font-medium text-seed-muted hover:border-black">
            ← All services
          </Link>
          <p className={`eyebrow ${isPost ? 'mt-5' : 'mt-8'}`}>
            {content.eyebrow}
          </p>
          <h1 className="mt-3 max-w-[760px] text-page-title font-medium tracking-[-.045em] text-black lg:text-page-title-desktop">
            {content.title}
          </h1>
          <p className="mt-intro max-w-[700px] text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">{content.copy}</p>
        </div>
      </section>
      <section id="service-form" aria-label={`${content.eyebrow} form`} tabIndex={-1} className="mx-auto max-w-[1080px] scroll-mt-24 px-5 pb-section pt-6 lg:px-8 lg:pb-section-desktop lg:pt-10">
        {isPost ? (
          <>
            {listingOptions.map(({ id }) => (
              <PropertyListingFlow key={id} mode={id} active={step > 0 && listingType === id} onChangeType={() => moveTo(0)} />
            ))}
            {step === 0 && (
              <div className="rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-9">
                <p className="eyebrow">Listing type</p>
                <h2 ref={heading} tabIndex={-1} className="mt-2 text-2xl font-medium">What would you like to post?</h2>
                <div className="mt-intro lg:mt-intro-desktop">
                  <ListingChoices value={listingType} onChange={setListingType} />
                </div>
                <div className="mt-cta flex justify-end border-t border-seed-line pt-5 lg:mt-cta-desktop">
                  <button type="button" onClick={() => { if (!listingType) setListingType('sell'); moveTo(1) }}
                    className="min-h-11 rounded-full bg-black px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
                    {listingType ? content.button : 'Start a sale listing'} →
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
        <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
          <aside className={`h-fit rounded-seed-card border border-seed-line bg-white p-5 text-black ${kind === 'verification' ? 'lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto' : ''}`}>
            {content.steps.map((item, index) => (
              <div key={item} aria-current={index === step ? 'step' : undefined} className="flex items-start gap-3 pb-6 last:pb-0">
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium ${
                    index <= step ? 'bg-black text-white' : 'border border-seed-line text-seed-muted'
                  }`}
                >
                  {index < step ? '✓' : index + 1}
                </span>
                <div>
                  <p
                    className={`pt-1 text-sm font-medium ${index <= step ? 'text-black' : 'text-seed-muted'}`}
                  >
                    {item}
                  </p>
                  {index === step && <p className="mt-1 text-sm text-seed-muted">Current step</p>}
                </div>
              </div>
            ))}
          </aside>

          <div className="min-w-0 rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-9">
            {complete ? (
              <FlowCompletion headingRef={heading}
                title={kind === 'guide' ? 'Visit guide request reviewed' : kind === 'verification' ? 'Verification request reviewed' : 'Request review complete'}
                note={kind === 'guide' ? 'No booking has been made.' : 'Your request hasn’t been sent.'}
                details={[
                  ['Service', content.eyebrow],
                  [kind === 'verification' ? 'Property source' : 'Selected option', selection.join(', ')],
                  ['City', contactDetails['Current city']],
                  ['Status', 'Draft'],
                ]}>
                <Link href="/services" className={completionPrimary}>Back to services</Link>
              </FlowCompletion>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="eyebrow">
                      Step {step + 1} of {content.steps.length}
                    </p>
                    <h2 className="mt-2 text-2xl font-medium">{content.steps[step]}</h2>
                  </div>
                  <span className="text-xs font-medium text-black">
                    {Math.round(((step + 1) / content.steps.length) * 100)}%
                  </span>
                </div>
                <div className="mt-8">
                  {step === 0 ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {options.map((option) => (
                          <label
                            key={option}
                            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-seed-line p-4 text-sm font-medium hover:border-stone-400 has-checked:border-black has-checked:bg-seed-paper"
                          >
                            <input
                              type={kind === 'management' ? 'checkbox' : 'radio'}
                              name="choice"
                              checked={selection.includes(option)}
                              onChange={(event) => {
                                const checked = event.currentTarget.checked
                                setSelection((previous) => kind !== 'management' ? [option] : checked ? [...previous, option] : previous.filter((item) => item !== option))
                              }}
                              className="accent-black"
                            />
                            {option}
                          </label>
                        ))}
                      </div>
                    </>
                  ) : step === 1 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        'Full name',
                        'Mobile number',
                        'Email address',
                        'Current city',
                      ].map((label) => (
                        <label key={label}>
                          <span className="mb-2 block text-sm font-medium text-seed-muted">
                            {label}
                          </span>
                          <input
                            className="h-12 w-full rounded-xl border border-seed-line px-3 text-sm outline-none focus:border-black"
                            placeholder={`Enter ${label.toLowerCase()}`}
                            value={contactDetails[label] ?? ''}
                            onChange={(event) => {
                              const value = event.currentTarget.value
                              setContactDetails((previous) => ({ ...previous, [label]: value }))
                            }}
                          />
                        </label>
                      ))}
                      <label className="sm:col-span-2">
                        <span className="mb-2 block text-sm font-medium text-seed-muted">
                          Property address
                        </span>
                        <textarea
                          className="min-h-24 w-full rounded-xl border border-seed-line p-3 text-sm outline-none focus:border-black"
                          placeholder="Enter complete address"
                        />
                      </label>
                    </div>
                  ) : step === 2 ? (
                    <div>
                      <div className="rounded-2xl border-2 border-dashed border-seed-line bg-seed-paper p-10 text-center">
                        <p className="text-sm font-medium">
                          Upload supporting files or property photos
                        </p>
                        <p className="mt-2 text-xs text-seed-muted">
                          JPG, PNG or PDF up to 10 MB each
                        </p>
                        <button className="mt-5 rounded-xl border border-seed-line bg-white px-4 py-2 text-xs font-medium">
                          Choose files
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl border border-seed-line bg-seed-paper p-5">
                      {[
                        ['Service', content.eyebrow],
                        ['Status', 'Draft'],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="flex justify-between border-b border-seed-line py-3 text-xs last:border-0"
                        >
                          <span className="text-seed-muted">{label}</span>
                          <strong>{value}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-seed-line pt-6">
                  <button
                    onClick={() => moveTo(Math.max(0, step - 1))}
                    disabled={step === 0}
                    className="min-h-11 rounded-full px-3 text-sm font-medium text-seed-muted disabled:cursor-default"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={next}
                    className="min-h-11 rounded-full bg-black px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:bg-seed-paper disabled:text-seed-muted"
                  >
                    {step === content.steps.length - 1 ? 'Finish review' : content.button} →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        )}
      </section>
      {step === 0 && !complete && <ServiceGuide service={kind} />}
    </PageShell>
  )
}
