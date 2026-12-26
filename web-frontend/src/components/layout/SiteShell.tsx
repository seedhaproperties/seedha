'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef, useState } from 'react'
import { MAIN_NAV_LINKS } from '@/constants/navigation'
import { useWorkspaceOpen } from '@/hooks/useWorkspaceSession'

const navItems = MAIN_NAV_LINKS

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex min-h-11 w-fit items-center gap-3 rounded-xl" aria-label="Seedha home">
      <span className="relative size-11 shrink-0 overflow-hidden rounded-[14px] bg-black">
        <Image
          src="/brand/seedha-logo.jpg"
          alt=""
          fill
          sizes="44px"
          className="object-cover"
        />
      </span>
      <span className="leading-none">
        <strong
          className={`block text-xl font-medium tracking-[-.05em] ${
            light ? 'text-white' : 'text-black'
          }`}
        >
          seedha
        </strong>
      </span>
    </Link>
  )
}

export function DirectionArrow({ direction = 'right' }: { direction?: 'left' | 'right' }) {
  return (
    <svg aria-hidden="true" data-direction={direction} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={direction === 'left' ? 'rotate-180' : ''}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const [openOn, setOpenOn] = useState<string | null>(null)
  const workspaceOpen = useWorkspaceOpen()
  const showProfile = workspaceOpen || pathname === '/profile'
  const menuButton = useRef<HTMLButtonElement>(null)
  const open = openOn !== null && openOn === pathname
  const close = () => setOpenOn(null)
  const current = (href: string) => pathname === href ? 'page' : undefined
  const postClass = 'inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full bg-black px-5 text-sm font-medium text-white hover:bg-neutral-800'
  const accountHref = showProfile ? '/profile' : '/login'

  return (
    <header
      className="sticky top-0 z-50 border-b border-seed-line bg-seed-paper/95 text-black backdrop-blur-xl"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          close()
          menuButton.current?.focus()
        }
      }}
    >
      <div className="mx-auto flex h-[76px] max-w-[1480px] items-center justify-between gap-4 px-5 lg:px-8">
        <Brand />
        <nav aria-label="Main navigation" className="hidden items-center gap-1 rounded-full border border-seed-line bg-white p-1 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current(item.href)}
              className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${
                pathname === item.href
                  ? 'bg-black text-white'
                  : 'text-seed-muted hover:bg-seed-paper hover:text-black'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4 lg:ml-0">
          <Link href={accountHref} aria-label={showProfile ? 'My profile' : undefined} aria-current={current(accountHref)} onClick={close}
            className="inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap rounded-full border border-seed-line bg-white px-3 text-sm font-semibold hover:border-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638] aria-[current=page]:bg-[#e4eedf]">
            {showProfile ? <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="7.5" r="3.5" /><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" /></svg> : 'Sign in'}
          </Link>
          <Link
            href="/post-property"
            aria-current={current('/post-property')}
            onClick={close}
            className={`${postClass} hidden sm:inline-flex`}
          >
            Post property <DirectionArrow />
          </Link>
        </div>
        <button
          ref={menuButton}
          type="button"
          className="grid size-11 shrink-0 place-items-center rounded-full border border-seed-line bg-white hover:border-black lg:hidden"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="seedha-mobile-nav"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d={open ? 'm6 6 12 12M18 6 6 18' : 'M4 8h16M4 16h16'} />
          </svg>
        </button>
      </div>
        <nav id="seedha-mobile-nav" aria-label="Main navigation" hidden={!open} className="absolute inset-x-0 top-full space-y-1 border-b border-seed-line bg-seed-paper p-4 shadow-seed-card lg:hidden">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              aria-current={current(item.href)}
              className="flex min-h-11 items-center justify-between rounded-xl px-4 text-sm font-medium hover:bg-white aria-[current=page]:bg-black aria-[current=page]:text-white"
            >
              {item.label}
              <DirectionArrow />
            </Link>
          ))}
          <Link
            href="/post-property"
            onClick={close}
            aria-current={current('/post-property')}
            className={`${postClass} mt-3 w-full sm:hidden`}
          >
            Post property for free
          </Link>
        </nav>
    </header>
  )
}

const footerGroups = [
  { title: 'Explore', links: [['Buy', '/buy'], ['Rent', '/rent'], ['Commercial', '/commercial'], ['Sharing Flat', '/flatmates']] },
  { title: 'Services', links: [['Home loans', '/home-loans'], ['Rental agreement', '/rental-agreement'], ['Verification', '/verification'], ['Management', '/property-management']] },
  { title: 'Owners', links: [['Post property', '/post-property'], ['Visit guide', '/visit-guide'], ['Owner support', '/services']] },
]
const companyLabels = ['About', 'Careers', 'Contact', 'Privacy']

export function SiteFooter() {
  return (
    <footer className="bg-black text-white">
      <div className="mx-auto max-w-[1480px] border-t border-white/10 px-5 py-9 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 border-b border-white/10 pb-7 md:grid-cols-4 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]">
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <Brand light />
            <p className="mt-5 max-w-[270px] text-sm leading-6 text-seed-line">
              Straightforward property search and services, from discovery to decision.
            </p>
          </div>
          {footerGroups.map(({ title, links }) => (
            <div key={title}>
              <h3 className="text-sm font-medium text-white">{title}</h3>
              <ul className="mt-2 text-sm text-stone-300">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="text-sm font-medium text-white">Company</h3>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-stone-300">
              {companyLabels.map((label) => <li key={label}>{label}</li>)}
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-2 pt-5 text-sm text-seed-line sm:flex-row sm:justify-between">
          <span>© 2026 Seedha. All rights reserved.</span>
          <span>Better property decisions across India.</span>
        </div>
      </div>
    </footer>
  )
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-seed-paper text-black">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  )
}
