'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { verificationDuration, verificationProgress, type Verification } from '@/lib/service-previews'
import PropertyImage from '@/components/common/PropertyImage'

const card = 'min-w-0 rounded-[22px] border border-[#dfe5da] bg-white p-5 shadow-seed-card sm:p-6'
const muted = 'text-sm leading-6 text-[#505b53]'
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'
const button = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${focus}`
const primary = `${button} w-full bg-[#234638] text-white hover:bg-[#16382a]`
const secondary = `${button} border border-[#c6cbbf] bg-white text-[#234638] hover:bg-[#edf2e8]`
const disclaimer = 'For reference only. This report is not proof of ownership or identity and is not legal advice.'
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
const stamp = (value: number) => `${date.format(value)}, ${time.format(value).toLowerCase()} IST`
const glyphs = {
  shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11ZM9 12l2 2 4-4',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  check: 'm5 12 4 4L19 6', info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-8h.01',
  alert: 'M12 3 2 20h20L12 3Zm0 6v4m0 3h.01', download: 'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
  reviews: 'M3 4h18v13H8l-5 4V4Zm4 5h10m-10 4h7',
  document: 'M6 3h9l4 4v14H6V3Zm8 0v6h5M9 13h7m-7 4h7',
} as const

function Icon({ name }: { name: keyof typeof glyphs }) {
  return <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={glyphs[name]} /></svg>
}

function Card({ title, icon, children }: { title: string; icon?: keyof typeof glyphs; children: ReactNode }) {
  return <section className={card}><h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#234638]">{icon && <Icon name={icon} />}{title}</h3><div className="mt-3">{children}</div></section>
}

function Badge({ children, caution = false }: { children: ReactNode; caution?: boolean }) {
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${caution ? 'bg-[#fff1cc] text-[#65460d]' : 'bg-[#e7f0e5] text-[#234638]'}`}>{children}</span>
}

function Rows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return <dl className="divide-y divide-[#e6eadf]">{rows.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-2.5 text-sm">
    <dt className="text-[#505b53]">{label}</dt><dd className="wrap-anywhere text-right font-medium">{value || 'Not provided'}</dd>
  </div>)}</dl>
}

const stages = [
  ['Request received', 'A verification request starts with the property and owner details.'],
  ['Details cross-checked', 'Compare the declared owner and property details with official records.'],
  ['Owner Verification', 'Check the owner’s identity and authority to rent out the home.'],
  ['Property Verification', 'Match the address and listing details to the available property records.'],
  ['Report ready', 'Review the findings, including anything that still needs confirmation.'],
] as const

const ownerDeclaration = [
  ['Posted as', 'Owner'], ['Ownership', 'Purchased, 2022'], ['Phone Number', '••••••5498'], ['Mail', 'owner@example.invalid'],
  ['Loan on property', 'No loan'], ['Property tax paid', 'Yes'], ['Pending dues', 'None'], ['Litigation', 'None'], ['Previous tenants', 'Two previous tenancies recorded'],
] as const
const ownership = [
  ['2018', 'Built and handed over by the original developer.'],
  ['2022', 'First sale registered to the first owner.'],
  ['2026', 'Transferred to Venkat Rao (current owner).'],
] as const
const conduct = [
  ['Deal completion', 'Completed', 'Previous tenancies were recorded as completed, with move-in dates confirmed.'],
  ['Complaints', 'None reported', 'No unresolved complaints or disputes appear in the illustrated activity.'],
  ['Deposit refunds', 'Settled', 'Previous tenants’ deposit settlements were recorded as complete.'],
] as const
const safety = [
  ['Court cases', 'No matches', 'No matching court-case entries in the records illustrated in this report.'],
  ['Fraud & blacklist', 'No matches', 'No flagged entries appear in the illustrated fraud or blacklist checks.'],
] as const
const legal = [
  ['Title', 'Reviewed', 'Registered title and ownership documents match the listed ownership.'],
  ['Encumbrances (last 3 years)', 'None recorded', 'No liens or mortgages appear in the available entries.'],
  ['Building approvals', 'Reviewed', 'Building permissions and approvals appear in the illustrated records.'],
  ['Disputes', 'None reported', 'No pending litigation or disputes appear in the entries reviewed.'],
] as const
const inspection = [
  ['Physical visit completed', 'Completed', 'Inspected 12 Nov 2026. The photographs match the home shown in the listing.'],
  ['Condition score', 'Good · 8/10', 'The home was observed to be well maintained, with ordinary signs of use.'],
] as const
const rentHistory = [['Current rent', '₹15,000/month'], ['Previous rent', '₹12,000/month'], ['Times listed', '2']] as const
const metrics = [['94%', 'Positive feedback'], ['Less than 2 hrs', 'Average response time'], ['84%', 'On-time performance']] as const
const reviews = [
  ['Ananya S.', '5', '12 Nov 2026', 'Easy to coordinate a visit.', 'The home matched what was listed, and the owner answered our questions.'],
  ['Rohan M.', '4', '3 Nov 2026', 'Clear terms from the start.', 'Move-in was on time and the deposit terms were explained before signing.'],
] as const
const contact = [['Phone & email', 'Verified', 'A one-time code can confirm access to a phone number or email address.']] as const

function Checks({ rows }: { rows: readonly (readonly [string, string, string])[] }) {
  return <ul className="divide-y divide-[#e6eadf]">{rows.map(([title, status, copy]) => <li key={title} className="py-3 first:pt-0 last:pb-0">
    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-semibold">{title}</h4><Badge>{status}</Badge></div>
    <p className={`mt-1 ${muted}`}>{copy}</p>
  </li>)}</ul>
}

function Note({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-2 rounded-xl border border-[#dfe5da] bg-[#f0f4eb] p-4 text-[#234638]"><Icon name="info" /><p className={muted}>{children}</p></div>
}

const tabs = ['Owner background', 'Property history'] as const

function Background({ report }: { report: Verification }) {
  const [tab, setTab] = useState(0)
  const id = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const property = tab === 1
  const declared = report.declared ?? ownerDeclaration
  const rows = property ? declared.filter(([label]) => !['Owner', 'Phone Number', 'Mail'].includes(label)) : declared
  const text = [
    'Seedha Verified process — Verification walkthrough', `${report.title} — ${report.id}`, report.location, tabs[tab],
    'Seedha Trust Score: 92 (Excellent)', '', 'Declared by the owner (unverified)', ...rows.map(([key, value]) => `${key}: ${value}`),
    ...(property ? ['','Ownership history', ...ownership.map(([year, event]) => `${year}: ${event}`), '', 'Legal status', ...legal.map((row) => row.join(' — ')), '', 'Listing & price history', ...rentHistory.map((row) => row.join(': ')), '', 'Property Verification', ...inspection.map((row) => row.join(' — '))]
      : ['', 'Owner: Venkat Rao', 'Identity verification', ...contact.map((row) => row.join(' — ')), '', 'Conduct & behaviour', ...metrics.map((row) => row.join(' — ')), ...conduct.map((row) => row.join(' — ')), '', 'What people say', ...reviews.map((row) => row.join(' — ')), '', 'Legal & safety checks', ...safety.map((row) => row.join(' — '))]),
    '', disclaimer,
  ].join('\n')
  return <>
    <div className={`${card} flex flex-wrap items-center gap-4 border-[#cbdcca] bg-[#f2f7ee]`}>
      <div className="relative grid size-20 shrink-0 place-items-center text-2xl font-semibold text-[#234638]">
        <svg aria-hidden="true" className="absolute inset-0 size-full -rotate-90" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="#c9d8c5" strokeWidth="6" /><circle cx="40" cy="40" r="34" fill="none" pathLength="100" strokeDasharray="92 100" strokeLinecap="round" stroke="#2d6149" strokeWidth="6" /></svg>92
      </div>
      <div className="min-w-0 flex-1 basis-48"><h3 className="text-lg font-semibold text-[#234638]">Seedha Trust Score</h3><p className="mt-0.5 text-sm font-semibold text-[#234638]">Excellent</p><p className={`mt-1 ${muted}`}>An illustrative score based on verified information and available records in this report.</p></div>
    </div>
    <div role="tablist" aria-label="Background report sections" className="grid grid-cols-2 gap-1 rounded-2xl border border-[#dfe5da] bg-white p-1.5">
      {tabs.map((name, index) => <button type="button" key={name} id={`${id}-tab-${index}`} ref={(node) => { tabRefs.current[index] = node }} role="tab" aria-selected={tab === index} aria-controls={`${id}-panel-${index}`} tabIndex={tab === index ? 0 : -1} className={`${button} ${tab === index ? 'bg-[#234638] text-white' : 'text-[#234638] hover:bg-[#edf2e8]'}`} onClick={() => setTab(index)}
        onKeyDown={(event) => {
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : ['ArrowLeft', 'ArrowRight'].includes(event.key) ? 1 - index : null
          if (next === null) return
          event.preventDefault()
          setTab(next)
          tabRefs.current[next]?.focus()
        }}>{name}</button>)}
    </div>
    {tabs.map((name, index) => <div key={name} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} hidden={index !== tab} tabIndex={0} className={`space-y-4 motion-safe:animate-seed-rise ${focus}`}>
      {index === tab && <>
        <Card title="Declared by the owner"><Badge caution>Not verified</Badge><p className={`mt-2 ${muted}`}>Information provided by the owner, separate from the checks shown below.</p><Rows rows={rows} /></Card>
        {property ? <>
          <Card title="Ownership history"><ol className="relative space-y-4 before:absolute before:bottom-5 before:left-[15px] before:top-5 before:w-px before:bg-[#cddccc]">{ownership.map(([year, event], index) => <li key={year} className="relative flex items-start gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e7f0e5] text-sm font-semibold text-[#234638]">{index + 1}</span><div><h4 className="text-sm font-semibold">{year}</h4><p className={muted}>{event}</p></div></li>)}</ol></Card>
          <Card title="Legal status" icon="shield"><Checks rows={legal} /></Card>
          <Card title="Listing & price history" icon="document"><Rows rows={rentHistory} /></Card>
          <Card title="Property Verification" icon="check"><Checks rows={inspection} /></Card>
        </> : <>
          <Card title="Owner profile"><div className="flex flex-wrap items-center gap-3">
            <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e7f0e5] font-semibold text-[#234638]"><PropertyImage src="/images/sunridge-owner.png" alt="Illustrative owner portrait" fill sizes="64px" className="object-cover" /></div>
            <div className="min-w-0 flex-1 basis-32"><h4 className="font-semibold">Venkat Rao</h4><p className={muted}>Male · Birth year 1984</p></div><Badge>Verified profile</Badge>
          </div></Card>
          <Card title="Identity verification" icon="shield"><Checks rows={contact} /></Card>
          <Card title="Conduct & behaviour on Seedha"><dl className="mb-4 grid grid-cols-3 gap-1.5 sm:gap-3">{metrics.map(([value, label]) => <div key={label} className="flex min-w-0 flex-col-reverse gap-1 rounded-xl bg-[#f0f4eb] p-2 sm:p-3"><dt className="wrap-anywhere text-sm text-[#505b53]">{label}</dt><dd className="wrap-anywhere text-sm font-semibold text-[#234638] sm:text-base">{value}</dd></div>)}</dl><Checks rows={conduct} /></Card>
          <Card title="What people say" icon="reviews"><ul className="space-y-2">{reviews.map(([name, stars, when, quote, details]) => <li key={name} className="rounded-xl border border-[#dfe5da] p-3"><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold">{name} <span className="ml-1 text-[#65460d]" aria-label={`${stars} out of 5 stars`}>★ {stars}/5</span></span><span className="text-[#505b53]">{when}</span></div><p className="mt-2 text-sm font-medium">{quote}</p><p className={muted}>{details}</p></li>)}</ul></Card>
          <Card title="Legal & safety checks" icon="shield"><Checks rows={safety} /></Card>
        </>}
        <Note>{disclaimer}</Note>
        <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download={`${report.id}-${property ? 'property-history' : 'owner-background'}.txt`} className={primary}><Icon name="download" /> Download report</a>
      </>}
    </div>)}
  </>
}

export function VerificationReport({ report, onBack, headingLevel = 'h1' }: { report: Verification; onBack: () => void; headingLevel?: 'h1' | 'h2' }) {
  const [now, setNow] = useState(report.started ?? report.requested)
  const [background, setBackground] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const Heading = headingLevel
  useEffect(() => {
    const start = report.started
    if (start === undefined) return
    const update = () => {
      const timestamp = Date.now()
      setNow(timestamp)
      if (timestamp - start >= verificationDuration) window.clearInterval(timer)
    }
    const timer = window.setInterval(update, 500)
    update()
    return () => window.clearInterval(timer)
  }, [report.started])
  const done = verificationProgress(report, now)
  const complete = done === stages.length
  useEffect(() => { heading.current?.focus() }, [background, report.id])
  const subtitle = background ? 'Background Details' : complete ? 'Verification Report' : 'Verification in progress'
  const completedAt = report.started === undefined ? report.requested : report.started + verificationDuration
  const declared = report.declared ?? [['Submitted by', 'New rental home'], ...ownerDeclaration.slice(0, 4)]
  return <div className="space-y-4 text-[#1e2f26]">
    <div className="rounded-[22px] bg-[#234638] p-5 text-white sm:p-7">
      <button type="button" className={`${button} -ml-2 px-2 text-white hover:bg-white/10 focus-visible:outline-white`} onClick={() => background ? setBackground(false) : onBack()}>← {background ? 'Verification Report' : 'Back'}</button>
      <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#e0efda]"><Icon name="shield" /> Seedha Verified · Verification walkthrough</p>
      <Heading ref={heading} tabIndex={-1} className="mt-2 scroll-mt-28 text-3xl font-semibold tracking-tight sm:text-4xl">{subtitle}</Heading>
      <p className="mt-2 wrap-anywhere text-sm text-[#e0efda]">{report.title} – {report.id}{report.location && ` · ${report.location}`}</p>
    </div>
    {background ? <Background report={report} /> : <>
      <div key={subtitle} className="space-y-4 motion-safe:animate-seed-rise">
        {complete ? <Card title="Verification Completed" icon="alert"><p role="status" className={muted}>Completed {stamp(completedAt)}</p></Card> : <Card title="Report within 24 hours" icon="clock">
          <p className="font-semibold">Target time: {stamp(report.requested + 86_400_000)}</p>
          <div role="progressbar" aria-label="Verification progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={5} className="mt-4 grid h-2 grid-cols-5 gap-1 overflow-hidden rounded-full bg-[#e6eddf]">
            {stages.map(([title], index) => <span aria-hidden key={title} className={`rounded-full motion-safe:transition-colors ${index < done ? 'bg-[#326449]' : index === done ? 'bg-[#91ad8b] motion-safe:animate-pulse' : ''}`} />)}
          </div>
          <p className={`mt-3 ${muted}`}>Follow each stage to see how owner and property details are checked.</p>
        </Card>}
        <Card title="Verification progress"><ol className="relative space-y-1 before:absolute before:bottom-6 before:left-[17px] before:top-4 before:w-px before:bg-[#cddccc]">
          {stages.map(([title, description], index) => {
            const finished = index < done
            const active = index === done
            return <li aria-current={active ? 'step' : undefined} key={title} className={`relative flex gap-3 rounded-xl py-2.5 ${active ? 'bg-[#f0f5eb]' : ''}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${finished ? 'bg-[#234638] text-white' : active ? 'bg-[#dfeedd] text-[#234638] ring-2 ring-[#8daa85]' : 'border border-[#c6d1c2] bg-white text-[#505b53]'}`}>{finished ? <Icon name="check" /> : active ? <Icon name="clock" /> : index + 1}</span>
              <div className="min-w-0 flex-1 pr-2"><div className="flex flex-wrap items-center justify-between gap-1.5"><h4 className="font-semibold">{title}</h4>{(finished || active) && <Badge>{finished ? 'Done' : 'In progress now'}</Badge>}</div><p className={`mt-1 ${muted}`}>{description}</p></div>
            </li>
          })}
        </ol></Card>
      </div>
      {complete ? <>
        <Card title="Verification Summary" icon="shield"><p className={muted}>See how identity, ownership and property history findings are organised in a verification report.</p></Card>
        <button type="button" className={primary} onClick={() => setBackground(true)}>View Full report</button>
        <Note>{disclaimer}</Note>
      </> : <>
        <Card title="Details declared by the owner"><Rows rows={declared} /></Card>
        <Note>The full walkthrough takes about a minute.</Note>
      </>}
    </>}
    <footer className="flex flex-wrap items-center justify-center gap-2 py-3 text-center text-sm font-medium text-[#234638]"><Icon name="shield" /> Seedha Verified process{background && <span className="w-full text-[#505b53]">{disclaimer}</span>}</footer>
  </div>
}
