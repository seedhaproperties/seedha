'use client'

import { useSyncExternalStore } from 'react'

export type Verification = {
  id: string
  title: string
  location: string
  requested: number
  started?: number
  declared?: readonly (readonly [string, string])[]
}

export type ManagementApplication = {
  id: string
  title: string
  location: string
  address: string
  applied: string
  kind: 'Full Support' | 'Tenant Guide'
  service: string
}

const reportRows = [
  ['996647', '2 BHK Independent House', 'Gajuwaka, Vizag'],
  ['888614', '2 BHK Apartment', 'MVP Colony, Vizag'],
  ['220504', '3 BHK Flat', 'Kondapur, Hyderabad'],
  ['278099', '2 BHK Independent House', 'Madhurawada, Vizag'],
  ['258267', '2 BHK Independent House', 'Gajuwaka, Vizag'],
  ['394844', '2 BHK Independent House', 'Gajuwaka, Vizag'],
  ['443862', '3 BHK Apartment', 'Gachibowli, Hyderabad'],
  ['510762', '2 BHK Flat', 'Seethammadhara, Vizag'],
  ['613492', '3 BHK Villa', 'Kompally, Hyderabad'],
  ['684259', '2 BHK Apartment', 'Miyapur, Hyderabad'],
  ['731098', '1 BHK Flat', 'Begumpet, Hyderabad'],
  ['817208', '2 BHK Villa', 'Rushikonda, Vizag'],
  ['927402', '3 BHK Apartment', 'Hitech City, Hyderabad'],
  ['164790', '2 BHK Flat', 'Dwaraka Nagar, Vizag'],
]
const initialReports: Verification[] = reportRows.map(([id, title, location], index) => ({
  id: `VR-${id}`, title, location, requested: Date.UTC(2026, 10, 14 - Math.ceil(index / 3), 4, 49),
}))
const initialManagement: ManagementApplication[] = [{
  id: 'TVG-pm-179794101', title: 'Apartment in Bangalore', location: 'Indiranagar, Bangalore',
  address: 'Indiranagar, Bangalore', applied: '2026-12-22', kind: 'Full Support', service: 'Full Property Care (Apartment)',
}]

const initial = { reports: initialReports, applications: initialManagement }
let snapshot = initial
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useServicePreviews() {
  return useSyncExternalStore(subscribe, () => snapshot, () => initial)
}

export function startVerification(fields: Omit<Verification, 'id' | 'requested' | 'started'>) {
  const started = Date.now()
  let number = started % 900000 + 100000
  while (snapshot.reports.some(({ id }) => id === `VR-${number}`)) number = number === 999999 ? 100000 : number + 1
  const report: Verification = { ...fields, id: `VR-${number}`, requested: started, started }
  snapshot = { ...snapshot, reports: [report, ...snapshot.reports] }
  listeners.forEach((listener) => listener())
  return report
}

export function saveManagementApplication(fields: Omit<ManagementApplication, 'id' | 'applied'>) {
  const application = { ...fields, id: `TVG-pm-${Date.now()}`, applied: new Date().toISOString() }
  snapshot = { ...snapshot, applications: [application, ...snapshot.applications] }
  listeners.forEach((listener) => listener())
}

export const verificationDuration = 60_000
export function verificationProgress(report: Verification, now: number) {
  if (report.started === undefined) return 5
  const elapsed = Math.max(0, now - report.started)
  return elapsed >= verificationDuration ? 5 : elapsed >= 40_000 ? 4 : elapsed >= 30_000 ? 3 : elapsed >= 12_000 ? 2 : elapsed >= 4_000 ? 1 : 0
}
