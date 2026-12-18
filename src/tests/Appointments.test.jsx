import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import Appointments from '../pages/Appointments'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
    getData: vi.fn(),
    sendData: vi.fn(),
    formatDate: vi.fn((date) => date),
    formatMoney: vi.fn((amount) => `£${Number(amount || 0).toFixed(2)}`),
    formatStatus: vi.fn((status) => status),
    statuses: ['scheduled', 'in_progress', 'completed', 'cancelled'],
}))

const currentYear = new Date().getFullYear()

const customersTest = [
    {
        id: 1,
        full_name: 'James Brown',
        email: 'james@gmail.com',
        phone: '07668123639',
        address: '123 Richmond Street',
    },
    {
        id: 2,
        full_name: 'John Andy',
        email: 'john@hotmail.com',
        phone: '07882553764',
        address: '82 Window Street',
    },
]

const vehiclesTest = [
    {
        id: 1,
        customer_id: 1,
        registration_number: 'BU13 HUB',
        make: 'Toyota',
        model: 'Corolla',
        manufacture_year: currentYear - 2,
        odometer: 68831,
    },
    {
        id: 2,
        customer_id: 2,
        registration_number: 'BH21 BHO',
        make: 'Ford',
        model: 'Focus',
        manufacture_year: currentYear - 5,
        odometer: 89421,
    },
    {
        id: 3,
        customer_id: 1,
        registration_number: 'RR15 ROL',
        make: 'Rolls Royce',
        model: 'Phantom',
        manufacture_year: currentYear - 15,
        odometer: 189134,
    },
]

const servicesTest = [
    { id: 1, name: 'Oil change', standard_cost: 40, is_offered: true },
    { id: 2, name: 'Wheel alignment', standard_cost: 30, is_offered: true },
    { id: 3, name: 'Old service', standard_cost: 20, is_offered: false },
]

const appointmentsTest = [
    {
        id: 1,
        customer_id: 1,
        vehicle_id: 1,
        appointment_date: '2026-11-02T10:00:00',
        status: 'completed',
        appointment_type: 'mot',
        notes: null,
        customer: { full_name: 'James Brown' },
        vehicle: { registration: 'BU13 HUB', make: 'Toyota', model: 'Corolla' },
    },
    {
        id: 2,
        customer_id: 2,
        vehicle_id: 2,
        appointment_date: '2026-11-09T14:30:00',
        status: 'scheduled',
        appointment_type: 'service',
        services: ['Oil change'],
        notes: null,
        customer: { full_name: 'John Andy' },
        vehicle: { registration: 'BH21 BHO', make: 'Ford', model: 'Focus' },
    },
]

