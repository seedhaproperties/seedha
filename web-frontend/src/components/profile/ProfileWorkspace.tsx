'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import { clearPropertyViews, toggleBookmark, usePropertySession, type PropertyBookmark } from '@/lib/property-session'
import { workspaceAgreements, type WorkspaceAgreement } from '@/data/workspace-agreements'
import { useServicePreviews, verificationProgress, type ManagementApplication, type Verification } from '@/lib/service-previews'
import { SignOutButton } from '@/components/forms/AccountAccess'
import PropertyImage from '@/components/common/PropertyImage'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'
import { VerificationReport } from '@/components/services/VerificationReport'

const icons = {
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  saved: 'M20.8 4.6a5.6 5.6 0 0 0-8 0l-.8.8-.8-.8a5.6 5.6 0 0 0-8 8l8.8 8.8 8.8-8.8a5.6 5.6 0 0 0 0-8Z',
  activity: 'M3 12h4l3-7 4 14 3-7h4',
  visits: 'M5 5h14v15H5z M5 9h14M8 3v4m8-4v4m-7 8 2 2 4-4',
  enquiries: 'M4 5h16v11H9l-5 4z M8 9h8m-8 3h5',
  properties: 'M3 21h18M5 21V10l7-6 7 6v11M10 21v-6h4v6',
  services: 'M4 8h16v12H4z M8 8V4h8v4M4 12c5 4 11 4 16 0M12 14v3',
  personal: 'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  edit: 'm15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5z',
  payments: 'M3 5h18v14H3z M3 10h18M7 15h4',
  documents: 'M6 3h8l4 4v14H6z M14 3v5h4M9 12h6m-6 4h6',
  settings: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  privacy: 'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5l-8-3Z m-3 10 2 2 4-4',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.75 4.25L20 20',
  headset: 'M4 13v-1a8 8 0 0 1 16 0v1M4 13h2a2 2 0 0 1 2 2v3H6a2 2 0 0 1-2-2zm16 0h-2a2 2 0 0 0-2 2v3h2a2 2 0 0 0 2-2zm0 3v2a3 3 0 0 1-3 3h-4',
  chevron: 'm9 5 7 7-7 7',
  pin: 'M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  navigation: 'm21 3-7 18-3.5-7.5L3 10l18-7z',
  phone: 'm8 4 2 4-2 2a13 13 0 0 0 6 6l2-2 4 2v3c0 1-1 2-2 2C10 21 3 14 3 6c0-1 1-2 2-2z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 7v5l3 2',
  rocket: 'M13 14 9 10m4 4c5-1 8-5 8-11-6 0-10 3-11 8l-5 1-2 4 6-1 1 6 4-2 1-5m2-6h.01M7 17l-3 3',
  trash: 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
  download: 'M12 3v12m-4-4 4 4 4-4m-12 6v4h16v-4',
  upload: 'M12 16V3m-4 4 4-4 4 4M4 16v5h16v-5',
  mobile: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 17h2',
  laptop: 'M5 5h14v12H5z M5 17l-3 3h20l-3-3',
  renew: 'M20 10a8 8 0 1 0 0 5m0-11v6h-6',
  bank: 'M3 8l9-5 9 5v2H3z M5 13v5m5-5v5m4-5v5m5-5v5M3 21h18',
  verified: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z m-4-10 3 3 5-6',
  camera: 'M4 7h4l2-3h4l2 3h4v13H4z M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  mail: 'M3 5h18v14H3z m0 1 9 7 9-7',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
} as const
type IconName = keyof typeof icons
function Icon({ name, className = 'size-5 shrink-0' }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" className={className}><path d={icons[name]} /></svg>
}

