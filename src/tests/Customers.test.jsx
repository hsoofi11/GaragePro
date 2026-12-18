import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import Customers from '../pages/Customers'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
    getData: vi.fn(),
    sendData: vi.fn(),
    formatDate: vi.fn((date) => date),
    formatMoney: vi.fn((money) => `£${money.toFixed(2)}`),
    formatStatus: vi.fn((status) => status),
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
    {
        id: 3,
        full_name: 'Amy William',
        email: 'amy@gmail.com',
        phone: '07123775241',
        address: '831 Kelvinside Avenue',
    },
]

const vehiclesTest = [
    {
        id: 1,
        customer_id: 1,
        registration_number: 'BU13 HUB',
        make: 'Toyota',
        model: 'Corolla',
        model_range: '',
        year_of_manufacture: currentYear - 2,
        current_odometer: 68831,
    },
    {
        id: 2,
        customer_id: 2,
        registration_number: 'BH21 BHO',
        make: 'Ford',
        model: 'Focus',
        model_range: '',
        year_of_manufacture: currentYear - 5,
        current_odometer: 89421,
    },
    {
        id: 3,
        customer_id: 3,
        registration_number: 'HU89 NOL',
        make: 'Nissan',
        model: 'Micra',
        model_range: '',
        year_of_manufacture: currentYear - 10,
        current_odometer: 4313,
    },
    {
        id: 4,
        customer_id: 1,
        registration_number: 'RR15 ROL',
        make: 'Rolls Royce',
        model: 'Phantom',
        model_range: '',
        year_of_manufacture: currentYear - 15,
        current_odometer: 189134,
    },
]

const appointmentsTest = [
    {
        id: 1,
        customer_id: 1,
        appointment_date: new Date().toISOString(),
        status: 'completed',
        vehicle_id: 1,
        total_cost: 130,
        notes: '',
        vehicle: { registration: 'BU13 HUB' },
    },
    {
        id: 2,
        customer_id: 2,
        appointment_date: new Date().toISOString(),
        status: 'in_progress',
        vehicle_id: 2,
        total_cost: 2100,
        notes: '',
        vehicle: { registration: 'BH21 BHO' },
    },
    {
        id: 3,
        customer_id: 3,
        appointment_date: new Date().toISOString(),
        status: 'completed',
        vehicle_id: 3,
        total_cost: 420,
        notes: '',
        vehicle: { registration: 'HU89 NOL' },
    },
]

