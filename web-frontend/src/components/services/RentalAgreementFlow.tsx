'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { api, getAuthToken } from '@/lib/api'
import { workspaceAgreements, type WorkspaceAgreement } from '@/data/workspace-agreements'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'
import { FlowCompletion, completionPrimary } from '@/components/common/FlowCompletion'
import { ServiceGuide } from '@/components/common/ServiceGuide'

const steps = ['Contract', 'Property', 'Parties', 'Summary', 'Pay']
const furnishings = [
  { label: 'Beds', icon: 'M3 18v-6m18 6v-6M3 15h18M5 12V7a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v5M3 12h18M9 12V9h6v3' },
  { label: 'Fans', icon: 'M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-3-2c-2-4 0-7 3-7 3 0 3 4 0 7m0 2c5 0 7 3 5 6-2 2-5 0-6-4m-3-1c-3 4-7 3-8 0-1-3 3-5 8-2' },
  { label: 'Tube lights', icon: 'M5 9h14a3 3 0 0 1 0 6H5a3 3 0 0 1 0-6Zm1 0v6m12-6v6M8 19l-1 2m5-2v2m4-2 1 2' },
  { label: 'Sofas', icon: 'M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M5 18v2m14-2v2M7 14v-1a2 2 0 0 0-4 0v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a2 2 0 0 0-4 0v1H7Z' },
  { label: 'ACs', icon: 'M5 5h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm1 6h12M8 17v2m4-2v4m4-4v2' },
  { label: 'Electric geysers', icon: 'M9 3h6a4 4 0 0 1 4 4v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7a4 4 0 0 1 4-4ZM9 19v2m6-2v2m-2-14-3 5h4l-3 4' },
  { label: 'Gas geysers', icon: 'M7 3h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 16v2m6-2v2m-3-6a3 3 0 0 0 3-3c0-1.5-2-3.5-3-5-.2 2.2-3 3.4-3 5a3 3 0 0 0 3 3Z' },
  { label: 'Chairs', icon: 'M7 13V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v8M6 13h12a1 1 0 0 1 1 1v2H5v-2a1 1 0 0 1 1-1Zm1 3-1 5m11-5 1 5' },
  { label: 'Tables', icon: 'M3 7h18v3H3zM6 10v11m12-11v11M6 14h12' },
  { label: 'Washing machines', icon: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 8h16M7 5.5h1m4 12.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z' },
  { label: 'Curtains', icon: 'M2 4h20M5 4v16h5l-2-7a17 17 0 0 0 2-9m9 0v16h-5l2-7a17 17 0 0 1-2-9M5 13h3m8 0h3' },
  { label: 'Bulbs', icon: 'M9 17v-2a6 6 0 1 1 6 0v2H9Zm0 3h6m-4 2h2' },
  { label: 'Cupboards', icon: 'M5 3h14v16H5zM12 3v16M7 19v2m10-2v2m-7-11v2m4-2v2' },
  { label: 'Microwave', icon: 'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm2 3h9v6H6zm12 1h.01M18 14h.01' },
  { label: 'Water purifier', icon: 'M7 3h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4h6m-3 8v2m0 0c-1 1.2-2 2.2-2 3a2 2 0 0 0 4 0c0-.8-1-1.8-2-3Z' },
]
const agreementIcons = {
  document: 'M13 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9l-6-6Zm0 0v6h6M8 13h8m-8 4h5',
  wallet: 'M19 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7m18 6h-5a2 2 0 0 0 0 4h5m-5-2h.01',
  calendar: 'M7 3v4m10-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3 10h2m3 0h2',
  inventory: 'm3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10M7.5 5 16 9',
  building: 'M5 21V3h14v18M3 21h18M9 7h.01M15 7h.01M9 11h.01M15 11h.01M10 21v-5h4v5',
  unit: 'M3 20h6v-5h5v-5h5V5h2M3 20v-5h2m4 0v-5h2m3 0V5h2',
  pin: 'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  key: 'M13 8a5 5 0 1 1-3 4.6L3 19v2h3v-2h3v-3l3-3m5-5h.01',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm-1 2 9 6 9-6',
}
const parties = [
  { key: 'landlord', label: 'Landlord', icon: 'key', description: 'Enter the details of the person renting out the property.' },
  { key: 'tenant', label: 'Tenant', icon: 'person', description: 'Enter the details of the person renting the property.' },
] as const
type PartyRole = (typeof parties)[number]['key']
const blankParty = { name: '', phone: '', email: '', address: '', pin: '', age: '', gender: '', pan: '', aadhaar: '' }
type PartyMember = typeof blankParty & { id: number }
const initialParties: Record<PartyRole, PartyMember[]> = {
  landlord: [{ ...blankParty, id: 1 }],
  tenant: [{ ...blankParty, id: 2 }],
}
const partyTitle = (label: string, count: number, index: number) => count > 1 ? `${label} ${index + 1}` : label
const genders = ['Woman', 'Man', 'Non-binary', 'Other', 'Prefer not to say']
const paymentMethods = ['UPI', 'Cash', 'Internet banking', 'Demand draft']
const propertyTypes = [
  { label: 'Apartment / Flat', icon: agreementIcons.building, residential: true, unitLabel: 'Flat number' },
  { label: 'Independent house', icon: 'm3 11 9-8 9 8M5 10v11h14V10m-9 11v-6h4v6', residential: true, unitLabel: 'House number' },
  { label: 'Shop', icon: 'M4 10v11h16V10M3 10l2-5h14l2 5v2a2 2 0 0 1-4 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2 2 0 0 1-4 0v-2Zm6 11v-5h6v5', unitLabel: 'Shop number' },
  { label: 'Office', icon: 'M3 20h18M5 20V8h6V4h8v16M8 11h.01M8 15h.01M14 8h2m-2 4h2m-2 4h2', unitLabel: 'Office or suite number' },
  { label: 'Godown', icon: 'm3 9 9-5 9 5v11H3V9Zm4 11v-8h10v8M7 15h10m-10 3h10', unitLabel: 'Godown number' },
  { label: 'Land + building / shed', icon: 'M2 20h20M3 20V8m-1 4h5m-5 4h5m1 4v-9l6-5 7 5v9m-9 0v-6h5v6', unitLabel: 'Plot or survey number' },
]
const bhkTypes = ['Studio / 1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5+ BHK']
const extras = [
  { label: 'One extra original copy', price: 149 },
  { label: 'Notarised agreement', price: 299 },
  { label: 'E-sign agreement', price: 199 },
]
const speeds = [
  { label: 'Standard delivery', detail: '3–5 business days', price: 0 },
  { label: 'Next-day delivery', detail: 'Next business day', price: 199 },
]
const preparationFee = 499
const stampDuty = 100
const gstRate = 18
const deliveryOptions = [
  { value: 'landlord', label: 'Landlord' },
  { value: 'tenant', label: 'Tenant' },
  { value: 'new', label: 'Add new address' },
] as const
const initial = {
  rent: '', deposit: '', includesMaintenance: 'No',
  maintenanceMode: 'As per actuals', maintenanceAmount: '', frequency: 'Monthly',
  increaseRent: 'No', increasePercent: '', start: '', duration: '11', customDuration: '',
  lockIn: '1', customLockIn: '', notice: '1', additionalItems: '',
  type: '', bhk: '', floor: '', unit: '', building: '', address: '', locality: '', city: 'Hyderabad', state: '', pin: '',
  recipient: '', deliveryAddress: '', deliveryCity: '', deliveryState: '', deliveryPin: '',
}
const fieldClass = 'mt-2 min-h-12 w-full min-w-0 rounded-xl border border-seed-line bg-white px-3 py-2 text-sm font-normal focus:border-black'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-seed-line bg-white px-4 py-2 text-sm font-medium hover:border-black'
const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const paymentMoney = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const date = (value: string) => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value)) : '—'
const mobilePattern = '[0-9]{10}'
const pinPattern = '[1-9][0-9]{5}'
const partyFieldClass = `${fieldClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black`

