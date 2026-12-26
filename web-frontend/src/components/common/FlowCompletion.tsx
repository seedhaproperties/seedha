import type { ReactNode, Ref } from 'react'

export const completionAction = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
export const completionPrimary = `${completionAction} bg-black text-white hover:bg-neutral-800`
export const completionSecondary = `${completionAction} border border-seed-line bg-white text-black hover:border-black`

export function FlowCompletion({ title, note, details, headingRef, headingId, children }: {
  title: string
  note: string
  details: readonly (readonly [string, string | undefined])[]
  headingRef?: Ref<HTMLHeadingElement>
  headingId?: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-[570px] py-4 sm:py-7">
      <div className="text-center">
        <span aria-hidden="true" className="mx-auto grid size-14 place-items-center rounded-full border border-[#b7d9c6] bg-[#eaf5ee] text-[#205a40]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-6"><path d="m5 12 4 4L19 6" /></svg>
        </span>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className="mt-4 rounded-sm text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-3xl">{title}</h2>
        <p className="mx-auto mt-2 max-w-[420px] text-sm leading-6 text-neutral-700">{note}</p>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-seed-line bg-seed-paper">
        <h3 className="border-b border-seed-line px-4 py-3 text-sm font-semibold sm:px-5">Summary</h3>
        <dl className="grid gap-px bg-seed-line sm:grid-cols-2">
          {details.filter(([, value]) => value?.trim()).map(([label, value]) => (
            <div key={label} className="min-w-0 bg-white px-4 py-3 sm:px-5">
              <dt className="text-sm text-neutral-700">{label}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">{children}</div>
    </div>
  )
}
