'use client'

import { ImagePlus, Plus, Printer, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { INSPECTION_AREAS } from '../data/defaults'
import type { usePhotoAttachments } from '../hooks/usePhotoAttachments'
import type { StayShieldDispatch } from '../hooks/useStayShieldState'
import type { InspectionItem, InspectionStatus } from '../types'
import { formatBytes } from '../utils/format'
import { isInspectionDocumented } from '../utils/readinessScore'
import { SectionHeading, btn, cardClass, fieldClass, focusRing, labelClass } from './ui'

type PhotoStore = ReturnType<typeof usePhotoAttachments>

interface Props {
  inspection: InspectionItem[]
  dispatch: StayShieldDispatch
  photoStore: PhotoStore
  announce: (message: string) => void
}

const STATUS_OPTIONS: { status: InspectionStatus; label: string; active: string }[] = [
  { status: 'good', label: 'Good', active: 'bg-success text-primary-foreground' },
  { status: 'damaged', label: 'Damaged', active: 'bg-destructive text-primary-foreground' },
  { status: 'na', label: 'N/A', active: 'bg-primary text-primary-foreground' },
]

function InspectionCard({
  item,
  dispatch,
  photoStore,
  announce,
}: {
  item: InspectionItem
  dispatch: StayShieldDispatch
  photoStore: PhotoStore
  announce: (message: string) => void
}) {
  const [photoError, setPhotoError] = useState<string | null>(null)
  const photos = photoStore.photos[item.id] ?? []
  const isCustom = item.id.startsWith('custom-')
  const needsNote = item.status === 'damaged' && !item.note.trim()
  const documented = isInspectionDocumented(item)

  return (
    <li>
      <article aria-labelledby={`${item.id}-label`} className={`${cardClass} flex flex-col gap-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-medium text-muted-foreground">{item.area}</p>
            <h3 id={`${item.id}-label`} className="font-semibold">
              {item.label}
            </h3>
            <p className={`text-xs ${documented ? 'text-success' : 'text-muted-foreground'}`}>
              {documented ? 'Documented' : 'Not documented yet'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <div role="group" aria-label={`Condition of ${item.label}`} className="flex rounded-full bg-muted p-1">
              {STATUS_OPTIONS.map(({ status, label, active }) => {
                const selected = item.status === status
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Mark ${item.label} as ${label}`}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${focusRing} ${
                      selected ? active : 'text-foreground hover:bg-card'
                    }`}
                    onClick={() => {
                      const next = selected ? 'pending' : status
                      dispatch({ type: 'setInspectionStatus', id: item.id, status: next })
                      announce(next === 'pending' ? `${item.label} reset to not checked.` : `${item.label} marked ${label}.`)
                    }}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            {isCustom ? (
              <button
                type="button"
                className={btn.icon}
                aria-label={`Remove ${item.label}`}
                onClick={() => {
                  photos.forEach((p) => photoStore.removePhoto(item.id, p.id))
                  dispatch({ type: 'removeInspectionItem', id: item.id })
                  announce(`${item.label} removed.`)
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {item.status === 'damaged' ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${item.id}-note`} className={labelClass}>
              {`Damage notes for ${item.label}`}
            </label>
            <textarea
              id={`${item.id}-note`}
              className={`${fieldClass} min-h-20 resize-y`}
              placeholder="Describe the damage, where it is, and how big it is."
              value={item.note}
              maxLength={1000}
              aria-describedby={needsNote ? `${item.id}-note-hint` : undefined}
              onChange={(e) => dispatch({ type: 'setInspectionNote', id: item.id, note: e.target.value })}
            />
            {needsNote ? (
              <p id={`${item.id}-note-hint`} className="text-sm text-warning">
                Add a note so this damage counts as documented.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor={`${item.id}-photos`}
              className={`${btn.secondary} cursor-pointer focus-within:ring-2 focus-within:ring-ring`}
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              {`Add photos for ${item.label}`}
            </label>
            <input
              id={`${item.id}-photos`}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/heic"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                e.target.value = ''
                if (!files.length) return
                const error = photoStore.addPhotos(item.id, files)
                setPhotoError(error)
                if (!error) announce(`${files.length} photo${files.length === 1 ? '' : 's'} added to ${item.label}.`)
              }}
            />
            <p className="text-xs text-muted-foreground">Up to 5 photos, 5 MB each. Kept only in this tab.</p>
          </div>
          {photoError ? (
            <p role="alert" className="text-sm text-destructive">
              {photoError}
            </p>
          ) : null}
          {photos.length ? (
            <ul className="flex flex-wrap gap-2" aria-label={`Photos for ${item.label}`}>
              {photos.map((photo) => (
                <li key={photo.id} className="relative">
                  {/* Object URLs are local blobs, so next/image optimisation does not apply. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={`${photo.name} (${formatBytes(photo.size)}) for ${item.label}`}
                    className="size-20 rounded-2xl object-cover ring-1 ring-border"
                  />
                  <button
                    type="button"
                    aria-label={`Remove photo ${photo.name}`}
                    className={`absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground ${focusRing}`}
                    onClick={() => {
                      photoStore.removePhoto(item.id, photo.id)
                      announce(`Photo ${photo.name} removed.`)
                    }}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </article>
    </li>
  )
}

function AddItemForm({ dispatch, announce }: { dispatch: StayShieldDispatch; announce: (message: string) => void }) {
  const [area, setArea] = useState<string>(INSPECTION_AREAS[0])
  const [label, setLabel] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmed = label.trim()
    if (!trimmed) {
      setError('Enter an item name.')
      return
    }
    dispatch({ type: 'addInspectionItem', area, label: trimmed, note: note.trim() })
    announce(`${trimmed} added to ${area}.`)
    setLabel('')
    setNote('')
    setError(null)
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="add-item-title" className={`${cardClass} no-print flex flex-col gap-4`}>
      <h3 id="add-item-title" className="font-semibold">
        Add an inspection item
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-item-area" className={labelClass}>
            Area
          </label>
          <select id="new-item-area" className={fieldClass} value={area} onChange={(e) => setArea(e.target.value)}>
            {INSPECTION_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-item-label" className={labelClass}>
            Item name
          </label>
          <input
            id="new-item-label"
            className={fieldClass}
            value={label}
            maxLength={80}
            placeholder="e.g. Bathroom mirror"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'new-item-error' : undefined}
            onChange={(e) => setLabel(e.target.value)}
          />
          {error ? (
            <p id="new-item-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-item-note" className={labelClass}>
          Pre-existing damage note (optional)
        </label>
        <textarea
          id="new-item-note"
          className={`${fieldClass} min-h-20 resize-y`}
          value={note}
          maxLength={1000}
          placeholder="Leave empty if it is in good condition."
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <div>
        <button type="submit" className={btn.primary}>
          <Plus className="size-4" aria-hidden="true" />
          Add item
        </button>
      </div>
    </form>
  )
}

export function InspectionPanel({ inspection, dispatch, photoStore, announce }: Props) {
  const documented = inspection.filter(isInspectionDocumented).length

  return (
    <section aria-labelledby="inspection-title" className="flex flex-col gap-6">
      <SectionHeading
        id="inspection-title"
        title="Move-In Room Check"
        description="Record the condition of every area before you move in. Damage you document now cannot be blamed on you at move-out."
        actions={
          <button type="button" className={btn.secondary} onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden="true" />
            Print report
          </button>
        }
      />
      <p className="text-sm text-muted-foreground">
        <span className="font-mono font-semibold text-foreground">{`${documented}/${inspection.length}`}</span> items documented
      </p>
      <ul className="grid gap-4 lg:grid-cols-2" aria-label="Inspection items">
        {inspection.map((item) => (
          <InspectionCard key={item.id} item={item} dispatch={dispatch} photoStore={photoStore} announce={announce} />
        ))}
      </ul>
      <AddItemForm dispatch={dispatch} announce={announce} />
    </section>
  )
}
