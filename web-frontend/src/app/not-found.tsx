import Link from 'next/link'

/**
 * Custom not-found page for the frontend.
 * This renders when `notFound()` is called from any page in the (frontend) route group.
 *
 * Customize this component to match your app's design and provide helpful navigation.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-8 py-section text-center lg:py-section-desktop">
      <h1 className="text-page-title font-medium tracking-tight lg:text-page-title-desktop">Page Not Found</h1>
      <p className="mt-intro text-intro text-seed-muted lg:mt-intro-desktop lg:text-intro-desktop">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link className="mt-cta inline-flex min-h-11 items-center rounded-full bg-black px-5 text-sm font-medium text-white hover:bg-neutral-800 lg:mt-cta-desktop" href="/">
        &larr; Back to Home
      </Link>
    </main>
  )
}
