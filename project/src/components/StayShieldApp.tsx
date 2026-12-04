'use client'

import { Camera, Download, FileSearch, LayoutGrid, ListChecks, MessageSquareText, RotateCcw, ShieldCheck, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { usePhotoAttachments } from '../hooks/usePhotoAttachments'
import { useStayShieldState } from '../hooks/useStayShieldState'
import type { SectionId } from '../types'
import { auditAgreement } from '../utils/clauseAuditor'
import { computeReadiness } from '../utils/readinessScore'
import { ChecklistPanel } from './ChecklistPanel'
import { ClauseAuditorPanel } from './ClauseAuditorPanel'
import { ErrorBoundary } from './ErrorBoundary'
import { ExportDialog } from './ExportDialog'
import { InspectionPanel } from './InspectionPanel'
import { MessageBuilderPanel } from './MessageBuilderPanel'
import { OverviewPanel } from './OverviewPanel'
import { btn, focusRing } from './ui'

const SECTIONS: { id: SectionId; label: string; Icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutGrid },
  { id: 'auditor', label: 'Clause Auditor', Icon: FileSearch },
  { id: 'inspection', label: 'Room Check', Icon: Camera },
  { id: 'checklist', label: 'Before You Pay', Icon: ListChecks },
  { id: 'messages', label: 'Messages', Icon: MessageSquareText },
]

export function StayShieldApp() {
  const { state, dispatch, loadSample, reset, formVersion, storageNotice, dismissNotice } = useStayShieldState()
  const photoStore = usePhotoAttachments()
  const [section, setSection] = useState<SectionId>('overview')
  const [announcement, setAnnouncement] = useState('')
  const [exportOpen, setExportOpen] = useState(false)
  const exportTriggerRef = useRef<HTMLButtonElement>(null)

  const clauses = useMemo(() => auditAgreement(state.agreementText, state.terms), [state.agreementText, state.terms])
  const readiness = useMemo(
    () =>
      computeReadiness({
        inspection: state.inspection,
        checklist: state.checklist,
        clauses,
        resolvedClauseIds: state.resolvedClauseIds,
        agreementText: state.agreementText,
      }),
    [state.inspection, state.checklist, clauses, state.resolvedClauseIds, state.agreementText],
  )

  const announce = useCallback((message: string) => setAnnouncement(message), [])

  const handleLoadSample = useCallback(() => {
    photoStore.clearAll()
    loadSample()
    announce('Sample PG case loaded for Sunrise PG, Koramangala.')
  }, [photoStore, loadSample, announce])

  const handleReset = useCallback(() => {
    photoStore.clearAll()
    reset()
    announce('Demo data reset. Starting with a blank case.')
  }, [photoStore, reset, announce])

  const closeExport = useCallback(() => {
    setExportOpen(false)
    exportTriggerRef.current?.focus()
  }, [])

  const unresolvedHigh = readiness.unresolvedHigh

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className={`sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 ${focusRing}`}
      >
        Skip to main content
      </a>

      <header className="no-print border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <h1 className="text-lg font-bold leading-tight tracking-tight">StayShield</h1>
              <p className="text-xs text-muted-foreground">Deposit protection for tenants and PG residents</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="rounded-full bg-card px-3 py-2 text-sm ring-1 ring-border">
              <span className="text-muted-foreground">Readiness </span>
              <span className="font-mono font-semibold" data-testid="header-score">
                {readiness.score}
              </span>
              <span className="text-muted-foreground">/100</span>
            </p>
            <button ref={exportTriggerRef} type="button" className={btn.secondary} onClick={() => setExportOpen(true)}>
              <Download className="size-4" aria-hidden="true" />
              Export Summary
            </button>
            <button type="button" className={btn.ghost} onClick={handleReset}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset Demo Data
            </button>
          </div>
        </div>
        <nav aria-label="StayShield sections" className="mx-auto max-w-6xl px-4 pb-3 md:px-6">
          <ul className="flex gap-1 overflow-x-auto">
            {SECTIONS.map(({ id, label, Icon }) => {
              const active = section === id
              return (
                <li key={id} className="shrink-0">
                  <button
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSection(id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                      active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-card'
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                    {id === 'auditor' && unresolvedHigh > 0 ? (
                      <span
                        className={`rounded-full px-1.5 font-mono text-xs ${active ? 'bg-primary-foreground text-primary' : 'bg-destructive text-primary-foreground'}`}
                      >
                        <span aria-hidden="true">{unresolvedHigh}</span>
                        <span className="sr-only">{`(${unresolvedHigh} high risk)`}</span>
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 focus:outline-none md:px-6 md:py-10">
        {storageNotice ? (
          <div role="alert" className="flex items-start justify-between gap-3 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-foreground ring-1 ring-warning/30">
            <p>{storageNotice}</p>
            <button type="button" aria-label="Dismiss storage notice" className={btn.icon} onClick={dismissNotice}>
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {section === 'overview' && (
          <ErrorBoundary name="Overview">
            <OverviewPanel
              key={`overview-${formVersion}`}
              terms={state.terms}
              readiness={readiness}
              clauses={clauses}
              resolvedClauseIds={state.resolvedClauseIds}
              dispatch={dispatch}
              onLoadSample={handleLoadSample}
              onNavigate={setSection}
            />
          </ErrorBoundary>
        )}
        {section === 'auditor' && (
          <ErrorBoundary name="Clause Auditor">
            <ClauseAuditorPanel
              agreementText={state.agreementText}
              terms={state.terms}
              clauses={clauses}
              resolvedClauseIds={state.resolvedClauseIds}
              dispatch={dispatch}
              announce={announce}
            />
          </ErrorBoundary>
        )}
        {section === 'inspection' && (
          <ErrorBoundary name="Room Check">
            <InspectionPanel inspection={state.inspection} dispatch={dispatch} photoStore={photoStore} announce={announce} />
          </ErrorBoundary>
        )}
        {section === 'checklist' && (
          <ErrorBoundary name="Before You Pay">
            <ChecklistPanel checklist={state.checklist} dispatch={dispatch} />
          </ErrorBoundary>
        )}
        {section === 'messages' && (
          <ErrorBoundary name="Messages">
            <MessageBuilderPanel
              terms={state.terms}
              clauses={clauses}
              resolvedClauseIds={state.resolvedClauseIds}
              inspection={state.inspection}
            />
          </ErrorBoundary>
        )}
      </main>

      <footer className="no-print border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground md:flex-row md:justify-between md:px-6">
          <p>StayShield keeps everything in this browser. Nothing is uploaded.</p>
          <p>Guidance only, not legal advice. Always get changes in writing.</p>
        </div>
      </footer>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {exportOpen ? <ExportDialog state={state} clauses={clauses} readiness={readiness} onClose={closeExport} announce={announce} /> : null}
    </div>
  )
}
