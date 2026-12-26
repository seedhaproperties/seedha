'use client'

import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { baseline } from '@/data/comparison-properties'
import Image from '@/components/common/PropertyImage'
import { api, getAuthToken } from '@/lib/api'

const icons = {
  back: 'm12 19-7-7 7-7M5 12h14',
  phone: 'M8 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a13 13 0 0 1-6-6l2-2-2-5z',
  pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0zM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  bed: 'M3 18V7m18 11v-5a3 3 0 0 0-3-3h-7v6M3 16h18M5 11h3v2H5z',
  bath: 'M3 12h18v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 4 0m-3 13-1 2m11-2 1 2',
  area: 'M4 4h16v16H4zM8 16l8-8m-5 0h5v5',
  clip: 'm9 15 7-7a2 2 0 0 1 3 3l-9 9a4 4 0 0 1-6-6l9-9a5.5 5.5 0 0 1 8 8l-8 8',
  send: 'm22 2-7 20-4-9-9-4 20-7zM22 2 11 13',
}

type Message = { id: string; from: 'buyer' | 'owner'; text: string; time: string; file?: File }
const openingMessages: Message[] = [
  { id: '1', from: 'buyer', text: 'Hi! I am interested in this property. Can you share more details?', time: '10:30 AM' },
  { id: '2', from: 'owner', text: "Hello! Thank you for your interest. Yes, the property is available. It's a well-maintained flat on the 8th floor with a great view.", time: '10:32 AM' },
  { id: '3', from: 'buyer', text: 'Is the price negotiable?', time: '10:33 AM' },
  { id: '4', from: 'owner', text: 'We can discuss. The listed price is our best offer, but we can work out on the furnishing or registration charges.', time: '10:35 AM' },
]
const replies = ['Is this property still available?', 'What is the final price?']
const facts = [
  { icon: 'bed', label: 'Bedrooms', value: baseline.facts.BHK?.split(' ')[0] },
  { icon: 'bath', label: 'Bathrooms', value: baseline.facts.Bathrooms },
  { icon: 'area', label: 'Area', value: baseline.facts.Area },
] as const
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'
const circle = `grid size-11 shrink-0 place-items-center rounded-full border transition-colors motion-reduce:transition-none ${focus}`
const localTime = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })

function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true"><path d={icons[name]} /></svg>
}

function Avatar({ small = false }: { small?: boolean }) {
  return <span aria-hidden="true" className={`relative shrink-0 overflow-hidden rounded-full bg-[#e6ede6] ${small ? 'size-8' : 'size-12'}`}>
    <Image src="/images/sunridge-owner.png" alt="" fill sizes={small ? '32px' : '48px'} className="object-cover" />
  </span>
}

