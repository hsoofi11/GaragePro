import { useEffect, useState } from 'react'
import { formatDate, formatMoney, getData, sendData } from '../utils.js'
import './Appointments.css'

// The order statuses a part can have.
const orderStatuses = ['in_stock', 'low_stock', 'on_order', 'out_of_stock']

function getEmptyPartForm() {
    return {
        part_number: '',
        name: '',
        unit_price: '',
        manufacture_date: '',
        stock_quantity: 0,
        order_status: 'in_stock',
    }
}

function PartsPage() {
    const [parts, setParts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [partForm, setPartForm] = useState(getEmptyPartForm())

    // Load everything when the page opens.
    useEffect(() => {
        async function loadData() {
            try {
                setParts(await getData('/api/parts'))
            } catch {
                setError('Could not load parts.')
            }
            setLoading(false)
        }
        loadData()
    }, [])

    function handlePartFormChange(event) {
        setPartForm({ ...partForm, [event.target.name]: event.target.value })
    }

    // Add a new part to the inventory.
    async function addPart(event) {
        event.preventDefault()
        setError('')
        try {
            const newPart = await sendData('/api/parts', 'POST', {
                part_number: partForm.part_number,
                name: partForm.name,
                unit_price: Number(partForm.unit_price),
                manufacture_date: partForm.manufacture_date,
                stock_quantity: Number(partForm.stock_quantity),
                order_status: partForm.order_status,
            })
            setParts([...parts, newPart])
            setPartForm(getEmptyPartForm())
        } catch (saveError) {
            setError(saveError.message)
        }
    }

    // Change one thing about a part (stock or order status) and update the table.
    async function updatePart(id, changes) {
        setError('')
        try {
            const updatedPart = await sendData('/api/parts/' + id, 'PATCH', changes)
            const updatedList = parts.map((part) => {
                if (part.id === id) {
                    return updatedPart
                }
                return part
            })
            setParts(updatedList)
        } catch (saveError) {
            setError(saveError.message)
        }
    }

    if (loading) {
        return <p>Loading parts...</p>
    }

    return (
        <section className="page-content">
            <h1>Parts &amp; Inventory</h1>

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

            {/* ---------- Parts inventory ---------- */}
            <h2>Parts inventory</h2>
            {parts.length === 0 ? (
                <p className="empty-message">No parts yet.</p>
            ) : (
                <div className="appointments-table-container">
                    <table>
                        <thead>
                        <tr>
                            <th>Part number</th>
                            <th>Name</th>
                            <th>Price</th>
                            <th>Manufactured</th>
                            <th>Stock</th>
                            <th>Order status</th>
                        </tr>
                        </thead>
                        <tbody>
                        {parts.map((part) => (
                            <tr key={part.id}>
                                <td>{part.part_number}</td>
                                <td>{part.name}</td>
                                <td>{formatMoney(part.unit_price)}</td>
                                <td>{formatDate(part.manufacture_date)}</td>
                                <td>{part.stock_quantity}</td>
                                <td>
                                    <select
                                        value={part.order_status}
                                        onChange={(event) => updatePart(part.id, { order_status: event.target.value })}
                                    >
                                        {orderStatuses.map((status) => (
                                            <option key={status} value={status}>
                                                {status.replace('_', ' ')}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}

            <form className="appointment-form" onSubmit={addPart}>
                <h3 className="full-width-field">Add a part</h3>
                <label>
                    Part number
                    <input name="part_number" value={partForm.part_number} onChange={handlePartFormChange} required />
                </label>
                <label>
                    Name
                    <input name="name" value={partForm.name} onChange={handlePartFormChange} required />
                </label>
                <label>
                    Unit price (£)
                    <input name="unit_price" type="number" min="0" step="0.01" value={partForm.unit_price} onChange={handlePartFormChange} required />
                </label>
                <label>
                    Manufacture date
                    <input name="manufacture_date" type="date" value={partForm.manufacture_date} onChange={handlePartFormChange} required />
                </label>
                <label>
                    Stock
                    <input name="stock_quantity" type="number" min="0" value={partForm.stock_quantity} onChange={handlePartFormChange} required />
                </label>
                <label>
                    Order status
                    <select name="order_status" value={partForm.order_status} onChange={handlePartFormChange}>
                        {orderStatuses.map((status) => (
                            <option key={status} value={status}>
                                {status.replace('_', ' ')}
                            </option>
                        ))}
                    </select>
                </label>
                <button className="primary-button" type="submit">
                    Add part
                </button>
            </form>

        </section>
    )
}

export default PartsPage
