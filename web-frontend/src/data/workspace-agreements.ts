export type WorkspaceAgreement = {
  id: string
  title: string
  tenants: readonly [string, string]
  status: 'Active' | 'Pending' | 'Expired'
  rent: number
  start?: string
  end?: string
  preparation?: {
    mode: 'continue' | 'renew'
    property: { type: string; city: string; building?: string; unit: string; locality?: string }
  }
}

export const workspaceAgreements: WorkspaceAgreement[] = [
  { id: 'lakeview-b1204', title: 'Lakeview Residency, B-1204', tenants: ['Ravi Kumar', 'Ananya Sharma'], status: 'Active', rent: 25000, start: '2026-04-01', end: '2027-02-28' },
  { id: 'skyline-7c', title: 'Skyline Heights, 7C', tenants: ['Aarav Varma', 'Meera Joshi'], status: 'Active', rent: 18500, start: '2026-06-15', end: '2027-05-14' },
  { id: 'plot-18', title: 'Plot 18, Jubilee Hills', tenants: ['Aarav Varma', 'Rohan Mehta'], status: 'Pending', rent: 32000, preparation: { mode: 'continue', property: { type: 'Land + building / shed', unit: '18', locality: 'Jubilee Hills', city: 'Hyderabad' } } },
  { id: 'green-meadows-a302', title: 'Green Meadows, A-302', tenants: ['Aarav Varma', 'Kiran Patel'], status: 'Expired', rent: 21000, start: '2025-01-01', end: '2025-11-30', preparation: { mode: 'renew', property: { type: 'Apartment / Flat', building: 'Green Meadows', unit: 'A-302', city: '' } } },
]
