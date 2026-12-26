'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import Image from '@/components/common/PropertyImage'
import { LandingAbout, LandingContact, LandingFaq, MobileAppSection } from '@/components/home/LandingExtras'
import { DirectionArrow as Arrow, SiteFooter, SiteHeader } from '@/components/layout/SiteShell'

const propertyImages = {
  apartment:
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=88',
  interior:
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=88',
  villa:
    'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=88',
  office:
    'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=88',
  keys: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=88',
  family:
    'https://images.unsplash.com/photo-1609220136736-443140cffec6?auto=format&fit=crop&w=1000&q=88',
  agent:
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=900&q=88',
}

const services = [
  {
    number: '01',
    title: 'Property management',
    copy: 'Tenant care, rent collection, maintenance and inspections—handled as one clear service.',
    href: '/property-management',
    image: propertyImages.interior,
  },
  {
    number: '02',
    title: 'Verify before you commit',
    copy: 'Owner identity and property background checks, delivered within 24 hours.',
    href: '/verification',
    image: propertyImages.keys,
  },
  {
    number: '03',
    title: 'Rental agreements',
    copy: 'Create and review your agreement through a simple guided flow.',
    href: '/rental-agreement',
    image: propertyImages.office,
  },
  {
    number: '04',
    title: 'Home loans',
    copy: 'Share your loan requirements and choose a preferred bank in three steps.',
    href: '/home-loans',
    image: propertyImages.villa,
  },
]

const listings = [
  {
    label: 'For sale',
    title: 'Aparna Zenon',
    location: 'Puppalaguda, Hyderabad',
    price: '₹1.42 Cr',
    details: '3 BHK · 1,865 sq.ft',
    image: propertyImages.apartment,
  },
  {
    label: 'For rent',
    title: 'The Fern Courtyard',
    location: 'Gachibowli, Hyderabad',
    price: '₹42,000/mo',
    details: '2 BHK · Fully furnished',
    image: propertyImages.interior,
  },
  {
    label: 'Commercial',
    title: 'Nova Business Suites',
    location: 'Financial District, Hyderabad',
    price: '₹78,000/mo',
    details: 'Office · 18 workstations',
    image: propertyImages.office,
  },
]

const searchModes = [
  { label: 'Buy', href: '/buy' }, { label: 'Rent', href: '/rent' },
  { label: 'Sharing Flat', href: '/flatmates' }, { label: 'Commercial', href: '/commercial' },
]