// describe groups related tests together (These tests are for the customers)
describe('Customers Page Tests', () => {
    // runs before each test
    beforeEach(() => {
        // clears information from previous mock function calls
        vi.clearAllMocks()
        // returns the test data whenever the page requests it
        getData.mockImplementation(async (url) => {
            if (url === '/api/customers') return [...customersTest]
            if (url === '/api/vehicles') return [...vehiclesTest]
            if (url === '/api/appointments') return [...appointmentsTest]
            return []
        })

        // pretends an api request was successful
        sendData.mockResolvedValue({})
        // pretends the user confirmed an action
        vi.spyOn(window, 'confirm').mockReturnValue(true)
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

    render(<Customers />)

    expect(screen.getByText('Loading customers...')).toBeInTheDocument()
    
    })

    
    
    // Test 2
    it('It displays all customers', async () => {
    render(<Customers />)

    expect(await screen.findByText('James Brown')).toBeInTheDocument()
    expect(screen.getByText('John Andy')).toBeInTheDocument()
    expect(screen.getByText('Amy William')).toBeInTheDocument()
    
    })



    // Test 3
    it('It displays customer contact details when selected', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    expect(screen.getAllByText('james@gmail.com')).toHaveLength(2)
    expect(screen.getAllByText('07668123639')).toHaveLength(2)
    expect(screen.getByText('123 Richmond Street')).toBeInTheDocument()

    })



    // Test 4
    it('It displays vehicles belonging to the selected customer', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    expect(screen.getAllByText('BU13 HUB').length).toBeGreaterThan(0)
    expect(screen.getByText('RR15 ROL')).toBeInTheDocument()
    expect(screen.getByText('Toyota Corolla')).toBeInTheDocument()

    })



    // Test 5
    it('It displays appointment history for a selected customer', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    expect(await screen.findByText('Appointment history')).toBeInTheDocument()
    expect(screen.getByText('£130.00')).toBeInTheDocument()

    })



    // Test 6
    it('It allows customers to be searched by name', async () => {
    render(<Customers />)

    const searchInput = await screen.findByPlaceholderText(
        'Name, email, phone or registration'
    )

    fireEvent.change(searchInput, { target: { value: 'James' } })

    expect(screen.getByText('James Brown')).toBeInTheDocument()
    expect(screen.queryByText('John Andy')).not.toBeInTheDocument()

    })



    // Test 7
    it('It allows customers to be searched by vehicle registration', async () => {
    render(<Customers />)

    const searchInput = await screen.findByPlaceholderText(
        'Name, email, phone or registration'
    )

    fireEvent.change(searchInput, { target: { value: 'BH21 BHO' } })

    expect(screen.getByText('John Andy')).toBeInTheDocument()
    expect(screen.queryByText('James Brown')).not.toBeInTheDocument()

    })



    // Test 8
    it('It displays a message when no customers are found', async () => {
    render(<Customers />)

    const searchInput = await screen.findByPlaceholderText(
        'Name, email, phone or registration'
    )

    fireEvent.change(searchInput, { target: { value: 'Unknown' } })

    expect(screen.getByText('No customers found.')).toBeInTheDocument()

    })



    // Test 9
    it('It opens the new customer form', async () => {
    render(<Customers />)

    fireEvent.click(await screen.findByText('+ New customer'))

    expect(screen.getByRole('heading', { name: 'New customer' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()

    })



    // Test 10
    it('It allows an existing customer to be edited', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])
    fireEvent.click(screen.getByText('Edit details'))

    expect(screen.getByDisplayValue('James Brown')).toBeInTheDocument()
    expect(screen.getByText('Save changes')).toBeInTheDocument()

    })



    // Test 11
    it('It allows a vehicle to be added', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])
    fireEvent.click(screen.getByText('+ Add vehicle'))

    expect(screen.getByText('Add vehicle')).toBeInTheDocument()
    expect(screen.getByLabelText('Registration')).toBeInTheDocument()

    })



    // Test 12
    it('It allows an existing vehicle to be edited', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    // Find the table containing the vehicle registration heading
    const registrationHeading = screen.getByRole('columnheader', {
        name: 'Registration',
    })

    const vehicleTable = registrationHeading.closest('table')

    const editButtons = within(vehicleTable).getAllByRole('button', {
        name: 'Edit',
    })

    fireEvent.click(editButtons[0])

    expect(screen.getByDisplayValue('BU13 HUB')).toBeInTheDocument()
    expect(screen.getByText('Save vehicle')).toBeInTheDocument()

    })



    // Test 13
    it('displays an error when customer data cannot be loaded', async () => {
    getData.mockRejectedValue(new Error('Network error'))

    render(<Customers />)

    expect(await screen.findByText('Could not load customer data.')).toBeInTheDocument()
    
    })



    // Test 14
    it('deletes a customer', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    fireEvent.click(screen.getByText('Delete customer'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/customers/1','DELETE')
    })

    })



    // Test 15
    it('deletes a vehicle', async () => {
    render(<Customers />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    const vehicleTables = screen.getAllByRole('table')
    const vehicleTable = vehicleTables[1]

    const deleteButtons = within(vehicleTable).getAllByRole('button', {
        name: 'Delete',
    })

    fireEvent.click(deleteButtons[0])

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/vehicles/1', 'DELETE')
    })
    
    })
})
