import Link from 'next/link'
import Image from '@/components/common/PropertyImage'
import { DirectionArrow } from '@/components/layout/SiteShell'

const questions = [
  ['What can I do on Seedha?', 'Browse homes for sale or rent, find shared flats and commercial spaces, and explore services such as rental agreements, owner verification, and property management.'],
  ['Do I need an account to browse?', 'No. You can browse listings, view property details, and explore services without signing in. Sign in if you want to open your personal dashboard.'],
  ['Can I compare properties side by side?', 'Yes. Open Sunridge Residences and select Add to compare to compare features, prices, and amenities.'],
  ['How do I get help with a rental agreement?', 'Choose Rental agreement under Services. You can enter the property and tenancy details to prepare an agreement draft.'],
  ['How can I post a property?', 'Select Post property and choose the type of listing you want to create. The guided form takes you through the address, details, and photos.'],
  ['Can I use Seedha on my phone?', 'Yes. You can browse Seedha in your mobile browser or use the store links above to look for the Android and iPhone apps.'],
]

const outline = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4'
const pill = 'inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full px-5 text-sm font-medium'
const rowToggle = '[&::-webkit-details-marker]:hidden list-none cursor-pointer'
const stores = [
  { name: 'Google Play', platform: 'Android', href: 'https://play.google.com/store/search?q=Seedha&c=apps' },
  { name: 'App Store', platform: 'iPhone', href: 'https://apps.apple.com/in/iphone/search?term=seedha' },
] as const
const aboutPoints = [
  ['01', 'Find a place', 'Browse homes, shared flats and commercial spaces at your own pace.'],
  ['02', 'Compare your options', 'Look at price, space and amenities side by side before deciding.'],
  ['03', 'Plan what’s next', 'Explore owner verification, rental agreements and property management.'],
]
const supportEmail = 'support@seedha.com'

function PhoneArtwork() {
  return (
    <div aria-hidden="true" className="relative isolate grid min-h-94 place-items-center overflow-hidden rounded-seed-card bg-seed-paper sm:min-h-112">
      <svg viewBox="0 0 560 430" className="pointer-events-none absolute inset-0 size-full text-stone-300" fill="none" preserveAspectRatio="xMidYMid slice">
        <ellipse cx="280" cy="224" rx="236" ry="135" transform="rotate(-25 280 224)" stroke="currentColor" />
        <ellipse cx="280" cy="224" rx="207" ry="109" transform="rotate(-25 280 224)" stroke="currentColor" />
        <path d="M92 100v22m-11-11h22M464 325v22m-11-11h22" stroke="currentColor" strokeWidth="2" />
      </svg>
      <div className="relative -rotate-8 rounded-[2rem] border-4 border-stone-700 bg-black p-1.5 shadow-2xl">
        <div className="w-41 overflow-hidden rounded-3xl bg-white px-3 pb-3 pt-2 sm:w-52">
          <div className="mx-auto mb-4 h-2.5 w-14 rounded-full bg-black" />
          <p className="text-lg font-medium tracking-tight">seedha</p>
          <p className="mt-3 text-sm font-medium">Find your next home</p>
          <div className="mt-2 flex gap-1.5 text-xs">
            <span className="rounded-full bg-black px-2.5 py-1 text-white">Buy</span><span className="rounded-full bg-seed-paper px-2.5 py-1">Rent</span>
          </div>
          <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-stone-200">
            <Image src="/images/seedha-hero.png" alt="" fill sizes="200px" className="object-cover" />
          </div>
          <p className="mt-2 text-sm font-medium">Sunridge Residences</p>
          <p className="text-sm text-neutral-700">Kokapet, Hyderabad</p>
          <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-black" />
        </div>
      </div>
      <div className="absolute left-2 top-[26%] -rotate-8 rounded-2xl border border-seed-line bg-white px-3 py-2.5 text-sm font-medium shadow-seed-card sm:left-[9%] sm:px-4"><span className="mr-1.5" aria-hidden="true">⌕</span>Find a home</div>
      <div className="absolute right-2 bottom-[20%] rotate-6 rounded-2xl bg-black px-3 py-2.5 text-sm font-medium text-white shadow-xl sm:right-[10%] sm:px-4"><span className="mr-1.5" aria-hidden="true">♡</span>Keep a shortlist</div>
    </div>
  )
}

