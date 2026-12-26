'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { setWorkspaceOpen } from '@/lib/workspace-preview'
import { useAuth } from '@/context/AuthContext'
import { DirectionArrow, PageShell } from '@/components/layout/SiteShell'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]'
const input = `min-h-12 w-full rounded-xl border border-[#8c9b90] bg-white px-4 text-base ${focus}`

export function SignOutButton() {
  const router = useRouter()
  const { logout } = useAuth()
  async function signOut() {
    await logout()
    setWorkspaceOpen(false)
    router.replace('/login')
  }
  return (
    <button type="button" onClick={signOut} className={`flex min-h-11 w-full items-center gap-2 rounded-xl border border-[#c6cbbf] px-3 text-left text-sm font-semibold text-[#234638] hover:bg-[#edf2e8] ${focus}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h12" /></svg>
      Sign out
    </button>
  )
}

export function AccountAccess({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup'
  const router = useRouter()
  const { login, register, sendOtp, verifyOtp } = useAuth()
  const [authTab, setAuthTab] = useState<'password' | 'otp'>('password')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || 'getModifierState' in Event.prototype) return
    // Make's keyboard bridge can dispatch a plain Event. Its window capture
    // listener runs before the form; native KeyboardEvents keep their own method.
    function previewModifierState(this: Event & Partial<KeyboardEvent>, key: string) {
      switch (key) {
        case 'Alt': return this.altKey === true
        case 'Control': return this.ctrlKey === true
        case 'Meta': return this.metaKey === true
        case 'Shift': return this.shiftKey === true
        default: return false
      }
    }
    Object.defineProperty(Event.prototype, 'getModifierState', {
      value: previewModifierState, configurable: true, writable: true,
    })
    return () => {
      if (Object.getOwnPropertyDescriptor(Event.prototype, 'getModifierState')?.value === previewModifierState) {
        Reflect.deleteProperty(Event.prototype, 'getModifierState')
      }
    }
  }, [])

  async function handleSendOtp() {
    setError(null)
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    setSubmitting(true)
    try {
      await sendOtp({ phone: digits })
      setOtpSent(true)
      setCooldown(30)
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP.')
    } finally {
      setSubmitting(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (authTab === 'otp') {
      const digits = phone.replace(/\D/g, '')
      if (digits.length < 10) {
        setError('Please enter a valid 10-digit mobile number.')
        return
      }
      if (!otpSent) {
        await handleSendOtp()
        return
      }
      if (!otp.trim()) {
        setError('Please enter the OTP sent to your phone.')
        return
      }
      setSubmitting(true)
      try {
        await verifyOtp({ phone: digits, otp: otp.trim(), name: name.trim() || undefined })
        setWorkspaceOpen(true)
        router.push('/profile')
      } catch (err: any) {
        setError(err?.message || 'Invalid OTP. Please try again.')
      } finally {
        setSubmitting(false)
      }
      return
    }
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.')
      return
    }
    setSubmitting(true)
    try {
      if (signup) {
        await register({
          name: name.trim() || email.trim().split('@')[0],
          email: email.trim(),
          password,
        })
      } else {
        await login({ email: email.trim(), password })
      }
      setWorkspaceOpen(true)
      router.push('/profile')
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }
  return <PageShell>
    <main className="bg-[#f6f5ef] px-5 py-10 text-[#1e2f26] sm:px-8 sm:py-16">
      <div className="mx-auto grid max-w-[1000px] overflow-hidden rounded-[28px] border border-[#dedfd4] bg-white shadow-seed-card md:grid-cols-[.9fr_1.1fr]">
        <div className="relative isolate flex flex-col justify-between overflow-hidden bg-[#234638] p-6 text-white sm:p-10">
          <svg aria-hidden="true" viewBox="0 0 400 310" fill="none" className="pointer-events-none absolute -bottom-20 -right-16 -z-10 w-[320px] text-[#70967c] md:-bottom-4 md:w-[400px]">
            <path d="M0 309h400M52 309V135l130-96 130 96v174M73 309V148l109-81 109 81v161m-178 0V167l69-51 69 51v142m-90 0v-74h42v74M312 161l39-30 49 36m-67-8v150" stroke="currentColor" strokeWidth="1.25" />
          </svg>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[.18em] text-[#dce8cd]">Seedha</p>
            <p className="mt-5 max-w-[270px] text-3xl font-medium leading-tight tracking-[-.045em] sm:text-4xl">Your property search starts here.</p>
            <p className="mt-4 max-w-[260px] text-sm leading-6 text-[#edf3e9]">Find a place, keep a shortlist, and explore services from one dashboard.</p>
          </div>
        </div>
        <section aria-labelledby="account-title" className="p-6 sm:p-10">
          <p className="text-sm font-semibold text-[#355d49]">Your Seedha workspace</p>
          <h1 id="account-title" className="mt-2 text-3xl font-medium tracking-[-.045em] sm:text-4xl">{signup ? 'Sign up' : 'Welcome back'}</h1>
          <p className="mt-2 text-sm leading-6 text-[#505b53]">These fields are optional. Don’t use a real password. Seedha won’t check or save what you enter.</p>
          <div className="mt-5 flex gap-2 rounded-xl bg-seed-paper p-1">
            <button
              type="button"
              onClick={() => { setAuthTab('password'); setError(null) }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${authTab === 'password' ? 'bg-[#234638] text-white' : 'text-[#505b53]'}`}
            >
              Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab('otp'); setError(null) }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${authTab === 'otp' ? 'bg-[#234638] text-white' : 'text-[#505b53]'}`}
            >
              Mobile OTP
            </button>
          </div>
          <form action="/profile" noValidate autoComplete="off" onSubmit={submit} className="mt-5 grid gap-4">
            {signup && (
              <label className="grid gap-1.5 text-sm font-semibold">Full name<input type="text" value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
            )}
            {authTab === 'password' ? (
              <>
                <label className="grid gap-1.5 text-sm font-semibold">Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
                <label className="grid gap-1.5 text-sm font-semibold">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={input} /></label>
              </>
            ) : (
              <>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Mobile number
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile number" className={input} />
                </label>
                {otpSent && (
                  <label className="grid gap-1.5 text-sm font-semibold">
                    Enter OTP
                    <input type="text" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit OTP" className={input} />
                  </label>
                )}
                {otpSent && (
                  <button
                    type="button"
                    disabled={cooldown > 0 || submitting}
                    onClick={handleSendOtp}
                    className="justify-self-start text-xs font-semibold text-[#234638] underline disabled:opacity-50"
                  >
                    {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                  </button>
                )}
              </>
            )}
            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={submitting} className={`flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#234638] px-4 text-sm font-semibold text-white hover:bg-[#16382a] disabled:opacity-60 ${focus}`}>
              {submitting ? 'Please wait...' : authTab === 'otp' ? (otpSent ? 'Verify & Sign in' : 'Send OTP') : signup ? 'Sign up' : 'Sign in'}<DirectionArrow />
            </button>
          </form>
          <Link href="/buy" className={`mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-seed-line px-4 text-sm font-medium text-black hover:bg-seed-paper ${focus}`}>Continue as guest</Link>
          <p className="mt-2 text-center text-sm text-neutral-700">Browse listings without an account.</p>
          <p className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-[#505b53]">
            {signup ? 'Prefer to sign in?' : 'New to Seedha?'}
            <Link href={signup ? '/login' : '/signup'} className={`inline-flex min-h-11 items-center rounded-sm font-semibold text-[#234638] underline underline-offset-4 ${focus}`}>{signup ? 'Sign in' : 'Sign up'}</Link>
          </p>
        </section>
      </div>
    </main>
  </PageShell>
}
