'use client'

import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { createDefaultState } from '../data/defaults'
import { createSampleState } from '../data/sampleCase'
import type { AppState, CaseTerms, InspectionStatus } from '../types'
import { hashText } from '../utils/clauseAuditor'
import { clearState, getStorage, loadState, saveState } from '../utils/storage'

type Action =
  | { type: 'replace'; state: AppState }
  | { type: 'setTerms'; terms: Partial<CaseTerms> }
  | { type: 'setAgreement'; text: string }
  | { type: 'toggleResolved'; id: string }
  | { type: 'setInspectionStatus'; id: string; status: InspectionStatus }
  | { type: 'setInspectionNote'; id: string; note: string }
  | { type: 'addInspectionItem'; area: string; label: string; note: string }
  | { type: 'removeInspectionItem'; id: string }
  | { type: 'toggleChecklist'; id: string }

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'replace':
      return action.state
    case 'setTerms':
      return { ...state, terms: { ...state.terms, ...action.terms } }
    case 'setAgreement':
      return { ...state, agreementText: action.text }
    case 'toggleResolved':
      return {
        ...state,
        resolvedClauseIds: state.resolvedClauseIds.includes(action.id)
          ? state.resolvedClauseIds.filter((id) => id !== action.id)
          : [...state.resolvedClauseIds, action.id],
      }
    case 'setInspectionStatus':
      return {
        ...state,
        inspection: state.inspection.map((item) => (item.id === action.id ? { ...item, status: action.status } : item)),
      }
    case 'setInspectionNote':
      return {
        ...state,
        inspection: state.inspection.map((item) => (item.id === action.id ? { ...item, note: action.note } : item)),
      }
    case 'addInspectionItem': {
      const existing = new Set(state.inspection.map((item) => item.id))
      let id = `custom-${hashText(`${action.area}|${action.label}|${state.inspection.length}`)}`
      let suffix = 1
      while (existing.has(id)) {
        id = `${id}-${suffix}`
        suffix += 1
      }
      return {
        ...state,
        inspection: [
          ...state.inspection,
          { id, area: action.area, label: action.label, note: action.note, status: action.note ? 'damaged' : 'pending' },
        ],
      }
    }
    case 'removeInspectionItem':
      return { ...state, inspection: state.inspection.filter((item) => item.id !== action.id) }
    case 'toggleChecklist':
      return {
        ...state,
        checklist: state.checklist.map((item) => (item.id === action.id ? { ...item, done: !item.done } : item)),
      }
  }
}

export function useStayShieldState() {
  const [state, dispatch] = useReducer(reducer, undefined, createDefaultState)
  const [formVersion, setFormVersion] = useState(0)
  const [storageNotice, setStorageNotice] = useState<string | null>(null)
  const hydrated = useRef(false)

  useEffect(() => {
    const result = loadState(getStorage())
    if (result.status === 'ok') {
      dispatch({ type: 'replace', state: result.state })
      setFormVersion((v) => v + 1)
    } else if (result.status === 'invalid') {
      setStorageNotice('Saved data could not be read, so a fresh case was started.')
    }
    hydrated.current = true
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    if (!saveState(getStorage(), state)) {
      setStorageNotice('Changes could not be saved in this browser. They will be lost on refresh.')
    }
  }, [state])

  const loadSample = useCallback(() => {
    dispatch({ type: 'replace', state: createSampleState() })
    setFormVersion((v) => v + 1)
  }, [])

  const reset = useCallback(() => {
    clearState(getStorage())
    dispatch({ type: 'replace', state: createDefaultState() })
    setFormVersion((v) => v + 1)
    setStorageNotice(null)
  }, [])

  return { state, dispatch, loadSample, reset, formVersion, storageNotice, dismissNotice: () => setStorageNotice(null) }
}

export type StayShieldDispatch = ReturnType<typeof useStayShieldState>['dispatch']
