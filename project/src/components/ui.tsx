import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import type { RiskLevel } from '../types'
import { RISK_LABELS } from '../utils/clauseAuditor'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

const buttonBase = `inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`

export const btn = {
  primary: `${buttonBase} bg-primary px-4 py-2.5 text-primary-foreground hover:bg-primary/90`,
  accent: `${buttonBase} bg-accent px-4 py-2.5 text-accent-foreground hover:bg-accent/90`,
  secondary: `${buttonBase} bg-card px-4 py-2.5 text-foreground ring-1 ring-input hover:bg-muted`,
  inverse: `${buttonBase} bg-card px-4 py-2.5 text-foreground hover:bg-muted`,
  ghost: `${buttonBase} px-3 py-2 text-foreground hover:bg-muted`,
  icon: `${buttonBase} size-9 text-foreground hover:bg-muted`,
}

export const fieldClass = `w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground ${focusRing}`

export const labelClass = 'text-sm font-medium text-foreground'

export const cardClass = 'rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border md:p-6'

export { focusRing }

const RISK_STYLES: Record<RiskLevel, { className: string; Icon: typeof TriangleAlert }> = {
  high: { className: 'bg-destructive-soft text-destructive ring-destructive/30', Icon: TriangleAlert },
  moderate: { className: 'bg-warning-soft text-warning ring-warning/30', Icon: CircleAlert },
  low: { className: 'bg-success-soft text-success ring-success/30', Icon: Info },
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  const { className, Icon } = RISK_STYLES[level]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${className}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {RISK_LABELS[level]}
    </span>
  )
}

export function SectionHeading({ id, title, description, actions }: { id: string; title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h2 id={id} className="text-2xl font-bold tracking-tight text-balance md:text-3xl">
          {title}
        </h2>
        <p className="leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      {actions ? <div className="no-print flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}
