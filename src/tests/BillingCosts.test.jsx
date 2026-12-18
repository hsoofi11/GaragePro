import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import BillingCosts from '../pages/BillingCosts'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
    getData: vi.fn(),
    sendData: vi.fn(),
    formatDate: vi.fn((date) => date),
    formatMoney: vi.fn((money) => `£${Number(money).toFixed(2)}`),
    formatStatus: vi.fn((status) => status),
}))

const appointmentsTest = [
    {
        id: 1,
        status: 'in_progress',
        customer: { full_name: 'James Brown' },
        vehicle: { registration: 'BU13 HUB' },
    },
    {
        id: 2,
        status: 'scheduled',
        customer: { full_name: 'John Andy' },
        vehicle: { registration: 'BH21 BHO' },
    },
]

const partsTest = [
    {
        id: 1,
        name: 'Brake pads',
        part_number: 'BP-100',
        unit_price: 30,
        stock_quantity: 5,
    },
    {
        id: 2,
        name: 'Oil filter',
        part_number: 'OF-200',
        unit_price: 12,
        stock_quantity: 0,
    },
]

const mechanicsTest = [
    {
        id: 1,
        full_name: 'Alastair Reid',
        hourly_rate: 25,
    },
    {
        id: 2,
        full_name: 'Billy Brown',
        hourly_rate: 45,
    },
]

// MOT £60 + labour (2 x £25) £50 + parts (2 x £30) £60 + overhead £10 = £180
const costsTest = {
    appointment_id: 1,
    customer_name: 'James Brown',
    vehicle_registration: 'BU13 HUB',
    appointment_date: '2026-11-02T10:00:00',
    status: 'in_progress',
    appointment_type: 'mot',
    appointment_type_cost: 60,
    overhead: 10,
    service_items: [],
    service_total: 0,
    labour_items: [
        {
            id: 1,
            mechanic_id: 1,
            name: 'Alastair Reid',
            hours_worked: 2,
            hourly_rate: 25,
        },
    ],
    part_items: [
        {
            id: 1,
            name: 'Brake pads',
            part_number: 'BP-100',
            quantity: 2,
            unit_price: 30,
        },
    ],
}

// shows the costs for the first appointment
async function chooseFirstAppointment() {
    await screen.findByRole('option', { name: 'APT-001 — James Brown — BU13 HUB' })

    fireEvent.change(screen.getByLabelText('Appointment'), { target: { value: '1' } })

    await screen.findByText('Mechanics worked')
}

