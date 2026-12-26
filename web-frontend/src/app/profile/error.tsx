'use client'

import { SignOutButton } from '@/components/forms/AccountAccess'

export default function ProfileError({ reset }: { reset: () => void }) {
  return <main className="mx-auto max-w-xl space-y-4 px-5 py-16">
    <h1 className="text-3xl font-semibold">Your profile couldn’t load</h1>
    <p className="text-base">Try opening your profile again, or sign out to return to the sign-in page.</p>
    <button type="button" onClick={reset} className="min-h-11 rounded-full bg-[#234638] px-4 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234638]">Try again</button>
    <SignOutButton />
  </main>
}
