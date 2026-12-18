import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import Inspections from '../pages/Inspections'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
    getData: vi.fn(),
    sendData: vi.fn(),
    formatDate: vi.fn((date) => date),
}))

const appointmentsTest = [
    {
        id: 1,
        appointment_date: '2026-11-02T10:00:00',
        vehicle: { registration: 'BU13 HUB' },
    },
    {
        id: 2,
        appointment_date: '2026-11-09T14:30:00',
        vehicle: { registration: 'BH21 BHO' },
    },
]

const vehiclesTest = [
    {
        id: 1,
        registration: 'BU13 HUB',
    },
    {
        id: 2,
        registration: 'BH21 BHO',
    },
]

const inspectionsTest = [
    {
        id: 1,
        appointment_id: 1,
        vehicle_id: 1,
        appointment_date: '2026-11-02T10:00:00',
        registration: 'BU13 HUB',
        mechanic: 'Alastair Reid',
        result: 'advisory',
        odometer: 68831,
        emissions_status: 'passed',
        tyre_wear: 35,
        brake_pad_wear: 20,
        suspension_lifetime_months: 24,
        exhaust_condition: 'good',
        bodywork_condition: 'advisory',
        notes: 'Front tyres close to limit',
    },
    {
        id: 2,
        appointment_id: 2,
        vehicle_id: 2,
        appointment_date: '2026-11-09T14:30:00',
        registration: 'BH21 BHO',
        mechanic: 'Billy Brown',
        result: 'passed',
        odometer: 89421,
        emissions_status: 'passed',
        tyre_wear: 10,
        brake_pad_wear: 15,
        suspension_lifetime_months: 36,
        exhaust_condition: 'good',
        bodywork_condition: 'good',
        notes: null,
    },
    {
        id: 3,
        appointment_id: 1,
        vehicle_id: 1,
        appointment_date: '2026-10-01T09:00:00',
        registration: 'BU13 HUB',
        mechanic: 'Marie White',
        result: 'failed',
        odometer: 65000,
        emissions_status: 'failed',
        tyre_wear: 80,
        brake_pad_wear: 70,
        suspension_lifetime_months: 6,
        exhaust_condition: 'poor',
        bodywork_condition: 'good',
        notes: null,
    },
]

