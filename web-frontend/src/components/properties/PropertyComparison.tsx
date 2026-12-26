'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { amenityNames, attributes, baseline, candidates, comparisonHref, type ComparisonProperty } from '@/data/comparison-properties'
import { toggleBookmark, usePropertySession } from '@/lib/property-session'
import Image from '@/components/common/PropertyImage'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'
const round = `grid size-11 shrink-0 place-items-center rounded-full border border-seed-line bg-white hover:bg-seed-paper ${focus}`
const icons = { shield: 'M12 21s7-3 7-10V5l-7-3-7 3v6c0 7 7 10 7 10zM9 11l2 2 4-4', bars: 'M4 20h16M7 16v-5m5 5V5m5 11V8', next: 'm9 6 6 6-6 6', back: 'm12 6-6 6 6 6m-6-6h13', sliders: 'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h2m4 0h10M9 4v4m5 2v4M6 16v4' }

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0"><path d={icons[name]} /></svg>
}

function Cover({ item, letter, showSave }: { item: ComparisonProperty; letter: 'A' | 'B'; showSave?: boolean }) {
  const { saved } = usePropertySession()
  const active = saved.some(({ id }) => id === item.id)
  return <div className="relative isolate flex min-h-40 min-w-0 flex-col justify-between overflow-hidden rounded-2xl bg-stone-700 p-2.5 text-white sm:min-h-48 sm:p-3">
    <Image src={item.image} alt="" fill sizes="(min-width: 640px) 280px, 50vw" className="-z-20 object-cover" />
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black via-black/75 to-black/20" />
    <div className="flex items-start justify-between gap-1">
      <span className="grid size-7 place-items-center rounded-full bg-white text-sm font-semibold text-black">{letter}</span>
      {showSave ? <button type="button" aria-pressed={active} aria-label={`Save ${item.title}`} onClick={() => toggleBookmark({ ...item, href: comparisonHref(item.id) })} className={`${round} text-xl text-black`}>{active ? '♥' : '♡'}</button>
        : <span className="rounded-full bg-white p-1 text-[#234638]" aria-label="Sample verification badge" role="img"><Icon name="shield" /></span>}
    </div>
    <div className="mt-5 text-sm leading-snug"><p className="font-semibold">{item.title}</p><p className="mt-1">{item.location}</p></div>
  </div>
}