const sections = {
  overview: ['Overview', 'A quick look at your property journey.'],
  saved: ['Saved properties', 'Keep the places you like in one shortlist.'],
  activity: ['My activity', 'Check your property visits, enquiries, and drafts.'],
  properties: ['My properties', 'View the listings you’ve posted, by property type.'],
  services: ['My Services', 'Property management, agreements & loans.'],
  personal: ['Personal information', 'View your contact and profile details.'],
  edit: ['Edit profile', 'Update your name, contact details, and location.'],
  payments: ['Payments & transactions', 'Review charges, receipts, and transaction history.'],
  documents: ['My Documents', 'KYC vault, deeds & agreements.'],
  settings: ['Account Settings', 'Preferences & notifications.'],
  privacy: ['Privacy & Security', '2FA, active sessions & data.'],
  help: ['Help & Support', 'Concierge desk, FAQ & tickets.'],
} as const
type Section = keyof typeof sections
const groups: { name: string; items: Section[] }[] = [
  { name: 'Workspace', items: ['overview', 'saved', 'activity', 'properties', 'services'] },
  { name: 'Account', items: ['personal', 'payments', 'documents', 'settings', 'privacy', 'help'] },
]
const panel = 'min-w-0 rounded-[22px] border border-[#e4e4db] bg-white shadow-[0_2px_7px_#27392a06]'
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6149]'
const action = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-medium ${focus}`
const primary = `${action} bg-[#234638] text-white hover:bg-[#16382a]`
const secondary = `${action} border border-[#c6cbbf] bg-white text-[#234638] hover:bg-[#f0f4ee]`
const muted = 'text-[#505b53]'
const roles = ['Owner', 'Tenant', 'Buyer', 'Broker'] as const
type Profile = { name: string; birth: string; gender: string; role: (typeof roles)[number]; mobile: string; email: string; altMobile: string; altEmail: string; address: string; city: string; pin: string; state: string; image: string; verifiedContacts: string[] }
const profileDefaults: Profile = {
  name: '', birth: '', gender: '', role: 'Buyer', mobile: '',
  email: '', altMobile: '', altEmail: '', address: '',
  city: '', pin: '', state: '', image: '', verifiedContacts: [],
}
const activityTabs = ['Visits', 'Enquiries', 'Drafts'] as const
const visitTabs = ['I’m visiting', 'Visiting my property'] as const
const enquiryTabs = ['Sent by me', 'On my property'] as const
const visitFilters = ['All', 'Upcoming', 'Completed', 'Cancelled'] as const
const listingFilters = ['All', 'Buy', 'Rent', 'Commercial', 'Sharing flat'] as const
const serviceTabs = ['Property Management', 'Rental Agreements', 'Home Loans', 'Verified Reports'] as const
const managementTabs = ['All', 'Full Support', 'Tenant Guide'] as const
const agreementFilters = ['All', 'Active', 'Pending', 'Expired'] as const
type CardRecord = { id: string; title: string; location: string; status: string; detail: string }
type ListingCategory = Exclude<(typeof listingFilters)[number], 'All'>
type WorkspaceListing = { id: string; title: string; location: string; category: ListingCategory; status: 'Live' | 'Under review' | 'Closed'; price: string; views: number; leads: number; age: number; boosted?: boolean }
const listingCards: WorkspaceListing[] = [
  { id: 'apartment', title: '3 BHK Apartment', location: 'Madhurawada, Vizag', category: 'Buy', status: 'Live', price: '₹85,00,000', views: 234, leads: 12, age: 2 },
  { id: 'villa', title: '4 BHK Premium Villa', location: 'Gachibowli, Hyderabad', category: 'Buy', status: 'Under review', price: '₹1,85,00,000', views: 0, leads: 0, age: 0 },
  { id: 'house', title: '2 BHK Independent House', location: 'Gajuwaka, Vizag', category: 'Rent', status: 'Live', price: '₹15,000/month', views: 148, leads: 9, age: 7 },
  { id: 'office', title: 'Premium Office Space', location: 'HITEC City, Hyderabad', category: 'Commercial', status: 'Closed', price: '₹45,000/month', views: 312, leads: 17, age: 21 },
]
const visitProperties = {
  apartment: { title: '3 BHK Apartment', location: 'Madhurawada, Vizag', artwork: 'Rent', type: 'Apartment', layout: '3 bedrooms, hall and kitchen' },
  house: { title: '2 BHK Independent House', location: 'Gajuwaka, Vizag', artwork: 'Sharing flat', type: 'Independent house', layout: '2 bedrooms, hall and kitchen' },
  flat: { title: '3 BHK Flat', location: 'Kondapur, Hyderabad', artwork: 'Buy', type: 'Residential flat', layout: '3 bedrooms, hall and kitchen' },
  office: { title: 'Premium Office Space', location: 'HITEC City, Hyderabad', artwork: 'Commercial', type: 'Commercial office', layout: 'Office workspace' },
} as const
type VisitBase = { id: string; property: keyof typeof visitProperties; date: string; time: string }
type OutgoingVisit = VisitBase & { direction: 'I’m visiting'; agent: string; status: Exclude<(typeof visitFilters)[number], 'All'> }
type IncomingVisit = VisitBase & { direction: 'Visiting my property'; visitor: string; purpose: string; phone?: string; status: 'Needs your reply' | 'Confirmed' | 'Completed' | 'Time proposed' | 'Declined' }
type Visit = OutgoingVisit | IncomingVisit
const visitCards: Visit[] = [
  { id: 'apartment-visit', property: 'apartment', date: '2026-11-14', time: '11:00', direction: 'I’m visiting', agent: 'Ravi Kumar', status: 'Upcoming' },
  { id: 'house-visit', property: 'house', date: '2026-11-16', time: '16:30', direction: 'I’m visiting', agent: 'Sneha Reddy', status: 'Upcoming' },
  { id: 'flat-visit', property: 'flat', date: '2026-11-01', time: '10:00', direction: 'I’m visiting', agent: 'Imran Shaik', status: 'Completed' },
  { id: 'office-visit', property: 'office', date: '2026-10-23', time: '18:00', direction: 'I’m visiting', agent: 'Anil Varma', status: 'Cancelled' },
  { id: 'rohan-visit', property: 'apartment', date: '2026-11-15', time: '11:30', direction: 'Visiting my property', visitor: 'Rohan Mehta', purpose: 'Looking to rent', status: 'Needs your reply' },
  { id: 'sneha-visit', property: 'house', date: '2026-11-16', time: '17:00', direction: 'Visiting my property', visitor: 'Sneha Iyer', purpose: 'Looking to rent', phone: '+91 99•••• 8810', status: 'Confirmed' },
  { id: 'kiran-visit', property: 'apartment', date: '2026-11-03', time: '10:00', direction: 'Visiting my property', visitor: 'Kiran Patel', purpose: 'Interested in buying', status: 'Completed' },
]
type Enquiry = { id: string; property: string; person: string; price?: string; direction: (typeof enquiryTabs)[number]; status: 'Replied' | 'Awaiting reply' | 'New' | 'Closed'; message: string; age: number; time?: string; reply?: string; reminded?: boolean }
const enquiryCards: Enquiry[] = [
  { id: 'villa-question', property: '4 BHK Premium Villa', person: 'Venkata Rao', price: '₹1,85,00,000', status: 'Replied', direction: 'Sent by me', message: 'Is the price negotiable? Also, is parking included?', age: 0, time: '09:40', reply: 'Hello! Parking for one car is included. Price is slightly negotiable.' },
  { id: 'apartment-question', property: '2 BHK Apartment', person: 'Lakshmi Devi', price: '₹65,00,000', status: 'Awaiting reply', direction: 'Sent by me', message: 'Can I visit this weekend with my family?', age: 1 },
  { id: 'meera', property: '3 BHK Apartment', person: 'Meera Joshi', status: 'New', direction: 'On my property', message: 'Is the flat still available? Is the price negotiable?', age: 0, time: '08:15' },
  { id: 'rahul', property: '2 BHK Independent House', person: 'Rahul Nair', status: 'Replied', direction: 'On my property', message: 'Can I move in from 1 December? Are pets allowed?', age: 1, reply: 'Yes, 1 December works. Small pets are fine.' },
]
const draftCards: CardRecord[] = [
  { id: 'cedar-draft', title: '2 BHK at Cedar Walk', location: 'Pashan, Pune', status: 'Draft', detail: 'Rental listing · Photos to add' },
  { id: 'corner-draft', title: 'Corner shop at Birch Plaza', location: 'Kothrud, Pune', status: 'Draft', detail: 'Commercial listing · Pricing to add' },
]
const loanApplications = [
  { title: 'HDFC Bank', id: 'HL-48210', applied: '2026-10-02', amount: 5500000, property: '3 BHK, Madhurawada' },
  { title: 'SBI Home Loans', id: 'HL-47733', applied: '2026-10-18', amount: 3200000, property: 'Skyline Heights, 7C' },
  { title: 'ICICI Bank', id: 'HL-46102', applied: '2026-09-05', amount: 4000000, property: 'Green Meadows, A-302' },
]
const help = [
  { id: 'posting', topic: 'Post a property', question: 'How do I post a property?', answer: 'Tap the + button in the bottom bar, choose Sell or Rent, fill in the details, add photos and submit for review.', link: ['/post-property', 'Open Post property'] },
  { id: 'verification', topic: 'Property verification', question: 'How does property verification work?', answer: 'Start on the Verification page to review the checks and what they cover. In your profile, open My services → Verified reports to find your report status and details.', link: ['/verification', 'Explore verification'] },
  { id: 'visit', topic: 'Reschedule a visit', question: 'How can I reschedule a site visit?', answer: 'Open My activity → Visits, find the upcoming visit under I’m visiting, then select Reschedule. Choose a new date and time and save the change in this workspace.' },
  { id: 'agreement', topic: 'Rental agreements', question: 'When do I get my rental agreement?', answer: 'Timing depends on the delivery option and whether the details and signatures are complete. Check My services → Rental agreements for the current status. A downloadable terms summary is not a signed agreement.', link: ['/rental-agreement', 'Explore rental agreements'] },
  { id: 'refund', topic: 'Refunds', question: 'How do refunds work?', answer: 'Refund eligibility and timing depend on the service and payment terms. For help with a real payment, email support with the transaction reference and date. This workspace can’t issue a refund.' },
] as const
const supportEmail = 'support@seedha.com'
type SupportDraft = { subject: string; details: string; screenshots: File[] }
type SupportTicket = { id: string; subject: string; status: 'In progress' | 'Resolved' } | ({ id: string; status: 'Saved locally' } & SupportDraft)
const initialTickets: SupportTicket[] = [
  { id: 'TK-2041', subject: 'Payment not reflecting', status: 'In progress' },
  { id: 'TK-1988', subject: 'Update PAN details', status: 'Resolved' },
]

function HeaderArt() {
  return (
    <svg viewBox="0 0 620 258" fill="none" aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden h-full w-[57%] md:block" preserveAspectRatio="xMaxYMid slice">
      <circle cx="468" cy="116" r="86" fill="#cbdab1" opacity=".13" />
      <g stroke="#a5bf98" strokeWidth="1.15" opacity=".64">
        <path d="M92 249h478M123 215h430M148 249V128l106-76 98 67v130M138 136l116-84 110 75M254 52v197M352 149l91-68 96 67v101M443 81v168M150 173h103m0-20 99 21m0 26 91-18 94 23" />
        <path d="M175 249v-48h51v48m-35-86v-25a13 13 0 0 1 26 0v25zM275 249v-42l54 10v32m-54-100v-23l52 20v18zM378 245v-33l43-10v43m46 0v-39l48 13v26" />
        <path d="M101 81h117m-81-37v180M258 30h233m82 21v198M461 69h78m-21-17v60" strokeDasharray="2 5" opacity=".7" />
        <path d="M104 79h12m-6-6v12m439 26h12m-6-6v12M400 44h14m-7-7v14" />
      </g>
      <path d="M5 249h95m467 0h53" stroke="#769480" />
    </svg>
  )
}

function Empty({ icon, title, hint, children }: { icon: IconName; title: string; hint: string; children?: ReactNode }) {
  return <div className={`${panel} flex flex-col items-center px-5 py-10 text-center sm:py-13`}>
    <span className="grid size-12 place-items-center rounded-2xl bg-[#edf2e8] text-[#234638]"><Icon name={icon} /></span>
    <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
    <p className={`mt-1.5 max-w-sm text-sm leading-6 ${muted}`}>{hint}</p>
    {children && <div className="mt-5">{children}</div>}
  </div>
}

function PropertyRows({ items, removable = false }: { items: PropertyBookmark[]; removable?: boolean }) {
  return <ul className={`${panel} divide-y divide-[#e4e4db]`}>
    {items.map((item) => <li key={item.id} className="flex min-w-0 items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-5">
      <Link href={item.href} className={`flex min-w-0 flex-1 flex-wrap items-center gap-3 rounded-lg py-1 sm:flex-nowrap ${focus}`}>
        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-[#edf2e8] sm:size-16"><PropertyImage src={item.image} alt="" fill sizes="64px" className="object-cover" /></div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{item.title}</p>
          <p className={`mt-0.5 text-sm ${muted}`}>{item.location}</p>
        </div>
        <span className="text-sm font-semibold text-[#234638]">{item.price}</span>
      </Link>
      {removable ? <button type="button" aria-label={`Remove ${item.title} from saved properties`} onClick={() => toggleBookmark(item)} className={`grid size-11 shrink-0 place-items-center rounded-xl text-[#234638] hover:bg-[#edf2e8] ${focus}`}><Icon name="saved" className="size-5 fill-current" /></button> : <Icon name="chevron" className="size-4 shrink-0 text-[#234638]" />}
    </li>)}
  </ul>
}

const buildingShapes: Record<ListingCategory, string> = {
  Buy: 'M98 107V55l47-27 50 28v51M145 28v79m-35-41h25m-25 12h25m-25 12h25m21-22 25 6m-25 6 25 6m-25 6 25 6',
  Rent: 'M89 107V68h35V41h50v19h26v47m-76-39v39m50-47v47m-38-54h25m-25 12h25m-25 12h25m-25 12h25m-60-8h12m-12 12h12m71-20h9m-9 12h9',
  Commercial: 'M83 107V64l38-17 71 2 22 16v42m-93-60v60m71-58v58M83 73h131m-131 17h131m-112-31v48m36-56v56m18-56v56m18-56v56m28-51v51',
  'Sharing flat': 'M88 107V76l26-24 27 23v32m0-24 29-27 37 28v23M106 107V84h15v23m36-8V82h13v17zm26 0V82h13v17z',
}
const buildingColors: Record<ListingCategory, string> = {
  Buy: 'bg-[#e5eddd] text-[#315744]',
  Rent: 'bg-[#e3edeb] text-[#355c59]',
  Commercial: 'bg-[#eae7f0] text-[#514660]',
  'Sharing flat': 'bg-[#f1e8db] text-[#694f30]',
}

function ListingArtwork({ category, className = 'h-30 w-full' }: { category: ListingCategory; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 300 128" preserveAspectRatio="xMidYMid slice" className={`block ${className} ${buildingColors[category]}`} fill="none" stroke="currentColor" strokeWidth="1.3">
    <circle cx="204" cy="39" r="24" fill="currentColor" opacity=".08" stroke="none" />
    <path d="M30 107h241M62 114h176M52 92h24m147 0h26M50 46h32m-16-16v32m168-11h18m-9-9v18" opacity=".35" />
    <path d={buildingShapes[category]} strokeLinejoin="round" />
  </svg>
}

function statusStyle(status: string) {
  if (['Active', 'Listed', 'Live', 'Completed', 'Replied', 'Confirmed', 'Report ready', 'Paid'].includes(status)) return 'bg-[#e4eedf] text-[#234638]'
  if (['Pending', 'Awaiting reply', 'Under review', 'In progress', 'Needs your reply', 'Time proposed'].includes(status)) return 'bg-[#f8eed9] text-[#60470e]'
  if (['Cancelled', 'Expired', 'Declined'].includes(status)) return 'bg-[#f7e6e2] text-[#75372d]'
  return 'bg-[#e7eeef] text-[#285052]'
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(status)}`}>{status}</span>
}

const profileThumbnails: Record<string, string> = {
  apartment: '/images/profile-madhurawada.webp',
  house: '/images/profile-gajuwaka.webp',
}

function WorkspaceThumbnail({ property, category, className, sizes }: { property: string; category: ListingCategory; className: string; sizes: string }) {
  const src = profileThumbnails[property]
  return <div className={`relative shrink-0 overflow-hidden bg-[#e3edeb] ${className}`}>
    {src ? <PropertyImage src={src} alt="" fill sizes={sizes} className="object-cover" /> : <ListingArtwork category={category} className="h-full w-full" />}
  </div>
}

function ProfileCards({ items, icon }: { items: readonly (CardRecord & { category?: ListingCategory; price?: string })[]; icon: IconName }) {
  if (!items.length) return <Empty icon={icon} title="Nothing to show" hint="No records match this view." />
  return <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
    {items.map(({ id, title, location, status, detail, category, price }) => <li key={id} className={`${panel} overflow-hidden`}>
      <article className="flex h-full flex-col">
        {category && <ListingArtwork category={category} />}
        <div className="flex flex-1 flex-col p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {category ? <span className="text-sm font-semibold text-[#234638]">{category === 'Buy' ? 'For sale' : category}</span> :
              <span className="grid size-9 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]"><Icon name={icon} className="size-[18px]" /></span>}
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(status)}`}>{status}</span>
          </div>
          <h3 className="mt-3 text-base font-semibold leading-snug">{title}</h3>
          <p className={`mt-1 text-sm leading-5 ${muted}`}>{location}</p>
          <p className={`mt-auto pt-3 text-sm leading-5 ${muted}`}>{detail}</p>
          {price && <p className="mt-3 border-t border-[#e4e4db] pt-3 text-base font-semibold text-[#234638]">{price}</p>}
        </div>
      </article>
    </li>)}
  </ul>
}

function ServiceCards({ items, icon, href, label }: { items: readonly CardRecord[]; icon: IconName; href: string; label: string }) {
  return <div className="space-y-3">
    <ProfileCards items={items} icon={icon} />
    <Link href={href} className={secondary}>{label} <DirectionArrow /></Link>
  </div>
}

function ProfileTabs<T extends string>({ label, options, value, onChange, children, nested = false, counts }: {
  label: string; options: readonly T[]; value: T; onChange: (value: T) => void; children: ReactNode; nested?: boolean; counts?: Record<T, number>
}) {
  const id = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  return <div className="min-w-0 space-y-3">
    <div role="tablist" aria-label={label} className={nested ? 'flex flex-wrap gap-1 rounded-2xl border border-[#e4e4db] bg-[#efefe7] p-1.5' : `${panel} flex flex-wrap gap-1 p-1.5`}>
      {options.map((option, index) => <button
        key={option}
        ref={(node) => { tabs.current[index] = node }}
        type="button"
        role="tab"
        id={`${id}-tab-${index}`}
        aria-label={counts ? `${option}, ${counts[option]}` : undefined}
        aria-controls={`${id}-panel-${index}`}
        aria-selected={option === value}
        tabIndex={option === value ? 0 : -1}
        onClick={() => onChange(option)}
        onKeyDown={(event) => {
          const next = event.key === 'ArrowRight' ? (index + 1) % options.length
            : event.key === 'ArrowLeft' ? (index - 1 + options.length) % options.length
            : event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : null
          if (next === null) return
          event.preventDefault()
          onChange(options[next])
          tabs.current[next]?.focus()
        }}
        className={`min-h-11 max-w-full flex-auto rounded-xl px-3 py-2 text-sm font-semibold sm:flex-none ${focus} ${option === value ? (nested ? 'bg-white text-[#234638] shadow-sm' : 'bg-[#234638] text-white') : 'text-[#234638] hover:bg-[#e4eedf]'}`}
      >{option}{counts && <span className={`ml-1.5 inline-flex rounded-full px-2 py-0.5 text-xs ${option === value ? 'bg-white text-[#234638]' : 'bg-[#e4eedf] text-[#234638]'}`}>{counts[option]}</span>}</button>)}
    </div>
    {options.map((option, index) => <div key={option} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={option !== value} tabIndex={0} className={`min-w-0 rounded-xl ${focus}`}>
      {option === value && <div className="motion-safe:animate-seed-rise">{children}</div>}
    </div>)}
  </div>
}

function ProfileFilters<T extends string>({ label, options, value, onChange, children, counts }: {
  label: string; options: readonly T[]; value: T; onChange: (value: T) => void; children: ReactNode; counts?: Record<T, number>
}) {
  const id = useId()
  return <div className="space-y-3">
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => <button
        key={option}
        type="button"
        aria-pressed={option === value}
        aria-label={counts ? `${option}, ${counts[option]}` : undefined}
        aria-controls={id}
        onClick={() => onChange(option)}
        className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold text-[#234638] ${focus} ${option === value ? 'border-[#87a08b] bg-[#e4eedf]' : 'border-[#c6cbbf] bg-white hover:bg-[#f0f4ee]'}`}
      >{option}{counts && <span className="ml-1.5 rounded-full bg-[#e4eedf] px-2 py-0.5 text-xs">{counts[option]}</span>}</button>)}
    </div>
    <div id={id} aria-live="polite">{children}</div>
  </div>
}

type VisitAction = 'reschedule' | 'cancel' | 'details' | 'accept' | 'propose' | 'decline' | 'phone' | 'complete'
type VisitPrompt = { visit: Visit; action: VisitAction }
const visitActionTitles: Record<VisitAction, string> = {
  reschedule: 'Reschedule visit', cancel: 'Cancel visit', details: 'Property details',
  accept: 'Accept visit', propose: 'Suggest another time', decline: 'Decline visit',
  phone: 'Visitor contact', complete: 'Mark visit completed',
}
const visitDateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const visitTimeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' })
const compactVisitButton = 'flex-auto px-2.5 sm:flex-1'
const dangerVisitButton = `${action} border border-[#e1b9b1] bg-white text-[#75372d] hover:bg-[#f7e6e2]`

function VisitDate({ visit }: { visit: Visit }) {
  return <div className={`flex flex-wrap gap-x-3 gap-y-1 text-sm ${muted}`}>
    <time dateTime={visit.date} className="inline-flex items-center gap-1.5"><Icon name="visits" className="size-4" />{visitDateFormat.format(new Date(`${visit.date}T00:00:00Z`)).replace(/^(\S+) /, '$1, ')}</time>
    <time dateTime={visit.time} className="inline-flex items-center gap-1.5"><Icon name="clock" className="size-4" />{visitTimeFormat.format(new Date(`${visit.date}T${visit.time}:00Z`))}</time>
  </div>
}

function VisitLocation({ location }: { location: string }) {
  return <p className={`flex items-center gap-1.5 text-sm leading-5 ${muted}`}><Icon name="pin" className="size-4 shrink-0" />{location}</p>
}

function VisitList({ visits, onAction }: { visits: Visit[]; onAction: (visit: Visit, action: VisitAction, trigger: HTMLButtonElement) => void }) {
  if (!visits.length) return <Empty icon="visits" title="No visits to show" hint="Choose another status to see other visits." />
  return <ul className="grid gap-3 sm:grid-cols-2">
    {visits.map((visit) => {
      const property = visitProperties[visit.property]
      const outgoing = visit.direction === 'I’m visiting'
      const button = (label: string, kind: VisitAction, className: string, icon?: IconName) => (
        <button type="button" className={className} onClick={(event) => onAction(visit, kind, event.currentTarget)}>
          {icon && <Icon name={icon} className="size-4 shrink-0" />}{label}
        </button>
      )
      const badge = <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(visit.status)}`}>{visit.status}</span>
      const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${property.location}, India`)}`
      return <li key={visit.id} className={`${panel} flex flex-col`}>
        <article className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
          {outgoing ? <>
            <div className="flex items-start gap-3">
              <WorkspaceThumbnail property={visit.property} category={property.artwork} className="size-19 rounded-2xl sm:size-22" sizes="88px" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-start justify-between gap-1.5"><h3 className="text-base font-semibold leading-snug">{property.title}</h3>{badge}</div>
                <VisitLocation location={property.location} />
                <VisitDate visit={visit} />
              </div>
            </div>
            <div className="mt-auto flex items-center gap-3 rounded-xl bg-[#f4f6f1] px-3 py-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e2ebda] text-[#234638]"><Icon name="personal" className="size-4" /></span>
              <div className="min-w-0 text-sm"><p className={muted}>Agent</p><p className="font-semibold">{visit.agent}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              {visit.status === 'Upcoming' ? <>
                <a href={directions} target="_blank" rel="noreferrer" aria-label={`Directions to ${property.location} (opens in a new tab)`} className={`${secondary} ${compactVisitButton}`}><Icon name="navigation" className="size-4 shrink-0" />Directions</a>
                {button('Reschedule', 'reschedule', `${secondary} ${compactVisitButton}`)}
                {button('Cancel', 'cancel', `${dangerVisitButton} ${compactVisitButton}`)}
              </> : button('View property', 'details', `${secondary} w-full`)}
            </div>
          </> : <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e2ebda] text-base font-semibold text-[#234638]">{visit.visitor[0]}</span>
                <div className="min-w-0"><h3 className="text-base font-semibold leading-snug">{visit.visitor}</h3><p className={`text-sm ${muted}`}>{visit.purpose}</p></div>
              </div>
              {badge}
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-3 rounded-xl bg-[#f4f6f1] p-3">
              <WorkspaceThumbnail property={visit.property} category={property.artwork} className="h-15 w-18 rounded-lg" sizes="72px" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold">{property.title}</p><VisitLocation location={property.location} /><VisitDate visit={visit} />
              </div>
            </div>
            {visit.status === 'Needs your reply' && <div className="flex flex-wrap gap-2">
              {button('Accept', 'accept', `${primary} ${compactVisitButton}`)}
              {button('Other time', 'propose', `${secondary} ${compactVisitButton}`)}
              {button('Decline', 'decline', `${dangerVisitButton} ${compactVisitButton}`)}
            </div>}
            {visit.status === 'Confirmed' && <div className="flex flex-wrap gap-2">
              {visit.phone && button(visit.phone, 'phone', `${secondary} ${compactVisitButton}`, 'phone')}
              {button('Mark completed', 'complete', `${primary} ${compactVisitButton}`)}
            </div>}
          </>}
        </article>
      </li>
    })}
  </ul>
}

function VisitDialog({ prompt, onClose, onSave }: { prompt: VisitPrompt; onClose: () => void; onSave: (visit: Visit, message: string) => void }) {
  const { visit, action: kind } = prompt
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [error, setError] = useState('')
  const property = visitProperties[visit.property]
  const scheduling = kind === 'reschedule' || kind === 'propose'
  const viewing = kind === 'details' || kind === 'phone'
  const destructive = kind === 'cancel' || kind === 'decline'
  const inputClass = `min-h-11 w-full min-w-0 rounded-lg border border-[#a6b1a4] px-2 text-sm ${focus}`

  useEffect(() => { dialog.current?.showModal() }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (scheduling) {
      const data = new FormData(event.currentTarget)
      const date = String(data.get('date') ?? '')
      const time = String(data.get('time') ?? '')
      if (date === visit.date && time === visit.time) { setError('Choose a different date or time.'); return }
      const timestamp = Date.parse(`${date}T${time}:00+05:30`)
      if (!Number.isFinite(timestamp) || timestamp <= Date.now()) { setError('Choose a future date and time (IST).'); return }
      if (kind === 'reschedule' && visit.direction === 'I’m visiting') onSave({ ...visit, date, time }, 'New visit time saved in this workspace.')
      if (kind === 'propose' && visit.direction === 'Visiting my property') onSave({ ...visit, date, time, status: 'Time proposed' }, 'Proposed time saved in this workspace.')
    } else if (kind === 'cancel' && visit.direction === 'I’m visiting') {
      onSave({ ...visit, status: 'Cancelled' }, 'Visit marked cancelled in this workspace.')
    } else if (visit.direction === 'Visiting my property') {
      if (kind === 'accept') onSave({ ...visit, status: 'Confirmed' }, 'Visit marked confirmed in this workspace.')
      if (kind === 'decline') onSave({ ...visit, status: 'Declined' }, 'Visit marked declined in this workspace.')
      if (kind === 'complete') onSave({ ...visit, status: 'Completed' }, 'Visit marked completed in this workspace.')
    }
    dialog.current?.close()
  }

  return <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-[22px] border border-[#e4e4db] bg-white p-5 text-[#1e2f26] shadow-xl backdrop:bg-[#172b22]/60 sm:p-6">
    <h3 id={titleId} className="text-xl font-semibold">{visitActionTitles[kind]}</h3>
    {kind === 'details' ? <div className="my-4 space-y-3">
      <WorkspaceThumbnail property={visit.property} category={property.artwork} className="h-32 w-full rounded-xl" sizes="(max-width: 480px) 90vw, 390px" />
      <h4 className="text-lg font-semibold">{property.title}</h4>
      <VisitLocation location={property.location} />
      <dl className={`grid gap-2 text-sm ${muted}`}>
        <div><dt className="font-semibold text-[#1e2f26]">Property type</dt><dd>{property.type}</dd></div>
        <div><dt className="font-semibold text-[#1e2f26]">Layout</dt><dd>{property.layout}</dd></div>
      </dl>
    </div> : kind === 'phone' && visit.direction === 'Visiting my property' ? <div className="my-4 space-y-2 text-sm">
      <p className="font-semibold">{visit.visitor} · {visit.phone}</p>
      <p className={muted}>The full phone number isn’t available here.</p>
    </div> : <div className="my-4 space-y-2">
      <p className="text-sm font-semibold">{visit.direction === 'Visiting my property' ? `${visit.visitor} · ${property.title}` : property.title}</p>
      <VisitDate visit={visit} />
    </div>}
    {viewing ? <button type="button" className={secondary} onClick={() => dialog.current?.close()}>Close</button> :
      <form onSubmit={submit} className="space-y-4">
        {scheduling && <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid min-w-0 gap-1 text-sm font-semibold">Visit date<input required type="date" name="date" defaultValue={visit.date} className={inputClass} /></label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold">Visit time (IST)<input required type="time" name="time" defaultValue={visit.time} className={inputClass} /></label>
        </div>}
        {error && <p role="alert" className="text-sm text-[#75372d]">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={() => dialog.current?.close()}>Go back</button>
          <button type="submit" className={destructive ? dangerVisitButton : primary}>{scheduling ? (kind === 'propose' ? 'Save proposed time' : 'Save new time') : visitActionTitles[kind]}</button>
        </div>
      </form>}
  </dialog>
}

function WorkspaceDialog({ title, onClose, children, closeIcon = false, sheet = false }: { title: string; onClose: () => void; children: (close: () => void) => ReactNode; closeIcon?: boolean; sheet?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLElement>('[data-dialog-initial]')?.focus()
  }, [])
  return <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose} className={`m-auto max-h-[90dvh] overflow-y-auto rounded-[22px] border border-[#e4e4db] bg-white p-5 text-[#1e2f26] shadow-xl backdrop:bg-[#172b22]/60 sm:p-6 ${sheet ? 'w-full max-w-lg max-sm:mb-0 max-sm:rounded-b-none' : 'w-[calc(100%-2rem)] max-w-md'}`}>
    <div className="mb-4 flex items-center justify-between gap-2">
      <h3 id={titleId} className="text-xl font-semibold">{title}</h3>
      {closeIcon && <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className={`grid size-11 shrink-0 place-items-center rounded-xl text-[#234638] hover:bg-[#edf2e8] ${focus}`}><Icon name="close" /></button>}
    </div>
    {children(() => dialog.current?.close())}
  </dialog>
}

const workspaceField = `min-h-11 w-full min-w-0 rounded-xl border border-[#a6b1a4] bg-white px-3 py-2 text-sm ${focus}`
const workspaceDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
function useWorkspaceDate() {
  const [date, setDate] = useState('')
  useEffect(() => { setDate(workspaceDay.format(new Date())) }, [])
  return date
}

function RelativeDate({ today, age, time, children }: { today: string; age: number; time?: string; children: ReactNode }) {
  const date = Date.parse(`${today}T00:00:00Z`) - age * 86400000
  const iso = Number.isFinite(date) ? new Date(date).toISOString().slice(0, 10) : ''
  return <time dateTime={iso ? (time ? `${iso}T${time}:00+05:30` : iso) : undefined}>{children}</time>
}

function EnquiryConversation({ record, today }: { record: Enquiry; today: string }) {
  const sent = record.direction === 'Sent by me'
  return <div className="space-y-2 text-sm leading-6">
    <div className="rounded-xl bg-[#f4f6f1] p-3">
      <p className="flex flex-wrap justify-between gap-x-2 font-semibold">{sent ? 'You' : record.person}<span className={`font-normal ${muted}`}><RelativeDate today={today} age={record.age} time={record.time}>{record.age ? 'Yesterday' : `Today, ${visitTimeFormat.format(new Date(`2000-01-01T${record.time}:00Z`))}`}</RelativeDate></span></p>
      <p className="mt-1 break-words">{record.message}</p>
    </div>
    {record.reply && <div className="rounded-xl border border-[#dbe6d8] bg-[#edf3ea] p-3">
      <p className="font-semibold text-[#234638]">{sent ? `${record.person} replied` : 'Your reply'}</p>
      <p className="mt-1 whitespace-pre-wrap break-words">{record.reply}</p>
    </div>}
  </div>
}

function EnquiryList({ items, onChange }: { items: Enquiry[]; onChange: (record: Enquiry) => void }) {
  const [chat, setChat] = useState<Enquiry | null>(null)
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const today = useWorkspaceDate()
  function update(record: Enquiry, notice: string) {
    onChange(record)
    setMessage(notice)
  }
  return <>
    <div role="status">{message && <p className="mb-3 rounded-xl bg-[#e4eedf] px-4 py-3 text-sm text-[#234638]">{message}</p>}</div>
    <ul className="grid gap-3 sm:grid-cols-2">{items.map((record) => {
      const sent = record.direction === 'Sent by me'
      return <li key={record.id} id={`enquiry-${record.id}`} tabIndex={-1} className={`${panel} ${focus}`}>
        <article className="flex h-full flex-col gap-4 p-4 sm:p-5">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className={sent ? 'grid size-12 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]' : 'grid size-11 shrink-0 place-items-center rounded-full bg-[#e2ebda] font-semibold text-[#234638]'}>{sent ? <Icon name="properties" /> : record.person[0]}</span>
              <div className="min-w-0"><h3 className="text-base font-semibold leading-snug">{sent ? record.property : record.person}</h3>
                {sent && <p className="mt-0.5 text-sm font-semibold text-[#234638]">{record.price}</p>}
                <p className={`text-sm ${muted}`}>{sent ? record.person : `On ${record.property}`}</p>
              </div>
            </div>
            <StatusBadge status={record.status} />
          </header>
          <EnquiryConversation record={record} today={today} />
          <div className="mt-auto">
            {sent && record.status === 'Replied' && <button type="button" className={`${secondary} w-full`} onClick={(event) => { trigger.current = event.currentTarget; setChat(record) }}><Icon name="enquiries" className="size-4" />Open chat</button>}
            {sent && record.status === 'Awaiting reply' && <button type="button" aria-disabled={!!record.reminded} className={`${secondary} w-full aria-disabled:bg-[#f4f6f1]`} onClick={() => { if (!record.reminded) update({ ...record, reminded: true }, 'Reminder saved in this workspace.') }}><Icon name="enquiries" className="size-4" />{record.reminded ? 'Reminder saved' : 'Send a reminder'}</button>}
            {!sent && record.status === 'New' && <form className="flex flex-wrap gap-2" onSubmit={(event) => {
              event.preventDefault()
              const reply = String(new FormData(event.currentTarget).get('reply') ?? '').trim()
              if (!reply) { setMessage('Write a reply before sending.'); return }
              update({ ...record, status: 'Replied', reply }, 'Reply added to this conversation in the workspace.')
              document.getElementById(`enquiry-${record.id}`)?.focus()
            }}>
              <input required maxLength={1000} name="reply" aria-label={`Reply to ${record.person}`} placeholder="Write a reply." className={`${workspaceField} flex-1 basis-36`} />
              <button type="submit" className={`${primary} flex-auto`}><Icon name="navigation" className="size-4" />Send</button>
            </form>}
            {!sent && record.status === 'Replied' && <button type="button" className={`${secondary} w-full`} onClick={() => { update({ ...record, status: 'Closed' }, 'Enquiry marked closed in this workspace.'); document.getElementById(`enquiry-${record.id}`)?.focus() }}>Mark as closed</button>}
          </div>
        </article>
      </li>
    })}</ul>
    {chat && <WorkspaceDialog title={`Chat with ${chat.person}`} onClose={() => { setChat(null); trigger.current?.focus() }}>
      {(close) => <div className="space-y-4"><p className="text-sm font-semibold">{chat.property}</p><EnquiryConversation record={chat} today={today} /><button type="button" className={secondary} onClick={close}>Close</button></div>}
    </WorkspaceDialog>}
  </>
}

const contactFields = [
  { key: 'mobile', label: 'Mobile number', phone: true },
  { key: 'email', label: 'Email address', phone: false },
  { key: 'altMobile', label: 'Alternate mobile', phone: true },
  { key: 'altEmail', label: 'Alternate email', phone: false },
] as const
type ContactField = (typeof contactFields)[number]
const previewCode = '246810'

function maskedContact(value: string, phone: boolean) {
  if (phone) return `+91 •••••• ${value.slice(-4)}`
  const [name, domain] = value.split('@')
  return `${name.slice(0, 2)}••••@${domain}`
}

function ContactChange({ field, current, other, onSave, onClose }: { field: ContactField; current: string; other: string; onSave: (value: string) => void; onClose: () => void }) {
  const [step, setStep] = useState(current ? 0 : 1)
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [target, setTarget] = useState('')
  const [error, setError] = useState('')
  const [help, setHelp] = useState(false)
  const [seconds, setSeconds] = useState(26)
  const [deadline, setDeadline] = useState(() => Date.now() + 26000)
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  const nextField = useRef<HTMLInputElement>(null)
  const kind = field.phone ? 'mobile number' : 'email address'

  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [deadline])
  useEffect(() => {
    if (step === 1) nextField.current?.focus()
    else boxes.current[0]?.focus()
  }, [step])

  function fillCode(value: string, start = 0) {
    const clean = value.replace(/\D/g, '').slice(0, 6)
    setDigits((previous) => Array.from({ length: 6 }, (_, index) => start === 0 ? clean[index] ?? '' : index >= start && index < start + clean.length ? clean[index - start] : previous[index]))
    return clean.length
  }

  return <WorkspaceDialog title={current ? `Change ${kind}` : `Add ${field.label.toLowerCase()}`} closeIcon onClose={onClose}>
    {(close) => <div className="space-y-4">
      <ol aria-label="Verification steps" className="flex items-start">
        {['Verify current', field.phone ? 'New phone' : 'New email', 'Confirm'].map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined} className="relative grid flex-1 justify-items-center gap-1.5 text-center text-sm font-medium">
          {index < 2 && <span aria-hidden="true" className="absolute top-4 left-1/2 h-px w-full bg-[#c6cbbf]" />}
          <span className={`relative grid size-8 place-items-center rounded-full ${index === step ? 'bg-[#234638] text-white' : 'border border-[#c6cbbf] bg-[#f4f6f1] text-[#234638]'}`}>{index + 1}</span><span>{label}</span>
        </li>)}
      </ol>
      <div className="flex items-start gap-2 rounded-xl bg-[#edf2e8] p-3 text-sm leading-6 text-[#234638]"><Icon name="privacy" className="mt-0.5 size-5 shrink-0" /><p>{step === 0 ? `For your security, first confirm it’s you. A live account would send a code to your current ${kind}.` : step === 1 ? `Enter the ${kind} you want to use.` : `Confirm your new ${kind} before saving it.`}</p></div>
      <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault()
        setError('')
        if (step === 1) {
          const normalized = field.phone ? `+91 ${target.replace(/\D/g, '').slice(-10)}` : target.trim()
          if ([current, other].some((value) => value.toLowerCase() === normalized.toLowerCase())) {
            setError(`Enter a different ${kind}.`); return
          }
          setTarget(normalized)
          setDeadline(Date.now() + 26000)
          setDigits(Array(6).fill(''))
          setStep(2)
        } else if (digits.join('') !== previewCode) {
          setError('Enter the six-digit preview code shown above.')
        } else if (step === 0) {
          setDigits(Array(6).fill(''))
          setHelp(false)
          setStep(1)
        } else {
          onSave(target)
          close()
        }
      }}>
        {step === 1 ? <label className="grid gap-1 text-sm font-semibold">New {kind}<input ref={nextField} data-dialog-initial type={field.phone ? 'tel' : 'email'} inputMode={field.phone ? 'tel' : 'email'}
          required maxLength={field.phone ? 15 : 254} pattern={field.phone ? '(?:\\+91 ?)?[6-9][0-9]{9}' : undefined} placeholder={field.phone ? '+91 9876543210' : 'name@example.com'} value={target} onChange={(event) => setTarget(event.target.value)} className={workspaceField} /></label> : <>
          <p className="break-words text-sm">6-digit code for <strong>{maskedContact(step === 0 ? current : target, field.phone)}</strong></p>
          <p className={`text-sm ${muted}`}>Preview code: <strong className="tracking-wider">{previewCode}</strong>. No text or email is sent.</p>
          <div role="group" aria-label="Verification code digits" className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {digits.map((digit, index) => <input key={index} ref={(element) => { boxes.current[index] = element }} data-dialog-initial={index === 0 ? '' : undefined} type="text" inputMode="numeric" autoComplete="off" aria-label={`Code digit ${index + 1}`} value={digit}
              className={`min-h-11 w-full min-w-0 rounded-lg border border-[#a6b1a4] text-center text-base font-semibold ${focus}`}
              onChange={(event) => {
                const clean = event.target.value.replace(/\D/g, '')
                if (clean.length === 6) { fillCode(clean); boxes.current[5]?.focus(); return }
                setDigits((previous) => previous.map((value, i) => i === index ? clean.slice(-1) : value))
                if (clean && index < 5) boxes.current[index + 1]?.focus()
              }} onFocus={(event) => event.currentTarget.select()}
              onPaste={(event) => { event.preventDefault(); const pasted = event.clipboardData.getData('text'); const start = pasted.replace(/\D/g, '').length === 6 ? 0 : index; const count = fillCode(pasted, start); boxes.current[Math.min(start + count, 5)]?.focus() }}
              onKeyDown={(event) => { if (event.key === 'Backspace' && !digit) boxes.current[index - 1]?.focus(); if (event.key === 'ArrowLeft') boxes.current[index - 1]?.focus(); if (event.key === 'ArrowRight') boxes.current[index + 1]?.focus() }} />)}
          </div>
          <input type="text" inputMode="numeric" autoComplete="one-time-code" aria-label="Enter 6-digit code" placeholder="Enter 6-digit code" value={digits.join('')} onChange={(event) => fillCode(event.target.value)} className={workspaceField} />
        </>}
        {error && <p role="alert" className="text-sm text-[#75372d]">{error}</p>}
        <button type="submit" className={`${primary} w-full`}>{step === 1 ? 'Continue' : 'Verify'}</button>
      </form>
      {step !== 1 && <div className="flex flex-wrap justify-between gap-x-2">
        <button type="button" aria-expanded={help} className={`${action} px-1 text-[#234638] underline`} onClick={() => step === 2 ? (setError(''), setStep(1)) : setHelp(!help)}>{field.phone ? 'Wrong number?' : 'Wrong email?'}</button>
        <button type="button" disabled={seconds > 0} className={`${action} px-1 text-[#234638] disabled:text-[#505b53]`} onClick={() => { setDeadline(Date.now() + 26000); setDigits(Array(6).fill('')); setError(''); boxes.current[0]?.focus() }}>{seconds > 0 ? `Resend in ${seconds}s` : 'Resend code'}</button>
        {help && <p className={`w-full text-sm ${muted}`}>If you can’t access your current {kind}, contact support. <a href="/profile#help" onClick={close} className={`inline-flex min-h-11 items-center underline ${focus}`}>Help & support</a></p>}
      </div>}
    </div>}
  </WorkspaceDialog>
}