function SearchPanel() {
  const [active, setActive] = useState('/buy')
  return (
    <div className="rounded-seed-card border border-seed-line bg-white p-3 shadow-seed-card">
      <div className="flex flex-wrap gap-x-1 border-b border-seed-line">
        {searchModes.map(({ label, href }) => (
          <button
            key={href}
            type="button"
            aria-pressed={active === href}
            onClick={() => setActive(href)}
            className={`min-h-11 border-b-2 px-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
              active === href ? 'border-black text-black' : 'border-transparent text-seed-muted hover:text-black'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-2 pt-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="flex h-12 items-center gap-3 rounded-xl border border-seed-line bg-seed-paper px-4 sm:col-span-2">
          <span aria-hidden="true" className="text-seed-muted">⌖</span>
          <input
            aria-label="City, locality or project"
            className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-seed-muted"
            placeholder="City, locality or project"
          />
        </label>
        <select aria-label="Property type" className="h-12 min-w-0 rounded-xl border border-seed-line bg-seed-paper px-4 text-sm font-medium">
          <option>All property types</option>
          <option>Apartment</option>
          <option>Independent house</option>
          <option>Commercial space</option>
        </select>
        <Link
          href={active}
          className="inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-black px-5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Search <Arrow />
        </Link>
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="bg-seed-paper">
      <div className="overflow-hidden">
        <div className="mx-auto grid max-w-[1480px] gap-10 px-5 py-section lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:items-center lg:px-12 lg:py-section-desktop xl:px-16">
          <div className="flex flex-col justify-between">
            <div>
              <p className="eyebrow inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-black" />
                Property decisions, simplified
              </p>
              <h1 className="mt-5 max-w-[600px] text-page-title font-medium tracking-[-.05em] lg:text-page-title-desktop">
                Find your place. <span className="block text-seed-muted">Keep it simple.</span>
              </h1>
              <p className="mt-intro max-w-[480px] text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">
                Buy, rent, share, verify and manage property with clear information and direct
                conversations.
              </p>
            </div>
            <div className="mt-cta max-w-[650px] lg:mt-cta-desktop">
              <SearchPanel />
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-seed-muted">
                <span>12,500+ verified properties</span>
                <span className="h-1 w-1 rounded-full bg-black/25" />
                <span>24-hour verification reports</span>
                <span className="h-1 w-1 rounded-full bg-black/25" />
                <span>4.8 customer rating</span>
              </div>
            </div>
          </div>

          <div className="grid min-h-[570px] auto-rows-[minmax(9rem,1fr)] grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="relative row-span-2 min-h-[360px] overflow-hidden rounded-seed-card bg-stone-300 sm:min-h-0">
              <Image
                src="/images/seedha-new-home.png"
                alt="Couple moving into their new home"
                fill
                priority
                sizes="(max-width: 640px) 50vw, 24vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black via-black/85 to-transparent p-4 pt-14 text-white">
                <p className="text-sm font-medium">A home that feels right</p>
                <p className="mt-1 text-sm text-stone-200">Verified options, direct owners</p>
              </div>
            </div>
            <div className="rounded-2xl border border-seed-line bg-white p-5">
              <p className="text-xl font-medium leading-7">Straight answers.</p>
              <p className="mt-4 text-sm leading-6 text-seed-muted">
                Clear prices, ownership details and next steps before you decide.
              </p>
            </div>
            <div className="relative overflow-hidden rounded-2xl">
              <Image
                src={propertyImages.interior}
                alt="Modern apartment interior"
                fill
                sizes="20vw"
                className="object-cover"
              />
              <span className="absolute inset-x-3 bottom-3 w-fit rounded-2xl bg-white px-3 py-1.5 text-xs font-medium">
                2 BHK · Gachibowli
              </span>
            </div>
            <div className="relative overflow-hidden rounded-2xl">
              <Image
                src={propertyImages.apartment}
                alt="Premium apartment exterior"
                fill
                sizes="20vw"
                className="object-cover"
              />
              <span className="absolute right-3 top-3 rounded-full bg-black px-3 py-1.5 text-xs font-medium text-white">
                Verified
              </span>
            </div>
            <div className="flex flex-col justify-between rounded-2xl border border-seed-line bg-white p-5">
              <p className="text-sm font-medium">Everything property, one place.</p>
              <Link
                href="/services"
                aria-label="Explore Seedha services"
                className="mt-4 inline-flex size-11 items-center justify-center rounded-full bg-black text-white"
              >
                <Arrow />
              </Link>
            </div>
            <div className="relative overflow-hidden rounded-2xl">
              <Image
                src={propertyImages.keys}
                alt="House keys"
                fill
                sizes="20vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
        <div className="border-t border-seed-line px-6 py-6 lg:px-16">
          <p className="eyebrow text-center">
            Trusted across Hyderabad, Vijayawada and Bengaluru
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-sm font-medium text-seed-muted">
            <span>Kokapet</span>
            <span>Gachibowli</span>
            <span>HITEC City</span>
            <span>Banjara Hills</span>
            <span>Financial District</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function WhySeedha() {
  return (
    <section className="border-t border-seed-line bg-seed-paper py-section lg:py-section-desktop">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="flex flex-col justify-between gap-intro lg:flex-row lg:items-end lg:gap-intro-desktop">
          <div>
            <p className="eyebrow">
              Why Seedha?
            </p>
            <h2 className="mt-4 max-w-[740px] text-page-title font-medium tracking-[-.04em] lg:text-page-title-desktop">
              Clarity in every property decision.
            </h2>
          </div>
          <p className="max-w-[390px] text-intro text-seed-muted lg:text-intro-desktop">
            One platform for search, conversations, verification, paperwork and ongoing property
            support.
          </p>
        </div>

        <div className="mt-12 grid gap-3 lg:grid-cols-12 lg:grid-rows-[190px_minmax(224px,auto)]">
          <div className="relative overflow-hidden rounded-2xl border border-seed-line bg-white p-6 lg:col-span-4 lg:row-span-1">
            <p className="text-5xl font-medium tracking-[-.05em]">12.5k</p>
            <p className="mt-1 text-sm text-seed-muted">verified property choices</p>
            <div className="absolute -bottom-28 left-14 h-64 w-64 rounded-full border border-seed-line" />
            <div className="absolute -bottom-20 left-24 h-48 w-48 rounded-full border border-seed-line" />
            <div className="absolute bottom-5 right-8 grid h-12 w-12 place-items-center rounded-full bg-black text-xs text-white">
              +24%
            </div>
          </div>
          <div className="relative min-h-[260px] overflow-hidden rounded-2xl lg:col-span-3 lg:row-span-2">
            <Image
              src={propertyImages.agent}
              alt="Seedha property specialist"
              fill
              sizes="25vw"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black via-black/85 to-transparent p-5 pt-16 text-white">
              <p className="text-sm font-medium">A human when you need one</p>
              <p className="mt-1 text-sm text-stone-200">
                Property specialists, not call-centre loops
              </p>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-2xl border border-seed-line bg-white p-6 lg:col-span-5">
            <div className="flex items-start justify-between">
              <p className="text-sm text-seed-muted">Verification</p>
              <span className="rounded-full border border-seed-line px-3 py-1 text-xs">
                24 hours
              </span>
            </div>
            <p className="max-w-[360px] text-2xl font-medium leading-8">
              Know the property. Know the owner.
            </p>
          </div>
          <div className="rounded-2xl border border-seed-line bg-white p-6 lg:col-span-3">
            <p className="text-5xl font-medium tracking-[-.05em]">4.8</p>
            <p className="mt-2 text-sm text-seed-muted">average customer rating</p>
            <p className="mt-6 text-sm font-medium">Direct conversations. Clear details.</p>
          </div>
          <div className="relative min-h-56 overflow-hidden rounded-seed-card bg-stone-500 lg:col-span-5">
            <Image
              src={propertyImages.keys}
              alt="Keys to a new property"
              fill
              sizes="40vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/95 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 text-white">
              <p className="max-w-[270px] text-xl font-medium">
                From search to keys, stay in one flow.
              </p>
              <Link
                href="/services"
                aria-label="Explore property services"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-black"
              >
                <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FeaturedProperties() {
  return (
    <section className="border-t border-seed-line bg-seed-paper py-section lg:py-section-desktop">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="flex flex-col justify-between gap-cta sm:flex-row sm:items-end lg:gap-cta-desktop">
          <div>
            <p className="eyebrow">
              Fresh property choices
            </p>
            <h2 className="mt-4 max-w-[650px] text-page-title font-medium tracking-[-.04em] lg:text-page-title-desktop">
              Places worth a closer look.
            </h2>
          </div>
          <Link href="/buy" className="inline-flex min-h-11 w-fit shrink-0 items-center gap-3 rounded-full border border-seed-line bg-white px-4 text-sm font-medium hover:border-black">
            Explore all properties <Arrow />
          </Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3 lg:grid-cols-[1.2fr_1fr_1fr]">
          {listings.map((item, index) => (
            <Link
              key={item.title}
              href="/property/sunridge-residences"
              className="group flex min-w-0 flex-col rounded-seed-card border border-seed-line bg-white p-2 shadow-seed-card hover:border-stone-400"
            >
              <div className="relative h-60 overflow-hidden rounded-[1.05rem] bg-stone-200 md:h-52 lg:h-64">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
                />
                <span className="absolute left-3 top-3 rounded-full border border-seed-line bg-white px-3 py-1.5 text-xs font-medium">
                  {item.label}
                </span>
                <span className="absolute bottom-3 right-3 rounded-full bg-black px-3 py-1.5 text-xs font-medium tabular-nums text-white">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-3 pb-2 pt-5 sm:px-4">
                <h3 className="text-xl font-medium leading-tight tracking-[-.03em]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-seed-muted">{item.location}</p>
                <p className="mb-4 mt-3 text-sm text-seed-muted">{item.details}</p>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-seed-line pt-3">
                  <p className="text-lg font-medium tracking-[-.03em] tabular-nums">{item.price}</p>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-seed-line group-hover:border-black group-hover:bg-black group-hover:text-white">
                    <Arrow />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function ServiceStories() {
  const [active, setActive] = useState(0)
  return (
    <section aria-label="Everything property" className="border-t border-seed-line bg-seed-paper py-section lg:py-section-desktop">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-intro px-5 lg:flex-row lg:items-end lg:justify-between lg:gap-intro-desktop lg:px-8">
          <p className="eyebrow">
            Everything property
          </p>
          <h2 className="max-w-[800px] text-page-title font-medium tracking-[-.045em] lg:text-page-title-desktop">
            Support for what happens after you find it.
          </h2>
        </div>

        <div className="mt-10 grid min-w-0 gap-3 px-5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))] lg:px-8">
            {services.map((service, index) => (
              <article
                key={service.title}
                className={`relative isolate flex min-h-64 min-w-0 flex-col justify-between overflow-hidden rounded-seed-card bg-stone-600 text-left lg:min-h-[340px] ${
                  active === index ? 'lg:col-span-2' : ''
                }`}
              >
                <Image
                  src={service.image}
                  alt={service.title}
                  fill
                  sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black via-black/80 to-transparent" />
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Highlight ${service.title}`}
                  aria-pressed={active === index}
                  className="absolute inset-0 z-10 rounded-seed-card focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
                />
                <span className="relative m-4 w-fit rounded-full bg-white px-3 py-1.5 text-xs font-medium">
                  {service.number}
                </span>
                <div className="relative p-4 pt-10 text-white xl:p-6">
                  <h3 className="text-xl font-medium leading-tight xl:text-2xl">{service.title}</h3>
                  {active === index && <p className="mt-3 max-w-[360px] text-sm leading-6 text-stone-100">{service.copy}</p>}
                  <Link
                    href={service.href}
                    aria-label={`Open ${service.title}`}
                    className="relative z-20 mt-4 inline-flex size-11 items-center justify-center rounded-full bg-white text-black hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Arrow />
                  </Link>
                </div>
              </article>
            ))}
        </div>
        <div className="mt-3 flex items-center gap-3 px-5 lg:px-8">
          <button
            aria-label="Previous service"
            onClick={() => setActive((index) => (index - 1 + services.length) % services.length)}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-seed-line bg-white focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Arrow direction="left" />
          </button>
          <button
            aria-label="Next service"
            onClick={() => setActive((index) => (index + 1) % services.length)}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-black text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <Arrow />
          </button>
          <span aria-hidden="true" className="ml-4 h-0.5 w-64 min-w-0 overflow-hidden bg-black/10">
            <i
              className="block h-full bg-black motion-safe:transition-all"
              style={{ width: `${((active + 1) / services.length) * 100}%` }}
            />
          </span>
        </div>
      </div>
    </section>
  )
}