export default function PropertyComparison() {
  const dialog = useRef<HTMLDialogElement>(null)
  const screenTitle = useRef<HTMLHeadingElement>(null)
  const candidateList = useRef<HTMLHeadingElement>(null)
  const [selected, setSelected] = useState<ComparisonProperty | null>(null)
  const [settings, setSettings] = useState(false)
  const [differencesOnly, setDifferencesOnly] = useState(false)
  const value = (item: ComparisonProperty, key: typeof attributes[number]) => key === 'Price' ? item.price : item.facts[key] ?? '—'
  const change = (item: ComparisonProperty | null) => {
    setSelected(item)
    setSettings(false)
    requestAnimationFrame(() => { screenTitle.current?.focus({ preventScroll: true }); dialog.current?.scrollTo(0, 0) })
  }
  const availability = (status?: boolean) => <span role="img" aria-label={status === undefined ? 'Not provided' : status ? 'Available' : 'Not available'} className={`inline-grid size-6 place-items-center rounded-full text-sm font-semibold ${status ? 'bg-[#e3efe5] text-[#234638]' : 'bg-stone-100 text-stone-600'}`}>{status === undefined ? '?' : status ? '✓' : '–'}</span>
  const cell = 'border-l border-seed-line px-2 py-3 text-center [overflow-wrap:anywhere] sm:px-3'

  return <>
    <button type="button" aria-haspopup="dialog" aria-controls="property-comparison" onClick={() => dialog.current?.showModal()} className={`min-h-11 w-full rounded-xl bg-black px-4 text-sm font-medium text-white hover:bg-neutral-800 ${focus}`}>Add to compare</button>
    <dialog ref={dialog} id="property-comparison" aria-labelledby="comparison-title" className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[620px] overflow-y-auto border-l border-seed-line bg-seed-paper p-0 text-black shadow-2xl backdrop:bg-black/45">
      <header className="flex items-center gap-2.5 border-b border-seed-line bg-white px-4 py-4 sm:px-6">
        {selected && <button type="button" className={round} aria-label="Back to property selection" onClick={() => change(null)}><Icon name="back" /></button>}
        <div className="min-w-0 flex-1">
          <h2 ref={screenTitle} tabIndex={-1} id="comparison-title" className="text-xl font-semibold tracking-tight sm:text-2xl">Compare Properties</h2>
          <p className="mt-1 text-sm text-seed-muted">{selected ? 'Side-by-side comparison' : 'Select a property to compare'}</p>
        </div>
        {selected && <button type="button" className={round} aria-label="Comparison settings" aria-expanded={settings} aria-controls="comparison-settings" onClick={() => setSettings(!settings)}><Icon name="sliders" /></button>}
        <form method="dialog"><button className={`${round} text-xl`} aria-label="Close comparison">×</button></form>
      </header>
      <div className="space-y-5 p-4 sm:p-6">
        <p className="text-sm text-seed-muted">Sample comparison listings</p>
        {selected && <div id="comparison-settings" hidden={!settings} className="rounded-xl border border-seed-line bg-white px-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className={focus} checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.target.checked)} /> Show only different specifications</label>
        </div>}
        <div className="grid grid-cols-2 gap-3">
          <Cover item={baseline} letter="A" showSave={Boolean(selected)} />
          {selected ? <Cover item={selected} letter="B" showSave /> : <button type="button" onClick={() => { candidateList.current?.focus({ preventScroll: true }); candidateList.current?.scrollIntoView({ block: 'nearest' }) }} className={`flex min-h-40 min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-500 bg-white p-3 text-center text-sm font-medium hover:bg-stone-50 ${focus}`}><Icon name="bars" />Tap to add property</button>}
        </div>
        {!selected ? <section>
          <h3 ref={candidateList} tabIndex={-1} className="mb-3 text-base font-semibold">Select a property to compare with</h3>
          <ul className="space-y-2">
            {candidates.map((item) => <li key={item.id}><button type="button" onClick={() => change(item)} className={`flex w-full items-center gap-3 rounded-xl border border-seed-line bg-white p-2.5 text-left hover:border-stone-500 ${focus}`}>
              <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-stone-100 sm:size-20"><Image src={item.image} alt="" fill sizes="80px" className="object-cover" /></span>
              <span className="min-w-0 flex-1">
                <span className="mb-1 flex flex-wrap items-center gap-1.5 text-[#234638]"><span className="rounded-full bg-[#e3efe5] px-2 py-0.5 text-xs font-medium">{item.status}</span><span role="img" aria-label="Sample verification badge"><Icon name="shield" /></span></span>
                <span className="block text-sm font-semibold">{item.title}</span><span className="block text-sm text-seed-muted">{item.location}</span><span className="mt-1 block text-sm font-semibold">{item.price}</span>
              </span><Icon name="next" />
            </button></li>)}
          </ul>
        </section> : <>
          <button type="button" onClick={() => change(null)} className={`min-h-11 rounded px-2 text-sm font-semibold underline underline-offset-4 ${focus}`}>Change</button>
          <section>
            <h3 className="mb-3 text-base font-semibold">Property details</h3>
            <div className="rounded-xl border border-seed-line bg-white">
              <table className="w-full table-fixed border-collapse text-sm">
                <thead><tr><th scope="col" className="w-[35%] px-2 py-3 text-left sm:px-3">Property Attribute</th><th scope="col" className={cell}>Property A</th><th scope="col" className={cell}>Property B</th></tr></thead>
                <tbody>{attributes.map((key) => {
                  const a = value(baseline, key), b = value(selected, key)
                  const different = a !== '—' && b !== '—' && a !== b
                  if (differencesOnly && !different) return null
                  return <tr key={key} className={`border-t border-seed-line ${different ? 'bg-[#fff5dc]' : ''}`}>
                    <th scope="row" className="px-2 py-3 text-left font-medium [overflow-wrap:anywhere] sm:px-3">{key}</th><td className={cell}>{a}</td>
                    <td className={cell}>{b}{different && <span className="ml-1 inline-block size-2 rounded-full bg-amber-700" role="img" aria-label="Different values" />}</td>
                  </tr>
                })}</tbody>
              </table>
            </div>
          </section>
          <section>
            <h3 className="mb-3 text-base font-semibold">Amenities</h3>
            <div className="rounded-xl border border-seed-line bg-white">
              <table className="w-full table-fixed border-collapse text-sm">
                <thead><tr><th scope="col" className="w-[35%] px-2 py-3 text-left sm:px-3">Amenity</th><th scope="col" className={cell}>A</th><th scope="col" className={cell}>B</th></tr></thead>
                <tbody>{amenityNames.map((name) => <tr key={name} className="border-t border-seed-line"><th scope="row" className="px-2 py-2 text-left font-medium sm:px-3">{name}</th><td className={cell}>{availability(baseline.amenities?.[name])}</td><td className={cell}>{availability(selected.amenities?.[name])}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
          <section className="rounded-xl border border-seed-line bg-white p-4">
            <h3 className="text-base font-semibold">Comparison Legend</h3>
            <p className="mt-2 flex items-center gap-2 text-sm text-seed-muted"><span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-amber-700" />Highlighted rows indicate different values.</p>
            <p className="mt-1 text-sm text-seed-muted">A dash or question mark indicates information not provided.</p>
          </section>
          <div className="grid grid-cols-2 gap-3">{([['A', baseline], ['B', selected]] as const).map(([letter, item]) => <Link key={letter} href={comparisonHref(item.id)} onClick={() => dialog.current?.close()} className={`flex min-h-12 items-center justify-center gap-1 rounded-xl bg-black px-2 text-sm font-medium text-white hover:bg-neutral-800 ${focus}`}>View {letter}<Icon name="next" /></Link>)}</div>
        </>}
      </div>
    </dialog>
  </>
}
