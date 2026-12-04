import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { createElement, type ImgHTMLAttributes } from 'react'
import { afterEach, vi } from 'vitest'

vi.mock('next/image', () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) =>
    createElement('img', { src, alt, className }),
}))

if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
}

let objectUrlCounter = 0
Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  value: vi.fn(() => `blob:stayshield/${++objectUrlCounter}`),
})
Object.defineProperty(URL, 'revokeObjectURL', { writable: true, value: vi.fn() })

if (!navigator.clipboard) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(() => Promise.resolve()), readText: vi.fn(() => Promise.resolve('')) },
  })
}

Object.defineProperty(window, 'print', { writable: true, value: vi.fn() })

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})