function Testimonials() {
  const photos = [
    propertyImages.interior,
    propertyImages.apartment,
    propertyImages.family,
    propertyImages.office,
    propertyImages.villa,
    propertyImages.keys,
    propertyImages.agent,
  ]
  const reviews = [
    {
      quote:
        'The verification report made the owner and paperwork easy to understand before we paid the deposit.',
      name: 'Meera & Karthik',
      role: 'Found a home in Kondapur',
    },
    {
      quote:
        'I manage my Vijayawada property from Hyderabad now. The visit guide handles every showing clearly.',
      name: 'Ravi Teja',
      role: 'Property owner',
    },
    {
      quote:
        'I could compare the rent and see which rooms were furnished before shortlisting a flat.',
      name: 'Nisha Rao',
      role: 'Found a room in a shared flat',
    },
  ]
  return (
    <section className="border-t border-seed-line bg-seed-paper py-section lg:py-section-desktop">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="hidden h-[260px] grid-cols-7 items-end gap-3 md:grid">
          {photos.map((photo, index) => (
            <div
              key={photo}
              className={`relative overflow-hidden rounded-2xl ${
                index === 2 || index === 4 ? 'h-[220px]' : index === 3 ? 'h-[250px]' : 'h-[150px]'
              }`}
            >
              <Image src={photo} alt="" fill sizes="14vw" className="object-cover" />
            </div>
          ))}
        </div>
        <div className="mx-auto -mt-2 max-w-[760px] bg-seed-paper px-4 py-8 text-center md:relative">
          <p className="eyebrow">
            Customer stories
          </p>
          <h2 className="mt-5 text-page-title font-medium tracking-[-.04em] lg:text-page-title-desktop">
            Trusted by people making real property decisions.
          </h2>
        </div>
        <div className="mt-8 grid gap-10 border-t border-seed-line pt-10 md:grid-cols-3">
          {reviews.map((review) => (
            <figure key={review.name}>
              <div className="flex gap-1 text-sm tracking-[.12em]">★★★★★</div>
              <blockquote className="mt-5 text-sm leading-7 text-seed-muted">
                “{review.quote}”
              </blockquote>
              <figcaption className="mt-6">
                <p className="text-sm font-medium">{review.name}</p>
                <p className="mt-1 text-sm text-seed-muted">{review.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function FinalCta() {
  return (
    <section className="bg-black px-5 py-section text-white lg:py-section-desktop">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-cta lg:flex-row lg:items-end lg:gap-cta-desktop">
        <div>
          <p className="text-sm font-medium uppercase tracking-[.12em] text-stone-300">
            Start with Seedha
          </p>
          <h2 className="mt-5 max-w-[800px] text-page-title font-medium tracking-[-.045em] lg:text-page-title-desktop">
            Your next property decision can be a straightforward one.
          </h2>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href="/buy"
            className="inline-flex min-h-11 items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-medium text-black"
          >
            Find a property <Arrow />
          </Link>
          <Link
            href="/post-property"
            className="inline-flex min-h-11 items-center gap-3 rounded-full border border-white/25 px-5 py-3 text-sm font-medium"
          >
            Post property
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function PropertyHome() {
  const [liveFeatured, setLiveFeatured] = useState<any[]>([])
  useEffect(() => {
    api.properties
      .getAll({ limit: 6 })
      .then((res) => {
        const rows = Array.isArray(res?.properties) ? res.properties : Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
        if (rows.length > 0) setLiveFeatured(rows)
      })
      .catch(() => {})
  }, [])
  return (
    <div className="min-h-screen bg-seed-paper text-black">
      <SiteHeader />
      <main>
        <Hero />
        <WhySeedha />
        <FeaturedProperties />
        <ServiceStories />
        <Testimonials />
        <MobileAppSection />
        <LandingAbout />
        <LandingFaq />
        <LandingContact />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  )
}
