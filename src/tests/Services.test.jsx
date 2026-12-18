import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import Services from '../pages/Services'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
    getData: vi.fn(),
    sendData: vi.fn(),
    formatMoney: vi.fn((money) => `£${Number(money).toFixed(2)}`),
}))

const servicesTest = [
    {
        id: 1,
        name: 'MOT test',
        category: 'Tests',
        description: null,
        standard_cost: 54.85,
        is_offered: true,
        times_used: 3,
    },
    {
        id: 2,
        name: 'Oil change',
        category: 'Servicing',
        description: 'Engine oil and filter',
        standard_cost: 40,
        is_offered: true,
        times_used: 0,
    },
    {
        id: 3,
        name: 'Brake check',
        category: 'Brakes',
        description: null,
        standard_cost: 25,
        is_offered: false,
        times_used: 1,
    },
    {
        id: 4,
        name: 'Full service',
        category: 'Servicing',
        description: null,
        standard_cost: 150,
        is_offered: true,
        times_used: 0,
    },
]

// describe groups related tests together (These tests are for the services)
describe('Services Page Tests', () => {
    // runs before each test
    beforeEach(() => {
        // clears information from previous mock function calls
        vi.clearAllMocks()
        // returns the test data whenever the page requests it
        getData.mockImplementation(async (url) => {
            if (url === '/api/services') return [...servicesTest]
            return []
        })

        // pretends an api request was successful
        sendData.mockResolvedValue({})
    })

    // runs after each test
    afterEach(() => {
    // renders the page again and clears the data previously used
    // this will make sure previous tests won't affect the next ones
    cleanup()
    // resets the mock function back to its original state after each test has been run
    vi.restoreAllMocks()
    })



    // Test 1
    it('It displays the loading message', () => {
    getData.mockReturnValue(new Promise(() => {}))

    render(<Services />)

    expect(screen.getByText('Loading services...')).toBeInTheDocument()
    })



    // Test 2
    it('It displays all services', async () => {
    render(<Services />)

    expect(await screen.findByText('MOT test')).toBeInTheDocument()
    expect(screen.getByText('Oil change')).toBeInTheDocument()
    expect(screen.getByText('Brake check')).toBeInTheDocument()
    expect(screen.getByText('Full service')).toBeInTheDocument()
    })



    // Test 3
    it('It displays the price, usage and status of each service', async () => {
    render(<Services />)

    const servicesTable = (await screen.findByText('MOT test')).closest('table')

    expect(within(servicesTable).getByText('£54.85')).toBeInTheDocument()
    expect(within(servicesTable).getByText('3 appointment(s)')).toBeInTheDocument()
    expect(within(servicesTable).getAllByText('Offered')).toHaveLength(3)
    expect(within(servicesTable).getByText('No longer offered')).toBeInTheDocument()
    })



    // Test 4
    it('It allows services to be searched by name', async () => {
    render(<Services />)

    const searchInput = await screen.findByPlaceholderText('Name or description')

    fireEvent.change(searchInput, { target: { value: 'Oil' } })

    expect(screen.getByText('Oil change')).toBeInTheDocument()
    expect(screen.queryByText('MOT test')).not.toBeInTheDocument()
    })



    // Test 5
    it('It allows services to be searched by description', async () => {
    render(<Services />)

    const searchInput = await screen.findByPlaceholderText('Name or description')

    fireEvent.change(searchInput, { target: { value: 'filter' } })

    expect(screen.getByText('Oil change')).toBeInTheDocument()
    expect(screen.queryByText('Full service')).not.toBeInTheDocument()
    })



    // Test 6
    it('It allows services to be filtered by category', async () => {
    render(<Services />)

    await screen.findByText('MOT test')

    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Servicing' } })

    expect(screen.getByText('Oil change')).toBeInTheDocument()
    expect(screen.getByText('Full service')).toBeInTheDocument()
    expect(screen.queryByText('MOT test')).not.toBeInTheDocument()
    expect(screen.queryByText('Brake check')).not.toBeInTheDocument()
    })



    // Test 7
    it('It allows services that are no longer offered to be shown on their own', async () => {
    render(<Services />)

    await screen.findByText('MOT test')

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'not_offered' } })

    expect(screen.getByText('Brake check')).toBeInTheDocument()
    expect(screen.queryByText('MOT test')).not.toBeInTheDocument()
    expect(screen.queryByText('Oil change')).not.toBeInTheDocument()
    })



    // Test 8
    it('It displays a message when no services are found', async () => {
    render(<Services />)

    const searchInput = await screen.findByPlaceholderText('Name or description')

    fireEvent.change(searchInput, { target: { value: 'Unknown' } })

    expect(screen.getByText('No services found.')).toBeInTheDocument()
    })



    // Test 9
    it('It displays a message when there are no services yet', async () => {
    getData.mockResolvedValue([])

    render(<Services />)

    expect(await screen.findByText('No services yet. Add the first one with "+ New service".')).toBeInTheDocument()
    })



    // Test 10
    it('It opens the new service form', async () => {
    render(<Services />)

    fireEvent.click(await screen.findByText('+ New service'))

    expect(screen.getByRole('heading', { name: 'New service' })).toBeInTheDocument()
    expect(screen.getByLabelText('Service name')).toBeInTheDocument()
    expect(screen.getByLabelText('We still offer this service')).toBeChecked()
    })



    // Test 11
    it('It allows a new service to be added', async () => {
    sendData.mockResolvedValue({
        id: 5,
        name: 'Wheel alignment',
        category: 'Tyres',
        description: null,
        standard_cost: 30,
        is_offered: true,
        times_used: 0,
    })

    render(<Services />)

    fireEvent.click(await screen.findByText('+ New service'))

    // Find the form containing the new service heading
    const serviceForm = screen.getByRole('heading', { name: 'New service' }).closest('form')

    fireEvent.change(within(serviceForm).getByLabelText('Service name'), { target: { value: 'Wheel alignment' } })
    fireEvent.change(within(serviceForm).getByLabelText('Category'), { target: { value: 'Tyres' } })
    fireEvent.change(within(serviceForm).getByLabelText('Standard price (£)'), { target: { value: '30' } })

    fireEvent.click(screen.getByText('Add service'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/services', 'POST', {
            name: 'Wheel alignment',
            category: 'Tyres',
            standard_cost: '30.00',
            description: null,
            is_offered: true,
        })
    })

    expect(await screen.findByText('Wheel alignment')).toBeInTheDocument()
    })



    // Test 12
    it('It allows an existing service to be edited', async () => {
    render(<Services />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    expect(screen.getByRole('heading', { name: 'Edit MOT test' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('MOT test')).toBeInTheDocument()
    expect(screen.getByDisplayValue('54.85')).toBeInTheDocument()
    expect(screen.getByText('Save changes')).toBeInTheDocument()
    })



    // Test 13
    it('It saves a new price for an existing service', async () => {
    // returns the updated service like the backend does
    sendData.mockResolvedValue({ ...servicesTest[0], standard_cost: 60 })

    render(<Services />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    fireEvent.change(screen.getByLabelText('Standard price (£)'), { target: { value: '60' } })

    fireEvent.click(screen.getByText('Save changes'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/services/1', 'PATCH', {
            name: 'MOT test',
            category: 'Tests',
            standard_cost: '60.00',
            description: null,
            is_offered: true,
        })
    })
    })



    // Test 14
    it('It explains that old appointments keep their price when a used service price changes', async () => {
    render(<Services />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    fireEvent.change(screen.getByLabelText('Standard price (£)'), { target: { value: '60' } })

    expect(screen.getByText(/This service is on 3 appointment\(s\)/)).toBeInTheDocument()
    expect(screen.getByText(/Only new appointments will use £60.00/)).toBeInTheDocument()
    })



    // Test 15
    it('It allows a service to be marked as no longer offered', async () => {
    // returns the updated service like the backend does
    sendData.mockResolvedValue({ ...servicesTest[0], is_offered: false })

    render(<Services />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    fireEvent.click(screen.getByLabelText('We still offer this service'))

    fireEvent.click(screen.getByText('Save changes'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/services/1', 'PATCH', {
            name: 'MOT test',
            category: 'Tests',
            standard_cost: '54.85',
            description: null,
            is_offered: false,
        })
    })

    // Brake check was already not offered, now MOT test is too
    await waitFor(() => {
        expect(screen.getAllByText('No longer offered', { selector: 'td' })).toHaveLength(2)
    })
    })



    // Test 16
    it('It does not have a delete button for services', async () => {
    render(<Services />)

    await screen.findByText('MOT test')

    expect(screen.queryByText('Delete')).not.toBeInTheDocument()
    })



    // Test 17
    it('displays an error when services cannot be loaded', async () => {
    getData.mockRejectedValue(new Error('Network error'))

    render(<Services />)

    expect(await screen.findByText('Could not load services.')).toBeInTheDocument()
    })



    // Test 18
    it('displays an error when a service cannot be saved', async () => {
    sendData.mockRejectedValue(new Error('A service with this name already exists'))

    render(<Services />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    fireEvent.click(screen.getByText('Save changes'))

    expect(await screen.findByText('A service with this name already exists')).toBeInTheDocument()
    })
})