// describe groups related tests together (These tests are for billing and costs)
describe('Billing & Costs Page Tests', () => {
    // runs before each test
    beforeEach(() => {
        // clears information from previous mock function calls
        vi.clearAllMocks()
        // returns the test data whenever the page requests it
        getData.mockImplementation(async (url) => {
            if (url === '/api/appointments') return [...appointmentsTest]
            if (url === '/api/parts') return [...partsTest]
            if (url === '/api/mechanics') return [...mechanicsTest]
            if (url === '/api/appointments/1/costs') return structuredClone(costsTest)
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

    render(<BillingCosts />)

    expect(screen.getByText('Loading appointments...')).toBeInTheDocument()
    })



    // Test 2
    it('It displays all appointments to choose from', async () => {
    render(<BillingCosts />)

    expect(await screen.findByRole('option', { name: 'APT-001 — James Brown — BU13 HUB' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'APT-002 — John Andy — BH21 BHO' })).toBeInTheDocument()
    })



    // Test 3
    it('It allows appointments to be searched by customer name', async () => {
    render(<BillingCosts />)

    const searchInput = await screen.findByPlaceholderText('For example: 12, Alex, or AB12 CDE')

    fireEvent.change(searchInput, { target: { value: 'John' } })

    expect(screen.getByRole('option', { name: 'APT-002 — John Andy — BH21 BHO' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'APT-001 — James Brown — BU13 HUB' })).not.toBeInTheDocument()
    })



    // Test 4
    it('It allows appointments to be searched by appointment number', async () => {
    render(<BillingCosts />)

    const searchInput = await screen.findByPlaceholderText('For example: 12, Alex, or AB12 CDE')

    fireEvent.change(searchInput, { target: { value: 'APT-001' } })

    expect(screen.getByRole('option', { name: 'APT-001 — James Brown — BU13 HUB' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'APT-002 — John Andy — BH21 BHO' })).not.toBeInTheDocument()
    })



    // Test 5
    it('It displays the appointment details when an appointment is chosen', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(getData).toHaveBeenCalledWith('/api/appointments/1/costs')
    expect(screen.getByText('APT-001')).toBeInTheDocument()
    expect(screen.getByText('James Brown — BU13 HUB')).toBeInTheDocument()
    expect(screen.getByText('MOT')).toBeInTheDocument()
    })



    // Test 6
    it('It displays the mechanics who worked on the appointment', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(screen.getByText('Alastair Reid')).toBeInTheDocument()
    expect(screen.getByLabelText('Hours for Alastair Reid')).toHaveValue(2)
    expect(screen.getAllByText('£50.00').length).toBeGreaterThan(0)
    })



    // Test 7
    it('It displays the parts used on the appointment', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(screen.getByText('BP-100')).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity for Brake pads')).toHaveValue(2)
    expect(screen.getAllByText('£60.00').length).toBeGreaterThan(0)
    })



    // Test 8
    it('It displays the total appointment cost', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(screen.getByText('Total appointment cost')).toBeInTheDocument()
    expect(screen.getByText('£180.00')).toBeInTheDocument()
    })

    it('hides the fixed cost line when the saved cost is zero', async () => {
    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return [...appointmentsTest]
        if (url === '/api/parts') return [...partsTest]
        if (url === '/api/mechanics') return [...mechanicsTest]
        if (url === '/api/appointments/1/costs') {
            return { ...structuredClone(costsTest), appointment_type: 'service', appointment_type_cost: 0 }
        }
        return []
    })

    render(<BillingCosts />)
    await chooseFirstAppointment()

    expect(screen.queryByText('Service fixed cost')).not.toBeInTheDocument()
    })

    it('saves the final bill and completes the appointment', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()
    fireEvent.change(screen.getByLabelText('Appointment overhead'), { target: { value: '15' } })
    fireEvent.change(screen.getByLabelText('Hours for Alastair Reid'), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save final bill' }))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1/mechanics/1', 'PATCH', {
            hours_worked: 3,
            hourly_rate: 25,
        })
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1/overhead', 'PATCH', {
            overhead_cost: 15,
        })
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1', 'PATCH', {
            status: 'completed',
        })
    })

    expect(await screen.findByText('Bill saved. Find it under Saved bills if you need to edit it later.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Saved bills \(1\)/ })).toBeInTheDocument()
    expect(screen.getByLabelText('Appointment')).toHaveValue('')
    expect(screen.getByRole('option', { name: 'APT-001 — James Brown — BU13 HUB' })).toBeInTheDocument()
    })

    it('lets a saved bill be opened for editing', async () => {
    const savedAppointments = [
        { ...appointmentsTest[0], status: 'completed' },
        appointmentsTest[1],
    ]
    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return savedAppointments
        if (url === '/api/parts') return [...partsTest]
        if (url === '/api/mechanics') return [...mechanicsTest]
        if (url === '/api/appointments/1/costs') return { ...structuredClone(costsTest), status: 'completed' }
        return []
    })

    render(<BillingCosts />)

    fireEvent.click(await screen.findByRole('button', { name: /Saved bills \(1\)/ }))
    await chooseFirstAppointment()

    expect(screen.getByRole('button', { name: 'Save changes to saved bill' })).toBeInTheDocument()
    })

    it('includes extra services in the appointment total', async () => {
    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return [...appointmentsTest]
        if (url === '/api/parts') return [...partsTest]
        if (url === '/api/mechanics') return [...mechanicsTest]
        if (url === '/api/appointments/1/costs') {
            return {
                ...structuredClone(costsTest),
                service_items: [{ id: 4, name: 'Oil change', cost: 40 }],
                service_total: 40,
            }
        }
        return []
    })

    render(<BillingCosts />)
    await chooseFirstAppointment()

    expect(screen.getByText('Oil change')).toBeInTheDocument()
    expect(screen.getAllByText('£40.00').length).toBeGreaterThan(0)
    expect(screen.getByText('£220.00')).toBeInTheDocument()
    })



    // Test 9
    it('It updates the total when the hours worked are changed', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    fireEvent.change(screen.getByLabelText('Hours for Alastair Reid'), { target: { value: '4' } })

    // labour is now 4 x £25 = £100, so the total goes up by £50
    expect(screen.getByText('£230.00')).toBeInTheDocument()
    })



    // Test 10
    it('It saves a change to a mechanic\'s hours', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    fireEvent.change(screen.getByLabelText('Hours for Alastair Reid'), { target: { value: '3' } })

    fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[0])

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1/mechanics/1', 'PATCH', {
            hours_worked: 3,
            hourly_rate: 25,
        })
    })

    expect(await screen.findByText('Saved. The total has been updated.')).toBeInTheDocument()
    })



    // Test 11
    it('It saves a change to the overhead', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    fireEvent.change(screen.getByLabelText('Appointment overhead'), { target: { value: '15' } })

    const saveButtons = screen.getAllByRole('button', { name: 'Save' })

    fireEvent.click(saveButtons[saveButtons.length - 1])

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1/overhead', 'PATCH', {
            overhead_cost: 15,
        })
    })
    })



    // Test 12
    it('It allows a mechanic to be added to an appointment', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    fireEvent.change(screen.getByLabelText('Mechanic'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Hours worked'), { target: { value: '3' } })

    fireEvent.click(screen.getByRole('button', { name: 'Add mechanic' }))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1/mechanics', 'POST', {
            mechanic_id: 2,
            hours_worked: 3,
        })
    })

    expect(await screen.findByText('Mechanic added to this appointment.')).toBeInTheDocument()
    })



    // Test 13
    it('It does not allow the same mechanic to be added twice', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(screen.getByRole('option', { name: 'Billy Brown — £45.00 per hour' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Alastair Reid — £25.00 per hour' })).not.toBeInTheDocument()
    })



    // Test 14
    it('It allows a part to be added to an appointment', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    fireEvent.change(screen.getByLabelText('Part'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '2' } })

    fireEvent.click(screen.getByRole('button', { name: 'Add to appointment' }))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1/parts', 'POST', {
            part_id: 1,
            quantity: 2,
        })
    })

    expect(await screen.findByText('Added to this appointment.')).toBeInTheDocument()
    })



    // Test 15
    it('It does not allow parts that are out of stock to be chosen', async () => {
    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(screen.getByRole('option', { name: 'Oil filter (OF-200) — £12.00 (0 in stock)' })).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Brake pads (BP-100) — £30.00 (5 in stock)' })).toBeEnabled()
    })



    // Test 16
    it('It displays a message when no mechanics or parts have been added', async () => {
    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return [...appointmentsTest]
        if (url === '/api/parts') return [...partsTest]
        if (url === '/api/mechanics') return [...mechanicsTest]
        if (url === '/api/appointments/1/costs') return { ...costsTest, labour_items: [], part_items: [] }
        return []
    })

    render(<BillingCosts />)

    await chooseFirstAppointment()

    expect(screen.getByText('No mechanics assigned.')).toBeInTheDocument()
    expect(screen.getByText('No parts used.')).toBeInTheDocument()
    })



    // Test 17
    it('displays an error when appointments cannot be loaded', async () => {
    getData.mockRejectedValue(new Error('Request failed: /api/appointments'))

    render(<BillingCosts />)

    expect(await screen.findByText('Request failed: /api/appointments')).toBeInTheDocument()
    })



    // Test 18
    it('displays an error when a cost change cannot be saved', async () => {
    sendData.mockRejectedValue(new Error('Hours worked cannot be negative'))

    render(<BillingCosts />)

    await chooseFirstAppointment()

    fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[0])

    expect(await screen.findByText('Hours worked cannot be negative')).toBeInTheDocument()
    })
})