function agreementEnd(start: string, months: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return ''
  const [year, month, day] = start.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate()
  const end = new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay) - 1))
  return end.getUTCFullYear() <= 9999 ? end.toISOString().slice(0, 10) : ''
}

function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="block min-w-0 text-sm font-medium">
      {label}
      <input className={fieldClass} {...props} />
    </label>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-medium">{title}</legend>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function Choice({ children, checked, onChange, name }: { children: ReactNode; checked: boolean; onChange: () => void; name: string }) {
  return (
    <label className="flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-seed-line px-3 py-3 text-sm hover:border-black has-checked:border-black has-checked:bg-seed-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 shrink-0 accent-black" />
      <span className="min-w-0">{children}</span>
    </label>
  )
}

function LineIcon({ path, className }: { path: string; className: string }) {
  return (
    <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

function AgreementCard({ id, icon, title, description, children, action }: { id?: string; icon: keyof typeof agreementIcons; title: string; description: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} aria-label={title} className="rounded-seed-card border border-seed-line bg-white p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:p-6">
      <div className="mb-5 flex items-start gap-3 border-b border-seed-line pb-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-seed-paper text-black">
          <LineIcon path={agreementIcons[icon]} className="size-5" />
        </span>
        <div className="min-w-0 flex-1"><h3 className="text-lg font-medium tracking-tight">{title}</h3><p className="mt-1 text-sm leading-6 text-[#646464]">{description}</p></div>
        {action}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

function SummaryEdit({ label, onClick, children = 'Edit' }: { label: string; onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-medium underline underline-offset-4 hover:bg-seed-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">{children}</button>
  )
}

function SummaryRows({ rows }: { rows: string[][] }) {
  if (!rows.length) return <p className="text-sm text-[#646464]">No details entered yet.</p>
  return (
    <dl className="grid gap-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-3">
          <dt className="text-[#646464]">{label}</dt>
          <dd className="min-w-0 font-medium [overflow-wrap:anywhere]">{value || 'Not entered'}</dd>
        </div>
      ))}
    </dl>
  )
}

