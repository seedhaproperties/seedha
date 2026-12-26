type ServiceGuideContent = {
  title: string
  intro: string
  notes: readonly (readonly [title: string, body: string])[]
  checklist: readonly string[]
  boundary: string
}

const guides = {
  loans: {
    title: 'Plan the loan around your monthly budget.',
    intro: 'Start with what you can comfortably repay, not just the amount a bank might offer. The purchase price is only one part of the cost: leave room for the down payment, registration, and other one-time expenses.',
    notes: [
      ['Estimate what you need to borrow', 'Start with the property value and subtract the amount you can put down. Keep a separate emergency buffer rather than putting all available savings into the purchase.'],
      ['Compare offers on equal terms', 'Ask lenders to quote the same amount and tenure. Compare the monthly EMI, total interest, processing fees, and prepayment terms. A longer tenure may reduce the EMI while increasing total interest.'],
      ['Treat the bank choice as a preference', 'Eligibility, rates, and approval depend on the lender’s assessment of your income, existing debt, credit history, and property. A preference in this form is not a lender offer.'],
    ],
    checklist: ['Approximate property price and planned down payment', 'Monthly take-home income and existing EMIs', 'A preferred loan amount and tenure'],
    boundary: 'Use this form to review your preferences. It does not send an application to a bank or run a credit check.',
  },
  agreement: {
    title: 'Agree on the terms before you write them down.',
    intro: 'A useful rental agreement records what both parties have agreed to, including the payments, duration, and responsibilities. Discuss the terms together first, then use the form to organise them and preview costs.',
    notes: [
      ['Set out payments and dates', 'Confirm the rent, deposit, due date, and what maintenance includes. Agree on the start date, the rental period, and any rent increase so both parties know what to expect.'],
      ['Clarify how the tenancy ends', 'A lock-in period and a notice period have different purposes. Discuss early exit, deposit deductions, and when the deposit should be returned. Confirm applicable local rules before signing.'],
      ['Record the condition of the property', 'List the furniture, appliances, and fixtures included with the rental. Agree on who handles repairs and keep a dated condition record at handover to make move-out simpler.'],
    ],
    checklist: ['Full property address and unit number', 'Landlord and tenant names as they should appear', 'Agreed rent, deposit, dates, and furnishing list'],
    boundary: 'The estimate is for planning. This form does not collect payment, book delivery, or produce a signed agreement.',
  },
  management: {
    title: 'Choose what to delegate and what to keep in your hands.',
    intro: 'Property management can cover recurring work, such as collecting rent and coordinating maintenance, or a specific task, such as showing a vacant property. Define the support you need before you compare options.',
    notes: [
      ['For a property already occupied', 'Decide how rent records, maintenance requests, and inspections should be handled. Set a spending threshold for repairs and clarify when you want to approve work yourself.'],
      ['For a vacant property', 'If your main need is showing the home, review the Tenant Visiting Guide option. Ongoing management makes more sense when you also need help between tenancies or after someone moves in.'],
      ['Agree on reporting and access', 'Clarify who can enter, how keys are handled, and how often you expect updates. Ask which vendor charges are separate from the management fee before approving a scope of work.'],
    ],
    checklist: ['Property type, locality, and occupancy status', 'Tasks you want help with and tasks you will keep', 'Access instructions and any repair-approval limits'],
    boundary: 'You can review your selections here. No callback, payment, or appointment is made on this page.',
  },
  guide: {
    title: 'Make the most of each property viewing.',
    intro: 'Viewing support is useful when you cannot be there in person. Prepare enough information for a guide to show the space accurately, answer common questions, and tell you if something needs your input.',
    notes: [
      ['Plan times with the people who use the property', 'Pick realistic viewing windows and confirm access with current occupants or building staff. Share entry rules, where visitors can park, and any areas that are off-limits.'],
      ['Prepare a short walkthrough', 'Note the rooms, furnishings, utilities, amenities, and anything the visitor should see in person. Have your advertised rent or price and known restrictions ready so the details stay consistent.'],
      ['Decide what happens after the visit', 'Ask for clear feedback and direct any negotiation back to you. Arrange access through a confirmed channel; do not include keys, access codes, or identity documents in a preview form.'],
    ],
    checklist: ['Property type and location', 'Preferred viewing windows and an access plan', 'Key features or restrictions the guide should explain'],
    boundary: 'This page lets you review a draft. It does not assign a guide or schedule a viewing.',
  },
  verification: {
    title: 'Know what to check before paying a deposit.',
    intro: 'Property verification helps you spot gaps between a listing, the person representing it, and the documents available. Start with the exact property and keep track of what has been checked and what still needs confirmation.',
    notes: [
      ['Confirm who can act for the property', 'Ask whether you are dealing with the owner or an authorised representative. Check that the names and property details line up across the documents and ask for clarification if they do not.'],
      ['Match the records to the property you saw', 'Compare the address, unit or plot number, and property description. If any record is missing or inconsistent, pause before sending money and ask the relevant authority or a qualified adviser how to confirm it.'],
      ['Read the limits of any report', 'A check is only as useful as the records it covers. An identity or background report is not a guarantee of title, legal clearance, or protection from every future dispute.'],
    ],
    checklist: ['The locality, city, PIN code, and monthly rent', 'A photo of the property', 'The owner’s name, mobile number, and email you are authorised to use'],
    boundary: 'Confirm ownership directly with the relevant authority before paying a deposit.',
  },
  post: {
    title: 'Build a listing that answers the first questions.',
    intro: 'A clear listing helps people decide whether the property fits before they arrange a visit. Choose the category that matches what you are offering, then describe the space the way a visitor would experience it.',
    notes: [
      ['Pick the right listing category', 'Use Sell or Rent for an entire home, Commercial for a shop or workspace, and Share a Flat for a room or shared space. The category determines which details you will be asked to add.'],
      ['Be clear about the full cost', 'Use the actual asking price or rent. Include any deposit, maintenance, or other costs you already know about. State the area and measurement type, furnishing level, and availability.'],
      ['Use current photos and review the draft', 'Show the main rooms and important features in good light. Remove paperwork, faces, and other personal details from photos. Check the location, price, and description before sharing your listing.'],
    ],
    checklist: ['Property category, locality, and area', 'Asking price or rent and any additional costs', 'Current photos and a short description'],
    boundary: 'This form lets you prepare and review listing details. Finishing the preview does not publish a public listing.',
  },
} satisfies Record<string, ServiceGuideContent>

