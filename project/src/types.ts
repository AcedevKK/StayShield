export type RiskLevel = 'high' | 'moderate' | 'low'

export type ClauseCategory =
  | 'Lock-in Penalty'
  | 'Non-refundable Charge'
  | 'Vague Deduction'
  | 'Notice Period'
  | 'Refund Timeline'
  | 'Utilities & Extras'

export interface CaseTerms {
  tenantName: string
  ownerName: string
  propertyName: string
  monthlyRent: number
  deposit: number
  lockInMonths: number
  noticeDays: number
  refundDays: number
  moveInDate: string
}

export interface FlaggedClause {
  id: string
  ruleId: string
  title: string
  category: ClauseCategory
  level: RiskLevel
  excerpt: string
  explanation: string
  question: string
  estimatedRisk: number
}

export type InspectionStatus = 'pending' | 'good' | 'damaged' | 'na'

export interface InspectionItem {
  id: string
  area: string
  label: string
  status: InspectionStatus
  note: string
}

export interface ChecklistItem {
  id: string
  label: string
  description: string
  done: boolean
}

export type MessageType = 'move-in' | 'clause' | 'refund'

export interface AppState {
  version: 1
  terms: CaseTerms
  agreementText: string
  inspection: InspectionItem[]
  checklist: ChecklistItem[]
  resolvedClauseIds: string[]
}

export interface PhotoAttachment {
  id: string
  name: string
  size: number
  url: string
}

export type SectionId = 'overview' | 'auditor' | 'inspection' | 'checklist' | 'messages'
