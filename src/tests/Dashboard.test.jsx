import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'

import Dashboard from '../pages/Dashboard.jsx'

vi.mock('../utils.js', () => ({
  formatDate: (date) => date,
  formatMoney: (amount) => `£${Number(amount).toFixed(2)}`,
  formatStatus: (status) => status,
}))

describe('Dashboard page', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows revenue from completed appointments last month', async () => {
    const today = new Date()
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 15, 12).toISOString()
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 15, 12).toISOString()

    const appointments = [
      {
        id: 1,
        appointment_date: lastMonth,
        status: 'completed',
        total_cost: 120,
        customer: { full_name: 'Test Customer' },
        vehicle: { registration: 'TEST123' },
      },
      {
        id: 2,
        appointment_date: lastMonth,
        status: 'scheduled',
        total_cost: 60,
        customer: { full_name: 'Another Customer' },
        vehicle: { registration: 'TEST456' },
      },
      {
        id: 3,
        appointment_date: thisMonth,
        status: 'completed',
        total_cost: 200,
        customer: { full_name: 'Current Customer' },
        vehicle: { registration: 'TEST789' },
      },
    ]

    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url === '/api/health') {
        return { ok: true, json: async () => ({ database: 'connected' }) }
      }
      if (url === '/api/appointments') {
        return { ok: true, json: async () => appointments }
      }
      if (url === '/api/mechanics' || url.startsWith('/api/parts')) {
        return { ok: true, json: async () => [] }
      }
      return { ok: false, json: async () => ({}) }
    }))

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Revenue last month')).toBeInTheDocument()
    expect(screen.getByText('£120.00')).toBeInTheDocument()
  })
})
