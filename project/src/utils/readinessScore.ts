import type { ChecklistItem, FlaggedClause, InspectionItem } from '../types'

export interface ReadinessBreakdown {
  score: number
  inspectionDone: number
  inspectionTotal: number
  checklistDone: number
  checklistTotal: number
  unresolvedHigh: number
  unresolvedModerate: number
  agreementReviewed: boolean
  label: 'At Risk' | 'Needs Work' | 'Ready'
}

export function isInspectionDocumented(item: InspectionItem): boolean {
  if (item.status === 'good' || item.status === 'na') return true
  if (item.status === 'damaged') return item.note.trim().length > 0
  return false
}

export function scoreLabel(score: number): ReadinessBreakdown['label'] {
  if (score >= 75) return 'Ready'
  if (score >= 40) return 'Needs Work'
  return 'At Risk'
}

export function computeReadiness(input: {
  inspection: InspectionItem[]
  checklist: ChecklistItem[]
  clauses: FlaggedClause[]
  resolvedClauseIds: string[]
  agreementText: string
}): ReadinessBreakdown {
  const { inspection, checklist, clauses, resolvedClauseIds, agreementText } = input
  const resolved = new Set(resolvedClauseIds)

  const inspectionDone = inspection.filter(isInspectionDocumented).length
  const checklistDone = checklist.filter((item) => item.done).length
  const unresolved = clauses.filter((c) => !resolved.has(c.id))
  const unresolvedHigh = unresolved.filter((c) => c.level === 'high').length
  const unresolvedModerate = unresolved.filter((c) => c.level === 'moderate').length
  const agreementReviewed = agreementText.trim().length > 0

  const inspectionRatio = inspection.length ? inspectionDone / inspection.length : 0
  const checklistRatio = checklist.length ? checklistDone / checklist.length : 0
  const clauseRatio = agreementReviewed
    ? Math.max(0, 1 - unresolvedHigh * 0.25 - unresolvedModerate * 0.1)
    : 0

  const score = Math.round(inspectionRatio * 40 + checklistRatio * 30 + clauseRatio * 30)
  const clamped = Math.min(100, Math.max(0, score))

  return {
    score: clamped,
    inspectionDone,
    inspectionTotal: inspection.length,
    checklistDone,
    checklistTotal: checklist.length,
    unresolvedHigh,
    unresolvedModerate,
    agreementReviewed,
    label: scoreLabel(clamped),
  }
}
