'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { saveManagementApplication } from '@/lib/service-previews'
import { api, getAuthToken } from '@/lib/api'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'
import { FlowCompletion, completionPrimary, completionSecondary } from '@/components/common/FlowCompletion'
import { ServiceGuide } from '@/components/common/ServiceGuide'

const propertyTypes = ['Apartment', 'Villa', 'Independent House', 'Commercial']
const employmentTypes = ['Salaried', 'Self-employed', 'Business']
const services = ['Tenant management', 'Rent collection', 'Maintenance coordination', 'Property inspection', 'Tenant & vacancy management']
const choices = [
  { id: 'full', title: 'Full support', copy: 'Choose the services you want your property manager to handle.' },
  { id: 'guide', title: 'Tenant Visiting Guide', copy: 'Get help showing your property to prospective tenants.' },
] as const
const steps = [
  { label: 'Property', title: 'Tell us about your property', copy: 'Add your property type and location. You can include up to 10 photos.' },
  { label: 'Your details', title: 'Add your contact details', copy: 'You can skip this step if you only want to compare support options.' },
  { label: 'Support', title: 'Choose your support options', copy: 'Select property management services or a guide for tenant viewings.' },
  { label: 'Review', title: 'Review your request', copy: 'Check your property, contact and support details before continuing.' },
] as const
const emptyDetails = { type: '', locality: '', pin: '', city: '', state: '', employment: '', name: '', phone: '', email: '' }
type Details = typeof emptyDetails
type Support = (typeof choices)[number]['id']
type Photo = { id: number; file: File }
type Draft = { details: Details; support: Support | ''; selectedServices: string[]; photos: Photo[] }
type View = 0 | 1 | 2 | 3 | 'payment' | 'received' | 'awaiting' | 'assigned'
const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
const primary = `${action} bg-black text-white hover:bg-neutral-800`
const secondary = `${action} border border-seed-line bg-white hover:border-black`
const input = 'min-h-12 w-full min-w-0 rounded-xl border border-seed-line bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
const choice = 'flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-seed-line p-3 text-sm font-medium has-checked:border-black has-checked:bg-seed-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black'
const intro = 'mt-intro text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop'
const panel = 'rounded-2xl border border-seed-line bg-seed-paper p-4 sm:p-5'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 content-start gap-2 text-sm font-medium">{label}{children}</label>
}

function Review({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section className={panel}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <button type="button" className={secondary} aria-label={`Edit ${title.toLowerCase()}`} onClick={onEdit}>Edit</button>
      </div>
      {children}
    </section>
  )
}

