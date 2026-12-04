import type { AppState, FlaggedClause } from '../types'
import { RISK_LABELS, totalEstimatedRisk } from './clauseAuditor'
import { formatDate, formatINR } from './format'
import type { ReadinessBreakdown } from './readinessScore'

const STATUS_LABELS = { pending: 'Not checked', good: 'Good', damaged: 'Pre-existing damage', na: 'Not applicable' } as const

export function buildTextSummary(state: AppState, clauses: FlaggedClause[], readiness: ReadinessBreakdown): string {
  const { terms } = state
  const resolved = new Set(state.resolvedClauseIds)
  const lines = [
    'STAYSHIELD DEPOSIT PROTECTION SUMMARY',
    '',
    `Tenant: ${terms.tenantName || '-'}`,
    `Owner: ${terms.ownerName || '-'}`,
    `Property: ${terms.propertyName || '-'}`,
    `Move-in: ${formatDate(terms.moveInDate)}`,
    `Rent: ${formatINR(terms.monthlyRent)} | Deposit: ${formatINR(terms.deposit)}`,
    `Lock-in: ${terms.lockInMonths} months | Notice: ${terms.noticeDays} days | Refund window: ${terms.refundDays} days`,
    '',
    `Deposit Readiness Score: ${readiness.score}/100 (${readiness.label})`,
    `Unresolved estimated risk: ${formatINR(totalEstimatedRisk(clauses, state.resolvedClauseIds))}`,
    '',
    'FLAGGED CLAUSES',
    ...(clauses.length
      ? clauses.map(
          (c) =>
            `- [${RISK_LABELS[c.level]}]${resolved.has(c.id) ? ' [Clarified]' : ''} ${c.title}: "${c.excerpt}" (est. ${formatINR(c.estimatedRisk)})`,
        )
      : ['- None flagged']),
    '',
    'ROOM CONDITION',
    ...state.inspection.map(
      (item) => `- ${item.area} / ${item.label}: ${STATUS_LABELS[item.status]}${item.note ? ` - ${item.note}` : ''}`,
    ),
    '',
    'BEFORE-YOU-PAY CHECKLIST',
    ...state.checklist.map((item) => `- [${item.done ? 'x' : ' '}] ${item.label}`),
  ]
  return lines.join('\n')
}

export function buildJsonSummary(state: AppState, clauses: FlaggedClause[], readiness: ReadinessBreakdown): string {
  return JSON.stringify(
    {
      terms: state.terms,
      readiness,
      clauses: clauses.map((c) => ({ ...c, clarified: state.resolvedClauseIds.includes(c.id) })),
      inspection: state.inspection,
      checklist: state.checklist,
    },
    null,
    2,
  )
}
