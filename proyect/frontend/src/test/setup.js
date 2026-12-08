import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { resetMockDb } from '../api/mocks/data.js'

beforeEach(() => {
  resetMockDb()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})
