import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import Parts from '../pages/Parts.jsx'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
  getData: vi.fn(),
  sendData: vi.fn(),
  formatDate: vi.fn((date) => date),
  formatMoney: vi.fn((amount) => `£${Number(amount).toFixed(2)}`),
}))

const partsTest = [
  {
    id: 1,
    part_number: 'OF-001',
    name: 'Oil filter',
    unit_price: 12.5,
    manufacture_date: '2026-01-15',
    stock_quantity: 8,
    order_status: 'in_stock',
  },
]

describe('Parts and Inventory page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getData.mockResolvedValue([...partsTest])
    sendData.mockResolvedValue({})
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('shows a loading message while parts are being fetched', () => {
    getData.mockReturnValue(new Promise(() => {}))

    render(<Parts />)

    expect(screen.getByText('Loading parts...')).toBeInTheDocument()
  })

  it('shows part details from the inventory', async () => {
    render(<Parts />)

    expect(await screen.findByText('Oil filter')).toBeInTheDocument()
    expect(screen.getByText('OF-001')).toBeInTheDocument()
    expect(screen.getByText('£12.50')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
    expect(screen.getByText('2026-01-15')).toBeInTheDocument()
  })

  it('adds a part to the inventory', async () => {
    sendData.mockResolvedValue({
      id: 2,
      part_number: 'BP-001',
      name: 'Brake pads',
      unit_price: 35,
      manufacture_date: '2026-02-10',
      stock_quantity: 4,
      order_status: 'in_stock',
    })

    render(<Parts />)

    fireEvent.change(await screen.findByLabelText('Part number'), {
      target: { value: 'BP-001' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Brake pads' },
    })
    fireEvent.change(screen.getByLabelText('Unit price (£)'), {
      target: { value: '35' },
    })
    fireEvent.change(screen.getByLabelText('Manufacture date'), {
      target: { value: '2026-02-10' },
    })
    fireEvent.change(screen.getByLabelText('Stock'), {
      target: { value: '4' },
    })
    fireEvent.click(screen.getByText('Add part'))

    await waitFor(() => {
      expect(sendData).toHaveBeenCalledWith('/api/parts', 'POST', {
        part_number: 'BP-001',
        name: 'Brake pads',
        unit_price: 35,
        manufacture_date: '2026-02-10',
        stock_quantity: 4,
        order_status: 'in_stock',
      })
    })

    expect(await screen.findByText('Brake pads')).toBeInTheDocument()
  })

  it('saves an updated order status', async () => {
    sendData.mockResolvedValue({ ...partsTest[0], order_status: 'on_order' })

    render(<Parts />)

    const partRow = (await screen.findByText('Oil filter')).closest('tr')
    fireEvent.change(within(partRow).getByRole('combobox'), {
      target: { value: 'on_order' },
    })

    await waitFor(() => {
      expect(sendData).toHaveBeenCalledWith('/api/parts/1', 'PATCH', {
        order_status: 'on_order',
      })
    })

    await waitFor(() => {
      const updatedRow = screen.getByText('Oil filter').closest('tr')
      expect(within(updatedRow).getByRole('combobox')).toHaveValue('on_order')
    })
  })

  it('shows an error when the parts list cannot be loaded', async () => {
    getData.mockRejectedValue(new Error('Network error'))

    render(<Parts />)

    expect(await screen.findByText('Could not load parts.')).toBeInTheDocument()
  })

  it('shows an error when a part cannot be saved', async () => {
    sendData.mockRejectedValue(new Error('Part number already exists'))

    render(<Parts />)

    fireEvent.change(await screen.findByLabelText('Part number'), {
      target: { value: 'BP-001' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Brake pads' },
    })
    fireEvent.change(screen.getByLabelText('Unit price (£)'), {
      target: { value: '35' },
    })
    fireEvent.change(screen.getByLabelText('Manufacture date'), {
      target: { value: '2026-02-10' },
    })
    fireEvent.click(screen.getByText('Add part'))

    expect(await screen.findByText('Part number already exists')).toBeInTheDocument()
  })
})
