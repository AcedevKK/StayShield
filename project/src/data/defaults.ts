import type { AppState, CaseTerms, ChecklistItem, InspectionItem } from '../types'

export const INSPECTION_AREAS = [
  'Walls & Paint',
  'Plumbing',
  'Electrical',
  'Furniture & Locks',
  'Appliances/AC',
] as const

export const EMPTY_TERMS: CaseTerms = {
  tenantName: '',
  ownerName: '',
  propertyName: '',
  monthlyRent: 0,
  deposit: 0,
  lockInMonths: 0,
  noticeDays: 0,
  refundDays: 0,
  moveInDate: '',
}

export function createDefaultInspection(): InspectionItem[] {
  return [
    { id: 'walls-paint', area: 'Walls & Paint', label: 'Walls, ceiling & paint finish', status: 'pending', note: '' },
    { id: 'plumbing', area: 'Plumbing', label: 'Taps, flush, geyser & drainage', status: 'pending', note: '' },
    { id: 'electrical', area: 'Electrical', label: 'Switches, sockets, fans & lights', status: 'pending', note: '' },
    { id: 'furniture-locks', area: 'Furniture & Locks', label: 'Bed, wardrobe, door & cupboard locks', status: 'pending', note: '' },
    { id: 'appliances-ac', area: 'Appliances/AC', label: 'AC, fridge, washing machine & remotes', status: 'pending', note: '' },
  ]
}

export function createDefaultChecklist(): ChecklistItem[] {
  return [
    { id: 'owner-id', label: 'Verified owner / PG manager identity', description: 'Saw an ID and proof the person can legally rent out this property.', done: false },
    { id: 'written-agreement', label: 'Received the full written agreement', description: 'Not just a WhatsApp summary. Every page, before any payment.', done: false },
    { id: 'refund-terms', label: 'Refund timeline is written down', description: 'The number of days to return the deposit is in the agreement.', done: false },
    { id: 'deduction-list', label: 'Deductions are itemised', description: 'Painting, cleaning and repair charges have fixed amounts, not "as applicable".', done: false },
    { id: 'payment-receipt', label: 'Will pay by traceable method', description: 'Bank transfer or UPI with a written receipt. Avoid cash.', done: false },
    { id: 'meter-reading', label: 'Recorded electricity meter reading', description: 'Photo of the meter with date, shared with the owner.', done: false },
  ]
}

export function createDefaultState(): AppState {
  return {
    version: 1,
    terms: { ...EMPTY_TERMS },
    agreementText: '',
    inspection: createDefaultInspection(),
    checklist: createDefaultChecklist(),
    resolvedClauseIds: [],
  }
}
