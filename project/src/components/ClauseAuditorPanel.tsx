'use client'

import { CircleCheck, MessageCircleQuestion } from 'lucide-react'
import { SAMPLE_AGREEMENT } from '../data/sampleCase'
import type { StayShieldDispatch } from '../hooks/useStayShieldState'
import type { CaseTerms, FlaggedClause, RiskLevel } from '../types'
import { RISK_LABELS, totalEstimatedRisk } from '../utils/clauseAuditor'
import { formatINR } from '../utils/format'
import { RiskBadge, SectionHeading, btn, cardClass, fieldClass, labelClass } from './ui'

interface Props {
  agreementText: string
  terms: CaseTerms
  clauses: FlaggedClause[]
  resolvedClauseIds: string[]
  dispatch: StayShieldDispatch
  announce: (message: string) => void
}

const LEVELS: RiskLevel[] = ['high', 'moderate', 'low']

export function ClauseAuditorPanel({ agreementText, terms, clauses, resolvedClauseIds, dispatch, announce }: Props) {
  const resolved = new Set(resolvedClauseIds)
  const hasText = agreementText.trim().length > 0
  const exposed = totalEstimatedRisk(clauses, resolvedClauseIds)
  const missingTerms = terms.monthlyRent === 0 || terms.deposit === 0

  return (
    <section aria-labelledby="auditor-title" className="flex flex-col gap-6">
      <SectionHeading
        id="auditor-title"
        title="Clause Risk Auditor"
        description="Paste your rental or PG agreement. StayShield flags clauses that commonly cost tenants their deposit and estimates how much is at stake."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className={`${cardClass} flex flex-col gap-3 lg:col-span-2`}>
          <label htmlFor="agreement-text" className={labelClass}>
            Agreement text
          </label>
          <textarea
            id="agreement-text"
            className={`${fieldClass} min-h-72 resize-y leading-relaxed`}
            placeholder="Paste the agreement or the WhatsApp terms you received..."
            value={agreementText}
            maxLength={50_000}
            aria-describedby="agreement-help"
            onChange={(e) => dispatch({ type: 'setAgreement', text: e.target.value })}
          />
          <p id="agreement-help" className="text-sm text-muted-foreground">
            Text stays in your browser. Each line or sentence is checked separately.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn.secondary}
              onClick={() => {
                dispatch({ type: 'setAgreement', text: SAMPLE_AGREEMENT })
                announce('Sample clauses loaded into the agreement.')
              }}
            >
              Load sample clauses
            </button>
            <button
              type="button"
              className={btn.ghost}
              disabled={!hasText}
              onClick={() => {
                dispatch({ type: 'setAgreement', text: '' })
                announce('Agreement text cleared.')
              }}
            >
              Clear text
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-3">
          {!hasText ? (
            <div className={`${cardClass} flex flex-col items-start gap-2`}>
              <p className="font-semibold">Paste your agreement to start the audit.</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Look for lock-in penalties, non-refundable fees, vague painting charges, notice-period traps and long refund
                timelines. You can also load sample clauses to see how it works.
              </p>
            </div>
          ) : (
            <>
              <div className={`${cardClass} flex flex-col gap-4`} aria-live="polite">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-muted-foreground">Estimated financial risk</p>
                    <p className="font-mono text-3xl font-semibold" data-testid="total-risk">
                      {formatINR(exposed)}
                    </p>
                  </div>
                  <ul className="flex flex-wrap gap-2" aria-label="Flagged clauses by risk level">
                    {LEVELS.map((level) => (
                      <li key={level} className="rounded-full bg-muted px-3 py-1 text-sm">
                        <span className="font-mono font-semibold">{clauses.filter((c) => c.level === level).length}</span>{' '}
                        {RISK_LABELS[level]}
                      </li>
                    ))}
                  </ul>
                </div>
                {missingTerms ? (
                  <p className="text-sm text-warning">Add monthly rent and deposit on the Overview for accurate estimates.</p>
                ) : null}
              </div>

              {clauses.length === 0 ? (
                <div role="status" className={`${cardClass} flex items-start gap-3`}>
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <p className="font-semibold">No risky clauses detected</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Nothing matched the common deposit traps. Still read every line and get the refund timeline in writing.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="flex flex-col gap-3" aria-label="Flagged clauses">
                  {clauses.map((clause) => {
                    const isResolved = resolved.has(clause.id)
                    return (
                      <li key={clause.id}>
                        <article
                          aria-labelledby={`${clause.id}-title`}
                          className={`${cardClass} flex flex-col gap-3 ${isResolved ? 'opacity-70' : ''}`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-col gap-1">
                              <h3 id={`${clause.id}-title`} className="font-semibold">
                                {clause.title}
                              </h3>
                              <p className="text-xs text-muted-foreground">{clause.category}</p>
                            </div>
                            <RiskBadge level={clause.level} />
                          </div>
                          <blockquote className="rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">
                            {`"${clause.excerpt}"`}
                          </blockquote>
                          <p className="text-sm leading-relaxed text-muted-foreground">{clause.explanation}</p>
                          <div className="flex items-start gap-2 text-sm leading-relaxed">
                            <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                            <p>
                              <span className="font-semibold">Ask the owner: </span>
                              {clause.question}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                            <p className="text-sm">
                              <span className="text-muted-foreground">Estimated risk </span>
                              <span className="font-mono font-semibold">{formatINR(clause.estimatedRisk)}</span>
                            </p>
                            <button
                              type="button"
                              aria-pressed={isResolved}
                              aria-label={`${isResolved ? 'Clarified' : 'Mark as clarified'}: ${clause.title}`}
                              className={isResolved ? btn.accent : btn.secondary}
                              onClick={() => {
                                dispatch({ type: 'toggleResolved', id: clause.id })
                                announce(isResolved ? `${clause.title} marked as open.` : `${clause.title} marked as clarified.`)
                              }}
                            >
                              {isResolved ? <CircleCheck className="size-4" aria-hidden="true" /> : null}
                              {isResolved ? 'Clarified' : 'Mark as clarified'}
                            </button>
                          </div>
                        </article>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}