function Attachment({ file }: { file: File }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return url ? <a href={url} download={file.name} className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm underline underline-offset-4 ${focus}`}><Icon name="clip" size={16} /><span className="min-w-0 [overflow-wrap:anywhere]">{file.name}</span></a> : <span>{file.name}</span>
}

export default function OwnerChat({ panel, name, phone }: { panel: RefObject<HTMLDialogElement | null>; name: string; phone: string }) {
  const [messages, setMessages] = useState(openingMessages)
  useEffect(() => {
    if (!getAuthToken()) return
    api.chat
      .getConversation(baseline.id)
      .then((res) => {
        const rows = Array.isArray(res?.messages) ? res.messages : Array.isArray(res) ? res : []
        if (rows.length > 0) {
          setMessages(
            rows.map((m: any, idx: number) => ({
              id: m.id || String(idx + 1),
              from: m.senderRole === 'OWNER' ? 'owner' : 'buyer',
              text: m.message || m.text || '',
              time: m.createdAt ? localTime.format(new Date(m.createdAt)) : 'Now',
            })),
          )
        }
      })
      .catch(() => {})
  }, [])
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState<File | undefined>()
  const [announcement, setAnnouncement] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const messageInput = useRef<HTMLInputElement>(null)
  const thread = useRef<HTMLDivElement>(null)
  const nextId = useRef(openingMessages.length + 1)

  useEffect(() => {
    if (messages.length > openingMessages.length && thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [messages])

  function send(text: string, file?: File) {
    const clean = text.trim()
    if (!clean && !file) return
    const id = String(nextId.current++)
    setMessages((current) => [...current, { id, from: 'buyer', text: clean, file, time: localTime.format(new Date()).toUpperCase() }])
    setAnnouncement(file ? 'Attachment added to this chat. Nothing was sent to the owner.' : 'Message added to this chat. Nothing was sent to the owner.')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send(draft, attachment)
    setDraft('')
    setAttachment(undefined)
    messageInput.current?.focus()
  }

  return (
    <dialog id="owner-chat" ref={panel} aria-labelledby="owner-chat-title" className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl overflow-hidden border-l border-seed-line bg-white p-0 text-[#1e2f26] shadow-2xl backdrop:bg-black/45">
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 items-center gap-3 border-b border-seed-line px-4 py-3 sm:px-6 sm:py-4">
          <form method="dialog">
            <button aria-label="Back to property" className={`${circle} border-seed-line bg-white hover:bg-seed-paper`}><Icon name="back" /></button>
          </form>
          <Avatar />
          <div className="min-w-0 flex-1">
            <h2 id="owner-chat-title" className="text-lg font-semibold tracking-tight">{name}</h2>
            <p className="flex items-center gap-1.5 text-sm font-medium text-[#285b42]"><span className="size-2 rounded-full bg-[#367455]" aria-hidden="true" />Online</p>
          </div>
          <a aria-label={`Call ${name}`} href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={`${circle} border-[#d7e5d7] bg-[#edf4ed] text-[#234638] hover:bg-[#e0ece2]`}><Icon name="phone" /></a>
        </header>

        <section aria-label="Property summary" className="shrink-0 border-b border-seed-line px-4 py-3 sm:px-6">
          <div className="flex gap-3 rounded-2xl border border-seed-line bg-white p-2.5 sm:items-center sm:gap-4">
            <div className="relative w-19 shrink-0 self-stretch overflow-hidden rounded-xl bg-stone-200 sm:w-25">
              <Image src={baseline.image} alt="Apartment exterior" fill sizes="100px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold">{baseline.title}</h3>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-seed-muted"><Icon name="pin" size={15} />{baseline.location}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <p className="text-base font-semibold text-[#234638]">{baseline.price}</p>
                <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-seed-muted">
                  {facts.map(({ icon, label, value }) => <li key={icon} className="flex items-center gap-1"><Icon name={icon} size={16} /><span className="sr-only">{label}: </span>{value}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <div ref={thread} tabIndex={0} role="region" aria-label="Chat conversation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#f6f7f3] px-4 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#234638] sm:px-6 sm:py-5">
          <p className="mx-auto mb-4 w-fit rounded-lg bg-white px-3 py-2 text-center text-sm text-seed-muted">Chat preview. New messages and files stay in this session.</p>
          <ol className="space-y-4">
            {messages.map((message) => {
              const sent = message.from === 'buyer'
              return <li key={message.id} className={`flex items-start gap-2 ${sent ? 'justify-end' : 'justify-start'}`}>
                {!sent && <Avatar small />}
                <div className={`min-w-0 max-w-[85%] ${sent ? 'text-right' : ''}`}>
                  <p className="sr-only">{sent ? 'You' : name}</p>
                  <div className={`inline-block max-w-full whitespace-pre-wrap px-3.5 py-2.5 text-left text-sm leading-6 [overflow-wrap:anywhere] ${sent ? 'rounded-2xl rounded-tr-sm bg-[#234638] text-white' : 'rounded-2xl rounded-tl-sm border border-[#e2e6de] bg-white'}`}>
                    {message.text && <p>{message.text}</p>}
                    {message.file && <Attachment file={message.file} />}
                  </div>
                  <p className="mt-1 text-sm text-seed-muted">{message.time}</p>
                </div>
              </li>
            })}
          </ol>
        </div>

        <footer className="shrink-0 border-t border-seed-line bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
          <p className="sr-only" role="status">{announcement}</p>
          <div className="flex flex-wrap gap-x-2 gap-y-1 py-1" aria-label="Suggested replies">
            {replies.map((reply) => <button type="button" key={reply} onClick={() => send(reply)} className={`min-h-11 rounded-full border border-[#d7e5d7] bg-[#f2f7f1] px-3 text-left text-sm font-medium text-[#234638] hover:bg-[#e4eee4] ${focus}`}>{reply}</button>)}
          </div>
          {attachment && <div className="mt-2 flex min-w-0 items-center justify-between gap-2 rounded-xl bg-seed-paper px-3">
            <p className="min-w-0 truncate text-sm">{attachment.name}</p>
            <button type="button" onClick={() => setAttachment(undefined)} className={`min-h-11 shrink-0 rounded-sm px-2 text-sm font-medium underline ${focus}`}>Remove</button>
          </div>}
          <form onSubmit={submit} className="mt-2 flex items-center gap-2">
            <input ref={fileInput} type="file" hidden onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) setAttachment(file)
              event.currentTarget.value = ''
            }} />
            <button type="button" aria-label="Attach a file" onClick={() => fileInput.current?.click()} className={`${circle} border-seed-line bg-white hover:bg-seed-paper`}><Icon name="clip" /></button>
            <input ref={messageInput} aria-label="Message" placeholder="Type a message..." maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} className={`h-11 min-w-0 flex-1 rounded-full border border-[#88968b] bg-white px-3 text-base placeholder:text-[#58645a] ${focus}`} />
            <button type="submit" aria-label="Send message" disabled={!draft.trim() && !attachment} className={`${circle} border-transparent bg-[#234638] text-white hover:bg-[#18352a] disabled:bg-[#586a60]`}><Icon name="send" /></button>
          </form>
        </footer>
      </div>
    </dialog>
  )
}
