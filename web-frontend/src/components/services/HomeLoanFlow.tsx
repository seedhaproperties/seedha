'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react'
import { api } from '@/lib/api'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'
import { FlowCompletion, completionPrimary } from '@/components/common/FlowCompletion'
import { ServiceGuide } from '@/components/common/ServiceGuide'

const steps = ['Basic Details', 'Loan Requirements', 'Select a Bank'] as const
const employmentTypes = ['Salaried', 'Self-employed', 'Business'] as const
const banks = ['SBI Bank', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Bank of Baroda'] as const
const tenures = [5, 10, 15, 20, 25, 30] as const
const fieldClass = 'mt-2 min-h-12 w-full rounded-xl border border-seed-line bg-white px-3 py-2 text-sm font-normal text-black placeholder:text-seed-muted focus:border-black'
const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800'
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

function LoanInput({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="block min-w-0 text-sm font-medium">
      {label}
      <input {...props} className={fieldClass} />
    </label>
  )
}

const emptyDetails = {
  name: '', mobile: '', employment: '', income: '', emi: '', address: '',
  amount: '', propertyValue: '', tenure: '', bank: '',
}

export default function HomeLoanFlow() {
  const [liveOffers, setLiveOffers] = useState<any[]>([])
  useEffect(() => {
    api.homeLoans.getOffers().then((rows) => {
      if (Array.isArray(rows) && rows.length > 0) setLiveOffers(rows)
    }).catch(() => {})
  }, [])
  const [step, setStep] = useState(0)
  const [complete, setComplete] = useState(false)
  const [details, setDetails] = useState(emptyDetails)
  const heading = useRef<HTMLHeadingElement>(null)
  const finalStep = step === steps.length - 1

  const update = (key: keyof typeof emptyDetails, value: string) =>
    setDetails((previous) => ({ ...previous, [key]: value }))
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus())

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (finalStep) {
      setDetails({ ...emptyDetails, bank: details.bank, amount: details.amount, tenure: details.tenure })
      setComplete(true)
    } else {
      setStep(step + 1)
    }
    focusHeading()
  }

  return (
    <PageShell>
      <main>
        <section className="border-b border-seed-line bg-seed-paper">
          <div className="mx-auto max-w-[1080px] px-5 pb-6 pt-section lg:px-8 lg:pb-10 lg:pt-section-desktop">
            <Link href="/services" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-seed-line bg-white px-4 text-sm font-medium hover:border-black">
              <DirectionArrow direction="left" /> All services
            </Link>
            <p className="eyebrow mt-8 text-black">Home loan application</p>
            <h1 className="mt-3 max-w-[760px] text-page-title font-medium tracking-[-.045em] lg:text-page-title-desktop">
              A clearer path to your home loan.
            </h1>
            <p className="mt-intro max-w-[700px] text-intro lg:mt-intro-desktop lg:text-intro-desktop">
              Add your basic details, tell us what you need, and choose your preferred bank.
            </p>
          </div>
        </section>

        <section id="service-form" aria-label="Home loan application" tabIndex={-1} className="mx-auto max-w-[1080px] scroll-mt-24 px-5 pb-section pt-6 lg:px-8 lg:pb-section-desktop lg:pt-10">
          <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
            <ol aria-label="Application steps" className="grid h-fit gap-3 rounded-seed-card border border-seed-line bg-white p-4 sm:grid-cols-3 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:grid-cols-1 lg:self-start lg:overflow-y-auto lg:p-5">
              {steps.map((title, index) => {
                const isDone = complete || index < step
                const isCurrent = !complete && index === step
                return (
                  <li key={title} aria-current={isCurrent ? 'step' : undefined} className="flex items-center gap-3">
                    <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium ${isDone || isCurrent ? 'bg-black text-white' : 'border border-seed-line text-seed-muted'}`}>
                      {isDone ? '✓' : `0${index + 1}`}
                    </span>
                    <span className={`text-sm ${isCurrent ? 'font-medium' : 'text-seed-muted'}`}>
                      {title}{isDone && <span className="sr-only">, completed</span>}
                    </span>
                  </li>
                )
              })}
            </ol>

            <div className="min-w-0 rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-9">
              {complete ? (
                <FlowCompletion headingRef={heading} title="Loan preferences reviewed" note="No application has been sent to a lender."
                  details={[
                    ['Preferred bank', details.bank || 'Not selected'],
                    ['Loan amount', details.amount && money.format(Number(details.amount))],
                    ['Preferred tenure', details.tenure && `${details.tenure} years`],
                    ['Status', 'Not submitted'],
                  ]}>
                  <Link href="/services" className={completionPrimary}>Back to services</Link>
                </FlowCompletion>
              ) : (
                <form method="post" noValidate onSubmit={advance}>
                  <p className="eyebrow">Step {step + 1} of {steps.length}</p>
                  <h2 ref={heading} tabIndex={-1} className="mt-2 text-2xl font-medium tracking-[-.025em]">{steps[step]}</h2>
                  {step === 0 && (
                    <div className="mt-7 grid gap-5 sm:grid-cols-2">
                      <LoanInput label="Full name" autoComplete="name" pattern={'.*\\S.*'} value={details.name} onChange={(event) => update('name', event.target.value)} />
                      <LoanInput label="Mobile number" type="tel" autoComplete="tel-national" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} title="Enter a 10-digit mobile number" placeholder="10-digit mobile number" value={details.mobile} onChange={(event) => update('mobile', event.target.value)} />
                      <label className="block text-sm font-medium sm:col-span-2">
                        Employment type
                        <select className={fieldClass} value={details.employment} onChange={(event) => update('employment', event.target.value)}>
                          <option value="">Select employment type</option>
                          {employmentTypes.map((type) => <option key={type}>{type}</option>)}
                        </select>
                      </label>
                      <LoanInput label="Monthly income (₹)" type="number" min={1} step={1} inputMode="numeric" value={details.income} onChange={(event) => update('income', event.target.value)} />
                      <LoanInput label="Existing monthly EMI (₹)" type="number" min={0} step={1} inputMode="numeric" placeholder="Enter 0 if none" value={details.emi} onChange={(event) => update('emi', event.target.value)} />
                      <label className="block text-sm font-medium sm:col-span-2">
                        Property address
                        <textarea className={`${fieldClass} min-h-24`} rows={3} value={details.address} onChange={(event) => update('address', event.target.value)} />
                      </label>
                    </div>
                  )}
                  {step === 1 && (
                    <div className="mt-7 grid gap-5 sm:grid-cols-2">
                      <LoanInput label="Loan amount (₹)" type="number" min={1} step={1} inputMode="numeric" value={details.amount} onChange={(event) => update('amount', event.target.value)} />
                      <LoanInput label="Property value (₹)" type="number" min={1} step={1} inputMode="numeric" value={details.propertyValue} onChange={(event) => update('propertyValue', event.target.value)} />
                      <label className="block text-sm font-medium sm:col-span-2">
                        Preferred tenure
                        <select className={fieldClass} value={details.tenure} onChange={(event) => update('tenure', event.target.value)}>
                          <option value="">Select tenure</option>
                          {tenures.map((years) => <option key={years} value={years}>{years} years</option>)}
                        </select>
                      </label>
                    </div>
                  )}
                  {finalStep && (
                    <fieldset className="mt-6 min-w-0">
                      <legend className="text-sm text-seed-muted">Choose one preferred lender.</legend>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {banks.map((bank) => (
                          <label key={bank} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-seed-line px-4 py-3 text-sm font-medium hover:border-seed-muted has-checked:border-black has-checked:bg-seed-paper">
                            <input type="radio" name="preferred-bank" value={bank} checked={details.bank === bank} onChange={() => update('bank', bank)} className="size-4 shrink-0 accent-black" />
                            {bank}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  <div className="mt-8 border-t border-seed-line pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {step > 0 && (
                        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-seed-line px-4 text-sm font-medium hover:border-black" onClick={() => { setStep(step - 1); focusHeading() }}>
                          <DirectionArrow direction="left" /> Back
                        </button>
                      )}
                      <button type="submit" className={`${actionClass} ml-auto`}>
                        {step === 0 ? 'Continue to Loan Requirements' : step === 1 ? 'Continue to Bank Selection' : 'Review loan preferences'}
                        <DirectionArrow />
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
        {step === 0 && !complete && <ServiceGuide service="loans" />}
      </main>
    </PageShell>
  )
}
