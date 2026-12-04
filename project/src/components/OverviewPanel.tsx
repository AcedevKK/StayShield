'use client'

import { ArrowUpRight, Camera, FileSearch, ListChecks, MessageSquareText } from 'lucide-react'
import Image from 'next/image'
import type { StayShieldDispatch } from '../hooks/useStayShieldState'
import type { CaseTerms, FlaggedClause, SectionId } from '../types'
import { totalEstimatedRisk } from '../utils/clauseAuditor'
import { formatINR } from '../utils/format'
import type { ReadinessBreakdown } from '../utils/readinessScore'
import { CaseTermsForm } from './CaseTermsForm'
import { btn, cardClass, focusRing } from './ui'

interface Props {
  terms: CaseTerms
  readiness: ReadinessBreakdown
  clauses: FlaggedClause[]
  resolvedClauseIds: string[]
  dispatch: StayShieldDispatch
  onLoadSample: () => void
  onNavigate: (section: SectionId) => void
}

const LABEL_STYLES: Record<ReadinessBreakdown['label'], string> = {
  'At Risk': 'text-destructive',
  'Needs Work': 'text-warning',
  Ready: 'text-success',
}

function ScoreRing({ score, label }: { score: number; label: ReadinessBreakdown['label'] }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - score / 100)
  return (
    <div
      role="meter"
      aria-label="Deposit Readiness Score"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
      aria-valuetext={`${score} out of 100, ${label}`}
      className="relative flex size-36 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="10" className="stroke-muted" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`stroke-current transition-[stroke-dashoffset] duration-700 ${LABEL_STYLES[label]}`}
        />
      </svg>
      <div className="flex flex-col items-center" aria-hidden="true">
        <span className="font-mono text-4xl font-semibold leading-none">{score}</span>
        <span className="mt-1 text-xs text-muted-foreground">of 100</span>
      </div>
    </div>
  )
}

const QUICK_ACTIONS: { id: SectionId; title: string; text: string; Icon: typeof FileSearch }[] = [
  { id: 'auditor', title: 'Audit agreement', text: 'Find risky clauses', Icon: FileSearch },
  { id: 'inspection', title: 'Room check', text: 'Document damage', Icon: Camera },
  { id: 'checklist', title: 'Before you pay', text: 'Final safety checks', Icon: ListChecks },
  { id: 'messages', title: 'Owner messages', text: 'Ready-to-send drafts', Icon: MessageSquareText },
]

export function OverviewPanel({ terms, readiness, clauses, resolvedClauseIds, dispatch, onLoadSample, onNavigate }: Props) {
  const atRisk = totalEstimatedRisk(clauses, resolvedClauseIds)

  return (
    <section aria-labelledby="overview-title" className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-3xl bg-primary text-primary-foreground lg:col-span-3">
          <Image
            src="/images/pg-room.jpg"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover opacity-35"
          />
          <div className="relative flex h-full flex-col justify-between gap-8 bg-gradient-to-r from-primary via-primary/90 to-primary/40 p-6 md:p-8">
            <div className="flex max-w-md flex-col gap-3">
              <p className="text-sm font-medium opacity-80">Before you sign and pay</p>
              <h2 id="overview-title" className="text-3xl font-bold leading-tight tracking-tight text-balance md:text-4xl">
                Protect Your Deposit Before You Move In
              </h2>
              <p className="leading-relaxed opacity-85 text-pretty">
                Spot risky clauses, record the room&apos;s condition, and send the owner a clear written record, all before
                your money changes hands.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn.inverse} onClick={onLoadSample}>
                Load Sample PG/Rental Case
              </button>
              <button
                type="button"
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold ring-1 ring-primary-foreground/40 hover:bg-primary-foreground/10 ${focusRing}`}
                onClick={() => onNavigate('auditor')}
              >
                Start with my agreement
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className={`${cardClass} flex flex-col gap-5 lg:col-span-2`}>
          <div className="flex items-center gap-5">
            <ScoreRing score={readiness.score} label={readiness.label} />
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">Deposit Readiness</p>
              <p className={`text-2xl font-bold ${LABEL_STYLES[readiness.label]}`}>{readiness.label}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {terms.deposit > 0 ? `${formatINR(terms.deposit)} deposit` : 'Add your deposit below'}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <div className="flex flex-col gap-1 rounded-2xl bg-muted p-3">
              <dt className="text-muted-foreground">Room check</dt>
              <dd className="font-mono font-semibold">{`${readiness.inspectionDone}/${readiness.inspectionTotal}`}</dd>
            </div>
            <div className="flex flex-col gap-1 rounded-2xl bg-muted p-3">
              <dt className="text-muted-foreground">Checklist</dt>
              <dd className="font-mono font-semibold">{`${readiness.checklistDone}/${readiness.checklistTotal}`}</dd>
            </div>
            <div className="flex flex-col gap-1 rounded-2xl bg-muted p-3">
              <dt className="text-muted-foreground">High risks</dt>
              <dd className="font-mono font-semibold">{readiness.agreementReviewed ? readiness.unresolvedHigh : '-'}</dd>
            </div>
          </dl>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {readiness.agreementReviewed
              ? `${formatINR(atRisk)} of your money is exposed by unresolved clauses.`
              : 'Paste your agreement in the Clause Auditor to see what is at risk.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-bold">Quick actions</h3>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUICK_ACTIONS.map(({ id, title, text, Icon }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex h-full w-full flex-col gap-6 rounded-3xl bg-card p-4 text-left shadow-sm ring-1 ring-border transition-colors hover:bg-muted ${focusRing}`}
              >
                <span className="flex w-full items-start justify-between">
                  <span className="flex size-10 items-center justify-center rounded-full bg-muted">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold">{title}</span>
                  <span className="text-sm text-muted-foreground">{text}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <CaseTermsForm terms={terms} dispatch={dispatch} />
    </section>
  )
}