// describe groups related tests together (These tests are for the inspections)
describe('Inspections Page Tests', () => {
    // runs before each test
    beforeEach(() => {
        // clears information from previous mock function calls
        vi.clearAllMocks()
        // returns the test data whenever the page requests it
        getData.mockImplementation(async (url) => {
            if (url === '/api/appointments') return [...appointmentsTest]
            if (url === '/api/vehicles') return [...vehiclesTest]
            if (url === '/api/inspections') return [...inspectionsTest]
            return []
        })

        // pretends an api request was successful
        sendData.mockResolvedValue({ ...inspectionsTest[0] })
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

    render(<Inspections />)

    expect(screen.getByText('Loading inspections...')).toBeInTheDocument()
    })



    // Test 2
    it('It displays all previous inspections', async () => {
    render(<Inspections />)

    expect(await screen.findByText('Alastair Reid')).toBeInTheDocument()
    expect(screen.getByText('Billy Brown')).toBeInTheDocument()
    expect(screen.getByText('Marie White')).toBeInTheDocument()

    const inspectionsTable = screen.getByRole('table')

    expect(within(inspectionsTable).getAllByText('BU13 HUB')).toHaveLength(2)
    expect(within(inspectionsTable).getByText('BH21 BHO')).toBeInTheDocument()
    })



    // Test 3
    it('It displays the details of an inspection when selected', async () => {
    render(<Inspections />)

    fireEvent.click((await screen.findAllByText('View'))[0])

    expect(screen.getByRole('heading', { name: 'Inspection details' })).toBeInTheDocument()
    expect(screen.getByText('Front tyres close to limit')).toBeInTheDocument()
    expect(screen.getByText('Tyre wear:')).toBeInTheDocument()
    })



    // Test 4
    it('It closes the inspection details', async () => {
    render(<Inspections />)

    fireEvent.click((await screen.findAllByText('View'))[0])
    fireEvent.click(screen.getByText('Close'))

    expect(screen.queryByRole('heading', { name: 'Inspection details' })).not.toBeInTheDocument()
    })



    // Test 5
    it('It allows inspections to be filtered by vehicle', async () => {
    render(<Inspections />)

    await screen.findByText('Alastair Reid')

    fireEvent.change(screen.getByLabelText('Show vehicle history'), { target: { value: '2' } })

    expect(screen.getByText('Billy Brown')).toBeInTheDocument()
    expect(screen.queryByText('Alastair Reid')).not.toBeInTheDocument()
    expect(screen.queryByText('Marie White')).not.toBeInTheDocument()
    })



    // Test 6
    it('It displays the history of a vehicle from its row', async () => {
    render(<Inspections />)

    await screen.findByText('Alastair Reid')

    // Click the vehicle history button for the first vehicle (BU13 HUB)
    fireEvent.click(screen.getAllByText('Vehicle history')[0])

    expect(screen.getByText('Alastair Reid')).toBeInTheDocument()
    expect(screen.getByText('Marie White')).toBeInTheDocument()
    expect(screen.queryByText('Billy Brown')).not.toBeInTheDocument()
    })



    // Test 7
    it('It displays a message when no inspections are found', async () => {
    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return [...appointmentsTest]
        if (url === '/api/vehicles') return [...vehiclesTest]
        return []
    })

    render(<Inspections />)

    expect(await screen.findByText('No inspections found.')).toBeInTheDocument()
    })



    // Test 8
    it('It opens the new inspection form', async () => {
    render(<Inspections />)

    fireEvent.click(await screen.findByText('+ New inspection'))

    expect(screen.getByRole('heading', { name: 'New inspection' })).toBeInTheDocument()
    expect(screen.getByLabelText('Odometer reading (miles)')).toBeInTheDocument()
    expect(screen.getByText('Save inspection')).toBeInTheDocument()
    })



    // Test 9
    it('It displays the vehicle of the chosen appointment', async () => {
    render(<Inspections />)

    fireEvent.click(await screen.findByText('+ New inspection'))

    fireEvent.change(screen.getByLabelText('Appointment'), { target: { value: '2' } })

    expect(screen.getByText('Vehicle: BH21 BHO')).toBeInTheDocument()
    })



    // Test 10
    it('It allows a new inspection to be saved', async () => {
    // returns the new inspection with its own id like the backend does
    sendData.mockResolvedValue({ ...inspectionsTest[0], id: 4, mechanic: 'Kim Jones' })

    render(<Inspections />)

    fireEvent.click(await screen.findByText('+ New inspection'))

    fireEvent.change(screen.getByLabelText('Appointment'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Odometer reading (miles)'), { target: { value: '45000' } })

    fireEvent.click(screen.getByText('Save inspection'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/inspections', 'POST', {
            appointment_id: 1,
            odometer: 45000,
            emissions_status: 'passed',
            tyre_wear: 0,
            brake_pad_wear: 0,
            suspension_lifetime_months: 0,
            exhaust_condition: 'good',
            bodywork_condition: 'good',
            result: 'passed',
            notes: null,
        })
    })

    expect(await screen.findByText('Kim Jones')).toBeInTheDocument()
    })



    // Test 11
    it('It allows an existing inspection to be edited', async () => {
    render(<Inspections />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    expect(screen.getByRole('heading', { name: 'Edit inspection' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('68831')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Front tyres close to limit')).toBeInTheDocument()
    expect(screen.getByText('Update inspection')).toBeInTheDocument()
    })



    // Test 12
    it('It saves changes to an existing inspection', async () => {
    render(<Inspections />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    fireEvent.change(screen.getByLabelText('Overall result'), { target: { value: 'failed' } })

    fireEvent.click(screen.getByText('Update inspection'))

    await waitFor(() => {
        expect(sendData).toHaveBeenCalledWith('/api/inspections/1', 'PATCH', {
            appointment_id: 1,
            odometer: 68831,
            emissions_status: 'passed',
            tyre_wear: 35,
            brake_pad_wear: 20,
            suspension_lifetime_months: 24,
            exhaust_condition: 'good',
            bodywork_condition: 'advisory',
            result: 'failed',
            notes: 'Front tyres close to limit',
        })
    })
    })



    // Test 13
    it('displays an error when inspection data cannot be loaded', async () => {
    getData.mockRejectedValue(new Error('Request failed: /api/inspections'))

    render(<Inspections />)

    expect(await screen.findByText('Request failed: /api/inspections')).toBeInTheDocument()
    })



    // Test 14
    it('displays an error when an inspection cannot be saved', async () => {
    sendData.mockRejectedValue(new Error('Appointment not found'))

    render(<Inspections />)

    fireEvent.click((await screen.findAllByText('Edit'))[0])

    fireEvent.click(screen.getByText('Update inspection'))

    expect(await screen.findByText('Appointment not found')).toBeInTheDocument()
    })
})
