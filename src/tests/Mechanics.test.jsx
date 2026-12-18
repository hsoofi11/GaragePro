import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'

import Mechanics from '../pages/Mechanics'
import { getData, sendData } from '../utils.js'

vi.mock('../utils.js', () => ({
  getData: vi.fn(),
  sendData: vi.fn(),
}))

const mechanicsTest = [
    {
        id: 1,
        full_name: 'Alastair Reid',
        hourly_rate: 21.54,
        email: 'alastair@gmail.com',
        is_active: true,
    },
    {
        id: 2,
        full_name: 'Billy Brown',
        hourly_rate: 45.1,
        email: 'bbrown@hotmail.com',
        is_active: true,
    },
    {
        id: 3,
        full_name: 'Jimmy Galloway',
        hourly_rate: 34.56,
        email: 'jgalloway@gmail.co.uk',
        is_active: false,
    },
    {
        id: 4,
        full_name: 'Bob Barone',
        hourly_rate: 22.41,
        email: 'baroneb@example.co.uk',
        is_active: false,
    },
    {
        id: 5,
        full_name: 'Marie White',
        hourly_rate: 33.10,
        email: 'mariew@hotmail.co.uk',
        is_active: true,
    },
]

// describe groups related tests together (These tests are for the mechanics)
describe('Mechanics Page Tests', () => {
    // runs before each test
    beforeEach(() => {
    // clears information from previous mock function calls
    vi.clearAllMocks()
    // returns the test data whenever the page requests it
    getData.mockResolvedValue(mechanicsTest)
    })

    // runs after each test
    afterEach(() => {
    // renders the page again and clears the data previously used
    // this will make sure previous tests won't affect the next ones
    cleanup()
    })



    // Test 1
    it('displays the loading message when the page first loads', () => {
    
    getData.mockReturnValue(new Promise(() => {}))
    
    render(<Mechanics />)

    expect(screen.getByText('Loading mechanics...')).toBeInTheDocument()
    
    })



    // Test 2
    it('It displays mechanics retrieved from the backend', async () => {
    
    render(<Mechanics />)

    expect(await screen.findByText('Alastair Reid')).toBeInTheDocument()
    expect(screen.getByText('Billy Brown')).toBeInTheDocument()
    expect(screen.getByText('Jimmy Galloway')).toBeInTheDocument()
    expect(screen.getByText('Bob Barone')).toBeInTheDocument()
    expect(screen.getByText('Marie White')).toBeInTheDocument()

    })


    // Test 3
    it('It displays active and inactive mechanics under the correct headings', async () => {
    
    render(<Mechanics />)

    expect(await screen.findByRole('heading', { name: 'Active Mechanics' })).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'Inactive Mechanics' })).toBeInTheDocument()
    
    })



    // Test 4
    it('It does not allow a mechanic to be added without a name', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Hourly rate (£)'), '30')
    await user.type(screen.getByLabelText('Email Address'), 'test@gmail.com')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })


    // Test 5
    it('It does not allow an hourly rate below £20', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Kim Jones')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '15')
    await user.type(screen.getByLabelText('Email Address'), 'kim@gmail.com')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 6
    it('It does not allow a mechanic to be added without an hourly rate', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Leo Conway')
    await user.type(screen.getByLabelText('Email Address'), 'leo@gmail.com')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 7
    it('It does not allow an hourly rate above £60', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'David Leonard')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '879')
    await user.type(screen.getByLabelText('Email Address'), 'david@gmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 8
    it('It does not allow an hourly rate to be negative', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Jimmy White')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '-121')
    await user.type(screen.getByLabelText('Email Address'), 'jimmy@hotmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 9
    it('It does not allow an hourly rate with more than 2 decimal points', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Andrew Eric')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '43.222')
    await user.type(screen.getByLabelText('Email Address'), 'jimmy@hotmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 10
    it('It does not allow an email with nothing before @', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Leon Michael')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '45')
    await user.type(screen.getByLabelText('Email Address'), '@hotmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 11
    it('It does not allow an email with nothing after @', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Amy Brown')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '23.55')
    await user.type(screen.getByLabelText('Email Address'), 'amy@')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 12
    it('It does not allow an email to be entered without @', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Johnny Brown')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '52')
    await user.type(screen.getByLabelText('Email Address'), 'johnnyhotmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })

    // Test 13
    it('It will not allow a mechanic to be added without an email', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Jimmy Hofstader')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '54.17')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 14
    it('It does not allow an email with empty characters', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Michael Cooper')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '43.51')
    await user.type(screen.getByLabelText('Email Address'), 'michael @ hotmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 15
    it('It does not allow a mechanic to be added with the same name', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Marie White')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '33.10')
    await user.type(screen.getByLabelText('Email Address'), 'mariewhite@hotmail.co.uk')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()

    })



    // Test 16
    it('It does not allow a mechanic to be added with the same email', async () => {

    const user = userEvent.setup()

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'Alastair Rowan')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '43.51')
    await user.type(screen.getByLabelText('Email Address'), 'alastair@gmail.com')

    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).not.toHaveBeenCalled()
    
    })

    it('It adds a mechanic when another mechanic has no email address', async () => {

    const user = userEvent.setup()
    getData.mockResolvedValue([{ ...mechanicsTest[0], email: null }])
    sendData.mockResolvedValue({
        id: 6,
        full_name: 'Sarah Jones',
        hourly_rate: 30,
        email: 'sarah@example.com',
        is_active: true,
    })

    render(<Mechanics />)

    await screen.findByText('Alastair Reid')
    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    expect(screen.getByRole('heading', { name: 'New mechanic' }).closest('form'))
        .toHaveClass('appointment-form')

    await user.type(screen.getByLabelText('Full name'), 'Sarah Jones')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '30')
    await user.type(screen.getByLabelText('Email Address'), 'sarah@example.com')
    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(sendData).toHaveBeenCalledWith('/api/mechanics', 'POST', {
        full_name: 'Sarah Jones',
        hourly_rate: 30,
        email: 'sarah@example.com',
    })
    expect(await screen.findByText('Sarah Jones')).toBeInTheDocument()

    })



    // Test 17
    it('It displays an error message when it cannot connect to the backend', async () => {

    getData.mockRejectedValue(new Error('Network error'))

    render(<Mechanics />)

    expect(await screen.findByText('Could not load mechanics.')).toBeInTheDocument()

    })


   
    // Test 18
    it('It displays an error when a mechanic cannot be saved', async () => {

    const user = userEvent.setup()

    sendData.mockRejectedValue(new Error('Network error'))

    render(<Mechanics />)

    await user.click(screen.getByRole('button', { name: '+ Add mechanic' }))

    await user.type(screen.getByLabelText('Full name'), 'James Smith')
    await user.type(screen.getByLabelText('Hourly rate (£)'), '30')
    await user.type(screen.getByLabelText('Email Address'), 'james@gmail.com')
    await user.click(screen.getByRole('button', { name: 'Add mechanic' }))

    expect(await screen.findByText('Network error')).toBeInTheDocument()

    })



    // Test 19
    it('It displays an error when a mechanic cannot be updated', async () => {

    const user = userEvent.setup()

    sendData.mockRejectedValue(new Error('Network error'))

    render(<Mechanics />)

    await screen.findByText('Alastair Reid')
    const editButtons = screen.getAllByRole('button', { name: 'Edit Mechanic' })
    await user.click(editButtons[0])
    const nameInput = screen.getByDisplayValue('Alastair Reid')

    await user.clear(nameInput)
    await user.type(nameInput, 'Alastair Smith')

    await user.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(await screen.findByText('Network error')).toBeInTheDocument()

    })



    // Test 20
    it('It successfully updates all mechanic details', async () => {

    const user = userEvent.setup()

    sendData.mockResolvedValue({
        ...mechanicsTest[0],
        full_name: 'Alastair Smith',
        hourly_rate: 35,
        email: 'alastairsmith@gmail.com',
        is_active: false,
    })

    render(<Mechanics />)

    await screen.findByText('Alastair Reid')
    await user.click(screen.getAllByRole('button', { name: 'Edit Mechanic' })[0])

    await user.clear(screen.getByDisplayValue('Alastair Reid'))
    await user.type(screen.getByLabelText('Full name'), 'Alastair Smith')
    await user.clear(screen.getByDisplayValue('21.54'))
    await user.type(screen.getByLabelText('Hourly rate (£)'), '35')
    await user.clear(screen.getByDisplayValue('alastair@gmail.com'))
    await user.type(screen.getByLabelText('Email address'), 'alastairsmith@gmail.com')

    await user.selectOptions(screen.getByRole('combobox'), 'false')

    await user.click(screen.getByRole('button', { name: 'Save Changes' }))

    expect(sendData).toHaveBeenCalledWith(
        '/api/mechanics/1',
        'PATCH',
        {
            full_name: 'Alastair Smith',
            hourly_rate: 35,
            email: 'alastairsmith@gmail.com',
            is_active: false,
        }
    )

    expect(await screen.findByText('Alastair Smith')).toBeInTheDocument()
    expect(screen.getByText('alastairsmith@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('Hourly Rate: £35.00')).toBeInTheDocument()

    })
})