'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { api, getAuthToken } from '@/lib/api'

export type PropertyBookmark = {
  id: string
  title: string
  location: string
  price: string
  image: string
  href: string
}

type History = { saved: PropertyBookmark[]; recent: PropertyBookmark[] }
const key = 'seedha:property-session'
const empty = '{"saved":[],"recent":[]}'
let fallback = empty
const listeners = new Set<() => void>()
const subscribe = (callback: () => void) => {
  listeners.add(callback)
  return () => { listeners.delete(callback) }
}
function read() {
  try { return sessionStorage.getItem(key) ?? fallback } catch { return fallback }
}

function update(change: (previous: History) => History) {
  fallback = JSON.stringify(change(JSON.parse(read()) as History))
  try { sessionStorage.setItem(key, fallback) } catch { /* Keep working in memory if storage is unavailable. */ }
  listeners.forEach((callback) => callback())
}

export function toggleBookmark(property: PropertyBookmark) {
  update((state) => ({
    ...state, saved: state.saved.some(({ id }) => id === property.id)
      ? state.saved.filter(({ id }) => id !== property.id)
      : [property, ...state.saved],
  }))
  if (getAuthToken()) {
    api.properties.toggleSave(property.id).catch(() => {})
  }
}

export function recordPropertyView(property: PropertyBookmark) {
  update((state) => ({ ...state, recent: [property, ...state.recent.filter(({ id }) => id !== property.id)].slice(0, 20) }))
}

export function clearPropertyViews() {
  update((state) => ({ ...state, recent: [] }))
}

export function usePropertySession() {
  const snapshot = useSyncExternalStore(subscribe, read, () => empty)
  return useMemo(() => JSON.parse(snapshot) as History, [snapshot])
}
