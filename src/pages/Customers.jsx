import { useEffect, useState } from 'react'
import { formatDate, formatMoney, formatStatus, getData, sendData } from '../utils.js'
import './Customers.css'

const emptyCustomer = {
  full_name: '', email: '', phone: '', address: '',
  registration: '', make: '', model: '', manufacture_year: new Date().getFullYear(),
}

const emptyVehicle = {
  registration: '', make: '', model: '', model_range: '',
  manufacture_year: new Date().getFullYear(), odometer: 0,
}

function CustomersPage() {
  const [customers, setCustomers] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  // formMode is null (form hidden), 'add' or 'edit'
  const [formMode, setFormMode] = useState(null)
  const [form, setForm] = useState(emptyCustomer)
  const [vehicleFormMode, setVehicleFormMode] = useState(null)
  const [editingVehicleId, setEditingVehicleId] = useState(null)
  const [vehicleForm, setVehicleForm] = useState(emptyVehicle)

  useEffect(() => {
    async function loadData() {
      try {
        setCustomers(await getData('/api/customers'))
        setVehicles(await getData('/api/vehicles'))
        setAppointments(await getData('/api/appointments'))
      } catch {
        setError('Could not load customer data.')
      }
      setLoading(false)
    }
    loadData()
  }, [])

  function getRegistration(vehicle) {
    return vehicle.registration || vehicle.registration_number || ''
  }

  function getVehicleYear(vehicle) {
    return vehicle.manufacture_year || vehicle.year_of_manufacture || ''
  }

  function getVehicleOdometer(vehicle) {
    return Number(vehicle.odometer ?? vehicle.current_odometer ?? 0)
  }

  function getCustomerVehicles(customerId) {
    return vehicles.filter((vehicle) => vehicle.customer_id === customerId)
  }

  const visibleCustomers = customers.filter((customer) => {
    const searchText = search.toLowerCase()
    const registrations = getCustomerVehicles(customer.id)
      .map(getRegistration).join(' ').toLowerCase()
    return customer.full_name.toLowerCase().includes(searchText) ||
      (customer.email || '').toLowerCase().includes(searchText) ||
      (customer.phone || '').includes(searchText) ||
      registrations.includes(searchText)
  })

  const selectedCustomer = customers.find((customer) => customer.id === selectedId)
  const selectedVehicles = getCustomerVehicles(selectedId)
  const selectedAppointments = appointments.filter(
    (appointment) => appointment.customer_id === selectedId,
  )

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function handleVehicleChange(event) {
    setVehicleForm({ ...vehicleForm, [event.target.name]: event.target.value })
  }

  function selectCustomer(customerId) {
    setSelectedId(customerId)
    setVehicleFormMode(null)
    if (formMode === 'edit') setFormMode(null)
  }

  function openAddForm() {
    if (formMode === 'add') {
      setFormMode(null)
      return
    }
    setForm(emptyCustomer)
    setFormMode('add')
  }

  function openEditForm() {
    setForm({
      ...emptyCustomer,
      full_name: selectedCustomer.full_name,
      email: selectedCustomer.email || '',
      phone: selectedCustomer.phone || '',
      address: selectedCustomer.address || '',
    })
    setFormMode('edit')
  }

  function isRegistrationTaken(registration, vehicleId) {
    const newRegistration = registration.trim().toUpperCase()
    return vehicles.some(
      (vehicle) => vehicle.registration === newRegistration && vehicle.id !== vehicleId,
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (formMode === 'add' && isRegistrationTaken(form.registration, null)) {
      setError('That registration already belongs to another vehicle.')
      return
    }
    setSaving(true)
    const details = {
      full_name: form.full_name, email: form.email || null,
      phone: form.phone || null, address: form.address || null,
    }
    try {
      if (formMode === 'edit') {
        const updatedCustomer = await sendData('/api/customers/' + selectedId, 'PATCH', details)
        setCustomers(customers.map((customer) => customer.id === selectedId ? updatedCustomer : customer))
      } else {
        const customer = await sendData('/api/customers', 'POST', details)
        setCustomers([...customers, customer])
        setSelectedId(customer.id)
        const vehicle = await sendData('/api/vehicles', 'POST', {
          customer_id: customer.id, registration_number: form.registration, make: form.make,
          model: form.model, year_of_manufacture: Number(form.manufacture_year), current_odometer: 0,
        })
        setVehicles([...vehicles, vehicle])
      }
      setFormMode(null)
    } catch (saveError) {
      setError(saveError.message)
    }
    setSaving(false)
  }

  function openAddVehicle() {
    setVehicleForm(emptyVehicle)
    setEditingVehicleId(null)
    setVehicleFormMode('add')
  }

  function openEditVehicle(vehicle) {
    setVehicleForm({
      registration: getRegistration(vehicle),
      make: vehicle.make,
      model: vehicle.model,
      model_range: vehicle.model_range || '',
      manufacture_year: getVehicleYear(vehicle),
      odometer: getVehicleOdometer(vehicle),
    })
    setEditingVehicleId(vehicle.id)
    setVehicleFormMode('edit')
  }

  async function handleVehicleSubmit(event) {
    event.preventDefault()
    setError('')
    if (isRegistrationTaken(vehicleForm.registration, editingVehicleId)) {
      setError('That registration already belongs to another vehicle.')
      return
    }
    setSaving(true)
    const details = {
      registration: vehicleForm.registration, make: vehicleForm.make, model: vehicleForm.model,
      model_range: vehicleForm.model_range || null,
      manufacture_year: Number(vehicleForm.manufacture_year), odometer: Number(vehicleForm.odometer),
    }
    try {
      if (vehicleFormMode === 'edit') {
        const updatedVehicle = await sendData('/api/vehicles/' + editingVehicleId, 'PATCH', details)
        setVehicles(vehicles.map((vehicle) => vehicle.id === editingVehicleId ? updatedVehicle : vehicle))
      } else {
        const vehicle = await sendData('/api/vehicles', 'POST', { ...details, customer_id: selectedId })
        setVehicles([...vehicles, vehicle])
      }
      setVehicleFormMode(null)
    } catch (saveError) {
      setError(saveError.message)
    }
    setSaving(false)
  }

  async function deleteCustomer() {
    const confirmed = window.confirm(
      'Delete ' + selectedCustomer.full_name + '?\n\n' +
      'This also deletes their ' + selectedVehicles.length + ' vehicle(s) and ' +
      selectedAppointments.length + ' appointment(s). This cannot be undone.',
    )
    if (!confirmed) return
    setError('')
    try {
      await sendData('/api/customers/' + selectedId, 'DELETE')
      setCustomers(customers.filter((customer) => customer.id !== selectedId))
      setVehicles(vehicles.filter((vehicle) => vehicle.customer_id !== selectedId))
      setAppointments(appointments.filter((appointment) => appointment.customer_id !== selectedId))
      setSelectedId(null)
      setFormMode(null)
      setVehicleFormMode(null)
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  async function deleteVehicle(vehicle) {
    const confirmed = window.confirm('Delete ' + getRegistration(vehicle) + '? This cannot be undone.')
    if (!confirmed) return
    setError('')
    try {
      await sendData('/api/vehicles/' + vehicle.id, 'DELETE')
      setVehicles(vehicles.filter((item) => item.id !== vehicle.id))
      if (editingVehicleId === vehicle.id) setVehicleFormMode(null)
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  return (
    <section className="page-content">
      <div className="page-title-row">
        <div>
          <h1>Customers</h1>
          <p className="page-intro">View customer details, their vehicles and appointment history.</p>
        </div>
        <button className="primary-button" type="button" onClick={openAddForm}>
          {formMode === 'add' ? 'Close form' : '+ New customer'}
        </button>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}

      {formMode && (
        <form className="customer-form" onSubmit={handleSubmit}>
          <h2>{formMode === 'edit' ? 'Edit ' + selectedCustomer.full_name : 'New customer'}</h2>
          <label>
            Full name
            <input name="full_name" value={form.full_name} onChange={handleChange} required />
          </label>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={handleChange} />
          </label>
          <label>
            Phone
            <input name="phone" type="tel" value={form.phone} onChange={handleChange} />
          </label>
          <label>
            Address
            <input name="address" value={form.address} onChange={handleChange} />
          </label>

          {formMode === 'add' && (
            <fieldset className="customer-fieldset wide-field">
              <legend>Vehicle</legend>
              <label>
                Registration
                <input name="registration" value={form.registration} onChange={handleChange} required />
              </label>
              <label>
                Make
                <input name="make" value={form.make} onChange={handleChange} required />
              </label>
              <label>
                Model
                <input name="model" value={form.model} onChange={handleChange} required />
              </label>
              <label>
                Year
                <input name="manufacture_year" type="number" min="1886" max="2100" value={form.manufacture_year} onChange={handleChange} required />
              </label>
            </fieldset>
          )}

          <div className="form-buttons wide-field">
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : formMode === 'edit' ? 'Save changes' : 'Add customer'}
            </button>
            <button className="secondary-button" type="button" onClick={() => setFormMode(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <label className="customer-search">
        Search
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, email, phone or registration"
        />
      </label>

      {loading ? (
        <p>Loading customers...</p>
      ) : (
        <div className="customers-layout">
          {visibleCustomers.length === 0 ? (
            <p className="empty-message">No customers found.</p>
          ) : (
            <div className="customer-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Vehicles</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCustomers.map((customer) => (
                    <tr key={customer.id} className={customer.id === selectedId ? 'selected-row' : ''}>
                      <td>
                        {customer.full_name}
                        <small>{customer.email}</small>
                      </td>
                      <td>{customer.phone || '—'}</td>
                      <td>
                        {getCustomerVehicles(customer.id).map(getRegistration).join(', ') || '—'}
                      </td>
                      <td>
                        <button className="secondary-button" type="button" onClick={() => selectCustomer(customer.id)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <section className="customer-panel">
            {!selectedCustomer ? (
              <p className="panel-hint">Select a customer to see their vehicles and appointment history.</p>
            ) : (
              <>
                <div className="panel-heading">
                  <h2>{selectedCustomer.full_name}</h2>
                  <div className="row-buttons">
                    <button className="secondary-button" type="button" onClick={openEditForm}>
                      Edit details
                    </button>
                    <button className="delete-button" type="button" onClick={deleteCustomer}>
                      Delete customer
                    </button>
                  </div>
                </div>
                <dl className="customer-details">
                  <dt>Email</dt>
                  <dd>{selectedCustomer.email || '—'}</dd>
                  <dt>Phone</dt>
                  <dd>{selectedCustomer.phone || '—'}</dd>
                  <dt>Address</dt>
                  <dd>{selectedCustomer.address || '—'}</dd>
                </dl>

                <div className="panel-heading">
                  <h3>Vehicles</h3>
                  <button className="secondary-button" type="button" onClick={openAddVehicle}>
                    + Add vehicle
                  </button>
                </div>

                {vehicleFormMode && (
                  <form className="customer-form vehicle-form" onSubmit={handleVehicleSubmit}>
                    <label>
                      Registration
                      <input name="registration" value={vehicleForm.registration} onChange={handleVehicleChange} required />
                    </label>
                    <label>
                      Make
                      <input name="make" value={vehicleForm.make} onChange={handleVehicleChange} required />
                    </label>
                    <label>
                      Model
                      <input name="model" value={vehicleForm.model} onChange={handleVehicleChange} required />
                    </label>
                    <label>
                      Model range
                      <input name="model_range" value={vehicleForm.model_range} onChange={handleVehicleChange} />
                    </label>
                    <label>
                      Year
                      <input name="manufacture_year" type="number" min="1886" max="2100" value={vehicleForm.manufacture_year} onChange={handleVehicleChange} required />
                    </label>
                    <label>
                      Odometer
                      <input name="odometer" type="number" min="0" value={vehicleForm.odometer} onChange={handleVehicleChange} required />
                    </label>
                    <div className="form-buttons wide-field">
                      <button className="primary-button" type="submit" disabled={saving}>
                        {saving ? 'Saving...' : vehicleFormMode === 'edit' ? 'Save vehicle' : 'Add vehicle'}
                      </button>
                      <button className="secondary-button" type="button" onClick={() => setVehicleFormMode(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {selectedVehicles.length === 0 ? (
                  <p>No vehicles yet.</p>
                ) : (
                  <div className="customer-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Registration</th>
                          <th>Vehicle</th>
                          <th>Year</th>
                          <th>Odometer</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedVehicles.map((vehicle) => (
                          <tr key={vehicle.id}>
                            <td>{getRegistration(vehicle)}</td>
                            <td>
                              {vehicle.make} {vehicle.model}
                              {vehicle.model_range && <small>{vehicle.model_range}</small>}
                            </td>
                            <td>{getVehicleYear(vehicle)}</td>
                            <td>{getVehicleOdometer(vehicle).toLocaleString('en-GB')} mi</td>
                            <td className="row-buttons">
                              <button className="secondary-button" type="button" onClick={() => openEditVehicle(vehicle)}>
                                Edit
                              </button>
                              <button className="delete-button" type="button" onClick={() => deleteVehicle(vehicle)}>
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <h3>Appointment history</h3>
                {selectedAppointments.length === 0 ? (
                  <p>No appointments yet.</p>
                ) : (
                  <div className="customer-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Vehicle</th>
                          <th>Status</th>
                        <th>Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedAppointments.map((appointment) => (
                          <tr key={appointment.id}>
                            <td>
                              {formatDate(appointment.appointment_date)}
                              {appointment.notes && <small>{appointment.notes}</small>}
                            </td>
                            <td>{appointment.vehicle?.registration || getRegistration(vehicles.find((vehicle) => vehicle.id === appointment.vehicle_id) || {})}</td>
                            <td className="status-text">{formatStatus(appointment.status)}</td>
                            <td>{formatMoney(appointment.total_cost)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

export default CustomersPage
