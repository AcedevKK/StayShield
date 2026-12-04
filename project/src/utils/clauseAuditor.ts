import type { CaseTerms, ClauseCategory, FlaggedClause, RiskLevel } from '../types'

interface ClauseRule {
  id: string
  title: string
  category: ClauseCategory
  matches: (segment: string, terms: CaseTerms) => boolean
  level: (segment: string, terms: CaseTerms) => RiskLevel
  explanation: string
  question: string
  estimate: (segment: string, terms: CaseTerms) => number
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
}

export function extractAmount(segment: string): number | null {
  const match = segment.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d+)?)/i)
  if (!match) return null
  const value = Number(match[1].replace(/,/g, ''))
  return Number.isFinite(value) && value > 0 ? value : null
}

function parseCount(token: string): number | null {
  const lower = token.toLowerCase()
  if (lower in WORD_NUMBERS) return WORD_NUMBERS[lower]
  const value = Number(lower)
  return Number.isFinite(value) && value > 0 ? value : null
}

export function extractDays(segment: string): number | null {
  const match = segment.match(/(\d+|[a-z]+)\s*days?\b/i)
  return match ? parseCount(match[1]) : null
}

function extractPenaltyMonths(segment: string): number | null {
  const match = segment.match(/(\d+|[a-z]+)\s*months?'?s?\s*(?:of\s*)?rent/i)
  return match ? parseCount(match[1]) : null
}

const VAGUE_TERMS = /(as applicable|as per actuals?|at (?:the )?(?:sole )?discretion|as decided|as required|whatever|deducted)/i
const UPKEEP_TERMS = /(paint|cleaning|repair|damage|wear and tear|renovation)/i

const RULES: ClauseRule[] = [
  {
    id: 'lock-in-penalty',
    title: 'Lock-in penalty',
    category: 'Lock-in Penalty',
    matches: (s) => /lock[\s-]?in/i.test(s) && /(penalt|charged|forfeit|liable|pay)/i.test(s),
    level: () => 'high',
    explanation:
      'Leaving before the lock-in ends triggers a fixed penalty, usually taken straight from your deposit, even if you find a replacement tenant.',
    question:
      'Can the lock-in penalty be waived if I give proper notice or arrange a replacement tenant, and can it be capped at one month?',
    estimate: (s, t) => {
      const months = extractPenaltyMonths(s)
      if (months) return months * t.monthlyRent
      return extractAmount(s) ?? t.monthlyRent
    },
  },
  {
    id: 'notice-forfeit',
    title: 'Notice-period trap',
    category: 'Notice Period',
    matches: (s) =>
      /notice/i.test(s) && /(forfeit|not be refunded|no refund|will not be returned|deducted in full)/i.test(s),
    level: () => 'high',
    explanation:
      'Missing the notice deadline by even a day lets the owner keep your entire deposit. This is far more than the actual loss to the owner.',
    question:
      'If notice is short, can the deduction be limited to rent for the shortfall days instead of forfeiting the full deposit?',
    estimate: (_s, t) => t.deposit,
  },
  {
    id: 'non-refundable',
    title: 'Non-refundable charge',
    category: 'Non-refundable Charge',
    matches: (s) => /(non[\s-]?refundable|not refundable)/i.test(s),
    level: () => 'high',
    explanation:
      'This money never comes back, regardless of how you leave the room. It is often labelled as an admission, maintenance or brokerage fee.',
    question: 'What exactly does this non-refundable fee cover, and can it be adjusted against rent or reduced?',
    estimate: (s, t) => extractAmount(s) ?? Math.round(t.monthlyRent * 0.5),
  },
  {
    id: 'vague-upkeep-deduction',
    title: 'Vague painting / cleaning deduction',
    category: 'Vague Deduction',
    matches: (s) => UPKEEP_TERMS.test(s) && VAGUE_TERMS.test(s),
    level: (s) => (extractAmount(s) ? 'low' : 'moderate'),
    explanation:
      'No fixed amount is written, so the owner can decide the charge at move-out. Painting and deep cleaning are the most common surprise deductions.',
    question:
      'Can we fix a maximum amount for painting and cleaning in writing, and agree that normal wear and tear will not be charged?',
    estimate: (s, t) => extractAmount(s) ?? Math.round(t.monthlyRent * 0.5),
  },
  {
    id: 'open-deductions',
    title: 'Open-ended deductions',
    category: 'Vague Deduction',
    matches: (s) => /subject to (?:any |all )?(?:applicable )?deductions?/i.test(s),
    level: () => 'moderate',
    explanation: 'The deposit is refundable only "subject to deductions" without listing what those deductions can be.',
    question: 'Can you list every possible deduction in the agreement so nothing else can be charged at move-out?',
    estimate: (_s, t) => Math.round(t.deposit * 0.15),
  },
  {
    id: 'refund-delay',
    title: 'Delayed refund timeline',
    category: 'Refund Timeline',
    matches: (s) => /(refund|return)/i.test(s) && /deposit/i.test(s) && (extractDays(s) ?? 0) > 30,
    level: (s) => ((extractDays(s) ?? 0) > 60 ? 'high' : 'moderate'),
    explanation:
      'A long refund window keeps your money locked up after you leave and makes it harder to follow up once you have moved out.',
    question: 'Can the deposit be refunded within 7 to 15 days of handover, by bank transfer, with a written breakup of any deductions?',
    estimate: (s, t) => {
      const days = extractDays(s) ?? 0
      return Math.round(t.deposit * 0.12 * (days / 365))
    },
  },
  {
    id: 'long-notice',
    title: 'Long notice period',
    category: 'Notice Period',
    matches: (s) => /notice/i.test(s) && (extractDays(s) ?? 0) > 30,
    level: () => 'moderate',
    explanation: 'A notice period longer than 30 days means paying extra rent if your plans change suddenly.',
    question: 'Can the notice period be reduced to 30 days, matching the standard for PG and rental stays?',
    estimate: (s, t) => {
      const days = extractDays(s) ?? 0
      return Math.round((t.monthlyRent * Math.max(0, days - 30)) / 30)
    },
  },
  {
    id: 'lock-in-commitment',
    title: 'Lock-in commitment',
    category: 'Lock-in Penalty',
    matches: (s) => /lock[\s-]?in/i.test(s),
    level: () => 'moderate',
    explanation: 'You are committing to stay a minimum period. Check what happens if you need to leave early.',
    question: 'What is the exact charge if I need to leave before the lock-in period ends?',
    estimate: (_s, t) => t.monthlyRent,
  },
  {
    id: 'utilities-extra',
    title: 'Extra utility charges',
    category: 'Utilities & Extras',
    matches: (s) =>
      /(electricity|water|wi-?fi|internet|gas|maintenance)/i.test(s) &&
      /(extra|additional|separately|as per (?:sub-?)?meter|as per actual)/i.test(s),
    level: () => 'low',
    explanation: 'Utilities are billed on top of rent. Usually fair, but unpaid dues are often adjusted from the deposit.',
    question: 'What is the per-unit electricity rate, and will I get a monthly bill with meter readings?',
    estimate: (s, t) => extractAmount(s) ?? Math.round(t.monthlyRent * 0.1),
  },
]

const LEVEL_ORDER: Record<RiskLevel, number> = { high: 0, moderate: 1, low: 2 }

export function splitIntoClauses(text: string): string[] {
  return text
    .split(/\r?\n/)
    .flatMap((line) => line.split(/(?<=[a-z0-9)%][.;!?])\s+(?=[A-Z])/))
    .map((segment) => segment.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim())
    .filter((segment) => segment.length > 3)
}

