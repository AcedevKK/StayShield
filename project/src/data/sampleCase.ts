import type { AppState } from '../types'
import { createDefaultChecklist, createDefaultInspection } from './defaults'

export const SAMPLE_AGREEMENT = `1. The tenant shall pay a monthly rent of Rs. 14,000 on or before the 5th of every month.
2. The security deposit of Rs. 42,000 is refundable at the time of vacating, subject to deductions.
3. There is a lock-in period of 6 months. If the tenant vacates before the lock-in period, 2 months rent will be charged as penalty.
4. A one-time maintenance and admission fee of Rs. 5,000 is non-refundable.
5. Painting and cleaning charges will be deducted from the deposit as applicable at the time of vacating.
6. The tenant must give 60 days notice before vacating, failing which the deposit shall be forfeited.
7. The deposit will be refunded within 90 days of the tenant vacating the premises.
8. Electricity charges are extra as per sub-meter reading.
9. Guests are allowed in the common area until 9 PM.`

export function createSampleState(): AppState {
  const inspection = createDefaultInspection().map((item) => {
    if (item.id === 'walls-paint') {
      return { ...item, status: 'damaged' as const, note: 'Damp patch and peeling paint near window, approx 1 sq ft.' }
    }
    if (item.id === 'electrical') {
      return { ...item, status: 'good' as const, note: '' }
    }
    return item
  })

  const checklist = createDefaultChecklist().map((item) =>
    item.id === 'owner-id' || item.id === 'written-agreement' ? { ...item, done: true } : item,
  )

  return {
    version: 1,
    terms: {
      tenantName: 'Priya Sharma',
      ownerName: 'Mr. Rakesh Gupta',
      propertyName: 'Sunrise PG, Room 204, Koramangala, Bengaluru',
      monthlyRent: 14000,
      deposit: 42000,
      lockInMonths: 6,
      noticeDays: 60,
      refundDays: 90,
      moveInDate: '2026-05-01',
    },
    agreementText: SAMPLE_AGREEMENT,
    inspection,
    checklist,
    resolvedClauseIds: [],
  }
}
