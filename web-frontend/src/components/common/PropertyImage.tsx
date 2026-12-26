'use client'

import Image, { type ImageProps } from 'next/image'
import { useState } from 'react'

export default function PropertyImage(props: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps['src']>()

  if (failedSource !== props.src) {
    return <Image {...props} onError={(event) => {
      setFailedSource(props.src)
      props.onError?.(event)
    }} />
  }

  return (
    <span className="absolute inset-0 grid place-items-center bg-stone-200 text-stone-700" role={props.alt ? 'img' : undefined} aria-label={props.alt ? `${props.alt} (photo unavailable)` : undefined} aria-hidden={props.alt ? undefined : true}>
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 11 9-7 9 7M5 10v10h14V10M10 20v-6h4v6" />
      </svg>
    </span>
  )
}
