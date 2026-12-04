'use client'

import type { StayShieldDispatch } from '../hooks/useStayShieldState'
import type { ChecklistItem } from '../types'
import { SectionHeading, cardClass } from './ui'

export function ChecklistPanel({ checklist, dispatch }: { checklist: ChecklistItem[]; dispatch: StayShieldDispatch }) {
  const done = checklist.filter((item) => item.done).length
  const percent = checklist.length ? Math.round((done / checklist.length) * 100) : 0

  return (
    <section aria-labelledby="checklist-title" className="flex flex-col gap-6">
      <SectionHeading
        id="checklist-title"
        title="Before You Pay"
        description="Run through these checks before transferring any deposit or advance. Each one closes a common loophole."
      />
      <div className={`${cardClass} flex flex-col gap-5`}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Progress</span>
            <span className="font-mono">{`${done} of ${checklist.length} done`}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Checklist progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <ul className="flex flex-col divide-y divide-border">
          {checklist.map((item) => (
            <li key={item.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start gap-3">
                <input
                  id={`check-${item.id}`}
                  type="checkbox"
                  checked={item.done}
                  aria-describedby={`check-${item.id}-desc`}
                  onChange={() => dispatch({ type: 'toggleChecklist', id: item.id })}
                  className="mt-1 size-5 shrink-0 cursor-pointer accent-accent"
                />
                <div className="flex flex-col gap-0.5">
                  <label htmlFor={`check-${item.id}`} className={`cursor-pointer font-medium ${item.done ? 'line-through decoration-muted-foreground' : ''}`}>
                    {item.label}
                  </label>
                  <p id={`check-${item.id}-desc`} className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
