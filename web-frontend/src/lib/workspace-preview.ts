'use client'

import { useSyncExternalStore } from 'react'

const key = 'seedha.workspace-open'
const changed = 'seedha:workspace-changed'
let inMemory = false

// This flag only changes the header shortcut. It does not grant access to anything.
export function setWorkspaceOpen(open: boolean) {
  inMemory = open
  try {
    if (open) window.sessionStorage.setItem(key, '1')
    else window.sessionStorage.removeItem(key)
  } catch {
    // The preview still works in this document when storage is blocked.
  }
  window.dispatchEvent(new Event(changed))
}

function getSnapshot() {
  try {
    return window.sessionStorage.getItem(key) === '1'
  } catch {
    return inMemory
  }
}

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify)
  window.addEventListener('pageshow', notify)
  return () => {
    window.removeEventListener(changed, notify)
    window.removeEventListener('pageshow', notify)
  }
}

export function useWorkspaceOpen() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
