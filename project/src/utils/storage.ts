import type { AppState, ChecklistItem, InspectionItem, InspectionStatus } from '../types'

export const STORAGE_KEY = 'stayshield:v1'

const STATUSES: InspectionStatus[] = ['pending', 'good', 'damaged', 'na']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isInspectionItem(value: unknown): value is InspectionItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.area === 'string' &&
    typeof value.label === 'string' &&
    typeof value.note === 'string' &&
    STATUSES.includes(value.status as InspectionStatus)
  )
}

function isChecklistItem(value: unknown): value is ChecklistItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.description === 'string' &&
    typeof value.done === 'boolean'
  )
}

export function isAppState(value: unknown): value is AppState {
  if (!isRecord(value) || value.version !== 1) return false
  const terms = value.terms
  if (!isRecord(terms)) return false
  const stringFields = ['tenantName', 'ownerName', 'propertyName', 'moveInDate'] as const
  const numberFields = ['monthlyRent', 'deposit', 'lockInMonths', 'noticeDays', 'refundDays'] as const
  if (!stringFields.every((key) => typeof terms[key] === 'string')) return false
  if (!numberFields.every((key) => isNonNegativeNumber(terms[key]))) return false
  return (
    typeof value.agreementText === 'string' &&
    Array.isArray(value.inspection) &&
    value.inspection.every(isInspectionItem) &&
    Array.isArray(value.checklist) &&
    value.checklist.every(isChecklistItem) &&
    Array.isArray(value.resolvedClauseIds) &&
    value.resolvedClauseIds.every((id) => typeof id === 'string')
  )
}

export type LoadResult = { status: 'empty' } | { status: 'ok'; state: AppState } | { status: 'invalid' }

export function loadState(storage: Storage | undefined): LoadResult {
  if (!storage) return { status: 'empty' }
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (raw === null) return { status: 'empty' }
    const parsed: unknown = JSON.parse(raw)
    return isAppState(parsed) ? { status: 'ok', state: parsed } : { status: 'invalid' }
  } catch {
    return { status: 'invalid' }
  }
}

export function saveState(storage: Storage | undefined, state: AppState): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearState(storage: Storage | undefined): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable in private browsing; nothing to clear.
  }
}

export function getStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}
