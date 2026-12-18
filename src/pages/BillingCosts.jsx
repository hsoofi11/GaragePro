import { useEffect, useState } from 'react'
import { formatDate, formatMoney, formatStatus, getData, sendData } from '../utils.js'
import './Appointments.css'
import './BillingCosts.css'

function BillingCostsPage() {
  const [appointments, setAppointments] = useState([])
  const [parts, setParts] = useState([])
  const [mechanics, setMechanics] = useState([])
  const [searchText, setSearchText] = useState('')
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('')
  const [billCategory, setBillCategory] = useState('active')
  const [costDetails, setCostDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [selectedItemId, setSelectedItemId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [mechanicId, setMechanicId] = useState('')
  const [mechanicHours, setMechanicHours] = useState('1')

  useEffect(() => {
    async function loadAppointments() {
      try {
        const [appointmentList, partList, mechanicList] = await Promise.all([
          getData('/api/appointments'),
          getData('/api/parts'),
          getData('/api/mechanics'),
        ])
        setAppointments(appointmentList)
        setParts(partList)
        setMechanics(mechanicList)
      } catch (loadError) {
        setError(loadError.message)
      } finally {
        setLoading(false)
      }
    }

    loadAppointments()
  }, [])

  useEffect(() => {
    async function loadCosts() {
      if (!selectedAppointmentId) {
        setCostDetails(null)
        return
      }

      try {
        setError('')
        setCostDetails(await getData('/api/appointments/' + selectedAppointmentId + '/costs'))
      } catch (loadError) {
        setError(loadError.message)
        setCostDetails(null)
      }
    }

    loadCosts()
  }, [selectedAppointmentId])

  function updateCostRow(listName, rowId, fieldName, value) {
    setCostDetails({
      ...costDetails,
      [listName]: costDetails[listName].map((row) => (
        row.id === rowId ? { ...row, [fieldName]: value } : row
      )),
    })
  }

  async function saveCostChange(url, details) {
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await sendData(url, 'PATCH', details)
      const updatedCosts = await getData('/api/appointments/' + selectedAppointmentId + '/costs')
      setCostDetails(updatedCosts)
      setMessage('Saved. The total has been updated.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveFinalBill() {
    setSaving(true)
    setError('')
    setMessage('')

    try {
      for (const mechanic of costDetails.labour_items) {
        await sendData(
          '/api/appointments/' + selectedAppointmentId + '/mechanics/' + mechanic.id,
          'PATCH',
          {
            hours_worked: Number(mechanic.hours_worked),
            hourly_rate: Number(mechanic.hourly_rate),
          },
        )
      }

      for (const part of costDetails.part_items) {
        await sendData('/api/appointment-parts/' + part.id, 'PATCH', {
          quantity: Number(part.quantity),
          unit_price_at_time: Number(part.unit_price),
        })
      }

      await sendData('/api/appointments/' + selectedAppointmentId + '/overhead', 'PATCH', {
        overhead_cost: Number(costDetails.overhead),
      })
      await sendData('/api/appointments/' + selectedAppointmentId, 'PATCH', {
        status: 'completed',
      })

      const updatedCosts = await getData('/api/appointments/' + selectedAppointmentId + '/costs')
      setAppointments(appointments.map((appointment) => (
        appointment.id === Number(selectedAppointmentId)
          ? { ...appointment, status: 'completed', total_cost: updatedCosts.total_cost }
          : appointment
      )))
      setBillCategory('saved')
      setSelectedAppointmentId('')
      setCostDetails(null)
      setMessage('Bill saved. Find it under Saved bills if you need to edit it later.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function addItemToAppointment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await sendData('/api/appointments/' + selectedAppointmentId + '/parts', 'POST', {
        part_id: Number(selectedItemId),
        quantity: Number(quantity),
      })
      setParts(await getData('/api/parts'))

      setCostDetails(await getData('/api/appointments/' + selectedAppointmentId + '/costs'))
      setSelectedItemId('')
      setQuantity(1)
      setMessage('Added to this appointment.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function addMechanicToAppointment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await sendData('/api/appointments/' + selectedAppointmentId + '/mechanics', 'POST', {
        mechanic_id: Number(mechanicId),
        hours_worked: Number(mechanicHours),
      })
      setCostDetails(await getData('/api/appointments/' + selectedAppointmentId + '/costs'))
      setMechanicId('')
      setMechanicHours('1')
      setMessage('Mechanic added to this appointment.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const appointmentsInCategory = appointments.filter((appointment) => {
    if (billCategory === 'saved') return appointment.status === 'completed'
    return appointment.status !== 'completed' && appointment.status !== 'cancelled'
  })

  const matchingAppointments = appointmentsInCategory.filter((appointment) => {
    const search = searchText.toLowerCase()
    const appointmentCode = 'APT-' + String(appointment.id).padStart(3, '0')
    return String(appointment.id).includes(search)
      || appointmentCode.toLowerCase().includes(search)
      || appointment.customer.full_name.toLowerCase().includes(search)
      || appointment.vehicle.registration.toLowerCase().includes(search)
  })

  const labourTotal = costDetails
    ? costDetails.labour_items.reduce((total, mechanic) => total + Number(mechanic.hours_worked) * Number(mechanic.hourly_rate), 0)
    : 0
  const partsTotal = costDetails
    ? costDetails.part_items.reduce((total, part) => total + Number(part.quantity) * Number(part.unit_price), 0)
    : 0
  const serviceTotal = Number(costDetails?.service_total || 0)
  const appointmentTotal = Number(costDetails?.appointment_type_cost || 0) + serviceTotal + labourTotal + partsTotal + Number(costDetails?.overhead || 0)
  const assignedMechanicIds = costDetails?.labour_items.map((mechanic) => mechanic.mechanic_id) || []
  const availableMechanics = mechanics.filter((mechanic) => !assignedMechanicIds.includes(mechanic.id))
  const selectedPart = parts.find((part) => part.id === Number(selectedItemId))

  return (
    <section className="page-content">
      <h1>Billing &amp; Costs</h1>
      <p>Edit the values below and save each change. The total updates as you edit.</p>

      {error && <p className="error-message" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <div className="billing-categories" aria-label="Bill category">
        <button
          className={billCategory === 'active' ? 'primary-button' : 'secondary-button'}
          type="button"
          onClick={() => {
            setBillCategory('active')
            setSelectedAppointmentId('')
          }}
        >
          Active bills ({appointments.filter((appointment) => appointment.status !== 'completed' && appointment.status !== 'cancelled').length})
        </button>
        <button
          className={billCategory === 'saved' ? 'primary-button' : 'secondary-button'}
          type="button"
          onClick={() => {
            setBillCategory('saved')
            setSelectedAppointmentId('')
          }}
        >
          Saved bills ({appointments.filter((appointment) => appointment.status === 'completed').length})
        </button>
      </div>

      <div className="billing-appointment-picker">
        <label>
          Search by appointment, customer, or registration
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="For example: 12, Alex, or AB12 CDE"
          />
        </label>
        <label>
          Appointment
          <select
            value={selectedAppointmentId}
            onChange={(event) => setSelectedAppointmentId(event.target.value)}
            disabled={loading}
          >
            <option value="">
              {loading ? 'Loading appointments...' : billCategory === 'saved' ? 'Choose a saved bill' : 'Choose an active bill'}
            </option>
            {matchingAppointments.map((appointment) => (
              <option key={appointment.id} value={appointment.id}>
                APT-{String(appointment.id).padStart(3, '0')} — {appointment.customer.full_name} — {appointment.vehicle.registration}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedAppointmentId && costDetails && (
        <>
          <section className="billing-appointment-summary">
            <div>
              <span>Appointment</span>
              <strong>APT-{String(costDetails.appointment_id).padStart(3, '0')}</strong>
            </div>
            <div>
              <span>Customer and vehicle</span>
              <strong>{costDetails.customer_name} — {costDetails.vehicle_registration}</strong>
            </div>
            <div>
              <span>Date</span>
              <strong>{formatDate(costDetails.appointment_date)}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{formatStatus(costDetails.status)}</strong>
            </div>
            <div>
              <span>Appointment type</span>
              <strong>{costDetails.appointment_type === 'mot' ? 'MOT' : 'Service'}</strong>
            </div>
          </section>

          <section className="billing-section">
            <h2>Extra services</h2>
            {(!costDetails.service_items || costDetails.service_items.length === 0) ? (
              <p>No extra services selected.</p>
            ) : (
              <div className="appointments-table-container">
                <table>
                  <thead><tr><th>Service</th><th>Cost</th></tr></thead>
                  <tbody>
                    {costDetails.service_items.map((service) => (
                      <tr key={service.id}>
                        <td>{service.name}</td>
                        <td>{formatMoney(service.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th>Services total</th><th>{formatMoney(serviceTotal)}</th></tr></tfoot>
                </table>
              </div>
            )}
          </section>

          <section className="billing-section">
            <h2>Mechanics worked</h2>
            {costDetails.labour_items.length === 0 ? <p>No mechanics assigned.</p> : (
              <div className="appointments-table-container">
                <table>
                  <thead><tr><th>Mechanic</th><th>Hours</th><th>Hourly rate</th><th>Total</th><th>Action</th></tr></thead>
                  <tbody>
                    {costDetails.labour_items.map((mechanic) => (
                      <tr key={mechanic.id}>
                        <td>{mechanic.name}</td>
                        <td><input type="number" min="0" step="0.25" value={mechanic.hours_worked} onChange={(event) => updateCostRow('labour_items', mechanic.id, 'hours_worked', event.target.value)} aria-label={'Hours for ' + mechanic.name} /></td>
                        <td><input type="number" min="0" step="0.01" value={mechanic.hourly_rate} onChange={(event) => updateCostRow('labour_items', mechanic.id, 'hourly_rate', event.target.value)} aria-label={'Hourly rate for ' + mechanic.name} /></td>
                        <td>{formatMoney(Number(mechanic.hours_worked) * Number(mechanic.hourly_rate))}</td>
                        <td><button type="button" disabled={saving} onClick={() => saveCostChange('/api/appointments/' + selectedAppointmentId + '/mechanics/' + mechanic.id, { hours_worked: Number(mechanic.hours_worked), hourly_rate: Number(mechanic.hourly_rate) })}>Save</button></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th colSpan="3">Labour total</th><th>{formatMoney(labourTotal)}</th><th></th></tr></tfoot>
                </table>
              </div>
            )}
            <form className="billing-add-item-form" onSubmit={addMechanicToAppointment}>
              <label>
                Mechanic
                <select value={mechanicId} onChange={(event) => setMechanicId(event.target.value)} required>
                  <option value="">Choose a mechanic</option>
                  {availableMechanics.map((mechanic) => (
                    <option key={mechanic.id} value={mechanic.id}>
                      {mechanic.full_name} — {formatMoney(mechanic.hourly_rate)} per hour
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Hours worked
                <input type="number" min="0" step="0.25" value={mechanicHours} onChange={(event) => setMechanicHours(event.target.value)} required />
              </label>
              <button className="primary-button" type="submit" disabled={saving || !mechanicId}>
                {saving ? 'Saving...' : 'Add mechanic'}
              </button>
            </form>
          </section>

          <section className="billing-section">
            <h2>Parts</h2>
            {costDetails.part_items.length === 0 ? <p>No parts used.</p> : (
              <div className="appointments-table-container">
                <table>
                  <thead><tr><th>Part</th><th>Part number</th><th>Quantity</th><th>Unit price</th><th>Total</th><th>Action</th></tr></thead>
                  <tbody>
                    {costDetails.part_items.map((part) => (
                      <tr key={part.id}>
                        <td>{part.name}</td><td>{part.part_number}</td>
                        <td><input type="number" min="1" step="1" value={part.quantity} onChange={(event) => updateCostRow('part_items', part.id, 'quantity', event.target.value)} aria-label={'Quantity for ' + part.name} /></td>
                        <td><input type="number" min="0" step="0.01" value={part.unit_price} onChange={(event) => updateCostRow('part_items', part.id, 'unit_price', event.target.value)} aria-label={'Unit price for ' + part.name} /></td>
                        <td>{formatMoney(Number(part.quantity) * Number(part.unit_price))}</td>
                        <td><button type="button" disabled={saving} onClick={() => saveCostChange('/api/appointment-parts/' + part.id, { quantity: Number(part.quantity), unit_price_at_time: Number(part.unit_price) })}>Save</button></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th colSpan="4">Parts total</th><th>{formatMoney(partsTotal)}</th><th></th></tr></tfoot>
                </table>
              </div>
            )}
          </section>

          <section className="billing-section">
            <h2>Add parts used</h2>
            <form className="billing-add-item-form" onSubmit={addItemToAppointment}>
              <label>
                Part
                <select value={selectedItemId} onChange={(event) => setSelectedItemId(event.target.value)} required>
                  <option value="">Choose one</option>
                  {parts.map((part) => (
                    <option key={part.id} value={part.id} disabled={part.stock_quantity < 1}>
                      {part.name} ({part.part_number}) — {formatMoney(part.unit_price)} ({part.stock_quantity} in stock)
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantity
                <input type="number" min="1" max={selectedPart?.stock_quantity} step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
              </label>
              <button className="primary-button" type="submit" disabled={saving || !selectedItemId}>
                {saving ? 'Saving...' : 'Add to appointment'}
              </button>
            </form>
          </section>

          <section className="billing-total">
            <h2>Appointment total</h2>
            {Number(costDetails.appointment_type_cost) > 0 && (
              <p>
                <span>{costDetails.appointment_type === 'mot' ? 'MOT fixed cost' : 'Service fixed cost'}</span>
                <strong>{formatMoney(costDetails.appointment_type_cost)}</strong>
              </p>
            )}
            <p><span>Extra services</span><strong>{formatMoney(serviceTotal)}</strong></p>
            <p><span>Mechanic labour</span><strong>{formatMoney(labourTotal)}</strong></p>
            <p><span>Parts</span><strong>{formatMoney(partsTotal)}</strong></p>
            <p>
              <span>Overhead</span>
              <span>
                <input type="number" min="0" step="0.01" value={costDetails.overhead} onChange={(event) => setCostDetails({ ...costDetails, overhead: event.target.value })} aria-label="Appointment overhead" />
                <button type="button" disabled={saving} onClick={() => saveCostChange('/api/appointments/' + selectedAppointmentId + '/overhead', { overhead_cost: Number(costDetails.overhead) })}>Save</button>
              </span>
            </p>
            <p className="billing-grand-total"><span>Total appointment cost</span><strong>{formatMoney(appointmentTotal)}</strong></p>
            <button
              className="primary-button"
              type="button"
              disabled={saving || costDetails.status === 'cancelled'}
              onClick={saveFinalBill}
            >
              {saving ? 'Saving bill...' : costDetails.status === 'completed' ? 'Save changes to saved bill' : 'Save final bill'}
            </button>
          </section>
        </>
      )}
    </section>
  )
}

export default BillingCostsPage