export function PropertyManagementFlow({ guideOnly = false }: { guideOnly?: boolean }) {
  useEffect(() => {
    if (!getAuthToken()) return
    api.propertyManagement.getMy().catch(() => {})
    if (guideOnly) {
      api.propertyManagement.checkTenantVisitingAccess().catch(() => {})
    }
  }, [guideOnly])
  const [view, setView] = useState<View>(0)
  const [details, setDetails] = useState<Details>(emptyDetails)
  const [support, setSupport] = useState<Support | ''>(guideOnly ? 'guide' : '')
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [photos, setPhotos] = useState<Photo[]>([])
  const [photoMessage, setPhotoMessage] = useState('')
  const [editBackup, setEditBackup] = useState<Draft | null>(null)
  const [savedRequest, setSavedRequest] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const addPhotosButton = useRef<HTMLButtonElement>(null)
  const photoId = useRef(0)
  const hasNavigated = useRef(false)
  const step = typeof view === 'number' ? (guideOnly && view === 2 ? { ...steps[2], title: 'Confirm your viewing support', copy: 'Review what help with tenant viewings includes.' } : steps[view]) : null
  const update = (key: keyof Details, value: string) => setDetails((previous) => ({ ...previous, [key]: value }))
  const address = [details.locality, details.city].filter((value) => value.trim()).join(', ')
  const location = [address, details.state, details.pin].filter((value) => value.trim()).join(' · ')
  const contact = [details.phone, details.email].filter((value) => value.trim()).join(' · ')
  const supportName = choices.find(({ id }) => id === support)?.title
  const supportCount = `${selectedServices.length} management ${selectedServices.length === 1 ? 'service' : 'services'}`
  const resultTitle = view === 'payment' ? 'Tenant Visiting Guide' : view === 'received' ? 'Your management selections' : view === 'awaiting' ? 'Your viewing details' : 'Prepare for tenant viewings'

  useEffect(() => {
    if (hasNavigated.current) heading.current?.focus()
  }, [view])

  function open(next: View) {
    hasNavigated.current = true
    setView(next)
  }

  function edit(next: 0 | 1 | 2) {
    setEditBackup({ details, support, selectedServices, photos })
    open(next)
  }

  function backFromForm() {
    if (editBackup) {
      setDetails(editBackup.details)
      setSupport(editBackup.support)
      setSelectedServices(editBackup.selectedServices)
      setPhotos(editBackup.photos)
      setPhotoMessage('')
      setEditBackup(null)
      open(3)
      return
    }
    open(view === 2 ? 1 : 0)
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (view !== 0 && view !== 1 && view !== 2) return
    open(editBackup ? 3 : view === 0 ? 1 : view === 1 ? 2 : 3)
    setEditBackup(null)
  }

  function reset() {
    setSavedRequest(false)
    setDetails(emptyDetails)
    setSupport(guideOnly ? 'guide' : '')
    setSelectedServices([])
    setPhotos([])
    setPhotoMessage('')
    setEditBackup(null)
    open(0)
  }

  return (
    <PageShell>
      <main>
        <section className="border-b border-seed-line bg-seed-paper">
          <div className="mx-auto max-w-[1080px] px-5 pb-6 pt-section lg:px-8 lg:pb-10 lg:pt-section-desktop">
            <Link href="/services" className={secondary}><DirectionArrow direction="left" /> All services</Link>
            <p className="eyebrow mt-8">{guideOnly ? 'Viewing support' : 'Property management'}</p>
            <h1 className="mt-3 max-w-[760px] text-page-title font-medium tracking-[-.045em] lg:text-page-title-desktop">{guideOnly ? 'Tenant Visiting Guide' : 'Choose the support your property needs.'}</h1>
            <p className={`${intro} max-w-[700px]`}>{guideOnly ? 'Prepare your property and contact details, then review your plan for showing the home to prospective tenants.' : 'Compare property management services and local viewing support.'}</p>
          </div>
        </section>
        <section id="service-form" aria-label={guideOnly ? 'Tenant visiting guide request' : 'Property management request'} tabIndex={-1} className="mx-auto grid max-w-[1080px] scroll-mt-24 gap-5 px-5 pb-section pt-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:pb-section-desktop lg:pt-10">
          <aside className="h-fit rounded-seed-card border border-seed-line bg-seed-paper p-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
            <p className="px-2 pb-2 text-sm font-semibold">Request steps</p>
            <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
              {steps.map(({ label }, index) => (
                <li key={label} aria-current={index === view ? 'step' : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium ${index === view ? 'bg-black text-white' : 'text-seed-muted'}`}>
                  <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full border border-current text-xs">{index + 1}</span>{label}
                </li>
              ))}
            </ol>
          </aside>
          <div className="min-w-0 rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-8">
            {view !== 'received' && view !== 'assigned' && <>
            <p className="eyebrow">{typeof view === 'number' ? `Step ${view + 1} of ${steps.length}` : guideOnly ? 'Viewing support' : 'Property management'}</p>
            <h2 ref={heading} tabIndex={-1} className="mt-3 text-2xl font-medium tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-3xl">{step?.title ?? resultTitle}</h2>
            {step && <p className={intro}>{step.copy}</p>}
            </>}

            {(view === 0 || view === 1 || view === 2) && (
              <form key={view} noValidate method="post" onSubmit={advance} className="mt-cta space-y-6 lg:mt-cta-desktop">
                {view === 0 && <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Property type"><select className={input} value={details.type} onChange={(event) => update('type', event.target.value)}>
                      <option value="">Select a property type</option>{propertyTypes.map((type) => <option key={type}>{type}</option>)}
                    </select></Field>
                    <Field label="Property locality"><input className={input} value={details.locality} onChange={(event) => update('locality', event.target.value)} /></Field>
                    <Field label="PIN code"><input inputMode="numeric" maxLength={6} className={input} value={details.pin} onChange={(event) => update('pin', event.target.value)} /></Field>
                    <Field label="City"><input className={input} value={details.city} onChange={(event) => update('city', event.target.value)} /></Field>
                    <Field label="State"><input className={input} value={details.state} onChange={(event) => update('state', event.target.value)} /></Field>
                    <Field label="Owner type"><select className={input} value={details.employment} onChange={(event) => update('employment', event.target.value)}>
                      <option value="">Select owner type</option>{employmentTypes.map((type) => <option key={type}>{type}</option>)}
                    </select></Field>
                  </div>
                  <div className={panel}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <h3 className="font-medium">Property photos</h3>
                      <span id="management-photo-count" className="tabular-nums text-seed-muted">{photos.length}/10</span>
                    </div>
                    <button ref={addPhotosButton} type="button" aria-disabled={photos.length >= 10}
                      aria-describedby="management-photo-count management-photo-help"
                      className={`${action} mt-3 min-h-14 w-full rounded-xl border border-dashed border-seed-line bg-white hover:border-black aria-disabled:cursor-not-allowed aria-disabled:bg-seed-paper`}
                      onClick={() => { if (photos.length < 10) photoInput.current?.click() }}>
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="size-5 shrink-0">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      {photos.length >= 10 ? 'Photo limit reached' : 'Add images'}
                    </button>
                    <input ref={photoInput} type="file" accept="image/*" multiple hidden
                        onChange={(event) => {
                          const files = Array.from(event.currentTarget.files ?? [])
                          const images = files.filter((file) => file.type.startsWith('image/'))
                          const added = images.slice(0, 10 - photos.length).map((file) => ({ id: photoId.current++, file }))
                          setPhotos((previous) => [...previous, ...added])
                          setPhotoMessage(images.length > added.length ? 'Only 10 photos can be selected.' : images.length < files.length ? 'Only image files can be added.' : '')
                          event.currentTarget.value = ''
                        }} />
                    <p id="management-photo-help" className="mt-2 text-sm text-seed-muted">Photos stay on this page and aren’t uploaded.</p>
                    <p role="status" className="text-sm">{photoMessage}</p>
                    {photos.length > 0 && <ul className="mt-2 divide-y divide-seed-line">
                      {photos.map(({ id, file }) => <li key={id} className="flex items-center justify-between gap-2 py-1 text-sm">
                        <span className="min-w-0 [overflow-wrap:anywhere]">{file.name}</span>
                        <button type="button" className={secondary} aria-label={`Remove ${file.name}`} onClick={() => {
                          setPhotos((previous) => previous.filter((photo) => photo.id !== id))
                          setPhotoMessage('Photo removed.')
                          requestAnimationFrame(() => addPhotosButton.current?.focus())
                        }}>Remove</button>
                      </li>)}
                    </ul>}
                  </div>
                </>}
                {view === 1 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name"><input autoComplete="name" className={input} value={details.name} onChange={(event) => update('name', event.target.value)} /></Field>
                    <Field label="Phone number"><input type="tel" autoComplete="tel" className={input} value={details.phone} onChange={(event) => update('phone', event.target.value)} /></Field>
                    <Field label="Email address"><input type="email" autoComplete="email" className={input} value={details.email} onChange={(event) => update('email', event.target.value)} /></Field>
                  </div>
                )}
                {view === 2 && (guideOnly ? <div className={panel}>
                  <p className="font-semibold">Tenant Visiting Guide</p>
                  <p className="mt-2 text-sm leading-6 text-seed-muted">Plan the walkthrough, the key details to share, and safe access for prospective tenants.</p>
                </div> : <>
                  <fieldset className="min-w-0">
                    <legend className="mb-3 text-sm font-semibold">Support type</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {choices.map(({ id, title, copy }) => <label key={id} className={choice}>
                        <input type="radio" name="management-support" checked={support === id} className="shrink-0 accent-black"
                          onChange={() => setSupport(id)} />
                        <span><span className="block text-base">{title}</span><span className="mt-1 block font-normal text-seed-muted">{copy}</span></span>
                      </label>)}
                    </div>
                  </fieldset>
                  {support === 'full' && <fieldset className="min-w-0">
                    <legend className="mb-3 text-sm font-semibold">Management services</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {services.map((service) => <label key={service} className={choice}>
                        <input type="checkbox" className="shrink-0 accent-black" checked={selectedServices.includes(service)}
                          aria-describedby="management-support-status" onChange={(event) => {
                            const checked = event.currentTarget.checked
                            setSelectedServices((previous) => checked ? [...previous, service] : previous.filter((item) => item !== service))
                          }} />{service}
                      </label>)}
                    </div>
                    <p id="management-support-status" role="status" className="mt-2 text-sm">{selectedServices.length} of {services.length} selected</p>
                  </fieldset>}
                </>)}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-seed-line pt-5">
                  {(editBackup || view > 0) && <button type="button" className={secondary} onClick={backFromForm}>{editBackup ? 'Cancel edit' : 'Back'}</button>}
                  <button type="submit" className={`ml-auto ${primary}`}>{editBackup ? 'Review changes' : 'Continue'} <DirectionArrow /></button>
                </div>
              </form>
            )}

            {view === 3 && (
              <div className="mt-cta space-y-4 lg:mt-cta-desktop">
                <Review title="Property" onEdit={() => edit(0)}>
                  <p className="font-medium">{details.type || 'Property type not provided'}</p>
                  {location && <p className="break-words text-sm leading-6 text-seed-muted">{location}</p>}
                  <p className="mt-2 text-sm">{details.employment && `Owner type: ${details.employment} · `}Photos: {photos.length}/10</p>
                </Review>
                <Review title="Your details" onEdit={() => edit(1)}>
                  {details.name.trim() && <p className="break-words font-medium">{details.name}</p>}
                  {contact && <p className="text-sm leading-6 text-seed-muted [overflow-wrap:anywhere]">{contact}</p>}
                  {!details.name.trim() && !contact && <p className="text-sm text-seed-muted">No contact details provided.</p>}
                </Review>
                <Review title="Selected support" onEdit={() => edit(2)}>
                  <p className="font-medium">{supportName ?? 'No support selected'}</p>
                  {support === 'full' && (selectedServices.length > 0
                    ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-seed-muted">{selectedServices.map((service) => <li key={service}>{service}</li>)}</ul>
                    : <p className="mt-2 text-sm text-seed-muted">No services selected.</p>)}
                </Review>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button type="button" className={secondary} onClick={() => open(2)}>Back</button>
                  <button type="button" className={primary} onClick={() => open(support === 'guide' ? 'payment' : 'received')}>
                    {support === 'guide' ? 'Review viewing options' : 'Review management options'} <DirectionArrow />
                  </button>
                </div>
              </div>
            )}

            {view === 'payment' && <>
              <p className={intro}>Bookings are unavailable. You can still review your property details and plan tenant viewings.</p>
              <div className="mt-cta flex flex-wrap justify-between gap-3 lg:mt-cta-desktop">
                <button type="button" className={secondary} onClick={() => open(3)}>Back to review</button>
                <button type="button" className={primary} onClick={() => open('awaiting')}>View property details</button>
              </div>
            </>}

            {(view === 'received' || view === 'assigned') && (
              <FlowCompletion headingRef={heading} title={view === 'assigned' ? 'Viewing plan reviewed' : 'Management options reviewed'}
                note={view === 'assigned' ? 'No guide has been assigned and no tenant visits have been scheduled.' : 'Your selections are ready to review. No callback has been scheduled.'}
                details={[
                  ['Support', supportName || 'Not selected'],
                  ['Property type', details.type],
                  ['Location', location],
                  ['Services selected', view === 'received' ? selectedServices.join(', ') || supportCount : undefined],
                ]}>
                <button type="button" className={completionSecondary} onClick={() => open(view === 'assigned' ? 'awaiting' : 3)}>Back to review</button>
                {savedRequest ? <Link href="/profile#services" className={completionPrimary}>Open My Services</Link> :
                  <button type="button" className={completionPrimary} onClick={() => {
                    saveManagementApplication({
                      title: details.city ? `${details.type || 'Rental property'} in ${details.city}` : details.type || 'Rental property',
                      location: [details.locality, details.city].filter(Boolean).join(', ') || 'Location not provided',
                      address: location || 'Address not provided', kind: support === 'guide' ? 'Tenant Guide' : 'Full Support',
                      service: support === 'guide' ? 'Tenant Viewing Guide' : `Full Property Care${details.type ? ` (${details.type})` : ''}`,
                    })
                    setSavedRequest(true)
                  }}>Save application in this tab</button>}
              </FlowCompletion>
            )}

            {view === 'awaiting' && <>
              <p className={intro}>Review the property details and confirm safe access and viewing times before arranging a visit.</p>
              <div className={`mt-cta space-y-1 text-sm leading-6 lg:mt-cta-desktop ${panel}`}>
                <p className="font-semibold">{details.type || 'Rental property'}</p>
                <p className="[overflow-wrap:anywhere]">{location || 'Property location not entered'}</p>
              </div>
              <div className="mt-cta flex flex-wrap gap-3 lg:mt-cta-desktop">
                <button type="button" className={secondary} onClick={reset}>{guideOnly ? 'Start a new viewing plan' : 'Back to Property Management'}</button>
                <button type="button" className={primary} onClick={() => open('assigned')}>Finish viewing plan</button>
              </div>
            </>}
          </div>
        </section>
        {view === 0 && <ServiceGuide service={guideOnly ? 'guide' : 'management'} />}
      </main>
    </PageShell>
  )
}
