import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

import {
    LastMonthAppointments,
    MostCommonModels,
    FrequentlyReplacedParts,
    RepairsByVehicleAge,
    RepairsByOdometer,
    CommonRepairs,
    AppointmentCostSummary,
} from '../pages/ReportComponents'

import { getData } from '../utils.js'

vi.mock('../utils.js', () => ({
    getData: vi.fn(),
    formatDate: vi.fn((date) => date),
    formatMoney: vi.fn((money) => `£${money.toFixed(2)}`),
    formatStatus: vi.fn((status) => status),
}))

const currentYear = new Date().getFullYear()

const appointmentsTest = [
    {
        id: 1,
        appointment_date: new Date().toISOString(),
        status: 'completed',
        vehicle_id: 1,
        total_cost: 130,
        customer: { full_name: 'James Brown' },
        vehicle: { registration: 'BU13 HUB' },
    },
    {
        id: 2,
        appointment_date: new Date().toISOString(),
        status: 'in_progress',
        vehicle_id: 2,
        total_cost: 2100,
        customer: { full_name: 'John Andy' },
        vehicle: { registration: 'BH21 BHO' },
    },
    {
        id: 3,
        appointment_date: new Date().toISOString(),
        status: 'completed',
        vehicle_id: 3,
        total_cost: 420,
        customer: { full_name: 'Amy William' },
        vehicle: { registration: 'HU89 NOL' },
    },
]

const vehiclesTest = [
    {
        id: 1,
        make: 'Toyota',
        model: 'Corolla',
        year_of_manufacture: currentYear - 2,
        current_odometer: 68831,
    },
    {
        id: 2,
        make: 'Ford',
        model: 'Focus',
        year_of_manufacture: currentYear - 5,
        current_odometer: 89421,
    },
    {
        id: 3,
        make: 'Nissan',
        model: 'Micra',
        year_of_manufacture: currentYear - 10,
        current_odometer: 4313,
    },
    {
        id: 4,
        make: 'Rolls Royce',
        model: 'Phantom',
        year_of_manufacture: currentYear - 15,
        current_odometer: 189134,
    },
]

const partsTest = [
    { id: 1, name: 'Brake Pads' },
    { id: 2, name: 'Oil Filter' },
    { id: 3, name: 'Air Filter' },
]

const repairsTest = [
    { id: 1, service_name: 'Oil Change' },
    { id: 2, service_name: 'Brake Replacement' },
    { id: 3, service_name: 'Tyre Replacement' },
]