const addressFields = [
  { key: 'address', label: 'Street address', auto: 'street-address' },
  { key: 'city', label: 'City', auto: 'address-level2' },
  { key: 'pin', label: 'PIN code', auto: 'postal-code' },
  { key: 'state', label: 'State', auto: 'address-level1' },
] as const

function PersonalInformation({ profile, onChange, onNotice }: { profile: Profile; onChange: (change: Partial<Profile>) => void; onNotice: (message: string) => void }) {
  const [role, setRole] = useState(profile.role)
  const [contact, setContact] = useState<ContactField | null>(null)
  const photo = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const today = useWorkspaceDate()
  const fieldLabel = 'grid min-w-0 gap-1.5 text-sm font-semibold'

  return <div className="space-y-4">
    <section aria-label="Profile information" className={`${panel} flex flex-wrap items-center gap-5 p-4 sm:p-6`}>
      <div className="relative size-24 shrink-0">
        <div className="relative size-full overflow-hidden rounded-2xl bg-[#edf2e8]">
          {profile.image ? <PropertyImage src={profile.image} alt="" fill sizes="96px" className="object-cover" /> : <span className="grid size-full place-items-center text-[#234638]"><Icon name="personal" className="size-8" /></span>}
        </div>
        <button aria-label="Change profile picture" type="button" className={`absolute -right-2 -bottom-2 grid size-11 place-items-center rounded-full border-2 border-white bg-[#234638] text-white hover:bg-[#16382a] ${focus}`} onClick={() => photo.current?.click()}><Icon name="camera" /></button>
        <input ref={photo} aria-label="Profile picture file" type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (!file) return
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { onNotice('Choose a JPEG, PNG, or WebP image up to 5 MB.'); return }
          const reader = new FileReader()
          reader.onload = () => { if (typeof reader.result === 'string') { onChange({ image: reader.result }); onNotice('Profile picture updated for this visit.') } }
          reader.onerror = () => onNotice('That picture could not be opened. Choose another file.')
          reader.readAsDataURL(file)
        }} />
      </div>
      <div className="min-w-0"><h3 className="break-words text-2xl font-semibold tracking-tight">{profile.name}</h3>
      </div>
    </section>
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const read = (key: string) => String(data.get(key) ?? '').trim()
      if (!read('name')) { onNotice('Enter your full name.'); return }
      onChange({ name: read('name'), birth: read('birth'), gender: read('gender'), role, address: read('address'), city: read('city'), pin: read('pin'), state: read('state') })
      onNotice('Profile details saved for this visit.')
    }}>
      <section aria-label="Basic details" className={`${panel} space-y-4 p-4 sm:p-6`}>
        <h3 className="text-lg font-semibold">Basic details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={fieldLabel}>Full name<input className={workspaceField} name="name" defaultValue={profile.name} autoComplete="name" required maxLength={100} /></label>
          <label className={fieldLabel}>Date of birth<input className={workspaceField} name="birth" type="date" defaultValue={profile.birth} autoComplete="bday" max={today || undefined} /></label>
          <label className={fieldLabel}>Gender<select className={workspaceField} name="gender" defaultValue={profile.gender}><option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option></select></label>
          <fieldset className="min-w-0"><legend className="mb-1.5 text-sm font-semibold">I am a</legend><div className="flex flex-wrap gap-2">
            {roles.map((value) => <label key={value} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-3 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#2d6149] ${role === value ? 'border-[#87a08b] bg-[#e4eedf] text-[#234638]' : 'border-[#c6cbbf] bg-white'}`}><input className="sr-only" type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />{value}</label>)}
          </div></fieldset>
        </div>
      </section>
      <section aria-label="Contact details" className={`${panel} p-4 sm:p-6`}>
        <h3 className="text-lg font-semibold">Contact details</h3>
        <p className={`mt-1 text-sm leading-6 ${muted}`}>Every phone number and email must be verified with an OTP.</p>
        <ul className="mt-3 divide-y divide-[#e4e4db]">{contactFields.map((field) => {
          const value = profile[field.key]
          const verified = profile.verifiedContacts.includes(field.key)
          return <li key={field.key} className="flex flex-wrap items-center gap-3 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]"><Icon name={field.phone ? 'phone' : 'mail'} /></span>
            <div className="min-w-0 flex-1 basis-24"><p className="text-sm font-semibold">{field.label}</p><p className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-sm ${muted}`}><span className="min-w-0 break-all">{value || 'Not added'}</span>{verified && value && <span className="text-[#234638]" title="Verified"><Icon name="verified" className="size-4" /><span className="sr-only">Verified</span></span>}</p></div>
            <button type="button" aria-label={`${value ? 'Change' : 'Add'} ${field.label.toLowerCase()}`} className={secondary} onClick={(event) => { trigger.current = event.currentTarget; setContact(field) }}>{!value && <Icon name="plus" className="size-4" />}{value ? 'Change' : 'Add'}</button>
          </li>
        })}</ul>
      </section>
      <section aria-label="Address" className={`${panel} space-y-4 p-4 sm:p-6`}>
        <h3 className="text-lg font-semibold">Address</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {addressFields.map(({ key, label, auto }) => <label key={key} className={`${fieldLabel} ${key === 'address' ? 'sm:col-span-2' : ''}`}>{label}<input name={key} className={workspaceField} defaultValue={profile[key]} autoComplete={auto} inputMode={key === 'pin' ? 'numeric' : undefined} pattern={key === 'pin' ? '[1-9][0-9]{5}' : undefined} maxLength={key === 'pin' ? 6 : 160} /></label>)}
        </div>
        <button type="submit" className={primary}>Save changes</button>
      </section>
    </form>
    {contact && <ContactChange field={contact} current={profile[contact.key]} other={profile[contact.key === 'mobile' ? 'altMobile' : contact.key === 'altMobile' ? 'mobile' : contact.key === 'email' ? 'altEmail' : 'email']} onSave={(value) => {
      onChange({ [contact.key]: value, verifiedContacts: [...new Set([...profile.verifiedContacts, contact.key])] })
      onNotice(`${contact.label} updated for this visit.`)
    }} onClose={() => { setContact(null); trigger.current?.focus() }} />}
  </div>
}

const transactionFilters = ['All', 'Paid', 'Pending', 'Refunded'] as const
type Transaction = { title: string; amount: number; date: string; clock?: string; method: string; status: Exclude<(typeof transactionFilters)[number], 'All'>; ref: string }
const transactions: Transaction[] = [
  { title: 'Rental agreement draft', amount: 599, date: '2026-11-12', clock: '10:42 AM', method: 'UPI', status: 'Paid', ref: 'SP-RA-260418' },
  { title: 'Verified owner & property details', amount: 799, date: '2026-10-24', method: 'Visa ending in 4421', status: 'Paid', ref: 'SP-VO-261024' },
  { title: 'Property verification report', amount: 799, date: '2026-10-18', method: 'UPI', status: 'Refunded', ref: 'SP-VR-261018' },
  { title: 'Property management', amount: 2500, date: '2026-10-02', method: 'UPI', status: 'Paid', ref: 'SP-PM-261002' },
]

function TransactionDetails({ record, onClose }: { record: Transaction; onClose: () => void }) {
  const money = (value: number) => serviceMoney.format(value)
  const base = Math.round(record.amount / 1.18)
  const tax = record.amount - base
  const dateTime = [serviceDate.format(new Date(record.date)), record.clock].filter(Boolean).join(', ')
  const fields = [['Paid for', record.title], ['Paid to', 'Seedha'], ['Date & time', dateTime], ['Payment method', record.method], ['Reference ID', record.ref]]
  const charges = [['Base amount', money(base)], ['GST (18%)', money(tax)], ['Total', money(record.amount)]]
  const invoice = ['Seedha · Invoice preview', 'Not proof of payment or a tax invoice.', '', ...[...fields, ['Status', record.status], ...charges].map(([label, value]) => `${label}: ${value}`)].join('\n')
  return <WorkspaceDialog title="Transaction details" onClose={onClose} closeIcon>
    {() => <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#edf2e8] p-4"><strong className="text-3xl font-semibold tracking-tight">{money(record.amount)}</strong><StatusBadge status={record.status} /></div>
      <dl className="divide-y divide-[#e4e4db] text-sm">{fields.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-2 py-2">
        <dt className={muted}>{label}</dt><dd className="break-words text-right font-semibold">{value}</dd>
      </div>)}</dl>
      <section className="rounded-xl border border-[#e4e4db] p-3">
        <h4 className="mb-2 text-base font-semibold">Amount breakdown</h4>
        <dl className="space-y-1 text-sm">{charges.map(([label, value]) => <div key={label} className={`flex justify-between gap-2 ${label === 'Total' ? 'mt-2 border-t border-[#e4e4db] pt-2 font-semibold' : muted}`}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>
      <section className="space-y-2"><h4 className="text-base font-semibold">Payment progress</h4><ol className="space-y-1.5 text-sm">
        {(record.status === 'Refunded' ? ['Payment initiated', 'Payment confirmed', 'Payment refunded'] : record.status === 'Paid' ? ['Payment initiated', 'Payment confirmed'] : ['Payment initiated']).map((stage) => <li key={stage} className="flex items-center gap-2"><Icon name="verified" className="size-4 text-[#234638]" />{stage}</li>)}
      </ol></section>
      {record.status !== 'Pending' && <><a href={`data:text/plain;charset=utf-8,${encodeURIComponent(invoice)}`} download={`${record.ref}-invoice-preview.txt`} className={`${primary} w-full`}><Icon name="download" className="size-4" />Download invoice</a><p className={`text-sm ${muted}`}>Invoice preview only. Not proof of payment.</p></>}
    </div>}
  </WorkspaceDialog>
}

function PaymentsView() {
  const [filter, setFilter] = useState<(typeof transactionFilters)[number]>('All')
  const [transaction, setTransaction] = useState<Transaction | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const paid = transactions.filter(({ status }) => status === 'Paid')
  const refunds = transactions.filter(({ status }) => status === 'Refunded').length
  const matches = transactions.filter(({ status }) => filter === 'All' || filter === status)
  return <div className="space-y-4">
    <section className={`${panel} flex flex-wrap items-end justify-between gap-5 bg-white p-5 sm:p-6`}>
      <div><h3 className={`text-sm font-semibold ${muted}`}>Total paid</h3><p className="mt-1 text-4xl font-semibold tracking-tight text-[#234638]">{serviceMoney.format(paid.reduce((total, row) => total + row.amount, 0))}</p></div>
      <div className="flex flex-wrap gap-2">{([[ 'payments', `${paid.length} payments`], ['renew', `${refunds} refund${refunds === 1 ? '' : 's'}`]] as const).map(([icon, label]) => <span key={icon} className="inline-flex items-center gap-2 rounded-xl bg-[#edf2e8] px-3 py-2 text-sm font-medium text-[#234638]"><Icon name={icon} className="size-4" />{label}</span>)}</div>
    </section>
    <ProfileFilters label="Transaction status" options={transactionFilters} value={filter} onChange={setFilter}>
      <h3 className="mb-3 text-base font-semibold">Transaction history</h3>
      {matches.length ? <ul className="space-y-2.5">{matches.map((row) => <li key={row.ref} className={panel}>
        <button type="button" className={`flex min-h-16 w-full items-center gap-2.5 rounded-[22px] p-3 text-left hover:bg-[#f4f6f1] sm:gap-4 sm:p-4 ${focus}`} onClick={(event) => { trigger.current = event.currentTarget; setTransaction(row) }}>
          <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638] sm:grid"><Icon name="payments" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold sm:text-base">{row.title}</span><span className={`mt-1 flex flex-wrap gap-x-2 text-sm ${muted}`}><ServiceDate value={row.date} /><span>{row.method}</span></span></span>
          <span className="grid shrink-0 justify-items-end gap-1 text-sm font-semibold"><span>{serviceMoney.format(row.amount)}</span><StatusBadge status={row.status} /></span>
          <Icon name="chevron" className="size-4 shrink-0 text-[#234638]" />
        </button>
      </li>)}</ul> : <Empty icon="payments" title={`No ${filter.toLowerCase()} transactions`} hint="Choose another filter to see earlier transactions." />}
    </ProfileFilters>
    {transaction && <TransactionDetails record={transaction} onClose={() => { setTransaction(null); trigger.current?.focus() }} />}
  </div>
}

function ActivityView({ recent, visits, onVisitChange, enquiries, onEnquiryChange }: { recent: PropertyBookmark[]; visits: Visit[]; onVisitChange: (visit: Visit) => void; enquiries: Enquiry[]; onEnquiryChange: (record: Enquiry) => void }) {
  const [activity, setActivity] = useState<(typeof activityTabs)[number]>('Visits')
  const [visitDirection, setVisitDirection] = useState<(typeof visitTabs)[number]>('I’m visiting')
  const [visitStatus, setVisitStatus] = useState<(typeof visitFilters)[number]>('All')
  const [enquiryDirection, setEnquiryDirection] = useState<(typeof enquiryTabs)[number]>('Sent by me')
  const [prompt, setPrompt] = useState<VisitPrompt | null>(null)
  const [visitNotice, setVisitNotice] = useState('')
  const opener = useRef<HTMLButtonElement>(null)
  const matchingVisits = visits.filter((visit) => visit.direction === visitDirection &&
    (visitDirection === 'Visiting my property' || visitStatus === 'All' || visit.status === visitStatus))
  const visitList = <VisitList visits={matchingVisits} onAction={(visit, action, trigger) => {
    opener.current = trigger
    setVisitNotice('')
    setPrompt({ visit, action })
  }} />
  return <div className="space-y-5">
    <ProfileTabs label="Activity" options={activityTabs} value={activity} onChange={setActivity}>
      {activity === 'Visits' && <ProfileTabs nested label="Visit direction" options={visitTabs} value={visitDirection} onChange={setVisitDirection}>
        <div role="status">{visitNotice && <p className="mb-3 rounded-xl bg-[#e4eedf] px-4 py-3 text-sm font-medium text-[#234638]">{visitNotice}</p>}</div>
        {visitDirection === 'I’m visiting' ? <ProfileFilters label="Visit status" options={visitFilters} value={visitStatus} onChange={setVisitStatus}>
          {visitList}
        </ProfileFilters> : visitList}
      </ProfileTabs>}
      {activity === 'Enquiries' && <ProfileTabs nested label="Enquiry direction" options={enquiryTabs} value={enquiryDirection} onChange={setEnquiryDirection}>
        <EnquiryList items={enquiries.filter((enquiry) => enquiry.direction === enquiryDirection)} onChange={onEnquiryChange} />
      </ProfileTabs>}
      {activity === 'Drafts' && <ServiceCards items={draftCards} icon="documents" href="/post-property" label="Create a listing" />}
    </ProfileTabs>
    {prompt && <VisitDialog prompt={prompt} onClose={() => {
      setPrompt(null)
      if (opener.current?.isConnected) opener.current.focus()
      else document.getElementById('profile-section-title')?.focus()
    }} onSave={(visit, message) => {
      onVisitChange(visit)
      setVisitNotice(message)
    }} />}
    {recent.length > 0 && <div className="space-y-2">
      <h3 className="px-1 text-base font-semibold">Recently viewed</h3>
      <PropertyRows items={recent} />
    </div>}
  </div>
}

type ListingAction = 'Edit' | 'Boost' | 'Remove'
function MyPropertiesView({ listings, onChange, onRemove }: { listings: WorkspaceListing[]; onChange: (listing: WorkspaceListing) => void; onRemove: (id: string) => void }) {
  const [category, setCategory] = useState<(typeof listingFilters)[number]>('All')
  const [prompt, setPrompt] = useState<{ listing: WorkspaceListing; kind: ListingAction } | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const today = useWorkspaceDate()
  const matches = listings.filter((listing) => category === 'All' || listing.category === category)

  return <>
    <div role="status">{notice && <p className="rounded-xl bg-[#e4eedf] px-4 py-3 text-sm text-[#234638]">{notice}</p>}</div>
    <ProfileFilters label="Listing category" options={listingFilters} value={category} onChange={setCategory}>
      {matches.length ? <ul className="grid gap-3 sm:grid-cols-2">
        {matches.map((listing) => <li key={listing.id} className={`${panel} overflow-hidden`}>
          <article className="flex h-full flex-col">
            <WorkspaceThumbnail property={listing.id} category={listing.category} className="h-32 w-full" sizes="(max-width: 639px) 95vw, 420px" />
            <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-[#234638]">{listing.category}</span><StatusBadge status={listing.status} /></div>
              <div><h3 className="mb-1 text-lg font-semibold leading-snug">{listing.title}</h3><VisitLocation location={listing.location} /></div>
              <p className="text-lg font-semibold text-[#234638]">{listing.price}</p>
              <div className={`mt-auto flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-[#f4f6f1] px-3 py-2.5 text-sm ${muted}`}>
                <span><strong>{listing.views}</strong> views</span><span><strong>{listing.leads}</strong> leads</span>
                <span className="w-full"><RelativeDate today={today} age={listing.age}>{listing.status === 'Under review' ? 'Submitted today' : `${listing.status === 'Closed' ? 'Closed' : 'Posted'} ${listing.age === 21 ? '3 weeks' : listing.age === 7 ? '1 week' : `${listing.age} days`} ago`}</RelativeDate></span>
              </div>
              <div className="flex flex-wrap gap-2">
                {([['Edit', 'edit'], ['Boost', 'rocket'], ['Remove', 'trash']] as const).map(([kind, icon]) => <button type="button" key={kind} className={`${kind === 'Remove' ? dangerVisitButton : secondary} ${compactVisitButton}`} onClick={(event) => {
                  trigger.current = event.currentTarget
                  setError('')
                  setPrompt({ listing, kind })
                }}><Icon name={icon} className="size-4" />{kind === 'Boost' && listing.boosted ? 'Boost saved' : kind}</button>)}
              </div>
            </div>
          </article>
        </li>)}
      </ul> : <Empty icon="properties" title="No listings in this category" hint="Choose another category or create a listing." />}
    </ProfileFilters>
    {prompt && <WorkspaceDialog title={`${prompt.kind} listing`} onClose={() => {
      setPrompt(null)
      if (trigger.current?.isConnected) trigger.current.focus()
      else document.getElementById('profile-section-title')?.focus()
    }}>
      {(close) => <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault()
        const { listing, kind } = prompt
        if (kind === 'Edit') {
          const data = new FormData(event.currentTarget)
          const [title, location, price] = ['title', 'location', 'price'].map((key) => String(data.get(key) ?? '').trim())
          if (!title || !location || !price) { setError('Enter a title, location, and price.'); return }
          onChange({ ...listing, title, location, price })
          setNotice('Listing details updated in this workspace.')
        } else if (kind === 'Boost') {
          onChange({ ...listing, boosted: !listing.boosted })
          setNotice(listing.boosted ? 'Boost request cleared.' : 'Boost request saved in this workspace.')
        } else {
          onRemove(listing.id)
          setNotice('Listing removed from this workspace.')
        }
        close()
      }}>
        {prompt.kind === 'Edit' ? <div className="grid gap-3">
          {([['title', 'Property title'], ['location', 'Location'], ['price', 'Price']] as const).map(([key, label]) => <label key={key} className="grid gap-1 text-sm font-semibold">{label}<input required name={key} maxLength={120} defaultValue={prompt.listing[key]} className={workspaceField} /></label>)}
        </div> : <p className={`text-sm leading-6 ${muted}`}><strong>{prompt.listing.title}</strong><br />{prompt.kind === 'Remove' ? 'Remove this listing from your workspace?' : prompt.listing.boosted ? 'Clear the saved boost request?' : 'Save a boost request in your workspace. This does not change public visibility.'}</p>}
        {error && <p role="alert" className="text-sm text-[#75372d]">{error}</p>}
        <div className="flex flex-wrap gap-2"><button type="button" className={secondary} onClick={close}>Go back</button><button type="submit" className={prompt.kind === 'Remove' ? dangerVisitButton : primary}>{prompt.kind === 'Edit' ? 'Save changes' : prompt.kind === 'Remove' ? 'Remove listing' : prompt.listing.boosted ? 'Clear boost request' : 'Save boost request'}</button></div>
      </form>}
    </WorkspaceDialog>}
  </>
}

const serviceDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const reportDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const serviceMoney = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

function ServiceDate({ value, short = false }: { value: string; short?: boolean }) {
  return <time dateTime={value}>{(short ? reportDate : serviceDate).format(new Date(value))}</time>
}

function ServiceEntry({ title, icon, children, status }: { title: string; icon: IconName; children: ReactNode; status?: string }) {
  return <li className={panel}>
    <article className="flex h-full flex-col gap-4 p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]"><Icon name={icon} /></span>
          <h3 className="min-w-0 text-base font-semibold leading-snug">{title}</h3>
        </div>
        {status && <StatusBadge status={status} />}
      </header>
      {children}
    </article>
  </li>
}

function ServiceFacts({ fields }: { fields: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-3 rounded-xl bg-[#f4f6f1] p-3 text-sm">
    {fields.map(([key, value]) => <div key={key}><dt className={muted}>{key}</dt><dd className="mt-0.5 break-words font-semibold">{value}</dd></div>)}
  </dl>
}

function AgreementTerms({ record }: { record: WorkspaceAgreement }) {
  return <div className="space-y-2">
    <ServiceFacts fields={[
      ['Monthly rent', serviceMoney.format(record.rent)],
      ['Start date', record.start ? <ServiceDate value={record.start} /> : 'Draft saved'],
      ['End date', record.end ? <ServiceDate value={record.end} /> : 'Signing pending'],
    ]} />
    {record.status === 'Expired' && record.end && <p className={`text-sm ${muted}`}>Expired on <ServiceDate value={record.end} /></p>}
  </div>
}

function AgreementDownload({ record }: { record: WorkspaceAgreement }) {
  const pending = record.status === 'Pending'
  const body = ['Rental agreement summary', `Property: ${record.title}`, `Owner · Tenant: ${record.tenants.join(' · ')}`,
    `Status: ${record.status}`, `Rent: ${serviceMoney.format(record.rent)}`,
    `Start date: ${record.start ? serviceDate.format(new Date(record.start)) : 'Draft saved'}`,
    `End date: ${record.end ? serviceDate.format(new Date(record.end)) : 'Signing pending'}`,
    '', 'This summary is not a signed rental agreement.'].join('\n')
  return pending ? <button type="button" disabled className={`${secondary} cursor-not-allowed bg-[#f4f6f1] text-[#505b53]`}><Icon name="download" className="size-4" />Download</button> :
    <a className={secondary} href={`data:text/plain;charset=utf-8,${encodeURIComponent(body)}`} download={`${record.id}-agreement-summary.txt`} aria-label={`Download agreement summary for ${record.title}`}><Icon name="download" className="size-4" />Download</a>
}

type ServiceDetail = { agreement: WorkspaceAgreement } | { report: Verification } | { application: ManagementApplication }
const serviceGrid = 'grid gap-3 sm:grid-cols-2'

function ApplicationStatus() {
  return <div className="flex items-start gap-3 rounded-xl bg-[#f2f6ee] p-3 text-[#234638]">
    <Icon name="visits" />
    <div><p className="text-sm font-semibold">Awaiting guide assignment</p><p className={`mt-1 text-sm leading-6 ${muted}`}>Your request is saved in this tab. No local guide is assigned yet.</p></div>
  </div>
}

function MyServicesView() {
  const [service, setService] = useState<(typeof serviceTabs)[number]>('Property Management')
  const [management, setManagement] = useState<(typeof managementTabs)[number]>('All')
  const [agreement, setAgreement] = useState<(typeof agreementFilters)[number]>('All')
  const [details, setDetails] = useState<ServiceDetail | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { reports, applications } = useServicePreviews()
  const [now, setNow] = useState(0)
  const hasRunningReport = reports.some((report) => report.started !== undefined && verificationProgress(report, now) < 5)
  useEffect(() => {
    if (!hasRunningReport) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [hasRunningReport])
  useEffect(() => {
    if (details && 'application' in details) heading.current?.focus()
  }, [details])
  function showDetails(detail: ServiceDetail, button: HTMLButtonElement) {
    trigger.current = button
    setDetails(detail)
  }
  function closeDetails() {
    const index = Number(trigger.current?.dataset.recordIndex)
    setDetails(null)
    requestAnimationFrame(() => {
      const control = Number.isFinite(index) ? document.getElementById(`service-record-${index}`) : trigger.current
      const target = control ?? document.getElementById('profile-section-title')
      target?.focus()
    })
  }
  const managementRecords = applications.filter(({ kind }) => management === 'All' || management === kind)
  const agreementCounts = { All: workspaceAgreements.length, Active: 0, Pending: 0, Expired: 0 }
  workspaceAgreements.forEach(({ status }) => { agreementCounts[status] += 1 })
  if (details && 'report' in details) return <VerificationReport key={details.report.id} report={details.report} headingLevel="h2" onBack={closeDetails} />
  if (details && 'application' in details) return <div className={`${panel} space-y-4 p-5 motion-safe:animate-seed-rise`}>
    <button type="button" className={secondary} onClick={closeDetails}>← Back</button>
    <div><h3 ref={heading} tabIndex={-1} className="scroll-mt-28 text-2xl font-semibold">Property Management</h3><p className={`mt-1 text-sm ${muted}`}>Reliable care for your property.</p></div>
    <ApplicationStatus />
    <div className="space-y-2 rounded-xl border border-[#e4e4db] p-4">
      <p className="flex items-center gap-2 font-semibold"><Icon name="properties" /> Rental property</p>
      <p className={`break-words text-sm ${muted}`}>{details.application.address}</p>
      <ServiceFacts fields={[[ 'Location', details.application.location], ['Reference number', details.application.id]]} />
    </div>
    <button type="button" className={`w-full ${primary}`} onClick={closeDetails}>Back to Property Management</button>
  </div>
  return <>
  <ProfileTabs label="Services" options={serviceTabs} value={service} onChange={setService} counts={{ 'Property Management': applications.length, 'Rental Agreements': workspaceAgreements.length, 'Home Loans': loanApplications.length, 'Verified Reports': reports.length }}>
    {service === 'Property Management' && <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{managementRecords.length} {managementRecords.length === 1 ? 'application' : 'applications'}</p><Link href={management === 'Tenant Guide' ? '/visit-guide#service-form' : '/property-management#service-form'} className={primary}><span aria-hidden>＋</span> Add Application</Link></div>
      <ProfileFilters label="Property management options" options={managementTabs} value={management} onChange={setManagement}>
        {managementRecords.length ? <ul className="grid gap-3">{managementRecords.map((record, index) => <ServiceEntry key={record.id} title={record.title} icon="properties" status="Pending">
          <ApplicationStatus />
          <div className="space-y-1"><VisitLocation location={record.location} /><p className={`flex flex-wrap gap-x-3 text-sm ${muted}`}><span>Applied <ServiceDate value={record.applied} /></span><span>{record.id}</span></p></div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e4db] pt-3"><p className="text-sm font-semibold text-[#234638]">{record.service}</p><button type="button" id={`service-record-${index}`} data-record-index={index} className={secondary} onClick={(event) => showDetails({ application: record }, event.currentTarget)}>View application <DirectionArrow /></button></div>
        </ServiceEntry>)}</ul> : <Empty icon="properties" title="No applications in this category" hint="Choose a different filter or add an application." />}
      </ProfileFilters>
    </div>}
    {service === 'Rental Agreements' && <ProfileFilters label="Rental agreement status" options={agreementFilters} value={agreement} onChange={setAgreement} counts={agreementCounts}>
      <div className="space-y-3"><ul className={serviceGrid}>{workspaceAgreements.filter((record) => agreement === 'All' || record.status === agreement).map((record) => <ServiceEntry key={record.id} title={record.title} icon="documents" status={record.status}>
        <p className={`text-sm leading-6 ${muted}`} aria-label={`Owner ${record.tenants[0]}, tenant ${record.tenants[1]}`}>{record.tenants.join(' · ')}</p>
        <AgreementTerms record={record} />
        <div className="mt-auto flex flex-wrap gap-2">
          {record.status === 'Pending' ? <Link href={`/rental-agreement#continue-${record.id}`} className={primary}>Continue</Link> :
            <button type="button" className={secondary} onClick={(event) => showDetails({ agreement: record }, event.currentTarget)}>View</button>}
          <AgreementDownload record={record} />
          {record.status === 'Expired' && <Link href={`/rental-agreement#renew-${record.id}`} className={primary}><Icon name="renew" className="size-4" />Renew</Link>}
        </div>
      </ServiceEntry>)}</ul><Link href="/rental-agreement" className={primary}><span aria-hidden>＋</span> Create new agreement</Link></div>
    </ProfileFilters>}
    {service === 'Home Loans' && <div className="space-y-3">
      <p className={`text-sm ${muted}`}>Your {loanApplications.length} submitted home-loan applications.</p>
      <ul className={serviceGrid}>{loanApplications.map((record) => <ServiceEntry key={record.id} title={record.title} icon="bank">
        <p className={`flex flex-wrap gap-x-3 gap-y-1 text-sm ${muted}`}><span>Application ID: {record.id}</span><span>Applied <ServiceDate value={record.applied} /></span></p>
        <p className="text-lg font-semibold text-[#234638]">{serviceMoney.format(record.amount)}</p>
        <div className="border-t border-[#e4e4db] pt-3"><p className={`text-sm ${muted}`}>Property</p><p className="text-sm font-semibold">{record.property}</p></div>
      </ServiceEntry>)}</ul>
      <Link href="/home-loans" className={secondary}>Explore home loans <DirectionArrow /></Link>
    </div>}
    {service === 'Verified Reports' && <div className="space-y-3"><p className={`text-sm ${muted}`}>{reports.length} reports</p><ul className={serviceGrid}>{reports.map((record, index) => <ServiceEntry key={record.id} title={record.title} icon="verified" status={verificationProgress(record, now) === 5 ? 'Report ready' : 'In progress'}>
      <VisitLocation location={record.location} />
      <p className={`flex flex-wrap gap-x-3 gap-y-1 text-sm ${muted}`}><span>{record.id}</span><span>Requested <ServiceDate value={new Date(record.requested).toISOString()} short /></span></p>
      <button type="button" id={`service-record-${index}`} data-record-index={index} className={`${secondary} mt-auto w-full justify-between`} onClick={(event) => showDetails({ report: record }, event.currentTarget)}>View Verified Details <DirectionArrow /></button>
    </ServiceEntry>)}</ul></div>}
  </ProfileTabs>
  {details && 'agreement' in details && <WorkspaceDialog title="Rental agreement details" onClose={closeDetails}>
    {(close) => <div className="space-y-4">
        <h4 className="text-lg font-semibold">{details.agreement.title}</h4>
        <p className={`text-sm ${muted}`}>Owner · Tenant: {details.agreement.tenants.join(' · ')}</p>
        <StatusBadge status={details.agreement.status} />
        <AgreementTerms record={details.agreement} />
        <p className={`text-sm ${muted}`}>The download contains these terms, not a signed agreement.</p>
      <div className="flex flex-wrap gap-2"><button type="button" className={secondary} onClick={close}>Close</button><AgreementDownload record={details.agreement} /></div>
    </div>}
  </WorkspaceDialog>}
  </>
}

const documentCategories = ['KYC', 'Property', 'Agreement'] as const
type DocumentCategory = (typeof documentCategories)[number]
type WorkspaceDocument = {
  id: string; title: string; category: DocumentCategory; date: string; format: string; size: string
  file?: { url: string; name: string }
}
const documentInfo = {
  KYC: { label: 'KYC', icon: 'personal', tone: 'bg-[#edf2e8] text-[#234638]' },
  Property: { label: 'Property', icon: 'properties', tone: 'bg-[#f4ebda] text-[#684b29]' },
  Agreement: { label: 'Agreements', icon: 'documents', tone: 'bg-[#e9ebf5] text-[#3b4c76]' },
} as const
const referenceDocuments: WorkspaceDocument[] = [
  { id: 'aadhaar', title: 'Aadhaar Card', category: 'KYC', date: '2026-01-12', format: 'PDF', size: '480 KB' },
  { id: 'pan', title: 'PAN Card', category: 'KYC', date: '2026-01-12', format: 'JPG', size: '320 KB' },
  { id: 'sale-deed', title: 'Sale Deed – Madhuranwada flat', category: 'Property', date: '2026-01-15', format: 'PDF', size: '2.4 MB' },
  { id: 'tax-receipt', title: 'Property Tax Receipt 2026', category: 'Property', date: '2026-01-20', format: 'PDF', size: '640 KB' },
  { id: 'rental-agreement', title: 'Rental Agreement – Jubilee Hills', category: 'Agreement', date: '2026-01-22', format: 'PDF', size: '1.2 MB' },
  { id: 'management-agreement', title: 'Property Management Agreement', category: 'Agreement', date: '2026-01-27', format: 'PDF', size: '860 KB' },
]
const fileFormats: Record<string, string> = { 'application/pdf': 'PDF', 'image/jpeg': 'JPG', 'image/png': 'PNG' }

function DocumentUpload({ onSave, onClose }: { onSave: (title: string, category: DocumentCategory, file: File) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [file, setFile] = useState<File>()
  const fileHint = useId()
  const error = file && (!Object.hasOwn(fileFormats, file.type) ? 'Choose a PDF, JPG, or PNG file.' : file.size > 10 * 1024 * 1024 ? 'Choose a file no larger than 10 MB.' : !file.size ? 'That file is empty. Choose another file.' : '')
  const selected = documentCategories.find((item) => item === category)
  const ready = !!(name.trim() && selected && file && !error)
  return <WorkspaceDialog title="Upload document" closeIcon onClose={onClose}>
    {(close) => <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      if (!ready || !selected || !file) return
      onSave(name.trim(), selected, file)
      close()
    }}>
      <p className={`text-sm leading-6 ${muted}`}>Files stay in this page until you reload or leave it. Nothing is sent to Seedha. For this preview, use a file without personal or sensitive information.</p>
      <label className="grid gap-1.5 text-sm font-semibold">Document name<input data-dialog-initial required maxLength={120} className={workspaceField} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Property tax receipt" /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Category<select required className={workspaceField} value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="">Choose a category</option>{documentCategories.map((item) => <option key={item}>{item}</option>)}
      </select></label>
      <div className="space-y-2 rounded-xl border border-dashed border-[#a6b1a4] bg-[#f4f6f1] p-3">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Choose file<input required aria-describedby={fileHint} aria-invalid={!!error} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className={`min-h-11 w-full min-w-0 rounded-lg text-sm font-normal file:mr-2 file:min-h-11 file:rounded-lg file:border-0 file:bg-[#e4eedf] file:px-3 file:text-sm file:font-semibold file:text-[#234638] ${focus}`} onChange={(event) => setFile(event.currentTarget.files?.[0])} /></label>
        <p id={fileHint} className={`text-sm ${muted}`}>PDF, JPG, or PNG · Up to 10 MB</p>
        {error && <p role="alert" className="text-sm text-[#75372d]">{error}</p>}
      </div>
      <div className="flex flex-wrap justify-end gap-2"><button type="button" className={secondary} onClick={close}>Cancel</button><button type="submit" disabled={!ready} className={`${primary} disabled:cursor-not-allowed disabled:bg-[#e4e9e0] disabled:text-[#505b53]`}>Save</button></div>
    </form>}
  </WorkspaceDialog>
}

function DocumentsView({ records, filter, onFilter }: { records: WorkspaceDocument[]; filter: 'All' | DocumentCategory; onFilter: (value: 'All' | DocumentCategory) => void }) {
  const results = useId()
  const visible = records.filter(({ category }) => filter === 'All' || filter === category)
  return <>
    <div role="group" aria-label="Document category" className="flex flex-wrap gap-2">
      {(['All', ...documentCategories] as const).map((item) => <button key={item} type="button" aria-pressed={filter === item} aria-controls={results} onClick={() => onFilter(item)}
        className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold text-[#234638] ${focus} ${filter === item ? 'border-[#87a08b] bg-[#e4eedf]' : 'border-[#c6cbbf] bg-white hover:bg-[#f0f4ee]'}`}>
        {item === 'All' ? <>All <span className="rounded-full bg-[#edf2e8] px-2 py-0.5 text-xs tabular-nums">{records.length}</span></> : documentInfo[item].label}
      </button>)}
    </div>
    <div id={results} className="space-y-3">
      <p role="status" className={`px-1 text-sm ${muted}`}>{visible.length} {visible.length === 1 ? 'document' : 'documents'} <span aria-hidden="true">·</span> <span>Reference entries include summaries, not original documents.</span></p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {visible.map(({ id, title, category, date, format, size, file }) => {
          const info = documentInfo[category]
          const summary = `Reference document summary\n${title}\nCategory: ${category}\nDate: ${serviceDate.format(new Date(date))}\nListed file: ${format} · ${size}\n\nNo original file is attached. This reference is not an identity record or legal document.`
          return <li key={id} className={`${panel} flex items-start gap-3 p-3 sm:p-4`}>
            <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${info.tone}`}><Icon name={info.icon} /></span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium ${muted}`}>{category}{file ? ' · This page only' : ''}</p>
              <h3 className="mt-0.5 break-words text-base font-semibold leading-snug">{title}</h3>
              <p className={`mt-1 flex flex-wrap gap-x-2 text-sm ${muted}`}><ServiceDate value={date} /><span>{format} · {size}</span></p>
            </div>
            <a aria-label={file ? `Download ${title}` : `Download reference summary for ${title}`} title={file ? 'Download file' : 'Download reference summary'} download={file?.name ?? `${id}-reference.txt`} href={file?.url ?? `data:text/plain;charset=utf-8,${encodeURIComponent(summary)}`} className={`grid size-11 shrink-0 place-items-center rounded-xl border border-[#c6cbbf] text-[#234638] hover:bg-[#edf2e8] ${focus}`}><Icon name="download" /></a>
          </li>
        })}
      </ul>
    </div>
  </>
}

const notificationRows = [
  ['push', 'Push notifications', 'App updates on this device.'],
  ['email', 'Email notifications', 'Account and property updates by email.'],
  ['sms', 'SMS notifications', 'Short updates to your mobile number.'],
  ['offers', 'Offers & promotions', 'Property offers and service announcements.'],
  ['visits', 'Visit reminders', 'A heads-up before scheduled property visits.'],
] as const
const defaultSettings = { whatsapp: true, push: true, email: true, sms: false, offers: false, visits: true, location: false, alerts: true }
type WorkspaceSettings = typeof defaultSettings

function SettingSwitch({ title, description, checked, onToggle }: { title: string; description: ReactNode; checked: boolean; onToggle: () => void }) {
  const descriptionId = useId()
  return <label className="flex min-h-[68px] cursor-pointer items-center justify-between gap-3 py-2">
    <span className="min-w-0">
      <span className="block text-sm font-semibold">{title}</span>
      <span id={descriptionId} className={`mt-1 block break-words text-sm ${muted}`}>{description}</span>
    </span>
    <span className="relative grid size-11 shrink-0 items-center">
      <input type="checkbox" role="switch" checked={checked} onChange={onToggle} aria-label={title} aria-describedby={descriptionId} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-6 w-11 rounded-full border border-[#879288] bg-[#edf2e8] before:absolute before:top-[2px] before:left-[2px] before:size-[18px] before:rounded-full before:bg-[#536b59] before:content-[''] peer-checked:border-[#234638] peer-checked:bg-[#234638] peer-checked:before:translate-x-5 peer-checked:before:bg-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[#2d6149]" />
    </span>
  </label>
}

function ProfileCard({ title, icon, children }: { title: string; icon: IconName; children: ReactNode }) {
  return <section className={`${panel} px-4 sm:px-5`}>
    <h3 className="flex min-h-14 items-center gap-2.5 py-3 text-base font-semibold"><Icon name={icon} className="size-5 shrink-0 text-[#234638]" />{title}</h3>
    <div className="divide-y divide-[#e4e4db] border-t border-[#e4e4db]">{children}</div>
  </section>
}

function AccountSettings({ mobile, settings, onToggle, preference, onPreference, compact, onCompact }: {
  mobile: string; settings: WorkspaceSettings; onToggle: (key: keyof WorkspaceSettings) => void
  preference: string; onPreference: (value: string) => void; compact: boolean; onCompact: () => void
}) {
  return <>
    <p className={`px-1 text-sm leading-6 ${muted}`}>Preferences reset when you reload or leave this page. This preview doesn’t send messages or request your location.</p>
    <ProfileCard title="WhatsApp Instant Updates" icon="enquiries">
      <SettingSwitch title="WhatsApp updates" description={<>Visit and enquiry updates on WhatsApp. <span className="mt-1 block">Registered number: <strong className="text-[#234638]">{mobile || 'Not set'}</strong></span></>} checked={settings.whatsapp} onToggle={() => onToggle('whatsapp')} />
    </ProfileCard>
    <ProfileCard title="Notifications" icon="mail">
      {notificationRows.map(([key, title, description]) => <SettingSwitch key={key} title={title} description={description} checked={settings[key]} onToggle={() => onToggle(key)} />)}
    </ProfileCard>
    <ProfileCard title="App" icon="settings">
      <SettingSwitch title="Use my location" description="Preview the preference for nearby property suggestions." checked={settings.location} onToggle={() => onToggle('location')} />
      <dl className="flex min-h-14 flex-wrap items-center justify-between gap-2 py-3 text-sm"><dt className="font-semibold">Default city</dt><dd className={muted}>Hyderabad</dd></dl>
      <label className="grid gap-2 py-4 text-sm font-semibold">Property interest<select value={preference} onChange={(event) => onPreference(event.target.value)} className={`${workspaceField} font-normal sm:max-w-xs`}><option>Buying a home</option><option>Renting a home</option><option>Listing a property</option><option>Exploring services</option></select></label>
      <SettingSwitch title="Compact overview" description="Hide descriptions in the next steps list." checked={compact} onToggle={onCompact} />
    </ProfileCard>
  </>
}

const privacyDetails = {
  'Change password': 'Password changes are not available in this dashboard. Don’t enter or share your password here.',
  'Terms & Conditions': 'This preview lets you explore property and account workflows. No booking, signed agreement, or binding transaction is created here. Full Terms & Conditions are not published in this workspace.',
  'Privacy Policy': 'Profile and document changes made here stay in the open page. Saved and recently viewed properties are kept separately in this browser tab. A full Privacy Policy for a live account service is not available here.',
  'Refund & Cancellation Policy': 'The profile preview does not process payments or issue refunds. No live refund or cancellation terms are published here.',
  'Delete my account': 'Account deletion is not available in this dashboard. Confirming only closes this prompt. You can clear recently viewed properties separately under Recent browsing history.',
  'Remove session': 'Remove MacBook Air from this preview list? This does not sign out a real device or revoke access.',
} as const
type PrivacyPrompt = keyof typeof privacyDetails
const legalRows = ['Terms & Conditions', 'Privacy Policy', 'Refund & Cancellation Policy'] as const

function PrivacyView({ alerts, onToggle, otherSession, onRemove, history }: { alerts: boolean; onToggle: () => void; otherSession: boolean; onRemove: () => void; history: ReactNode }) {
  const [prompt, setPrompt] = useState<PrivacyPrompt | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const sessionsTitle = useRef<HTMLHeadingElement>(null)
  const today = useWorkspaceDate()
  const open = (key: PrivacyPrompt, button: HTMLButtonElement) => { trigger.current = button; setPrompt(key) }
  return <>
    <p className={`px-1 text-sm leading-6 ${muted}`}>The device list and security settings are examples, not live controls. Use Sign out to end your current session.</p>
    <ProfileCard title="Security" icon="privacy">
      <SettingSwitch title="Login alerts" description="Preview alerts for sign-ins from a new device." checked={alerts} onToggle={onToggle} />
      <button type="button" onClick={(event) => open('Change password', event.currentTarget)} className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-md py-2 text-left text-sm font-semibold hover:text-[#2d6149] ${focus}`}>Change password <Icon name="chevron" className="size-4 shrink-0" /></button>
    </ProfileCard>
    <section className={`${panel} px-4 sm:px-5`}>
      <h3 ref={sessionsTitle} tabIndex={-1} className={`flex min-h-14 items-center gap-2.5 rounded-md py-3 text-base font-semibold ${focus}`}><Icon name="mobile" className="size-5 text-[#234638]" />Active Sessions</h3>
      <ul className="divide-y divide-[#e4e4db] border-t border-[#e4e4db]">
        <li className="flex flex-wrap items-center gap-3 py-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]"><Icon name="mobile" /></span><div className="min-w-0 flex-1 text-sm"><p className="font-semibold">Chrome on Android</p><p className={`mt-0.5 ${muted}`}>Hyderabad, IN · Active now</p></div><span className="rounded-full bg-[#e4eedf] px-2.5 py-1 text-xs font-semibold text-[#234638]">Current device</span></li>
        {otherSession && <li className="flex flex-wrap items-center gap-3 py-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]"><Icon name="laptop" /></span><div className="min-w-0 flex-1 basis-32 text-sm"><p className="font-semibold">MacBook Air</p><p className={`mt-0.5 ${muted}`}>Safari · Hyderabad, IN · <RelativeDate today={today} age={2}>2 days ago</RelativeDate></p></div><button type="button" onClick={(event) => open('Remove session', event.currentTarget)} className={secondary}>Remove session</button></li>}
      </ul>
    </section>
    <ProfileCard title="Legal & about" icon="documents">
      {legalRows.map((title) => <button key={title} type="button" onClick={(event) => open(title, event.currentTarget)} className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-md py-2 text-left text-sm font-semibold hover:text-[#2d6149] ${focus}`}>{title}<Icon name="chevron" className="size-4 shrink-0" /></button>)}
      <dl className={`flex min-h-12 items-center justify-between gap-2 py-2 text-sm ${muted}`}><dt>App version</dt><dd className="tabular-nums">0.0.0</dd></dl>
    </ProfileCard>
    <ProfileCard title="Your Data" icon="bank">
      <div className="flex flex-wrap items-center justify-between gap-3 py-3"><p className={`max-w-sm text-sm leading-6 ${muted}`}>Account deletion is unavailable without a live public account.</p><button type="button" onClick={(event) => open('Delete my account', event.currentTarget)} className={dangerVisitButton}><Icon name="trash" className="size-4" />Delete my account</button></div>
      {history}
    </ProfileCard>
    {prompt && <WorkspaceDialog title={prompt} closeIcon onClose={() => {
      setPrompt(null)
      if (trigger.current?.isConnected) trigger.current.focus()
      else sessionsTitle.current?.focus()
    }}>
      {(close) => <div className="space-y-4">
        <p className={`text-sm leading-6 ${muted}`}>{privacyDetails[prompt]}</p>
        <div className="flex flex-wrap justify-end gap-2">
          {(prompt === 'Remove session' || prompt === 'Delete my account') && <button data-dialog-initial type="button" onClick={close} className={secondary}>Cancel</button>}
          <button type="button" className={prompt === 'Remove session' ? dangerVisitButton : primary} onClick={() => { if (prompt === 'Remove session') onRemove(); close() }}>{prompt === 'Remove session' ? 'Remove from preview' : prompt === 'Delete my account' ? 'I understand' : 'Close'}</button>
        </div>
      </div>}
    </WorkspaceDialog>}
  </>
}

function TicketForm({ onSave, onClose }: { onSave: (draft: SupportDraft) => void; onClose: () => void }) {
  const [subject, setSubject] = useState('')
  const [details, setDetails] = useState('')
  const [screenshots, setScreenshots] = useState<File[]>([])
  const [attachmentNotice, setAttachmentNotice] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  const ready = !!(subject.trim() && details.trim())
  return <WorkspaceDialog title="Raise a ticket" closeIcon sheet onClose={onClose}>
    {(close) => <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      if (!ready) return
      onSave({ subject: subject.trim(), details: details.trim(), screenshots })
      close()
    }}>
      <p className={`text-sm leading-6 ${muted}`}>This saves a ticket on this page only. Nothing is sent to support. Please leave out sensitive information.</p>
      <label className="grid gap-1.5 text-sm font-semibold">Subject<input data-dialog-initial required maxLength={120} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="What do you need help with?" className={`${workspaceField} font-normal`} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Details<textarea required rows={4} maxLength={3000} value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Describe the issue" className={`${workspaceField} resize-y font-normal`} /></label>
      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-1.5 text-sm font-semibold">Attach screenshots (optional, up to 4)</legend>
        <input ref={picker} hidden type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(event) => {
          const chosen = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ''
          const valid = chosen.filter((file) => ['image/png', 'image/jpeg', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= 10 * 1024 * 1024)
          const remaining = 4 - screenshots.length
          setScreenshots([...screenshots, ...valid.slice(0, remaining)])
          setAttachmentNotice([
            valid.length < chosen.length ? 'Choose nonempty JPG, PNG, or WebP images up to 10 MB each.' : '',
            valid.length > remaining ? 'Only the first four screenshots can be attached.' : '',
          ].filter(Boolean).join(' '))
        }} />
        <button ref={add} type="button" aria-label="Add screenshots" aria-disabled={screenshots.length === 4} onClick={() => { if (screenshots.length < 4) picker.current?.click() }}
          className={`flex min-h-14 w-full flex-wrap items-center gap-2 rounded-xl border border-dashed border-[#a6b1a4] bg-[#f4f6f1] px-3 py-2 text-sm font-semibold text-[#234638] hover:bg-[#e4eedf] aria-disabled:cursor-not-allowed ${focus}`}>
          <Icon name="plus" className="size-4" />Add <span className={`ml-auto font-normal tabular-nums ${muted}`}>{screenshots.length} / 4</span>
        </button>
        <p className={`text-sm ${muted}`} role="status">{attachmentNotice || 'JPG, PNG, or WebP · Up to 10 MB each'}</p>
        {screenshots.length > 0 && <ul className="divide-y divide-[#e4e4db] rounded-xl border border-[#e4e4db]">
          {screenshots.map((file, index) => <li key={`${file.name}-${index}`} className="flex items-center gap-2 px-3 text-sm">
            <Icon name="camera" className="size-4 shrink-0 text-[#234638]" /><span className="min-w-0 flex-1 wrap-anywhere">{file.name}</span>
            <button type="button" aria-label={`Remove screenshot ${index + 1}: ${file.name}`} onClick={() => { setScreenshots((files) => files.filter((_, i) => i !== index)); setAttachmentNotice(''); add.current?.focus() }} className={`grid size-11 shrink-0 place-items-center rounded-lg text-[#234638] hover:bg-[#edf2e8] ${focus}`}><Icon name="close" className="size-4" /></button>
          </li>)}
        </ul>}
      </fieldset>
      <button type="submit" disabled={!ready} className={`${primary} w-full disabled:cursor-not-allowed disabled:bg-[#e4e9e0] disabled:text-[#505b53]`}>Submit ticket</button>
    </form>}
  </WorkspaceDialog>
}

function SupportAssistant({ onClose }: { onClose: () => void }) {
  const [topic, setTopic] = useState<(typeof help)[number]>()
  return <WorkspaceDialog title="Instant Assistant" closeIcon onClose={onClose}>
    {() => <div className="space-y-4">
      <p className={`text-sm leading-6 ${muted}`}>Choose a topic for a quick answer. This assistant uses the help articles below; it isn’t a live support chat.</p>
      <div role="group" aria-label="Help topics" className="flex flex-wrap gap-2">
        {help.map((article, index) => <button key={article.id} type="button" data-dialog-initial={index === 0 ? '' : undefined} aria-pressed={topic?.id === article.id} className={`${secondary} aria-pressed:bg-[#e4eedf]`} onClick={() => setTopic(article)}>{article.topic}</button>)}
      </div>
      <div aria-live="polite">{topic && <div className="rounded-xl bg-[#edf2e8] p-3 text-sm leading-6">
        <p className="font-semibold">{topic.question}</p><p className={`mt-1 ${muted}`}>{topic.answer}</p>
        {'link' in topic && <Link href={topic.link[0]} className={`mt-1 inline-flex min-h-11 items-center rounded-md font-medium underline ${focus}`}>{topic.link[1]}</Link>}
      </div>}</div>
      <a href={`mailto:${supportEmail}`} className={secondary}><Icon name="mail" className="size-4" />Email support</a>
    </div>}
  </WorkspaceDialog>
}

function HelpSupport({ tickets, onSave }: { tickets: SupportTicket[]; onSave: (draft: SupportDraft) => void }) {
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState<'ticket' | 'chat' | null>(null)
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const faqId = useId()
  const ticketsId = useId()
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const articles = help.filter(({ question, answer }) => terms.every((term) => `${question} ${answer}`.toLowerCase().includes(term)))
  const contactCard = `${panel} flex items-start gap-2.5 p-3 text-left hover:border-[#87a08b] hover:bg-[#f9fbf8] sm:items-center sm:gap-3 sm:p-4 ${focus}`
  const iconTile = 'grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf2e8] text-[#234638] sm:size-11'
  const open = (type: 'ticket' | 'chat', button: HTMLButtonElement) => { trigger.current = button; setDialog(type) }
  const close = () => { setDialog(null); trigger.current?.focus() }

  return <>
    <div role="search" aria-label="Help articles" className={`${panel} flex items-center gap-2 rounded-xl px-2 focus-within:border-[#2d6149] sm:px-3`}>
      <Icon name="search" className="ml-1 size-5 shrink-0 text-[#234638]" />
      <input ref={search} type="search" aria-label="Search help articles" aria-controls={faqId} placeholder="Search help articles" value={query} onChange={(event) => setQuery(event.target.value)} className={`min-h-12 min-w-0 flex-1 rounded-md px-2 text-sm placeholder:text-[#505b53] [&::-webkit-search-cancel-button]:hidden ${focus}`} />
      {query && <button type="button" aria-label="Clear search" className={`grid size-11 shrink-0 place-items-center rounded-lg text-[#234638] hover:bg-[#edf2e8] ${focus}`} onClick={() => { setQuery(''); search.current?.focus() }}><Icon name="close" className="size-4" /></button>}
    </div>
    <div role="group" aria-label="Contact support" className="grid grid-cols-2 gap-2 sm:gap-3">
      <button type="button" onClick={(event) => open('chat', event.currentTarget)} className={`${contactCard} flex-col sm:flex-row`}>
        <span className={iconTile}><Icon name="enquiries" /></span><span className="min-w-0"><span className="block text-base font-semibold">Chat</span><span className={`mt-0.5 block text-sm ${muted}`}>Instant Assistant</span></span>
      </button>
      <a href={`mailto:${supportEmail}`} className={`${contactCard} flex-col sm:flex-row`}>
        <span className={iconTile}><Icon name="mail" /></span><span className="min-w-0"><span className="block text-base font-semibold">Email</span><span className={`mt-0.5 block text-sm wrap-anywhere ${muted}`}>{supportEmail}</span></span>
      </a>
    </div>
    <section className={`${panel} px-4 sm:px-5`} aria-labelledby={`${faqId}-title`}>
      <h3 id={`${faqId}-title`} className="flex min-h-14 items-center border-b border-[#e4e4db] py-3 text-lg font-semibold">Frequently asked</h3>
      <div id={faqId} className="divide-y divide-[#e4e4db]">
        {terms.length > 0 && <p role="status" className={`py-3 text-sm ${muted}`}>{articles.length ? `${articles.length} ${articles.length === 1 ? 'article' : 'articles'} found` : 'No articles found. Try a different search or contact support.'}</p>}
        {articles.map((article) => <details name={faqId} key={article.id} open={article.id === 'posting' && !terms.length} className="group">
          <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>{article.question}<Icon name="chevron" className="size-4 shrink-0 rotate-90 text-[#234638] group-open:-rotate-90" /></summary>
          <div className={`max-w-[68ch] pb-4 pr-5 text-sm leading-6 ${muted}`}><p>{article.answer}</p>
            {'link' in article && <Link href={article.link[0]} className={`mt-1 inline-flex min-h-11 items-center rounded-md font-semibold text-[#234638] underline ${focus}`}>{article.link[1]}</Link>}
          </div>
        </details>)}
      </div>
    </section>
    <section className={`${panel} px-4 sm:px-5`} aria-labelledby={ticketsId}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-2 border-b border-[#e4e4db] py-1">
        <h3 id={ticketsId} className="text-lg font-semibold">Your tickets</h3>
        <button type="button" onClick={(event) => open('ticket', event.currentTarget)} className={`${action} px-2 text-[#234638] hover:bg-[#edf2e8]`}><Icon name="plus" className="size-4" />Raise ticket</button>
      </div>
      <p className={`pt-3 text-sm ${muted}`}>Reference tickets show how statuses appear. New tickets stay on this page.</p>
      {message && <p role="status" className="mt-3 rounded-xl bg-[#e4eedf] px-3 py-2 text-sm text-[#234638]">{message}</p>}
      <ul className="divide-y divide-[#e4e4db]">
        {tickets.map((ticket) => <li key={ticket.id} className="py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className={iconTile}><Icon name="headset" /></span>
            <div className="min-w-0 flex-1 basis-28"><h4 className="text-sm font-semibold wrap-anywhere">{ticket.subject}</h4><p className={`mt-0.5 text-sm ${muted}`}>{ticket.id}</p></div>
            <StatusBadge status={ticket.status} />
          </div>
          {ticket.status === 'Saved locally' && <details className="group mt-2">
            <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-medium text-[#234638] [&::-webkit-details-marker]:hidden ${focus}`}>View ticket details<Icon name="chevron" className="size-4 rotate-90 group-open:-rotate-90" /></summary>
            <div className={`space-y-2 rounded-xl bg-[#f4f6f1] p-3 text-sm leading-6 ${muted}`}><p className="wrap-anywhere whitespace-pre-wrap">{ticket.details}</p>
              {ticket.screenshots.length > 0 && <ul aria-label="Attached screenshots" className="list-disc pl-5">{ticket.screenshots.map((file, index) => <li className="wrap-anywhere" key={`${file.name}-${index}`}>{file.name}</li>)}</ul>}
            </div>
          </details>}
        </li>)}
      </ul>
    </section>
    {dialog === 'chat' && <SupportAssistant onClose={close} />}
    {dialog === 'ticket' && <TicketForm onClose={close} onSave={(draft) => { onSave(draft); setMessage('Ticket saved on this page. It wasn’t sent to support.') }} />}
  </>
}

export function ProfileWorkspace({ name, email }: { name: string; email: string }) {
  const { user } = useAuth()
  const [section, setSection] = useState<Section>('overview')
  const [visits, setVisits] = useState(visitCards)
  const [enquiries, setEnquiries] = useState(enquiryCards)
  const [listings, setListings] = useState(listingCards)
  const [profile, setProfile] = useState(() => ({ ...profileDefaults, name, email }))
  const [preference, setPreference] = useState('Buying a home')
  const [compact, setCompact] = useState(false)
  const [settings, setSettings] = useState(defaultSettings)
  const [otherSession, setOtherSession] = useState(true)
  const [tickets, setTickets] = useState(initialTickets)
  const [documents, setDocuments] = useState(referenceDocuments)
  const [documentFilter, setDocumentFilter] = useState<'All' | DocumentCategory>('All')
  const [uploadOpen, setUploadOpen] = useState(false)
  const uploadTrigger = useRef<HTMLButtonElement>(null)
  const objectUrls = useRef<Set<string>>(new Set())
  const [notice, setNotice] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(false)
  const { saved, recent } = usePropertySession()
  const initials = profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]).join('').toUpperCase()

  useEffect(() => {
    if (!user) return
    setProfile((prev) => ({
      ...prev,
      name: user.name || prev.name,
      email: user.email || prev.email,
      mobile: user.phone || prev.mobile,
    }))
    api.properties
      .getMy()
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setListings(
            rows.map((p: any) => ({
              id: p.id,
              title: p.title || 'Property',
              location: p.location || p.city || 'Hyderabad',
              price: p.priceLabel || (p.price ? `₹${Number(p.price).toLocaleString('en-IN')}` : '₹0'),
              status: (p.status === 'PUBLISHED' ? 'Active' : p.status === 'REJECTED' ? 'Closed' : 'Under review') as any,
              category: p.listingType === 'RENT' ? 'Rent' : p.listingType === 'COMMERCIAL' ? 'Commercial' : 'Buy',
              views: p.views ?? 0,
              leads: 0,
              age: 1,
            })),
          )
        }
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    const readHash = () => {
      const id = window.location.hash.slice(1)
      setNotice('')
      setConfirmClear(false)
      setUploadOpen(false)
      setSection(Object.hasOwn(sections, id) ? id as Section : 'overview')
    }
    readHash()
    window.addEventListener('hashchange', readHash)
    return () => window.removeEventListener('hashchange', readHash)
  }, [])

  useEffect(() => {
    const urls = objectUrls.current
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); urls.clear() }
  }, [])

  useEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false
      heading.current?.focus()
    }
  }, [section])

  function open(next: Section) {
    setNotice('')
    setConfirmClear(false)
    setUploadOpen(false)
    if (next !== section) {
      window.history.pushState(null, '', `#${next}`)
      moveFocus.current = true
      setSection(next)
    } else {
      heading.current?.focus()
    }
  }

  function saveDocument(title: string, category: DocumentCategory, file: File) {
    const url = URL.createObjectURL(file)
    objectUrls.current.add(url)
    const now = new Date()
    const date = workspaceDay.format(now)
    const size = file.size >= 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : file.size >= 1024 ? `${Math.round(file.size / 1024)} KB` : `${file.size} B`
    const record = { id: url, title, category, date, format: fileFormats[file.type], size, file: { url, name: file.name } }
    setDocuments((previous) => [record, ...previous])
    if (documentFilter !== 'All') setDocumentFilter(category)
    setNotice('Document added for this page only. It wasn’t uploaded to a server.')
  }

  function toggleSetting(key: keyof WorkspaceSettings) {
    setSettings((previous) => ({ ...previous, [key]: !previous[key] }))
  }

  const sectionLink = (destination: Section, text: string, className: string) => (
    <a href={`#${destination}`} className={className} onClick={(event) => { event.preventDefault(); open(destination) }}>{text}</a>
  )

  return (
    <PageShell>
      <main className="bg-[#f6f5ef] text-[#1e2f26]">
        <div className="mx-auto max-w-[1220px] px-4 pb-16 pt-5 sm:px-7 sm:pt-7">
          <nav aria-label="Breadcrumb" className={`mb-4 flex items-center gap-2 text-sm ${muted}`}>
            <Link href="/" className={`inline-flex min-h-11 items-center rounded-md hover:underline ${focus}`}>Home</Link><Icon name="chevron" className="size-3 shrink-0" /><span aria-current="page" className="font-medium text-[#234638]">My profile</span>
          </nav>
          <div className="relative isolate overflow-hidden rounded-[26px] bg-[#234638] px-5 py-7 text-white sm:px-9 sm:py-9">
            <HeaderArt />
            <div className="relative max-w-md">
              <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[.16em] text-[#dce8cd]"><span aria-hidden="true" className="h-px w-5 bg-current" /> Workspace preview</p>
              <h1 className="mt-3 text-[clamp(2.25rem,5vw,3.5rem)] font-medium leading-none tracking-[-.06em]">My profile</h1>
              <p className="mt-3 max-w-[400px] text-sm leading-6 text-[#edf3e9] sm:text-base">No account is needed. Saved properties and recent views stay in this browser tab. Other activity is shown for illustration.</p>
            </div>
          </div>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[258px_minmax(0,1fr)]">
            <aside className={panel}>
              <div className="flex min-w-0 items-center gap-3 border-b border-[#e4e4db] p-4">
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e2ebda] text-sm font-semibold text-[#234638]">{initials || <Icon name="personal" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold">{profile.name || 'Your profile'}</p>
                  <p className={`mt-0.5 break-words text-sm ${muted}`}>{profile.city || 'Seedha'}</p>
                </div>
                <a href="#edit" aria-label="Edit profile" onClick={(event) => { event.preventDefault(); open('edit') }} className={`grid size-11 shrink-0 place-items-center rounded-xl text-[#234638] hover:bg-[#edf2e8] ${focus}`}><Icon name="edit" className="size-4" /></a>
              </div>
              <label className="grid gap-1.5 p-3 text-sm font-semibold lg:hidden">
                Profile section
                <select value={section} onChange={(event) => open(event.target.value as Section)} className={`min-h-11 w-full rounded-lg border border-[#a6b1a4] bg-[#f4f6f1] px-3 text-sm font-medium ${focus}`}>
                  {groups.map((group) => <optgroup key={group.name} label={group.name}>
                    {group.items.map((item) => <option key={item} value={item}>{sections[item][0]}</option>)}
                    {group.name === 'Account' && <option value="edit">Edit profile</option>}
                  </optgroup>)}
                </select>
              </label>
              <nav aria-label="Profile sections" className="hidden gap-3 p-2.5 lg:grid">
                {groups.map((group) => <div key={group.name} className="min-w-0">
                  <p className="px-2.5 pb-1 pt-2 text-sm font-semibold text-[#505b53]">{group.name}</p>
                  <ul className="grid grid-cols-2 gap-px sm:grid-cols-1">
                    {group.items.map((item) => <li key={item} className="min-w-0">
                      <a href={`#${item}`} aria-current={item === section || item === 'personal' && section === 'edit' ? 'location' : undefined} onClick={(event) => { event.preventDefault(); open(item) }} className={`flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium hover:bg-[#f1f4ed] aria-[current=location]:bg-[#e4eedf] aria-[current=location]:font-semibold aria-[current=location]:text-[#234638] sm:px-2.5 ${focus}`}>
                        <Icon name={item} className="size-4 shrink-0" /><span>{sections[item][0]}</span>
                      </a>
                    </li>)}
                  </ul>
                </div>)}
              </nav>
              <div className="border-t border-[#e4e4db] p-3"><SignOutButton /></div>
            </aside>
            <section aria-labelledby="profile-section-title" className="min-w-0 space-y-4">
              <header className="flex flex-wrap items-end justify-between gap-3 px-1 pt-1">
                <div>
                  <h2 ref={heading} id="profile-section-title" tabIndex={-1} className={`scroll-mt-28 rounded-md text-[28px] font-semibold leading-tight tracking-[-.04em] sm:text-[32px] ${focus}`}>{sections[section][0]}</h2>
                  <p className={`mt-1.5 text-sm leading-6 ${muted}`}>{sections[section][1]}</p>
                </div>
                {section === 'overview' && sectionLink('edit', 'Edit profile', secondary)}
                {section === 'activity' && recent.length > 0 && sectionLink('privacy', 'Manage history', secondary)}
                {section === 'properties' && <Link href="/post-property" className={primary}>Create a listing <DirectionArrow /></Link>}
                {section === 'documents' && <button ref={uploadTrigger} type="button" className={primary} onClick={() => setUploadOpen(true)}><Icon name="upload" className="size-4" />Upload</button>}
              </header>
              {notice && <p role="status" className="rounded-xl bg-[#e4eedf] px-4 py-3 text-sm font-medium text-[#234638]">{notice}</p>}

              {section === 'overview' && <>
                <div className="grid gap-3 sm:grid-cols-3">
                  {([['saved', saved.length, 'Saved properties'], ['activity', recent.length, 'Recently viewed'], ['properties', listings.length, 'My listings']] as const).map(([key, count, label]) => (
                    <a key={key} href={`#${key}`} onClick={(event) => { event.preventDefault(); open(key) }} className={`${panel} ${focus} group flex flex-wrap items-center justify-between gap-2 p-4 hover:border-[#83a48e] sm:block`}>
                      <span className="grid size-9 place-items-center rounded-xl bg-[#edf2e8] text-[#234638]"><Icon name={key} className="size-[18px]" /></span>
                      <span className="text-2xl font-semibold tabular-nums sm:mt-3 sm:block">{count}</span>
                      <span className={`flex min-w-0 items-center justify-between gap-1 text-sm font-medium ${muted}`}><span>{label}</span><Icon name="chevron" className="size-3 shrink-0 group-hover:text-[#234638]" /></span>
                    </a>
                  ))}
                </div>
                <div className={`${panel} overflow-hidden`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e4db] px-4 py-2 sm:px-5">
                    <h3 className="text-base font-semibold">Your next steps</h3>
                    {sectionLink('activity', 'View activity', `${action} px-2 text-[#234638] hover:bg-[#edf2e8]`)}
                  </div>
                  <div className="divide-y divide-[#e4e4db] px-4 sm:px-5">
                    {([
                      ['saved', 'Build your shortlist', 'See the properties you’ve saved.'],
                      ['services', 'Explore property services', 'Find help with agreements, loans, and property management.'],
                      ['personal', 'Add your contact details', 'Keep your personal information together.'],
                    ] as const).map(([key, title, copy]) => (
                      <a key={key} href={`#${key}`} onClick={(event) => { event.preventDefault(); open(key) }} className={`flex min-h-[66px] items-center gap-3 rounded-md py-2.5 hover:text-[#2d6149] ${focus}`}>
                        <Icon name={key} className="size-5 shrink-0 text-[#234638]" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span>{!compact && <span className={`mt-0.5 block text-sm leading-5 ${muted}`}>{copy}</span>}</span><DirectionArrow />
                      </a>
                    ))}
                  </div>
                </div>
              </>}

              {section === 'saved' && (saved.length ? <PropertyRows items={saved} removable /> : <Empty icon="saved" title="Your shortlist is empty" hint="Tap the heart on a property to keep it here for later."><Link href="/buy" className={primary}>Browse properties <DirectionArrow /></Link></Empty>)}
              {section === 'activity' && <ActivityView recent={recent} visits={visits} onVisitChange={(visit) => setVisits((items) => items.map((item) => item.id === visit.id ? visit : item))}
                enquiries={enquiries} onEnquiryChange={(record) => setEnquiries((items) => items.map((item) => item.id === record.id ? record : item))} />}
              {section === 'properties' && <MyPropertiesView listings={listings} onChange={(record) => setListings((items) => items.map((item) => item.id === record.id ? record : item))} onRemove={(id) => setListings((items) => items.filter((item) => item.id !== id))} />}
              {section === 'payments' && <PaymentsView />}
              {section === 'documents' && <>
                <DocumentsView records={documents} filter={documentFilter} onFilter={setDocumentFilter} />
                {uploadOpen && <DocumentUpload onSave={saveDocument} onClose={() => { setUploadOpen(false); uploadTrigger.current?.focus() }} />}
              </>}
              {section === 'services' && <MyServicesView />}
              {(section === 'personal' || section === 'edit') && <PersonalInformation key={section} profile={profile} onChange={(change) => setProfile((value) => ({ ...value, ...change }))} onNotice={setNotice} />}
              {section === 'settings' && <AccountSettings mobile={profile.mobile} settings={settings} onToggle={toggleSetting} preference={preference} onPreference={setPreference} compact={compact} onCompact={() => setCompact((value) => !value)} />}
              {section === 'privacy' && <PrivacyView alerts={settings.alerts} onToggle={() => toggleSetting('alerts')} otherSession={otherSession}
                onRemove={() => { setOtherSession(false); setNotice('Device removed from this preview list. No actual session was signed out.') }}
                history={<div className="py-4">
                <h4 className="text-sm font-semibold">Recent browsing history</h4>
                <p className={`mt-1.5 text-sm leading-6 ${muted}`}>{recent.length ? `There ${recent.length === 1 ? 'is 1 recently viewed property' : `are ${recent.length} recently viewed properties`} in this tab.` : 'There is no browsing history to clear in this tab.'} Clearing your history won’t remove saved properties.</p>
                {recent.length > 0 && <div className="mt-4 flex flex-wrap gap-2">
                  {confirmClear ? <><button type="button" className={primary} onClick={() => { clearPropertyViews(); setConfirmClear(false); setNotice('Browsing history cleared.'); heading.current?.focus() }}>Confirm clear</button><button type="button" className={secondary} onClick={() => { setConfirmClear(false); heading.current?.focus() }}>Cancel</button></> : <button type="button" className={secondary} onClick={() => { setConfirmClear(true); requestAnimationFrame(() => document.getElementById('confirm-history')?.focus()) }}>Clear browsing history</button>}
                  {confirmClear && <p id="confirm-history" tabIndex={-1} className={`w-full rounded-md text-sm ${muted} ${focus}`}>Clear all recently viewed properties in this tab?</p>}
                </div>}
              </div>} />}
              {section === 'help' && <HelpSupport tickets={tickets} onSave={(draft) => setTickets((previous) => [{ ...draft, id: `TK-${2042 + previous.length - initialTickets.length}`, status: 'Saved locally' }, ...previous])} />}
            </section>
          </div>
        </div>
      </main>
    </PageShell>
  )
}
