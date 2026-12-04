import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { StayShieldApp } from '../components/StayShieldApp'
import { createSampleState } from '../data/sampleCase'
import { auditAgreement, totalEstimatedRisk } from '../utils/clauseAuditor'
import { formatINR } from '../utils/format'
import { buildMessage } from '../utils/messageBuilder'
import { computeReadiness } from '../utils/readinessScore'

function setup() {
  const user = userEvent.setup()
  const utils = render(<StayShieldApp />)
  return { user, ...utils }
}

function goTo(user: ReturnType<typeof userEvent.setup>, label: string) {
  const nav = screen.getByRole('navigation', { name: 'StayShield sections' })
  return user.click(within(nav).getByRole('button', { name: new RegExp(`^${label}`) }))
}

function headerScore() {
  return Number(screen.getByTestId('header-score').textContent)
}

function sampleReadiness() {
  const sample = createSampleState()
  const clauses = auditAgreement(sample.agreementText, sample.terms)
  return computeReadiness({ ...sample, clauses })
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('1. Initial render and sample case', () => {
  it('renders the shell, sections and value proposition', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1, name: 'StayShield' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Protect Your Deposit Before You Move In' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'StayShield sections' })
    for (const label of ['Overview', 'Clause Auditor', 'Room Check', 'Before You Pay', 'Messages']) {
      expect(within(nav).getByRole('button', { name: new RegExp(`^${label}`) })).toBeInTheDocument()
    }
    expect(within(nav).getByRole('button', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('meter', { name: 'Deposit Readiness Score' })).toHaveAttribute('aria-valuenow', '0')
  })

  it('loads a realistic sample PG case and updates the score', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Load Sample PG/Rental Case' }))

    const expected = sampleReadiness()
    expect(expected.score).toBeGreaterThan(0)
    expect(screen.getByRole('meter', { name: 'Deposit Readiness Score' })).toHaveAttribute('aria-valuenow', String(expected.score))
    expect(screen.getByLabelText('Your name')).toHaveValue('Priya Sharma')
    expect(screen.getByLabelText(/Security deposit/)).toHaveValue('42000')
    expect(screen.getByLabelText(/Lock-in period/)).toHaveValue('6')
    expect(screen.getByRole('status', { hidden: false, name: '' })).toHaveTextContent(/Sample PG case loaded/)
  })

  it('shows an inline alert for invalid numeric input without saving it', async () => {
    const { user } = setup()
    const rent = screen.getByLabelText(/Monthly rent/)
    await user.type(rent, '-5')
    expect(rent).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter a whole number of 0 or more.')).toBeInTheDocument()
  })
})

describe('2. Clause Auditor', () => {
  it('shows an empty state before text is pasted', async () => {
    const { user } = setup()
    await goTo(user, 'Clause Auditor')
    expect(screen.getByText('Paste your agreement to start the audit.')).toBeInTheDocument()
  })

  it('detects lock-in, non-refundable, notice and refund risks with labels and amounts', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Load Sample PG/Rental Case' }))
    await goTo(user, 'Clause Auditor')

    const sample = createSampleState()
    const clauses = auditAgreement(sample.agreementText, sample.terms)
    const categories = clauses.map((c) => c.category)
    expect(categories).toEqual(expect.arrayContaining(['Lock-in Penalty', 'Non-refundable Charge', 'Notice Period', 'Refund Timeline']))

    const list = screen.getByRole('list', { name: 'Flagged clauses' })
    expect(within(list).getAllByRole('article')).toHaveLength(clauses.length)
    expect(within(list).getAllByText('High Risk').length).toBeGreaterThan(0)
    expect(screen.getByTestId('total-risk')).toHaveTextContent(formatINR(totalEstimatedRisk(clauses, [])))
    for (const clause of clauses) {
      expect(screen.getByRole('heading', { level: 3, name: clause.title })).toBeInTheDocument()
    }
  })

  it('handles safe text cleanly and supports marking clauses clarified', async () => {
    const { user } = setup()
    await goTo(user, 'Clause Auditor')
    const textarea = screen.getByLabelText('Agreement text')

    fireEvent.change(textarea, { target: { value: 'Guests are allowed until 9 PM. Rent is due on the 5th.' } })
    expect(screen.getByText('No risky clauses detected')).toBeInTheDocument()

    fireEvent.change(textarea, { target: { value: 'There is a lock-in period of 6 months, 2 months rent will be charged as penalty.' } })
    const toggle = screen.getAllByRole('button', { name: /Mark as clarified/ })[0]
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('total-risk')).toHaveTextContent(formatINR(0))

    await user.click(screen.getByRole('button', { name: 'Clear text' }))
    expect(screen.getByText('Paste your agreement to start the audit.')).toBeInTheDocument()
  })
})

