'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { btn, cardClass } from './ui'

interface Props {
  name: string
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV !== 'test') {
      console.error(`[StayShield] ${this.props.name} crashed`, error, info.componentStack)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className={`${cardClass} flex flex-col items-start gap-3`}>
          <p className="font-semibold">{`The ${this.props.name} panel hit a problem.`}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">Your saved data is safe. Try loading the panel again.</p>
          <button type="button" className={btn.primary} onClick={() => this.setState({ hasError: false })}>
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