export function hashText(text: string): string {
  let hash = 5381
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0
  }
  return (hash >>> 0).toString(36)
}

export function auditAgreement(text: string, terms: CaseTerms): FlaggedClause[] {
  if (!text.trim()) return []

  const seen = new Set<string>()
  const flagged: FlaggedClause[] = []

  for (const segment of splitIntoClauses(text)) {
    const rule = RULES.find((candidate) => candidate.matches(segment, terms))
    if (!rule) continue
    const id = `${rule.id}-${hashText(segment.toLowerCase())}`
    if (seen.has(id)) continue
    seen.add(id)
    flagged.push({
      id,
      ruleId: rule.id,
      title: rule.title,
      category: rule.category,
      level: rule.level(segment, terms),
      excerpt: segment,
      explanation: rule.explanation,
      question: rule.question,
      estimatedRisk: Math.max(0, Math.round(rule.estimate(segment, terms))),
    })
  }

  return flagged.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level])
}

export function totalEstimatedRisk(clauses: FlaggedClause[], resolvedIds: string[] = []): number {
  const resolved = new Set(resolvedIds)
  return clauses.filter((c) => !resolved.has(c.id)).reduce((sum, c) => sum + c.estimatedRisk, 0)
}

export const RISK_LABELS: Record<RiskLevel, string> = {
  high: 'High Risk',
  moderate: 'Moderate',
  low: 'Low Risk',
}