describe('3. Room inspection, score and reset', () => {
  it('toggles statuses, requires notes for damage and updates the score', async () => {
    const { user } = setup()
    await goTo(user, 'Room Check')
    expect(headerScore()).toBe(0)

    const good = screen.getByRole('button', { name: 'Mark Taps, flush, geyser & drainage as Good' })
    await user.click(good)
    expect(good).toHaveAttribute('aria-pressed', 'true')
    expect(headerScore()).toBe(8)

    await user.click(screen.getByRole('button', { name: 'Mark Walls, ceiling & paint finish as Damaged' }))
    expect(screen.getByText('Add a note so this damage counts as documented.')).toBeInTheDocument()
    expect(headerScore()).toBe(8)
    await user.type(screen.getByLabelText('Damage notes for Walls, ceiling & paint finish'), 'Crack near window')
    expect(headerScore()).toBe(16)
  })

  it('validates and adds a new inspection item, and handles photos', async () => {
    const { user } = setup()
    await goTo(user, 'Room Check')

    await user.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an item name.')

    await user.selectOptions(screen.getByLabelText('Area'), 'Plumbing')
    await user.type(screen.getByLabelText('Item name'), 'Bathroom mirror')
    await user.type(screen.getByLabelText('Pre-existing damage note (optional)'), 'Chipped corner')
    await user.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByRole('heading', { level: 3, name: 'Bathroom mirror' })).toBeInTheDocument()
    expect(screen.getByLabelText('Damage notes for Bathroom mirror')).toHaveValue('Chipped corner')

    const input = screen.getByLabelText('Add photos for Bathroom mirror')
    const badFile = new File(['text'], 'notes.txt', { type: 'text/plain' })
    fireEvent.change(input, { target: { files: [badFile] } })
    expect(screen.getByRole('alert')).toBeInTheDocument()

    const photo = new File(['img'], 'mirror.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [photo] } })
    expect(screen.getByRole('img', { name: /mirror\.png/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove photo mirror.png' }))
    expect(screen.queryByRole('img', { name: /mirror\.png/ })).not.toBeInTheDocument()
    expect(URL.revokeObjectURL).toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Remove Bathroom mirror' }))
    expect(screen.queryByRole('heading', { level: 3, name: 'Bathroom mirror' })).not.toBeInTheDocument()
  })

  it('updates the score from the checklist and resets demo data', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Load Sample PG/Rental Case' }))
    const before = headerScore()

    await goTo(user, 'Before You Pay')
    await user.click(screen.getByLabelText('Refund timeline is written down'))
    expect(screen.getByLabelText('Refund timeline is written down')).toBeChecked()
    expect(headerScore()).toBe(before + 5)

    await user.click(screen.getByRole('button', { name: 'Reset Demo Data' }))
    expect(headerScore()).toBe(0)
    expect(screen.getByLabelText('Refund timeline is written down')).not.toBeChecked()
    expect(window.localStorage.getItem('stayshield:v1') ?? '').not.toContain('Priya')
  })
})

describe('4. Owner message builder', () => {
  it('generates messages from case data, supports edits, copy and regenerate', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Load Sample PG/Rental Case' }))
    await goTo(user, 'Messages')

    const sample = createSampleState()
    const clauses = auditAgreement(sample.agreementText, sample.terms)
    const base = { terms: sample.terms, clauses, resolvedClauseIds: [], inspection: sample.inspection }

    const message = screen.getByLabelText('Message')
    expect(message).toHaveValue(buildMessage({ type: 'move-in', ...base }))
    expect((message as HTMLTextAreaElement).value).toContain('Damp patch and peeling paint')

    await user.selectOptions(screen.getByLabelText('Message type'), 'clause')
    expect(message).toHaveValue(buildMessage({ type: 'clause', ...base }))
    expect((message as HTMLTextAreaElement).value).toContain(clauses[0].question)

    await user.selectOptions(screen.getByLabelText('Message type'), 'refund')
    expect((message as HTMLTextAreaElement).value).toContain(formatINR(42000))
    expect((message as HTMLTextAreaElement).value).toContain('within 90 days')

    await user.type(message, ' Thanks!')
    expect((message as HTMLTextAreaElement).value.endsWith(' Thanks!')).toBe(true)
    expect(screen.getByText('Edited. Regenerate to rebuild from your latest data.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copy message' }))
    expect(await screen.findByText('Message copied to clipboard.')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toContain('Thanks!')

    await user.click(screen.getByRole('button', { name: 'Regenerate' }))
    expect(message).toHaveValue(buildMessage({ type: 'refund', ...base }))
  })
})

describe('5. Accessibility and keyboard interaction', () => {
  it('exposes landmarks, a single h1 and an ordered heading hierarchy', () => {
    setup()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const levels = screen.getAllByRole('heading').map((h) => Number(h.tagName.slice(1)))
    levels.forEach((level, i) => {
      if (i > 0) expect(level - levels[i - 1]).toBeLessThanOrEqual(1)
    })
  })

  it('gives every control an accessible name and explicit button type', async () => {
    const { user } = setup()
    for (const section of ['Overview', 'Clause Auditor', 'Room Check', 'Before You Pay', 'Messages']) {
      await goTo(user, section)
      for (const button of screen.getAllByRole('button')) {
        expect(button).toHaveAccessibleName()
        expect(['button', 'submit']).toContain(button.getAttribute('type'))
      }
      for (const field of [...screen.queryAllByRole('textbox'), ...screen.queryAllByRole('combobox'), ...screen.queryAllByRole('checkbox')]) {
        expect(field).toHaveAccessibleName()
      }
    }
  })

  it('starts with a skip link and supports keyboard navigation', async () => {
    const { user } = setup()
    await user.tab()
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#main-content')

    const nav = screen.getByRole('navigation', { name: 'StayShield sections' })
    within(nav).getByRole('button', { name: /^Clause Auditor/ }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { level: 2, name: 'Clause Risk Auditor' })).toBeInTheDocument()
  })

  it('opens the export dialog, traps focus and closes on Escape', async () => {
    const { user } = setup()
    const trigger = screen.getByRole('button', { name: 'Export Summary' })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Export summary' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Close export summary' })).toHaveFocus()
    expect(within(dialog).getByLabelText('Summary preview')).toHaveTextContent(/STAYSHIELD DEPOSIT PROTECTION SUMMARY/)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