// describe groups related tests together (These tests are for the appointments)
describe('Appointments Page Tests', () => {
    // runs before each test
    beforeEach(() => {
        // clears information from previous mock function calls
        vi.clearAllMocks()
        // returns the test data whenever the page requests it
        getData.mockImplementation(async (url) => {
            if (url === '/api/appointments') return [...appointmentsTest]
            if (url === '/api/customers') return [...customersTest]
            if (url === '/api/vehicles') return [...vehiclesTest]
            if (url === '/api/services') return [...servicesTest]
            return []
        })

        // pretends an api request was successful
        sendData.mockResolvedValue({
            id: 3,
            customer_id: 1,
            vehicle_id: 1,
            appointment_date: '2026-12-01T10:00:00',
            status: 'scheduled',
            appointment_type: 'mot',
            service_ids: [],
            notes: null,
            customer: { full_name: 'James Brown' },
            vehicle: { registration: 'BU13 HUB', make: 'Toyota', model: 'Corolla' },
        })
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

    render(<Appointments />)

    expect(screen.getByText('Loading appointments...')).toBeInTheDocument()
    })



    // Test 2
    it('It displays all appointments', async () => {
    render(<Appointments />)

    expect(await screen.findByText('James Brown')).toBeInTheDocument()
    expect(screen.getByText('John Andy')).toBeInTheDocument()
    expect(screen.getByText('BU13 HUB')).toBeInTheDocument()
    expect(screen.getByText('BH21 BHO')).toBeInTheDocument()
    })



    // Test 3
    it('It displays the service booked for each appointment', async () => {
    render(<Appointments />)

    // older appointments without services still show their original type
    expect(await screen.findByText('MOT (£60)')).toBeInTheDocument()
    expect(screen.getByText('Oil change')).toBeInTheDocument()
    })



    // Test 4
    it('It allows appointments to be searched by customer name', async () => {
    render(<Appointments />)

    const searchInput = await screen.findByPlaceholderText('Customer, registration, or model')

    fireEvent.change(searchInput, { target: { value: 'James' } })

    expect(screen.getByText('James Brown')).toBeInTheDocument()
    expect(screen.queryByText('John Andy')).not.toBeInTheDocument()
    })



    // Test 5
    it('It allows appointments to be searched by vehicle registration', async () => {
    render(<Appointments />)

    const searchInput = await screen.findByPlaceholderText('Customer, registration, or model')

    fireEvent.change(searchInput, { target: { value: 'BH21 BHO' } })

    expect(screen.getByText('John Andy')).toBeInTheDocument()
    expect(screen.queryByText('James Brown')).not.toBeInTheDocument()
    })



    // Test 6
    it('It allows appointments to be searched by vehicle model', async () => {
    render(<Appointments />)

    const searchInput = await screen.findByPlaceholderText('Customer, registration, or model')

    fireEvent.change(searchInput, { target: { value: 'Corolla' } })

    expect(screen.getByText('James Brown')).toBeInTheDocument()
    expect(screen.queryByText('John Andy')).not.toBeInTheDocument()
    })



    // Test 7
    it('It allows appointments to be filtered by status', async () => {
    render(<Appointments />)

    await screen.findByText('James Brown')

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'scheduled' } })

    expect(screen.getByText('John Andy')).toBeInTheDocument()
    expect(screen.queryByText('James Brown')).not.toBeInTheDocument()
    })


    // Test 8
    it('It saves a changed appointment status', async () => {
    const updatedAppointment = { ...appointmentsTest[0], status: 'in_progress' }
    sendData.mockResolvedValue(updatedAppointment)

    render(<Appointments />)

    await screen.findByText('James Brown')
    fireEvent.change(screen.getByDisplayValue('completed'), {
        target: { value: 'in_progress' },
    })

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments/1', 'PATCH', {
            status: 'in_progress',
        })
    })

    expect(screen.getByDisplayValue('in_progress')).toBeInTheDocument()
    })



    // Test 9
    it('It displays a message when no appointments are found', async () => {
    render(<Appointments />)

    const searchInput = await screen.findByPlaceholderText('Customer, registration, or model')

    fireEvent.change(searchInput, { target: { value: 'Unknown' } })

    expect(screen.getByText('No appointments found.')).toBeInTheDocument()
    })



    // Test 10
    it('It opens the new appointment form', async () => {
    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))

    expect(screen.getByRole('heading', { name: 'New appointment' })).toBeInTheDocument()
    expect(screen.getByText('New customer details')).toBeInTheDocument()
    expect(screen.getByText('Vehicle details')).toBeInTheDocument()
    expect(screen.getByLabelText('Service')).toBeInTheDocument()
    })

    it('It shows only the offered services in the service dropdown', async () => {
    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))

    expect(screen.getByRole('option', { name: 'Oil change — £40.00' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Wheel alignment — £30.00' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Old service — £20.00' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'MOT (£60)' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Service (£120)' })).not.toBeInTheDocument()
    })



    // Test 11
    it('It closes the new appointment form', async () => {
    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))
    fireEvent.click(screen.getByText('Close form'))

    expect(screen.queryByRole('heading', { name: 'New appointment' })).not.toBeInTheDocument()
    })



    // Test 12
    it('It displays only the vehicles belonging to the chosen customer', async () => {
    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))

    fireEvent.change(screen.getByLabelText('Customer'), { target: { value: '1' } })

    expect(screen.getByRole('option', { name: 'BU13 HUB — Toyota Corolla' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'RR15 ROL — Rolls Royce Phantom' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'BH21 BHO — Ford Focus' })).not.toBeInTheDocument()
    expect(screen.queryByText('New customer details')).not.toBeInTheDocument()
    })



    // Test 13
    it('It allows an appointment to be booked for an existing customer and vehicle', async () => {
    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))

    fireEvent.change(screen.getByLabelText('Customer'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Vehicle'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2026-12-01T10:00' } })

    fireEvent.click(screen.getByText('Book appointment'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/appointments', 'POST', {
            customer_id: 1,
            vehicle_id: 1,
            appointment_date: new Date('2026-12-01T10:00').toISOString(),
            service_ids: [2],
            notes: null,
        })
    })

    // only the appointment is saved because the customer and vehicle already exist
    expect(sendData).toHaveBeenCalledTimes(1)
    })



    // Test 14
    it('It allows an appointment to be booked for a new customer and vehicle', async () => {
    sendData.mockImplementation(async (url) => {
        if (url === '/api/customers') return { id: 10, full_name: 'Sarah Lee' }
        if (url === '/api/vehicles') {
            return { id: 20, customer_id: 10, registration: 'SL24 LEE', make: 'Kia', model: 'Picanto' }
        }
        return {
            id: 3,
            customer_id: 10,
            vehicle_id: 20,
            appointment_date: '2026-12-01T10:00:00',
            status: 'scheduled',
            appointment_type: 'service',
            service_ids: [],
            notes: null,
            customer: { full_name: 'Sarah Lee' },
            vehicle: { registration: 'SL24 LEE', make: 'Kia', model: 'Picanto' },
        }
    })

    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Sarah Lee' } })
    fireEvent.change(screen.getByLabelText('Registration'), { target: { value: 'SL24 LEE' } })
    fireEvent.change(screen.getByLabelText('Make'), { target: { value: 'Kia' } })
    fireEvent.change(screen.getByLabelText('Model'), { target: { value: 'Picanto' } })
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2026-12-01T10:00' } })

    fireEvent.click(screen.getByText('Book appointment'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/customers', 'POST', {
            full_name: 'Sarah Lee',
            email: null,
            phone: null,
            address: null,
        })
    })

    expect(sendData).toHaveBeenCalledWith('/api/vehicles', 'POST', {
        customer_id: 10,
        registration_number: 'SL24 LEE',
        make: 'Kia',
        model: 'Picanto',
        year_of_manufacture: currentYear,
        current_odometer: 0,
    })

    expect(sendData).toHaveBeenCalledWith('/api/appointments', 'POST', {
        customer_id: 10,
        vehicle_id: 20,
        appointment_date: new Date('2026-12-01T10:00').toISOString(),
        service_ids: [1],
        notes: null,
    })

    expect(await screen.findByText('Sarah Lee')).toBeInTheDocument()
    })



    // Test 15
    it('displays an error when appointment data cannot be loaded', async () => {
    getData.mockRejectedValue(new Error('Network error'))

    render(<Appointments />)

    expect(await screen.findByText('Could not load appointment data.')).toBeInTheDocument()
    })



    // Test 16
    it('displays an error when an appointment cannot be booked', async () => {
    sendData.mockRejectedValue(new Error('Choose a vehicle owned by this customer'))

    render(<Appointments />)

    fireEvent.click(await screen.findByText('+ New appointment'))

    fireEvent.change(screen.getByLabelText('Customer'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Vehicle'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2026-12-01T10:00' } })

    fireEvent.click(screen.getByText('Book appointment'))

    expect(await screen.findByText('Choose a vehicle owned by this customer')).toBeInTheDocument()
    })
})
