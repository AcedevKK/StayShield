'use client'

import { useId, useState } from 'react'
import type { StayShieldDispatch } from '../hooks/useStayShieldState'
import type { CaseTerms } from '../types'
import { cardClass, fieldClass, labelClass } from './ui'

type NumberKey = 'monthlyRent' | 'deposit' | 'lockInMonths' | 'noticeDays' | 'refundDays'
type TextKey = 'tenantName' | 'ownerName' | 'propertyName' | 'moveInDate'

const TEXT_FIELDS: { key: TextKey; label: string; type: string; placeholder?: string }[] = [
  { key: 'tenantName', label: 'Your name', type: 'text', placeholder: 'e.g. Ananya Sharma' },
  { key: 'ownerName', label: 'Owner / PG manager', type: 'text', placeholder: 'e.g. Mr. Rakesh Gowda' },
  { key: 'propertyName', label: 'Property', type: 'text', placeholder: 'e.g. Sunrise PG, Room 204' },
  { key: 'moveInDate', label: 'Move-in date', type: 'date' },
]

const NUMBER_FIELDS: { key: NumberKey; label: string; suffix: string; max: number }[] = [
  { key: 'monthlyRent', label: 'Monthly rent', suffix: '₹', max: 10_000_000 },
  { key: 'deposit', label: 'Security deposit', suffix: '₹', max: 100_000_000 },
  { key: 'lockInMonths', label: 'Lock-in period', suffix: 'months', max: 120 },
  { key: 'noticeDays', label: 'Notice period', suffix: 'days', max: 365 },
  { key: 'refundDays', label: 'Refund window', suffix: 'days', max: 365 },
]

export function validateNumberField(raw: string, max: number): { value: number | null; error: string | null } {
  const trimmed = raw.trim()
  if (trimmed === '') return { value: 0, error: null }
  if (!/^\d+$/.test(trimmed)) return { value: null, error: 'Enter a whole number of 0 or more.' }
  const value = Number(trimmed)
  if (value > max) return { value: null, error: `Must be ${max.toLocaleString('en-IN')} or less.` }
  return { value, error: null }
}

export function CaseTermsForm({ terms, dispatch }: { terms: CaseTerms; dispatch: StayShieldDispatch }) {
  const baseId = useId()
  const [drafts, setDrafts] = useState<Record<NumberKey, string>>(() => ({
    monthlyRent: terms.monthlyRent ? String(terms.monthlyRent) : '',
    deposit: terms.deposit ? String(terms.deposit) : '',
    lockInMonths: terms.lockInMonths ? String(terms.lockInMonths) : '',
    noticeDays: terms.noticeDays ? String(terms.noticeDays) : '',
    refundDays: terms.refundDays ? String(terms.refundDays) : '',
  }))
  const [errors, setErrors] = useState<Partial<Record<NumberKey, string>>>({})

  function handleNumber(key: NumberKey, raw: string, max: number) {
    setDrafts((prev) => ({ ...prev, [key]: raw }))
    const { value, error } = validateNumberField(raw, max)
    setErrors((prev) => ({ ...prev, [key]: error ?? undefined }))
    if (value !== null) dispatch({ type: 'setTerms', terms: { [key]: value } })
  }

  return (
    <section aria-labelledby={`${baseId}-title`} className={cardClass}>
      <div className="flex flex-col gap-1">
        <h3 id={`${baseId}-title`} className="text-lg font-bold">
          Case details
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          These numbers power the risk estimates and messages. Saved automatically in this browser.
        </p>
      </div>
      <form className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" noValidate onSubmit={(e) => e.preventDefault()}>
        {TEXT_FIELDS.map(({ key, label, type, placeholder }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-${key}`} className={labelClass}>
              {label}
            </label>
            <input
              id={`${baseId}-${key}`}
              type={type}
              className={fieldClass}
              placeholder={placeholder}
              value={terms[key]}
              maxLength={120}
              onChange={(e) => dispatch({ type: 'setTerms', terms: { [key]: e.target.value } })}
            />
          </div>
        ))}
        {NUMBER_FIELDS.map(({ key, label, suffix, max }) => {
          const error = errors[key]
          const inputId = `${baseId}-${key}`
          return (
            <div key={key} className="flex flex-col gap-1.5">
              <label htmlFor={inputId} className={labelClass}>
                {label}
                <span className="text-muted-foreground">{` (${suffix})`}</span>
              </label>
              <input
                id={inputId}
                type="text"
                inputMode="numeric"
                className={`${fieldClass} font-mono ${error ? 'border-destructive' : ''}`}
                value={drafts[key]}
                placeholder="0"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                onChange={(e) => handleNumber(key, e.target.value, max)}
              />
              {error ? (
                <p id={`${inputId}-error`} className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          )
        })}
      </form>
    </section>
  )
}