// describe groups related tests together (These tests are for the reports)
describe('Reports Page Tests', () => {
    // runs before each test
    beforeEach(() => {
        // clears information from previous mock function calls
        vi.clearAllMocks()
        // returns the test data whenever the page requests it
        getData.mockResolvedValue([])
    })

    // runs after each test
    afterEach(() => {
    // renders the page again and clears the data previously used
    // this will make sure previous tests won't affect the next ones
    cleanup()
    })



    // Test 1
    it('It displays the loading message for appointments', () => {

        getData.mockReturnValue(new Promise(() => {}))

        render(<LastMonthAppointments />)

        expect(screen.getByText('Loading appointments...')).toBeInTheDocument()
    })



    // Test 2
    it('It displays appointments from the last 30 days', async () => {

    getData.mockResolvedValue(appointmentsTest)

    render(<LastMonthAppointments />)

    expect(await screen.findByText('James Brown')).toBeInTheDocument()
    expect(screen.getByText('John Andy')).toBeInTheDocument()
    expect(screen.getByText('Amy William')).toBeInTheDocument()
    expect(screen.getByText('Vehicle: BU13 HUB')).toBeInTheDocument()
    expect(screen.getByText('Vehicle: BH21 BHO')).toBeInTheDocument()
    expect(screen.getByText('Vehicle: HU89 NOL')).toBeInTheDocument()
    })



    // Test 3
    it('It displays an error when appointments cannot be loaded', async () => {

    getData.mockRejectedValue(new Error('Network error'))

    render(<LastMonthAppointments />)

    expect(await screen.findByText('Failed to load appointments')).toBeInTheDocument()
    
    })



    // Test 4
    it('It displays the three most common vehicle models', async () => {

    getData.mockResolvedValue(vehiclesTest)

    render(<MostCommonModels />)

    expect(await screen.findByText('Toyota Corolla')).toBeInTheDocument()
    expect(screen.getByText('Ford Focus')).toBeInTheDocument()
    expect(screen.getByText('Nissan Micra')).toBeInTheDocument()
    expect(screen.queryByText('Rolls Royce Phantom')).not.toBeInTheDocument()
    
    })



    // Test 5
    it('It displays the three most frequently replaced parts', async () => {

    getData.mockResolvedValue(partsTest)

    render(<FrequentlyReplacedParts />)

    expect(await screen.findByText('Brake Pads')).toBeInTheDocument()
    expect(screen.getByText('Oil Filter')).toBeInTheDocument()
    expect(screen.getByText('Air Filter')).toBeInTheDocument()
    
    })



    // Test 6
    it('It displays repairs grouped by vehicle age', async () => {

    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return appointmentsTest
        if (url === '/api/vehicles') return vehiclesTest
    })

    render(<RepairsByVehicleAge />)

    expect(await screen.findByText('0-3 years')).toBeInTheDocument()
    expect(screen.getByText('4-7 years')).toBeInTheDocument()
    expect(screen.getByText('8-12 years')).toBeInTheDocument()
    expect(screen.getByText('13+ years')).toBeInTheDocument()
    
    })



    // Test 7
    it('It displays repairs grouped by vehicle mileage', async () => {

    getData.mockImplementation(async (url) => {
        if (url === '/api/appointments') return appointmentsTest
        if (url === '/api/vehicles') return vehiclesTest
    })

    render(<RepairsByOdometer />)

    expect(await screen.findByText('Under 30,000')).toBeInTheDocument()
    expect(screen.getByText('30,000-59,999')).toBeInTheDocument()
    expect(screen.getByText('60,000-99,999')).toBeInTheDocument()
    expect(screen.getByText('100,000+')).toBeInTheDocument()
    
    })



    // Test 8
    it('It displays the three most common repairs', async () => {

    getData.mockResolvedValue(repairsTest)

    render(<CommonRepairs />)

    expect(await screen.findByText('Oil Change')).toBeInTheDocument()
    expect(screen.getByText('Brake Replacement')).toBeInTheDocument()
    expect(screen.getByText('Tyre Replacement')).toBeInTheDocument()

    })



    // Test 9
    it('It displays a message when no repairs have been recorded', async () => {

    getData.mockResolvedValue([])

    render(<CommonRepairs />)

    expect(await screen.findByText('No repairs have been recorded yet.')).toBeInTheDocument()

    })



    // Test 10
    it('It displays the appointment cost summary', async () => {

    getData.mockResolvedValue(appointmentsTest)

    render(<AppointmentCostSummary />)

    expect(await screen.findByText('Completed Appointments')).toBeInTheDocument()
    expect(screen.getByText('Total Value')).toBeInTheDocument()
    expect(screen.getByText('Average Cost')).toBeInTheDocument()
    expect(screen.getByText('Most Expensive Job')).toBeInTheDocument()

    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('£550.00')).toBeInTheDocument()
    expect(screen.getByText('£275.00')).toBeInTheDocument()
    expect(screen.getByText('£420.00')).toBeInTheDocument()

    })


    // Test 11
    it('It displays an error when vehicle data cannot be loaded', async () => {

    getData.mockRejectedValue(new Error('Network error'))

    render(<MostCommonModels />)

    expect(await screen.findByText('Failed to load vehicles')).toBeInTheDocument()

    })



    // Test 12
    it('It displays an error when parts cannot be loaded', async () => {

    getData.mockRejectedValue(new Error('Network error'))

    render(<FrequentlyReplacedParts />)

    expect(await screen.findByText('Failed to load parts')).toBeInTheDocument()

    })



    // Test 13
    it('It displays an error when repairs cannot be loaded', async () => {

    getData.mockRejectedValue(new Error('Network error'))

    render(<CommonRepairs />)

    expect(await screen.findByText('Failed to load repairs')).toBeInTheDocument()

    })



    // Test 14
    it('It displays an error when appointment costs cannot be loaded', async () => {

    getData.mockRejectedValue(new Error('Network error'))

    render(<AppointmentCostSummary />)

    expect(await screen.findByText('Failed to load appointments')).toBeInTheDocument()

    })

})