const nextSteps = {
  loans: ['Check the monthly cost against your budget, then ask lenders for a written quote you can compare.', 'Does an estimate mean I qualify?', 'No. The lender decides eligibility and the final terms after reviewing your application.'],
  agreement: ['Read the draft together and resolve any differences about notice, repairs, and deposit refunds before signing.', 'Who usually pays for repairs?', 'There is no single answer. Write down who handles routine upkeep, major repairs, and damage before moving in.'],
  management: ['Make a short list of the tasks you want covered, then ask for a written scope and an itemised fee before hiring anyone.', 'Do I have to hand over every task?', 'No. For example, you can ask for inspection support while keeping control of repair approvals.'],
  guide: ['Confirm a time and meeting point directly with the people involved before anyone travels to the property.', 'Can I arrange a viewing while someone lives there?', 'Yes, if the occupants agree to the timing and access. Do not share entry codes or keys in this form.'],
  verification: ['Keep track of what is confirmed, what is missing, and who can confirm it before you commit money.', 'Is a verified badge enough to pay a deposit?', 'No. Confirm the identity and authority of the recipient, the property details, and the terms in writing.'],
  post: ['Read the draft like a visitor: can you tell where the property is, what is included, and what it costs?', 'Should I put my full address in the public description?', 'Use the locality and nearby landmarks. Share exact access details privately when arranging a confirmed viewing.'],
} as const satisfies Record<keyof typeof guides, readonly [string, string, string]>

export function ServiceGuide({ service }: { service: keyof typeof guides }) {
  const { title, intro, notes, checklist, boundary } = guides[service]
  const [nextStep, question, answer] = nextSteps[service]
  return (
    <section aria-labelledby="service-guide-title" className="border-t border-seed-line bg-white">
      <div className="mx-auto max-w-[1080px] px-5 py-section lg:px-8 lg:py-section-desktop">
        <header className="max-w-[720px]">
          <p className="eyebrow">Before you begin</p>
          <h2 id="service-guide-title" className="mt-3 text-3xl font-medium leading-tight tracking-[-.045em] sm:text-4xl">{title}</h2>
          <p className="mt-4 text-base leading-relaxed text-seed-muted">{intro}</p>
        </header>
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
          <ol className="divide-y divide-seed-line border-y border-seed-line">
            {notes.map(([heading, body], index) => (
              <li key={heading} className="flex items-start gap-3 py-5 sm:gap-4">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-seed-line bg-seed-paper text-xs font-medium tabular-nums">0{index + 1}</span>
                <div className="min-w-0">
                  <h3 className="text-base font-medium">{heading}</h3>
                  <p className="mt-2 text-sm leading-6 text-seed-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <aside className="min-w-0 rounded-seed-card border border-seed-line bg-seed-paper p-5 sm:p-6">
            <h3 className="text-lg font-medium tracking-tight">What to have ready</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-seed-muted">
              {checklist.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="mt-5 border-t border-seed-line pt-4 text-sm leading-6 text-seed-muted">{boundary}</p>
            <a href="#service-form" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">Back to the form <span aria-hidden="true">↑</span></a>
          </aside>
        </div>
        <div className="mt-8 grid gap-4 border-t border-seed-line pt-6 md:grid-cols-2">
          <section className="rounded-seed-card border border-seed-line bg-seed-paper p-5 sm:p-6">
            <h3 className="text-lg font-medium tracking-tight">What to do next</h3>
            <p className="mt-3 text-sm leading-6 text-seed-muted">{nextStep}</p>
          </section>
          <section className="rounded-seed-card border border-seed-line bg-white p-5 sm:p-6">
            <h3 className="text-lg font-medium tracking-tight">Common question</h3>
            <p className="mt-3 text-sm font-semibold">{question}</p>
            <p className="mt-1 text-sm leading-6 text-seed-muted">{answer}</p>
          </section>
        </div>
      </div>
    </section>
  )
}
