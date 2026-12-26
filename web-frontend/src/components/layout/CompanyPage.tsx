import Link from 'next/link'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'

const pages = {
  about: {
    label: 'About us', index: '01', title: 'Property decisions, made clearer.',
    intro: 'Seedha brings property search and the steps that follow into one place. Compare homes, understand the paperwork, and know what to check before making a decision.',
    tag: 'The Seedha approach', heading: 'What we help you do',
    cards: [
      ['Find the right place', 'Browse homes for sale, rentals, shared flats, and commercial spaces. Compare the details that matter to you.', '/buy', 'Explore properties'],
      ['Check before committing', 'Learn what to confirm about a home and the person representing it before you pay a deposit.', '/verification', 'Explore Verify Owner'],
      ['Plan what comes next', 'Work through rental terms, tenant viewings, and property management one step at a time.', '/services', 'Browse services'],
    ],
  },
  careers: {
    label: 'Careers', index: '02', title: 'Help make property simpler.',
    intro: 'Good property decisions start with clear information. Here are the kinds of problems we care about, from how people search to how owners prepare for a viewing.',
    tag: 'Working at Seedha', heading: 'Areas of work',
    cards: [
      ['Product & design', 'Make listings easier to compare and turn complicated paperwork into steps people can follow.'],
      ['Engineering', 'Build reliable search, account, and service experiences that work across devices.'],
      ['Property operations', 'Make it easier for property seekers and owners to prepare for the next step.'],
    ],
  },
  contact: {
    label: 'Contact', index: '03', title: 'How can we help?',
    intro: 'Get help with your account, a property question, or a Seedha service. Pick a starting point below.',
    tag: 'Seedha support', heading: 'Find the right help',
    cards: [
      ['Email support', 'Include a short description and, if relevant, a listing link. Don’t send passwords or payment card details.', 'mailto:support@seedha.com', 'support@seedha.com'],
      ['Account help', 'Open Help & Support in your profile for common questions about your account, visits, and listings.', '/profile#help', 'Open Help & Support'],
      ['Property services', 'Find out what verification, rental agreements, viewing guides, and management can help you prepare.', '/services', 'Browse services'],
    ],
  },
} as const

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'

export function CompanyPage({ page }: { page: keyof typeof pages }) {
  const content = pages[page]
  return <PageShell>
    <main className="bg-[#f6f5ef] text-[#1e2f26]">
      <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm text-[#505b53]">
          <Link href="/" className={`inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline ${focus}`}>Home</Link>
          <span aria-hidden="true">/</span><span aria-current="page" className="font-semibold">{content.label}</span>
        </nav>
        <section className="relative isolate grid overflow-hidden rounded-[28px] bg-[#234638] text-white md:grid-cols-[1.15fr_.85fr]">
          <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-14 lg:p-14">
            <p className="text-sm font-semibold uppercase tracking-[.14em] text-[#dce8cd]">{content.label} / Seedha</p>
            <h1 className="mt-4 max-w-[650px] text-[clamp(2.35rem,6vw,4.5rem)] font-medium leading-[1.02] tracking-[-.055em]">{content.title}</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[#edf3e9]">{content.intro}</p>
          </div>
          <div className="relative flex min-h-36 items-end justify-end overflow-hidden border-t border-[#527762] px-6 pb-6 md:border-t-0 md:border-l md:px-10">
            <svg aria-hidden="true" viewBox="0 0 460 340" preserveAspectRatio="xMaxYMax slice" className="absolute inset-0 size-full" fill="none">
              <path d="M460 126 315 19 89 147v193m226-321v321M89 147l226 135 145-88M89 197l226 135 145-88M137 118v222m48-251v251m48-280v280m48-307v307m34-281 145 106m-145-60 145 106m-145-60 145 106M43 340v-97L0 217m43 26 46-27M387 340V231l73-44" stroke="#85a995" strokeWidth="1.1" />
              <path d="m137 163 96-55 48 28-96 56-48-29Z" fill="#e0ebd2" fillOpacity=".25" stroke="#c1d4bc" />
              <circle cx="315" cy="19" r="5" fill="#dce8cd" /><circle cx="89" cy="147" r="5" fill="#dce8cd" /><circle cx="315" cy="282" r="5" fill="#dce8cd" />
            </svg>
            <span className="relative rounded-full border border-[#acc3ae] bg-[#234638] px-4 py-2 text-sm font-medium">{content.index} · {content.tag}</span>
          </div>
        </section>
        <section className="mt-10 sm:mt-14">
          <h2 className="text-3xl font-medium tracking-[-.04em] sm:text-4xl">{content.heading}</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {content.cards.map(([title, copy, href, action], index) => <article key={title} className="flex min-w-0 flex-col rounded-seed-card border border-seed-line bg-white p-5 sm:p-6">
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-[#e5ecdf] text-sm font-semibold text-[#234638]">0{index + 1}</span>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-[#505b53]">{copy}</p>
              {href && <Link href={href} className={`mt-4 inline-flex min-h-11 w-fit max-w-full items-center gap-2 rounded-sm text-sm font-semibold text-[#234638] underline underline-offset-4 ${focus}`}><span className="[overflow-wrap:anywhere]">{action}</span><DirectionArrow /></Link>}
            </article>)}
          </div>
        </section>
        {page === 'careers' && <section className="mt-6 rounded-seed-card border border-seed-line bg-white p-5 sm:p-7">
          <h2 className="text-xl font-semibold tracking-tight">Open roles</h2>
          <p className="mt-2 text-sm leading-6 text-[#505b53]">No openings are listed right now. Check back here for future roles.</p>
        </section>}
        <nav aria-label="Company pages" className="mt-8 flex flex-wrap gap-2 border-t border-seed-line pt-5">
          {([['about', 'About us'], ['careers', 'Careers'], ['contact', 'Contact']] as const).map(([path, label]) => <Link href={`/${path}`} key={path} aria-current={page === path ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-full border border-seed-line bg-white px-4 text-sm font-medium hover:border-[#234638] aria-[current=page]:bg-[#234638] aria-[current=page]:text-white ${focus}`}>{label}</Link>)}
        </nav>
      </div>
    </main>
  </PageShell>
}
