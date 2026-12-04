'use client'

import { Copy, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { CaseTerms, FlaggedClause, InspectionItem, MessageType } from '../types'
import { copyText } from '../utils/download'
import { MESSAGE_TYPE_LABELS, buildMessage } from '../utils/messageBuilder'
import { SectionHeading, btn, cardClass, fieldClass, labelClass } from './ui'

interface Props {
  terms: CaseTerms
  clauses: FlaggedClause[]
  resolvedClauseIds: string[]
  inspection: InspectionItem[]
}

const TYPES = Object.keys(MESSAGE_TYPE_LABELS) as MessageType[]

export function MessageBuilderPanel({ terms, clauses, resolvedClauseIds, inspection }: Props) {
  const [type, setType] = useState<MessageType>('move-in')
  const [editedText, setEditedText] = useState<string | null>(null)
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const generated = buildMessage({ type, terms, clauses, resolvedClauseIds, inspection })
  const text = editedText ?? generated

  async function handleCopy() {
    const ok = await copyText(text)
    setStatus(
      ok
        ? { tone: 'ok', text: 'Message copied to clipboard.' }
        : { tone: 'error', text: 'Copy failed. Select the message text and copy it manually.' },
    )
  }

  return (
    <section aria-labelledby="messages-title" className="flex flex-col gap-6">
      <SectionHeading
        id="messages-title"
        title="Owner Message Builder"
        description="Drafts are written from your case details, room check and flagged clauses. Edit freely, then copy into WhatsApp or email."
      />
      <div className={`${cardClass} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor="message-type" className={labelClass}>
            Message type
          </label>
          <select
            id="message-type"
            className={fieldClass}
            value={type}
            onChange={(e) => {
              setType(e.target.value as MessageType)
              setEditedText(null)
              setStatus(null)
            }}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {MESSAGE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="message-text" className={labelClass}>
            Message
          </label>
          <textarea
            id="message-text"
            className={`${fieldClass} min-h-80 resize-y font-mono text-sm leading-relaxed`}
            value={text}
            maxLength={10_000}
            onChange={(e) => {
              setEditedText(e.target.value)
              setStatus(null)
            }}
          />
          {editedText !== null ? (
            <p className="text-sm text-muted-foreground">Edited. Regenerate to rebuild from your latest data.</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn.primary} onClick={handleCopy}>
            <Copy className="size-4" aria-hidden="true" />
            Copy message
          </button>
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              setEditedText(null)
              setStatus({ tone: 'ok', text: 'Message regenerated from your latest data.' })
            }}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Regenerate
          </button>
          <p role="status" className={`text-sm ${status?.tone === 'error' ? 'text-destructive' : 'text-success'}`}>
            {status?.text ?? ''}
          </p>
        </div>
      </div>
    </section>
  )
}
