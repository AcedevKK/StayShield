import type { CaseTerms, FlaggedClause, InspectionItem, MessageType } from '../types'
import { formatDate, formatINR } from './format'

export const MESSAGE_TYPE_LABELS: Record<MessageType, string> = {
  'move-in': 'Move-In Confirmation',
  clause: 'Clause Clarification',
  refund: 'Deposit Refund Request',
}

export interface MessageInput {
  type: MessageType
  terms: CaseTerms
  clauses: FlaggedClause[]
  resolvedClauseIds: string[]
  inspection: InspectionItem[]
}

function greeting(terms: CaseTerms): string {
  return terms.ownerName.trim() ? `Dear ${terms.ownerName.trim()},` : 'Dear Owner / PG Management,'
}

function signOff(terms: CaseTerms): string {
  return `Regards,\n${terms.tenantName.trim() || 'Tenant'}`
}

function propertyRef(terms: CaseTerms): string {
  return terms.propertyName.trim() || 'the rented room'
}

function damagedLines(inspection: InspectionItem[]): string[] {
  return inspection
    .filter((item) => item.status === 'damaged')
    .map((item) => `- ${item.area}: ${item.label}${item.note.trim() ? ` - ${item.note.trim()}` : ''}`)
}

export function buildMessage({ type, terms, clauses, resolvedClauseIds, inspection }: MessageInput): string {
  const resolved = new Set(resolvedClauseIds)

  if (type === 'move-in') {
    const damaged = damagedLines(inspection)
    const good = inspection.filter((item) => item.status === 'good').map((item) => item.area)
    const lines = [
      greeting(terms),
      '',
      `This is to confirm the condition of ${propertyRef(terms)} at move-in on ${formatDate(terms.moveInDate)}.`,
      '',
    ]
    if (damaged.length) {
      lines.push('The following pre-existing issues were found and photographed before I moved in:', ...damaged, '')
      lines.push('Please note these are not caused by me and should not be deducted from my security deposit.')
    } else {
      lines.push('No pre-existing damage was noted during the inspection.')
    }
    if (good.length) {
      lines.push('', `Checked and in good condition: ${good.join(', ')}.`)
    }
    lines.push('', 'Kindly reply to acknowledge this record.', '', signOff(terms))
    return lines.join('\n')
  }

  if (type === 'clause') {
    const open = clauses.filter((c) => !resolved.has(c.id))
    const lines = [greeting(terms), '', `Before I pay the deposit for ${propertyRef(terms)}, I would like to clarify a few terms in the agreement:`, '']
    if (open.length) {
      open.forEach((clause, index) => {
        lines.push(`${index + 1}. Regarding "${clause.excerpt}"`, `   ${clause.question}`)
      })
    } else {
      lines.push('All the terms I reviewed look clear. Please confirm the agreement copy is final.')
    }
    lines.push('', 'Please confirm the answers in writing so we can update the agreement.', '', signOff(terms))
    return lines.join('\n')
  }

  const damaged = damagedLines(inspection)
  const refundWindow = terms.refundDays > 0 ? `within ${terms.refundDays} days as per our agreement` : 'at the earliest'
  const lines = [
    greeting(terms),
    '',
    `I have vacated ${propertyRef(terms)} and handed over the keys. I request a refund of my security deposit of ${formatINR(terms.deposit)} ${refundWindow}.`,
    '',
  ]
  if (damaged.length) {
    lines.push('As recorded and shared at move-in, these issues were pre-existing and should not be deducted:', ...damaged, '')
  }
  lines.push(
    'If any deduction is made, please share an itemised breakup with bills or photos before transferring the balance.',
    '',
    signOff(terms),
  )
  return lines.join('\n')
}