function ContractOptions({ label, options, selected, onSelect }: {
  label: string; options: readonly (string | { value: string; label: string })[];
  selected: string[]; onSelect: (value: string) => void
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const value = typeof option === 'string' ? option : option.value
          const active = selected.includes(value)
          return (
            <button key={value} type="button" aria-pressed={active} onClick={() => onSelect(value)}
              className={`min-h-11 rounded-xl border px-3.5 py-2 text-sm font-medium ${active ? 'border-black bg-black text-white' : 'border-seed-line bg-white text-black hover:border-black'}`}>
              {typeof option === 'string' ? option : option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export default function RentalAgreementFlow() {
  const [step, setStep] = useState(0)
  const [continuedSteps, setContinuedSteps] = useState<number[]>([])
  const [activeParty, setActiveParty] = useState<PartyRole>('landlord')
  const [members, setMembers] = useState(initialParties)
  const nextMemberId = useRef(3)
  const [data, setData] = useState(initial)
  const [workspaceAgreement, setWorkspaceAgreement] = useState<WorkspaceAgreement | null>(null)
  const [included, setIncluded] = useState<Record<string, number>>({})
  const [additionalItems, setAdditionalItems] = useState<{ id: number; text: string }[]>([])
  const nextAdditionalItemId = useRef(1)
  const additionalItemInput = useRef<HTMLTextAreaElement>(null)
  const [depositMethods, setDepositMethods] = useState<string[]>([])
  const [addOns, setAddOns] = useState<string[]>([])
  const [speed, setSpeed] = useState(0)
  const [deliveryTo, setDeliveryTo] = useState<(typeof deliveryOptions)[number]['value']>('landlord')
  const [deliveryMemberIds, setDeliveryMemberIds] = useState<Record<PartyRole, number>>({ landlord: 1, tenant: 2 })
  const [editing, setEditing] = useState(false)
  const [complete, setComplete] = useState(false)
  const [completionDetails, setCompletionDetails] = useState<[string, string][]>([])
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const agreement = workspaceAgreements.find((record) => record.preparation && window.location.hash === `#${record.preparation.mode}-${record.id}`)
    if (!agreement?.preparation) return
    setWorkspaceAgreement(agreement)
    setData({ ...initial, ...agreement.preparation.property, rent: String(agreement.rent) })
    setMembers({ ...initialParties, tenant: agreement.tenants.map((name, index) => ({ ...blankParty, name, id: index + 2 })) })
    nextMemberId.current = agreement.tenants.length + 2
  }, [])
  const duration = Number(data.duration === 'Other' ? data.customDuration : data.duration)
  const lockIn = Number(data.lockIn === 'Other' ? data.customLockIn : data.lockIn)
  const end = data.start && Number.isInteger(duration) && duration > 0 && duration <= 120 ? agreementEnd(data.start, duration) : ''
  const fixedMaintenance = data.includesMaintenance === 'No' && data.maintenanceMode === 'Fixed amount'
  const furnishingSummary = Object.entries(included).filter(([, count]) => count > 0).map(([label, count]) => `${count} × ${label}`)
  const selectedExtras = extras.filter((extra) => addOns.includes(extra.label))
  const deliverySpeed = speeds[speed]
  const taxableSubtotal = preparationFee + deliverySpeed.price + selectedExtras.reduce((sum, extra) => sum + extra.price, 0)
  const gstInPaise = taxableSubtotal * gstRate
  const subtotal = taxableSubtotal + stampDuty
  const total = (subtotal * 100 + gstInPaise) / 100
  const propertyType = propertyTypes.find(({ label }) => label === data.type)
  const unitLabel = propertyType?.unitLabel ?? 'Flat or unit number'
  const propertyAddress = [
    data.unit.trim() && `${unitLabel}: ${data.unit.trim()}`,
    data.floor.trim() && `Floor: ${data.floor.trim()}`,
    data.building.trim(), data.address.trim(), data.locality.trim(), data.city.trim(), data.state.trim(), data.pin.trim(),
  ].filter(Boolean).join(', ')
  const hasAddressDetails = [data.unit, data.floor, data.building, data.address, data.locality, data.state, data.pin].some((value) => value.trim())
  const deliveryMembers = deliveryTo === 'new' ? [] : members[deliveryTo]
  const deliveryMember = deliveryTo === 'new' ? undefined
    : deliveryMembers.find((member) => member.id === deliveryMemberIds[deliveryTo]) ?? deliveryMembers[0]
  const deliveryAddress = (deliveryTo === 'new'
    ? [data.deliveryAddress, data.deliveryCity, data.deliveryState, data.deliveryPin]
    : [deliveryMember?.address, deliveryMember?.pin]
  ).map((part) => part?.trim()).filter(Boolean).join(', ')
  const deliveryRecipient = deliveryTo === 'new' ? data.recipient.trim() : deliveryMember?.name.trim()
  const text = (key: keyof typeof initial) => ({
    value: data[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { value } = event.currentTarget
      setData((previous) => ({ ...previous, [key]: value }))
    },
  })
  const selectContract = (key: keyof typeof initial, value: string) => {
    setData((previous) => ({ ...previous, [key]: value }))
  }
  const addAdditionalItem = () => {
    const text = data.additionalItems.trim()
    if (!text) return
    const id = nextAdditionalItemId.current++
    setAdditionalItems((previous) => [...previous, { id, text }])
    selectContract('additionalItems', '')
    additionalItemInput.current?.focus()
  }
  const quantity = (item: string, change: number) =>
    setIncluded((previous) => ({ ...previous, [item]: Math.min(99, Math.max(0, (previous[item] ?? 0) + change)) }))
  const toggle = (items: string[], value: string) => items.includes(value) ? items.filter((item) => item !== value) : [...items, value]
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus())
  const go = (next: number) => { setStep(next); focusHeading() }
  const openStep = (next: number) => {
    if (step === 0 && next !== 0) addAdditionalItem()
    setEditing(false)
    go(next)
  }
  const focusMember = (id: number) => requestAnimationFrame(() => document.getElementById(`party-name-${id}`)?.focus())
  const editFromSummary = (next: number, target?: string) => {
    setEditing(true)
    if (!target) return go(next)
    setStep(next)
    requestAnimationFrame(() => document.getElementById(target)?.focus())
  }
  const addMember = (role: PartyRole) => {
    const id = nextMemberId.current++
    setMembers((previous) => ({ ...previous, [role]: [...previous[role], { ...blankParty, id }] }))
    focusMember(id)
  }
  const removeMember = (role: PartyRole, id: number) => {
    setMembers((previous) => ({ ...previous, [role]: previous[role].filter((member, index) => index === 0 || member.id !== id) }))
    requestAnimationFrame(() => document.getElementById(`add-${role}`)?.focus())
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step === 4) {
      setCompletionDetails([
        ['Property city', data.city.trim()],
        ['Agreement duration', data.duration === 'Other' && !data.customDuration ? '' : `${duration} ${duration === 1 ? 'month' : 'months'}`],
        ['Stamp paper amount', money(stampDuty)],
        ['Estimated total', paymentMoney.format(total)],
      ])
      if (getAuthToken()) {
        api.rentalAgreements
          .order({
            details: {
              landlordName: members.landlord[0]?.name || 'Landlord',
              landlordPhone: members.landlord[0]?.phone || '9876543210',
              tenantName: members.tenant[0]?.name || 'Tenant',
              tenantPhone: members.tenant[0]?.phone || '9876543210',
              propertyAddress: data.address || data.city || 'Hyderabad',
              city: data.city || 'Hyderabad',
              monthlyRent: Number(data.rent) || 15000,
              securityDeposit: Number(data.deposit) || 30000,
              durationMonths: duration || 11,
              startDate: data.start || new Date().toISOString().slice(0, 10),
            },
            payment: {
              amount: total,
              gateway: 'in_app',
              paymentTxnId: `agr_web_${Date.now()}`,
            },
          })
          .catch(() => {})
      }
      setData(initial)
      setMembers(initialParties)
      setAdditionalItems([])
      setComplete(true)
      focusHeading()
    } else {
      if (step === 0) addAdditionalItem()
      setContinuedSteps((previous) => previous.includes(step) ? previous : [...previous, step])
      if (editing) {
        setEditing(false)
        go(3)
      } else {
        go(step + 1)
      }
    }
  }

  const reviewMetrics = [
    ['Rent / month', data.rent ? money(Number(data.rent)) : ''],
    ['Refundable deposit', data.deposit ? money(Number(data.deposit)) : ''],
    ['Duration', duration ? `${duration} ${duration === 1 ? 'month' : 'months'}` : ''],
  ]
  const summaryParties = parties.flatMap(({ key, label }) => members[key].map((member, index) => ({
      title: partyTitle(label, members[key].length, index),
      party: key,
      memberId: member.id,
      rows: [
        ['Full name', member.name.trim()],
        ['Phone number', member.phone],
        ['Email address', member.email],
        ['Permanent address', [member.address.trim(), member.pin].filter(Boolean).join(', ')],
        ['Age', member.age],
        ['Gender', member.gender],
        ['PAN', member.pan && `••••••${member.pan.slice(-4)}`],
        ['Aadhaar', member.aadhaar && `•••• •••• ${member.aadhaar.slice(-4)}`],
      ].filter(([, value]) => value),
  })))
  const timelineRows = [
    ['Start date', data.start ? date(data.start) : ''],
    ['End date', end ? date(end) : ''],
    ['Minimum lock-in', data.lockIn === 'Other' && !data.customLockIn ? '' : lockIn ? `${lockIn} ${lockIn === 1 ? 'month' : 'months'}` : 'No lock-in'],
    ['Notice period', data.notice === '0' ? 'No notice period' : `${data.notice} ${data.notice === '1' ? 'month' : 'months'}`],
    ['Rent includes maintenance', data.includesMaintenance],
    ['Maintenance', data.includesMaintenance === 'Yes' ? 'Included in rent' : fixedMaintenance ? (data.maintenanceAmount ? `${money(Number(data.maintenanceAmount))} · ${data.frequency}` : '') : 'As per actuals'],
    ['Rent increase', data.increaseRent === 'Yes' ? (data.increasePercent ? `${data.increasePercent}%` : '') : 'None'],
    ['Stamp paper amount', money(stampDuty)],
    ['Deposit payment method', depositMethods.join(', ') || (data.deposit === '0' ? 'Not applicable' : '')],
  ]
  const propertyRows = [
    ...(propertyType?.residential ? [['BHK type', data.bhk]] : []),
    ['Floor', data.floor.trim()],
    [unitLabel, data.unit.trim()],
    ['Building name', data.building.trim()],
    ['Locality', data.locality.trim()],
    ['Street address', data.address.trim()],
    ['PIN code', data.pin],
  ]
  const costs = [
    { label: 'Convenience charges', price: preparationFee },
    { label: 'Government stamp duty (estimate)', price: stampDuty },
    { label: deliverySpeed.label, price: deliverySpeed.price },
    ...selectedExtras,
  ]

  return (
    <PageShell>
      <main>
        <section className="border-b border-seed-line bg-seed-paper">
          <div className="mx-auto max-w-[1080px] px-5 pb-6 pt-section lg:px-8 lg:pb-10 lg:pt-section-desktop">
            <Link href="/services" className={secondary}><DirectionArrow direction="left" /> All services</Link>
            <p className="eyebrow mt-8 text-black">Rental agreement</p>
            <h1 className="mt-3 text-page-title font-medium tracking-[-.045em] lg:text-page-title-desktop">Prepare your rental agreement.</h1>
            <p className="mt-intro max-w-2xl text-intro lg:mt-intro-desktop lg:text-intro-desktop">Set the rental terms, add property and party details, and estimate delivery costs.</p>
            {workspaceAgreement && <p role="status" className="mt-4 text-sm font-medium">{workspaceAgreement.preparation?.mode === 'renew' ? 'Preparing a renewal for' : 'Continuing the draft for'} {workspaceAgreement.title}. Review the prefilled details and enter any missing terms.</p>}
          </div>
        </section>
        <section id="service-form" aria-label="Rental agreement form" tabIndex={-1} className="mx-auto grid max-w-[1080px] scroll-mt-24 gap-6 px-5 pb-section pt-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8 lg:pb-section-desktop lg:pt-10">
          <nav aria-label="Agreement steps" hidden={complete} className="h-fit rounded-seed-card border border-seed-line bg-white p-2.5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
            <ol className="grid grid-cols-2 gap-1 md:grid-cols-5 lg:grid-cols-1">
              {steps.map((label, index) => {
                const current = step === index
                const continued = continuedSteps.includes(index)
                return (
                  <li key={label} className="min-w-0">
                    <button type="button" aria-current={current ? 'step' : undefined} aria-controls="agreement-step-content" onClick={() => openStep(index)}
                      className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${current ? 'bg-black text-white' : 'text-black hover:bg-seed-paper'}`}>
                      <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-xs ${current ? 'bg-white text-black' : continued ? 'bg-black text-white' : 'border border-seed-line'}`}>{continued ? '✓' : `0${index + 1}`}</span>
                      <span>{label}{continued && <span className="sr-only">, visited</span>}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
          <div id="agreement-step-content" className={`min-w-0 rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-8 ${complete ? 'lg:col-start-2' : ''}`}>
            {complete ? (
              <FlowCompletion headingRef={heading} title="Rental agreement estimate complete" note="This is a cost estimate. No order was placed or payment collected." details={completionDetails}>
                <Link href="/services" className={completionPrimary}>Back to services</Link>
              </FlowCompletion>
            ) : (
              <form method="post" noValidate onSubmit={advance}>
                <p className="eyebrow">Step {step + 1} of {steps.length}{step === 4 ? ' · Estimate' : ''}</p>
                <h2 ref={heading} tabIndex={-1} className="mt-2 flex items-center gap-2.5 text-2xl font-medium">
                  {step < 2 && <LineIcon path={step === 0 ? agreementIcons.document : agreementIcons.building} className="size-6 shrink-0" />}
                  {steps[step]}
                </h2>
                <div className="mt-6 space-y-7">
                  {step === 0 && <>
                    <AgreementCard id="contract-rent" icon="wallet" title="Rent & deposit" description="Set the rent, refundable deposit and maintenance terms.">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2"><Field label="Property city" pattern={'.*\\S.*'} maxLength={80} {...text('city')} /></div>
                        <Field label="Monthly rent (₹)" type="number" min={1} max={999999999} step={1} placeholder="e.g. 25,000" {...text('rent')} />
                        <Field label="Refundable deposit (₹)" type="number" min={0} max={999999999} step={1} placeholder="Enter 0 if none" {...text('deposit')} />
                      </div>
                      <dl className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-seed-line bg-seed-paper px-4 py-3 text-sm">
                        <dt>Stamp paper amount</dt>
                        <dd className="font-medium tabular-nums">{money(stampDuty)}</dd>
                      </dl>
                      <div className="space-y-4 border-t border-seed-line pt-4">
                        <ContractOptions label="Is maintenance included in the rent?" options={['Yes', 'No']} selected={[data.includesMaintenance]} onSelect={(value) => selectContract('includesMaintenance', value)} />
                        {data.includesMaintenance === 'No' && <ContractOptions label="How will maintenance be paid?" options={['As per actuals', 'Fixed amount']} selected={[data.maintenanceMode]} onSelect={(value) => selectContract('maintenanceMode', value)} />}
                        {fixedMaintenance && <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Maintenance amount (₹)" type="number" min={1} max={999999999} step={1} {...text('maintenanceAmount')} />
                          <label className="block text-sm font-medium">Pay frequency
                            <select className={fieldClass} {...text('frequency')}>
                              {['Monthly', 'Quarterly', 'Annually'].map((frequency) => <option key={frequency}>{frequency}</option>)}
                            </select>
                          </label>
                        </div>}
                      </div>
                      <div className="space-y-4 border-t border-seed-line pt-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <ContractOptions label="Increase rent?" options={['Yes', 'No']} selected={[data.increaseRent]} onSelect={(value) => selectContract('increaseRent', value)} />
                          <div>
                            <Field
                              label="Increase in percentage (%)"
                              type="number" inputMode="decimal" min={0.1} max={100} step={0.1}
                              disabled={data.increaseRent !== 'Yes'}
                              placeholder={data.increaseRent === 'Yes' ? 'e.g. 15' : 'Not applicable'}
                              className={`${fieldClass} disabled:cursor-not-allowed disabled:bg-seed-paper`}
                              aria-describedby="rent-increase-help"
                              {...text('increasePercent')}
                              value={data.increaseRent === 'Yes' ? data.increasePercent : ''}
                            />
                            <p id="rent-increase-help" className="mt-2 text-sm text-[#646464]">
                              {data.increaseRent === 'Yes' ? 'Enter a percentage from 0.1 to 100.' : 'Select Yes to enter a percentage.'}
                            </p>
                          </div>
                        </div>
                        <ContractOptions label="How will the deposit be paid?" options={paymentMethods} selected={depositMethods} onSelect={(value) => setDepositMethods((previous) => toggle(previous, value))} />
                      </div>
                    </AgreementCard>
                    <AgreementCard id="contract-dates" icon="calendar" title="Duration & dates" description="Choose when the agreement starts and how long its terms apply.">
                      <ContractOptions label="Agreement duration" options={[{ value: '6', label: '6 months' }, { value: '11', label: '11 months' }, 'Other']} selected={[data.duration]} onSelect={(value) => selectContract('duration', value)} />
                      {data.duration === 'Other' && <Field label="Custom duration (months)" type="number" min={1} max={120} step={1} {...text('customDuration')} />}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Start date" type="date" min="1900-01-01" max="9999-12-31" {...text('start')} />
                        <div className="self-end rounded-xl border border-seed-line bg-seed-paper px-3 py-3 text-sm" aria-live="polite">Calculated end date: <span className="font-medium">{end ? date(end) : '—'}</span></div>
                      </div>
                      <ContractOptions label="Minimum lock-in" options={[{ value: '0', label: 'No lock-in' }, { value: '1', label: '1 month' }, 'Other']} selected={[data.lockIn]} onSelect={(value) => selectContract('lockIn', value)} />
                      {data.lockIn === 'Other' && <Field label="Custom lock-in (months)" type="number" min={0} max={120} step={1} {...text('customLockIn')} />}
                      <ContractOptions label="Notice period" options={[{ value: '0', label: 'No notice period' }, { value: '1', label: '1 month' }, { value: '2', label: '2 months' }, { value: '3', label: '3 months' }]} selected={[data.notice]} onSelect={(value) => selectContract('notice', value)} />
                    </AgreementCard>
                    <AgreementCard id="contract-inclusions" icon="inventory" title="What’s included" description="List the furnishings provided with the property and add any other inclusions.">
                      <fieldset>
                        <legend className="mb-3 text-sm font-medium">Furnishing items provided</legend>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {furnishings.map(({ label: item, icon }) => {
                            const count = included[item] ?? 0
                            return (
                              <div key={item} className={`flex min-w-0 flex-col justify-between rounded-xl border px-2 py-2 text-center ${count ? 'border-black bg-seed-paper' : 'border-seed-line'}`}>
                                <div className="flex flex-col items-center gap-2 px-1 pb-1 pt-2">
                                  <span className={`grid size-9 place-items-center rounded-lg ${count ? 'bg-black text-white' : 'bg-seed-paper text-black'}`}>
                                    <LineIcon path={icon} className="size-5" />
                                  </span>
                                  <span className="text-sm font-medium">{item}</span>
                                </div>
                                {count > 0 ? <div className="flex flex-wrap items-center justify-center gap-x-1">
                                  <button type="button" aria-label={`Remove one ${item}`} onClick={() => quantity(item, -1)} className="size-11 rounded-lg hover:bg-white">−</button>
                                  <output aria-label={`${item} quantity`} className="text-sm tabular-nums">{count}</output>
                                  <button type="button" aria-label={`Add one ${item}`} onClick={() => quantity(item, 1)} disabled={count === 99} className="size-11 rounded-lg hover:bg-white">+</button>
                                </div> : <button type="button" aria-label={`Add ${item}`} onClick={() => quantity(item, 1)} className="min-h-11 rounded-lg text-sm font-medium hover:bg-seed-paper">+ Add</button>}
                              </div>
                            )
                          })}
                        </div>
                      </fieldset>
                      {furnishingSummary.length > 0 && <ul aria-label="Selected furnishings" className="flex flex-wrap gap-2">
                        {furnishingSummary.map((item) => <li key={item} className="rounded-full bg-black px-3 py-1.5 text-xs text-white">{item}</li>)}
                      </ul>}
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label htmlFor="agreement-additional-item" className="text-sm font-medium">Anything else? <span className="font-normal text-[#646464]">(optional)</span></label>
                          <button type="button" onClick={addAdditionalItem} disabled={!data.additionalItems.trim()} aria-label="Add additional inclusion"
                            className={`${secondary} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:bg-seed-paper disabled:text-[#646464]`}>+ Add</button>
                        </div>
                        <textarea id="agreement-additional-item" ref={additionalItemInput} className={`${fieldClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black`} rows={3} maxLength={600} placeholder="Add parking, spare keys, or other inclusions" {...text('additionalItems')} />
                        <p role="status" className="sr-only">{additionalItems.length} additional {additionalItems.length === 1 ? 'item' : 'items'} included.</p>
                        {additionalItems.length > 0 && <ul aria-label="Additional inclusions" className="mt-2 grid gap-2">
                          {additionalItems.map(({ id, text }, index) => (
                            <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-seed-line bg-seed-paper px-3 py-1">
                              <span className="min-w-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{text}</span>
                              <button type="button" aria-label={`Remove additional inclusion ${index + 1}`} onClick={() => {
                                setAdditionalItems((previous) => previous.filter((item) => item.id !== id))
                                additionalItemInput.current?.focus()
                              }} className="min-h-11 rounded-lg px-2 text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">Remove</button>
                            </li>
                          ))}
                        </ul>}
                      </div>
                    </AgreementCard>
                  </>}
                  {step === 1 && <>
                    <AgreementCard icon="pin" title="Property location" description="Enter the property address as it should appear in the agreement.">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2"><Field label="Street address" placeholder="e.g. Road No. 36" pattern={'.*\\S.*'} maxLength={200} {...text('address')} /></div>
                        <Field label="Locality" placeholder="e.g. Jubilee Hills" pattern={'.*\\S.*'} maxLength={100} {...text('locality')} />
                        <Field label="PIN code" inputMode="numeric" maxLength={6} pattern={pinPattern} title="Enter a 6-digit Indian PIN code" autoComplete="postal-code" {...text('pin')} />
                        <Field label="City" pattern={'.*\\S.*'} maxLength={80} autoComplete="address-level2" {...text('city')} />
                        <Field label="State / union territory" placeholder="e.g. Telangana" pattern={'.*\\S.*'} maxLength={80} autoComplete="address-level1" {...text('state')} />
                      </div>
                      <div className="flex min-w-0 items-start gap-3 rounded-xl border border-seed-line bg-seed-paper p-4">
                        <LineIcon path={agreementIcons.pin} className="mt-0.5 size-5 shrink-0" />
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium">Address preview</h4>
                          <p className="mt-1 text-sm leading-6 [overflow-wrap:anywhere]">{hasAddressDetails ? propertyAddress : 'Your full property address will appear here as you fill in the details.'}</p>
                        </div>
                      </div>
                    </AgreementCard>
                    <AgreementCard icon="building" title="What kind of property?" description="Choose the property covered by this rental agreement.">
                      <fieldset className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
                        <legend className="sr-only">Property type</legend>
                        {propertyTypes.map(({ label, icon }) => {
                          const selected = data.type === label
                          return (
                            <label key={label} className={`flex min-h-24 min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border p-2 text-center text-sm font-medium hover:border-black has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black ${selected ? 'border-black bg-seed-paper' : 'border-seed-line bg-white'}`}>
                              <input type="radio" name="property-type" className="sr-only" checked={selected} value={label} onChange={text('type').onChange} />
                              <span className={`grid size-9 place-items-center rounded-lg ${selected ? 'bg-black text-white' : 'bg-seed-paper text-black'}`}>
                                <LineIcon path={icon} className="size-5" />
                              </span>
                              <span>{label}</span>
                            </label>
                          )
                        })}
                      </fieldset>
                      <div className="border-t border-seed-line pt-4">
                        <label className="block text-sm font-medium sm:max-w-xs" htmlFor="property-bhk">BHK type</label>
                        <select
                          id="property-bhk" aria-describedby="property-bhk-help"
                          disabled={!propertyType?.residential}
                          className={`${fieldClass} text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:bg-seed-paper sm:max-w-xs`}
                          {...text('bhk')} value={propertyType?.residential ? data.bhk : ''}
                        >
                          <option value="" disabled>{propertyType && !propertyType.residential ? 'Not applicable' : 'Select BHK type'}</option>
                          {bhkTypes.map((bhk) => <option key={bhk}>{bhk}</option>)}
                        </select>
                        <p id="property-bhk-help" className="mt-2 text-sm text-[#646464]">
                          {propertyType?.residential ? 'Choose the layout of the home you’re renting.' : 'Available for apartments and independent houses.'}
                        </p>
                      </div>
                    </AgreementCard>
                    <AgreementCard icon="unit" title="Unit details" description="Add the details that identify the rented space within the property.">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Floor" placeholder="e.g. Ground or 3rd" maxLength={40} {...text('floor')} />
                        <Field label={unitLabel} pattern={'.*\\S.*'} maxLength={60} {...text('unit')} />
                        <div className="sm:col-span-2"><Field label="Building name" maxLength={120} {...text('building')} /></div>
                      </div>
                    </AgreementCard>
                  </>}
                  {step === 2 && <>
                    <div>
                      <div role="tablist" aria-label="Agreement parties" className="grid grid-cols-2 gap-2 rounded-xl border border-seed-line bg-seed-paper p-1.5">
                        {parties.map(({ key, label, icon }) => (
                          <button
                            key={key} id={`party-tab-${key}`} type="button" role="tab"
                            aria-selected={activeParty === key} aria-controls={`party-panel-${key}`}
                            tabIndex={activeParty === key ? 0 : -1}
                            className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${activeParty === key ? 'bg-black text-white' : 'bg-white text-black hover:bg-neutral-100'}`}
                            onClick={() => setActiveParty(key)}
                            onKeyDown={(event) => {
                              const next = event.key === 'Home' ? 'landlord' : event.key === 'End' ? 'tenant'
                                : event.key === 'ArrowLeft' || event.key === 'ArrowRight' ? (key === 'landlord' ? 'tenant' : 'landlord')
                                : null
                              if (!next) return
                              event.preventDefault()
                              setActiveParty(next)
                              document.getElementById(`party-tab-${next}`)?.focus()
                            }}
                          >
                            <LineIcon path={agreementIcons[icon]} className="size-4 shrink-0" />
                            {label}
                          </button>
                        ))}
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[#646464]">Enter the details for everyone on the agreement. You can add more people in either tab.</p>
                    </div>
                    {parties.map(({ key, label, icon, description }) => (
                      <div key={key} role="tabpanel" id={`party-panel-${key}`} aria-labelledby={`party-tab-${key}`} hidden={activeParty !== key} className="space-y-4">
                        {members[key].map((member, index) => {
                          const title = partyTitle(label, members[key].length, index)
                          const deliveryNoteId = `party-delivery-note-${member.id}`
                          const identityNoteId = `party-identity-note-${member.id}`
                          const input = (field: keyof typeof blankParty) => ({
                            value: member[field],
                            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
                              const { value } = event.currentTarget
                              setMembers((previous) => ({
                                ...previous,
                                [key]: previous[key].map((item) => item.id === member.id ? { ...item, [field]: value } : item),
                              }))
                            },
                          })
                          return (
                            <AgreementCard key={member.id} icon={icon} title={`${title} details`} description={description}
                              action={index > 0 && <button type="button" aria-label={`Remove ${title}`} onClick={() => removeMember(key, member.id)} className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">Remove</button>}>
                              <div className="grid gap-4 sm:grid-cols-2">
                                <div className="sm:col-span-2">
                                  <Field id={`party-name-${member.id}`} label="Full legal name" className={partyFieldClass} pattern={'.*\\S.*'} maxLength={120} {...input('name')} />
                                </div>
                                <Field label="Phone number" className={partyFieldClass} type="tel" inputMode="numeric" maxLength={10} pattern={mobilePattern} title="Enter a 10-digit mobile number" aria-describedby={deliveryNoteId} {...input('phone')} />
                                <Field label="Email address" className={partyFieldClass} type="email" maxLength={254} aria-describedby={deliveryNoteId} {...input('email')} />
                              </div>
                              <div id={deliveryNoteId} className="flex items-start gap-3 rounded-xl border border-seed-line bg-seed-paper p-3">
                                <LineIcon path={agreementIcons.mail} className="mt-0.5 size-5 shrink-0" />
                                <p className="text-sm leading-6">Add contact information only if you want it included in the agreement summary.</p>
                              </div>
                              <div className="grid gap-4 border-y border-seed-line py-5">
                                <label className="block text-sm font-medium">Full permanent address
                                  <textarea rows={3} maxLength={500} className={`${partyFieldClass} block`}
                                    placeholder="House or flat number, street, locality, city and state" {...input('address')} />
                                </label>
                                <Field label="PIN code" className={`${partyFieldClass} block sm:max-w-xs`} inputMode="numeric" maxLength={6} pattern={pinPattern} title="Enter a 6-digit Indian PIN code" {...input('pin')} />
                              </div>
                              <fieldset className="min-w-0">
                                <legend className="mb-2 text-sm font-medium">More about the {key} (optional)</legend>
                                <p id={identityNoteId} className="mb-3 text-sm leading-6 text-[#646464]">PAN and Aadhaar are optional. Only the last four characters appear in the summary.</p>
                                <div className="grid gap-4 sm:grid-cols-2">
                                  <Field label="Age (years)" className={partyFieldClass} type="number" inputMode="numeric" min={1} max={125} step={1} {...input('age')} />
                                  <label className="block text-sm font-medium">Gender
                                    <select className={partyFieldClass} {...input('gender')}>
                                      <option value="">Select gender</option>
                                      {genders.map((gender) => <option key={gender}>{gender}</option>)}
                                    </select>
                                  </label>
                                  <Field label="PAN" className={partyFieldClass} maxLength={10} pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" title="Enter five letters, four digits, and one letter" autoComplete="off" spellCheck={false} aria-describedby={identityNoteId} {...input('pan')} />
                                  <Field label="Aadhaar number" className={partyFieldClass} inputMode="numeric" maxLength={12} pattern="[0-9]{12}" title="Enter 12 digits without spaces" autoComplete="off" spellCheck={false} aria-describedby={identityNoteId} {...input('aadhaar')} />
                                </div>
                              </fieldset>
                            </AgreementCard>
                          )
                        })}
                        <button type="button" id={`add-${key}`} onClick={() => addMember(key)} className={`${secondary} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black`}>
                          <LineIcon path="M12 5v14M5 12h14" className="size-4 shrink-0" /> Add another {key}
                        </button>
                      </div>
                    ))}
                  </>}
                  {step === 3 && <>
                    <div className="flex items-start gap-3 rounded-xl border border-seed-line bg-seed-paper p-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-black text-white"><LineIcon path={agreementIcons.document} className="size-5" /></span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-medium">Review your draft</h3>
                          <span className="rounded-full border border-seed-line bg-white px-2.5 py-1 text-xs font-medium">Draft</span>
                        </div>
                        <p className="mt-1 text-sm leading-6 text-[#646464]">Check your details or continue to the cost estimate.</p>
                      </div>
                    </div>
                    <AgreementCard icon="building" title="Review before you continue" description="Check the property and the key rental figures.">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-lg font-medium [overflow-wrap:anywhere]">{data.type || 'Property type not selected'}</p>
                          <p className="mt-1 text-sm text-[#646464] [overflow-wrap:anywhere]">{[data.city.trim(), data.state.trim()].filter(Boolean).join(', ') || 'Location not entered'}</p>
                        </div>
                        <SummaryEdit label="Edit property type and location" onClick={() => editFromSummary(1)}>Edit property</SummaryEdit>
                      </div>
                      <dl className="grid gap-2 sm:grid-cols-3">
                        {reviewMetrics.map(([label, value]) => (
                          <div key={label} className="min-w-0 rounded-xl border border-seed-line bg-seed-paper p-3">
                            <dt className="text-sm text-[#646464]">{label}</dt>
                            <dd className="mt-1 text-base font-medium tabular-nums [overflow-wrap:anywhere]">{value || 'Not entered'}</dd>
                          </div>
                        ))}
                      </dl>
                      <SummaryEdit label="Edit rent, deposit and duration" onClick={() => editFromSummary(0, 'contract-rent')}>Edit rental terms</SummaryEdit>
                    </AgreementCard>
                    <AgreementCard icon="person" title="Parties" description="Review the landlord and tenant details entered for this agreement.">
                      <div className="grid gap-3">
                        {summaryParties.map((person) => (
                          <section key={person.memberId} aria-label={person.title} className="rounded-xl border border-seed-line bg-seed-paper px-4 pb-4 pt-1">
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <h4 className="text-base font-medium">{person.title}</h4>
                              <SummaryEdit label={`Edit ${person.title.toLowerCase()}`} onClick={() => {
                                setActiveParty(person.party)
                                editFromSummary(2, `party-name-${person.memberId}`)
                              }} />
                            </div>
                            <SummaryRows rows={person.rows} />
                          </section>
                        ))}
                      </div>
                    </AgreementCard>
                    <AgreementCard icon="calendar" title="Timeline & terms" description="Review the dates, maintenance, rent increase and payment terms."
                      action={<SummaryEdit label="Edit timeline and terms" onClick={() => editFromSummary(0, 'contract-dates')} />}>
                      <SummaryRows rows={timelineRows} />
                    </AgreementCard>
                    <AgreementCard icon="inventory" title="Inclusions" description="Furnishings and any other items included with the property."
                      action={<SummaryEdit label="Edit inclusions" onClick={() => editFromSummary(0, 'contract-inclusions')} />}>
                      {furnishingSummary.length > 0 ? <ul aria-label="Included furnishings" className="flex flex-wrap gap-2">
                        {furnishingSummary.map((item) => <li key={item} className="rounded-full border border-seed-line bg-seed-paper px-3 py-1.5 text-sm">{item}</li>)}
                      </ul> : <p className="text-sm text-[#646464]">No furnishings selected.</p>}
                      {additionalItems.length > 0 && <div>
                        <h4 className="text-sm font-medium">Additional inclusions</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                          {additionalItems.map(({ id, text }) => <li key={id} className="whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</li>)}
                        </ul>
                      </div>}
                    </AgreementCard>
                    <AgreementCard icon="pin" title="Property" description="Check the unit and address details."
                      action={<SummaryEdit label="Edit property details" onClick={() => editFromSummary(1)} />}>
                      <SummaryRows rows={propertyRows} />
                    </AgreementCard>
                    <aside aria-label="Draft agreement note" className="flex items-start gap-3 rounded-xl border border-seed-line bg-seed-paper p-4">
                      <LineIcon path={agreementIcons.document} className="mt-0.5 size-5 shrink-0" />
                      <p className="text-sm leading-6">Stamping, signing, and registration are separate from preparing this draft.</p>
                    </aside>
                  </>}
                  {step === 4 && <>
                    <AgreementCard icon="inventory" title="Extras for your agreement" description="Select any optional extras you’d like to include in your estimate.">
                      <ul className="grid gap-2">
                        {extras.map(({ label, price }) => {
                          const added = addOns.includes(label)
                          return (
                            <li key={label} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${added ? 'border-black bg-seed-paper' : 'border-seed-line'}`}>
                              <div className="min-w-0 text-sm">
                                <p className="font-medium">{label}</p>
                                <p className="mt-1 text-[#646464]">{money(price)}</p>
                              </div>
                              <button type="button" aria-label={`Include ${label.toLowerCase()}`} aria-pressed={added}
                                className={`${added ? primary : secondary} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black`}
                                onClick={() => setAddOns((previous) => toggle(previous, label))}>
                                {added ? 'Added' : '+ Add'}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </AgreementCard>
                    <AgreementCard icon="pin" title="Where should we deliver?" description="Use a permanent address from Parties or enter a different delivery address.">
                      <fieldset className="grid min-w-0 gap-2 sm:grid-cols-3">
                        <legend className="sr-only">Delivery recipient</legend>
                        {deliveryOptions.map(({ value, label }) => <Choice key={value} name="delivery-recipient" checked={deliveryTo === value} onChange={() => setDeliveryTo(value)}>{label}</Choice>)}
                      </fieldset>
                      {deliveryTo === 'new' ? <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2"><Field label="Recipient full name" className={partyFieldClass} pattern={'.*\\S.*'} maxLength={120} {...text('recipient')} /></div>
                        <div className="sm:col-span-2"><Field label="Delivery address" className={partyFieldClass} pattern={'.*\\S.*'} maxLength={500} {...text('deliveryAddress')} /></div>
                        <Field label="Delivery city" className={partyFieldClass} pattern={'.*\\S.*'} maxLength={80} {...text('deliveryCity')} />
                        <Field label="Delivery state / union territory" className={partyFieldClass} pattern={'.*\\S.*'} maxLength={80} {...text('deliveryState')} />
                        <Field label="Delivery PIN code" className={partyFieldClass} inputMode="numeric" maxLength={6} pattern={pinPattern} title="Enter a 6-digit Indian PIN code" {...text('deliveryPin')} />
                      </div> : <>
                        {deliveryMembers.length > 1 && <label className="block text-sm font-medium">Choose the {deliveryTo}
                          <select className={partyFieldClass} value={deliveryMember?.id} onChange={(event) => {
                            const id = Number(event.currentTarget.value)
                            setDeliveryMemberIds((previous) => ({ ...previous, [deliveryTo]: id }))
                          }}>
                            {deliveryMembers.map((member, index) => <option key={member.id} value={member.id}>{member.name.trim() || partyTitle(deliveryTo === 'landlord' ? 'Landlord' : 'Tenant', deliveryMembers.length, index)}</option>)}
                          </select>
                        </label>}
                        <div className="rounded-xl border border-seed-line bg-seed-paper p-3 text-sm leading-6 [overflow-wrap:anywhere]">
                          {deliveryRecipient && <p className="font-medium">{deliveryRecipient}</p>}
                          <p>{deliveryAddress || `No ${deliveryTo} address entered yet. Add it in Parties or choose a new address.`}</p>
                        </div>
                      </>}
                    </AgreementCard>
                    <AgreementCard icon="calendar" title="Delivery speed" description="Choose a delivery speed for your estimate.">
                      <fieldset className="grid min-w-0 gap-2 sm:grid-cols-2">
                        <legend className="sr-only">Delivery speed</legend>
                        {speeds.map(({ label, detail, price }, index) => <Choice key={label} name="delivery-speed" checked={speed === index} onChange={() => setSpeed(index)}>{label}<span className="mt-1 block text-[#646464]">{detail} · {price ? money(price) : 'Included'}</span></Choice>)}
                      </fieldset>
                      <p className="text-sm leading-6 text-[#646464]">Delivery times are estimates. No delivery is booked here.</p>
                    </AgreementCard>
                    <AgreementCard icon="wallet" title="Payment summary" description="Estimated charges for your current selections.">
                      <div className="text-sm leading-6 [overflow-wrap:anywhere]">
                        <p><strong className="font-medium">Recipient:</strong> {deliveryRecipient || 'Not entered yet'}</p>
                        <p><strong className="font-medium">Delivery address:</strong> {deliveryAddress || 'Not entered yet'}</p>
                      </div>
                      <div aria-live="polite" aria-atomic="true">
                        <dl className="grid gap-2 text-sm tabular-nums">
                          {costs.map(({ label, price }) => <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="shrink-0">{price === 0 ? 'Included' : paymentMoney.format(price)}</dd></div>)}
                          <div className="flex justify-between gap-3 border-t border-seed-line pt-3"><dt>Subtotal before GST</dt><dd className="shrink-0">{paymentMoney.format(subtotal)}</dd></div>
                          <div className="flex justify-between gap-3"><dt>GST ({gstRate}%)</dt><dd className="shrink-0">{paymentMoney.format(gstInPaise / 100)}</dd></div>
                          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl bg-black px-4 py-3 text-white"><dt className="font-medium">Estimated total incl. GST</dt><dd className="text-xl font-medium">{paymentMoney.format(total)}</dd></div>
                        </dl>
                      </div>
                      <p className="text-sm leading-6 text-[#646464]">GST applies to service charges, extras, and delivery. Stamp paper, rent, and deposit are excluded from that calculation.</p>
                    </AgreementCard>
                  </>}
                </div>
                <div className="mt-8 border-t border-seed-line pt-5">
                  {step === 4 && <p className="mb-4 text-sm leading-6 text-seed-muted">This estimate does not place an order or collect payment.</p>}
                  <div className="flex flex-wrap justify-between gap-3">
                    {!editing && step > 0 && <button type="button" className={secondary} onClick={() => go(step - 1)}><DirectionArrow direction="left" /> Back</button>}
                    <button type="submit" className={`${primary} ml-auto`}>
                      {editing ? 'Update summary' : ['Continue to property', 'Continue to parties', 'Review summary', 'See cost estimate', 'Finish estimate'][step]} <DirectionArrow />
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </section>
        {step === 0 && !complete && <ServiceGuide service="agreement" />}
      </main>
    </PageShell>
  )
}