export function MobileAppSection() {
  return (
    <section id="mobile-app" aria-labelledby="mobile-app-title" className="border-t border-seed-line bg-white px-5 py-section lg:px-8 lg:py-section-desktop">
      <div className="mx-auto grid max-w-[1480px] items-center gap-8 md:grid-cols-2 lg:gap-16">
        <PhoneArtwork />
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-neutral-700">Seedha on mobile</p>
          <h2 id="mobile-app-title" className="mt-intro max-w-lg text-page-title font-medium tracking-tight lg:text-page-title-desktop">Download the Seedha app.</h2>
          <p className="mt-intro max-w-md text-intro text-neutral-700 lg:text-intro-desktop">Take your property search with you. Find Seedha in the store for your Android phone or iPhone.</p>
          <div className="mt-cta flex flex-wrap gap-3">
            {stores.map(({ name, platform, href }) => (
              <a key={name} href={href} aria-label={`Find Seedha on ${name} for ${platform}`} className="inline-flex min-h-14 min-w-40 items-center gap-3 rounded-xl bg-black px-4 py-2.5 text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-4">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor">
                  {platform === 'Android'
                    ? <path d="M4 3.8v16.4a1 1 0 0 0 1.5.9l14-8.2a1 1 0 0 0 0-1.8l-14-8.2a1 1 0 0 0-1.5.9Z" />
                    : <path d="M15.8 1.5c.2 1.6-.5 3.1-1.3 4.1-.9 1-2.2 1.7-3.5 1.6-.2-1.5.5-3 1.4-3.9.9-1 2.4-1.7 3.4-1.8Zm4.8 16.1c-.5 1.2-.7 1.8-1.4 2.8-1 1.4-2.3 2.9-3.8 2.9-1.4 0-1.7-.9-3.6-.9-2 0-2.3.9-3.7.9-1.5 0-2.7-1.3-3.7-2.7C1.8 17 1.5 13.1 3 10.8c1-1.6 2.6-2.6 4.4-2.6 1.5 0 2.5.9 4 .9 1.3 0 2.1-.9 4-.9 1.5 0 3 .8 4.1 2.2-3.5 1.9-2.9 6.8 1.1 7.2Z" />}
                </svg>
                <span className="grid text-left"><span className="text-sm leading-tight text-stone-300">{platform}</span><span className="text-base font-medium leading-tight">{name}</span></span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingFaq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-seed-line bg-seed-paper px-5 py-section lg:px-8 lg:py-section-desktop">
      <div className="mx-auto grid max-w-[1480px] gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div className="flex flex-col items-start">
          <p className="text-sm font-medium uppercase tracking-widest text-neutral-700">FAQ</p>
          <h2 id="faq-title" className="mt-intro text-page-title font-medium tracking-tight lg:text-page-title-desktop">Questions,<br /><span className="text-neutral-600">answered.</span></h2>
          <p className="mt-intro max-w-xs text-intro text-neutral-700">A few things to know before you start your property search.</p>
          <div className="mt-8 w-full max-w-sm rounded-seed-card bg-black p-5 text-white sm:p-6 md:mt-auto">
            <p className="text-lg font-medium">Still have a question?</p>
            <p className="mt-2 text-sm leading-6 text-stone-300">Tell us what you need help with.</p>
            <Link href="#contact" className={`${pill} ${outline} mt-4 bg-white text-black hover:bg-stone-200`}>Contact us <DirectionArrow /></Link>
          </div>
        </div>
        <div className="border-t border-stone-300">
          {questions.map(([question, answer], index) => (
            <details key={question} name="seedha-faq" open={index === 0 || undefined} className="group border-b border-stone-300">
              <summary className={`${rowToggle} flex min-h-16 items-center justify-between gap-4 rounded-sm py-3 text-base font-medium sm:text-lg`}>
                {question}
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-lg group-open:bg-black group-open:text-white"><span className="group-open:hidden">+</span><span className="hidden group-open:block">−</span></span>
              </summary>
              <p className="max-w-xl pb-5 pr-9 text-sm leading-7 text-neutral-700 sm:text-base">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function LandingAbout() {
  return (
    <section id="about" aria-labelledby="about-title" className="border-t border-seed-line bg-white px-5 py-section lg:px-8 lg:py-section-desktop">
      <div className="mx-auto grid max-w-[1480px] gap-8 md:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-neutral-700">About Seedha</p>
          <h2 id="about-title" className="mt-intro max-w-lg text-page-title font-medium tracking-tight lg:text-page-title-desktop">Property decisions, made clearer.</h2>
          <p className="mt-intro max-w-md text-intro text-neutral-700 lg:text-intro-desktop">Seedha brings property search and the steps that follow into one place. Find a place that fits, understand the details, and know what to check before you commit.</p>
          <Link href="/services" className={`${pill} mt-cta border border-stone-300 bg-white text-black hover:bg-seed-paper`}>Explore our services <DirectionArrow /></Link>
        </div>
        <ol className="divide-y divide-seed-line rounded-seed-card border border-seed-line bg-seed-paper px-5 sm:px-7">
          {aboutPoints.map(([number, title, copy]) => (
            <li key={number} className="flex gap-4 py-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-sm font-medium" aria-hidden="true">{number}</span>
              <div><h3 className="text-base font-medium">{title}</h3><p className="mt-1 text-sm leading-6 text-neutral-700">{copy}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function LandingContact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="border-t border-seed-line bg-seed-paper px-5 py-section lg:px-8 lg:py-section-desktop">
      <div className="mx-auto grid max-w-[1480px] items-center gap-7 rounded-seed-card border border-seed-line bg-white p-5 shadow-seed-card sm:p-9 md:grid-cols-2 lg:p-12">
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-neutral-700">Contact Seedha</p>
          <h2 id="contact-title" className="mt-intro text-page-title font-medium tracking-tight lg:text-page-title-desktop">How can we help?</h2>
          <p className="mt-intro max-w-md text-intro text-neutral-700">Have a question about a listing, your account, or one of our services? Email us with a short description and a listing link if you have one.</p>
        </div>
        <div className="rounded-seed-card bg-seed-paper p-5 sm:p-6">
          <p className="text-sm font-medium text-neutral-700">Email support</p>
          <a href={`mailto:${supportEmail}`} className="inline-flex min-h-11 max-w-full items-center gap-3 rounded-sm break-all text-lg font-medium underline decoration-stone-300 underline-offset-4 hover:decoration-current sm:text-xl">{supportEmail} <DirectionArrow /></a>
          <p className="mt-1 text-sm leading-6 text-neutral-700">Please don’t include passwords or payment card details.</p>
        </div>
      </div>
    </section>
  )
}
