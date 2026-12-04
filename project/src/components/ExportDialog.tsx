'use client'

import { Copy, Download, Printer, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { AppState, FlaggedClause } from '../types'
import { copyText, downloadTextFile } from '../utils/download'
import type { ReadinessBreakdown } from '../utils/readinessScore'
import { buildJsonSummary, buildTextSummary } from '../utils/summary'
import { btn } from './ui'

interface Props {
  state: AppState
  clauses: FlaggedClause[]
  readiness: ReadinessBreakdown
  onClose: () => void
  announce: (message: string) => void
}

export function ExportDialog({ state, clauses, readiness, onClose, announce }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [status, setStatus] = useState('')
  const summary = buildTextSummary(state, clauses, readiness)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !dialogRef.current) return
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button, [href], textarea, [tabindex]:not([tabindex="-1"])')
    if (!focusable.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const fileBase = `stayshield-${(state.terms.propertyName || 'case').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'case'}`

  return (
    <div className="no-print fixed inset-0 z-40 flex items-end justify-center bg-primary/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        aria-describedby="export-desc"
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col gap-4 rounded-t-3xl bg-card p-5 shadow-xl sm:rounded-3xl md:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="export-title" className="text-xl font-bold">
              Export summary
            </h2>
            <p id="export-desc" className="text-sm text-muted-foreground">
              A full record of your case. Photos stay in the browser and are not included.
            </p>
          </div>
          <button ref={closeRef} type="button" aria-label="Close export summary" className={btn.icon} onClick={onClose}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <pre
          tabIndex={0}
          aria-label="Summary preview"
          className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed"
        >
          {summary}
        </pre>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={btn.primary}
            onClick={async () => {
              const ok = await copyText(summary)
              const message = ok ? 'Summary copied to clipboard.' : 'Copy failed. Select the text and copy it manually.'
              setStatus(message)
              announce(message)
            }}
          >
            <Copy className="size-4" aria-hidden="true" />
            Copy summary
          </button>
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              downloadTextFile(`${fileBase}.txt`, summary, 'text/plain;charset=utf-8')
              setStatus('Text summary downloaded.')
            }}
          >
            <Download className="size-4" aria-hidden="true" />
            Download .txt
          </button>
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              downloadTextFile(`${fileBase}.json`, buildJsonSummary(state, clauses, readiness), 'application/json')
              setStatus('JSON summary downloaded.')
            }}
          >
            <Download className="size-4" aria-hidden="true" />
            Download .json
          </button>
          <button type="button" className={btn.ghost} onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden="true" />
            Print
          </button>
        </div>
        <p role="status" className="text-sm text-success">
          {status}
        </p>
      </div>
    </div>
  )
}
