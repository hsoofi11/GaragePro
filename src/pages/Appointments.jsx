import { useEffect, useState } from 'react'
import {
  formatDate,
  formatMoney,
  formatStatus,
  getData,
  sendData,
  statuses,
} from '../utils.js'
import './Appointments.css'

const emptyAppointmentForm = {
  customer_id: 'new',
  vehicle_id: 'new',
  full_name: '',
  email: '',
  phone: '',
  address: '',
  registration: '',
  make: '',
  model: '',
  manufacture_year: new Date().getFullYear(),
  odometer: 0,
  service_id: '',
  appointment_date: '',
  notes: '',
}

// Older appointments were booked as a fixed MOT or service before services came from the Services page.
function appointmentServiceLabel(appointment) {
  if (appointment.services && appointment.services.length > 0) {
    return appointment.services.join(', ')
  }
  return appointment.appointment_type === 'mot' ? 'MOT (£60)' : 'Service (£120)'
}

function AppointmentsPage() {
  const [appointments, setAppointments] = useState([])
  const [customers, setCustomers] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [form, setForm] = useState(emptyAppointmentForm)

  useEffect(() => {
    // Get the data used by the appointment table and booking form.
    async function loadAppointmentData() {
      try {
        const appointmentData = await getData('/api/appointments')
        const customerData = await getData('/api/customers')
        const vehicleData = await getData('/api/vehicles')
        const serviceData = await getData('/api/services')

        setAppointments(appointmentData)
        setCustomers(customerData)
        setVehicles(vehicleData)
        setServices(serviceData.filter((service) => service.is_offered))
      } catch {
        setError('Could not load appointment data.')
      }
      setLoading(false)
    }
    loadAppointmentData()
  }, [])

  const customerVehicles = vehicles.filter(
      (vehicle) => String(vehicle.customer_id) === form.customer_id,
  )
  const isNewCustomer = form.customer_id === 'new'
  const isNewVehicle = isNewCustomer || form.vehicle_id === 'new'

  const visibleAppointments = appointments.filter((appointment) => {
    const searchText = search.toLowerCase()
    const customerName = appointment.customer.full_name.toLowerCase()
    const registration = appointment.vehicle.registration.toLowerCase()
    const vehicleName = (appointment.vehicle.make + ' ' + appointment.vehicle.model).toLowerCase()
    const matchesSearch = customerName.includes(searchText) ||
        registration.includes(searchText) || vehicleName.includes(searchText)
    const matchesStatus = statusFilter === 'all' || appointment.status === statusFilter
    return matchesSearch && matchesStatus
  })

  function handleFormChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function handleCustomerChange(event) {
    const customerId = event.target.value
    setForm({ ...form, customer_id: customerId, vehicle_id: customerId === 'new' ? 'new' : '' })
  }

  // Save a new customer or vehicle first, then save their appointment.
  async function bookAppointment(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      let customerId = form.customer_id
      if (isNewCustomer) {
        const customer = await sendData('/api/customers', 'POST', {
          full_name: form.full_name,
          email: form.email || null,
          phone: form.phone || null,
          address: form.address || null,
        })
        customerId = String(customer.id)
        setCustomers([...customers, customer])
        setForm({ ...form, customer_id: customerId })
      }

      let vehicleId = form.vehicle_id
      if (isNewVehicle) {
        const vehicle = await sendData('/api/vehicles', 'POST', {
          customer_id: Number(customerId),
          registration_number: form.registration,
          make: form.make,
          model: form.model,
          year_of_manufacture: Number(form.manufacture_year),
          current_odometer: Number(form.odometer),
        })
        vehicleId = String(vehicle.id)
        setVehicles([...vehicles, vehicle])
        setForm({ ...form, customer_id: customerId, vehicle_id: vehicleId })
      }

      const appointment = await sendData('/api/appointments', 'POST', {
        customer_id: Number(customerId),
        vehicle_id: Number(vehicleId),
        appointment_date: new Date(form.appointment_date).toISOString(),
        service_ids: [Number(form.service_id)],
        notes: form.notes || null,
      })
      setAppointments([appointment, ...appointments])
      setShowForm(false)
      setForm(emptyAppointmentForm)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function updateAppointmentStatus(id, newStatus) {
    setError('')
    try {
      const updatedAppointment = await sendData(
          '/api/appointments/' + id,
          'PATCH',
          { status: newStatus },
      )
      const updatedAppointments = appointments.map((appointment) => {
        if (appointment.id === id) {
          return updatedAppointment
        }
        return appointment
      })
      setAppointments(updatedAppointments)
    } catch (saveError) {
      setError(saveError.message)
    }
  }

  return (
      <section className="page-content">
        <div className="page-title-row">
          <div>
            <h1>Appointments</h1>
          </div>
          <button
              className="primary-button"
              type="button"
              onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Close form' : '+ New appointment'}
          </button>
        </div>
        {error && <p className="error-message" role="alert">{error}</p>}

        {showForm && (
            <form className="appointment-form" onSubmit={bookAppointment}>
              <h2>New appointment</h2>

              <label>
                Customer
                <select
                    name="customer_id"
                    value={form.customer_id}
                    onChange={handleCustomerChange}
                >
                  <option value="new">Add a new customer</option>
                  {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.full_name}
                      </option>
                  ))}
                </select>
              </label>

              {isNewCustomer && (
                  <fieldset className="new-customer-and-vehicle-fields full-width-field">
                    <legend>New customer details</legend>
                    <label>
                      Full name
                      <input name="full_name" value={form.full_name} onChange={handleFormChange} required />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" value={form.email} onChange={handleFormChange} />
                    </label>
                    <label>
                      Phone
                      <input name="phone" value={form.phone} onChange={handleFormChange} />
                    </label>
                    <label className="full-width-field">
                      Address
                      <textarea name="address" rows="2" value={form.address} onChange={handleFormChange} />
                    </label>
                  </fieldset>
              )}

              {!isNewCustomer && (
                  <label>
                    Vehicle
                    <select name="vehicle_id" value={form.vehicle_id} onChange={handleFormChange} required>
                      <option value="">Choose a vehicle</option>
                      <option value="new">Add a new vehicle</option>
                      {customerVehicles.map((vehicle) => (
                          <option key={vehicle.id} value={vehicle.id}>
                            {vehicle.registration_number} — {vehicle.make} {vehicle.model}
                          </option>
                      ))}
                    </select>
                  </label>
              )}

              {isNewVehicle && (
                  <fieldset className="new-customer-and-vehicle-fields full-width-field">
                    <legend>Vehicle details</legend>
                    <label>
                      Registration
                      <input name="registration" value={form.registration} onChange={handleFormChange} required />
                    </label>
                    <label>
                      Make
                      <input name="make" value={form.make} onChange={handleFormChange} required />
                    </label>
                    <label>
                      Model
                      <input name="model" value={form.model} onChange={handleFormChange} required />
                    </label>
                    <label>
                      Year
                      <input name="manufacture_year" type="number" min="1886" max="2100" value={form.manufacture_year} onChange={handleFormChange} required />
                    </label>
                    <label>
                      Odometer
                      <input name="odometer" type="number" min="0" value={form.odometer} onChange={handleFormChange} required />
                    </label>
                  </fieldset>
              )}

              <label>
                Service
                <select name="service_id" value={form.service_id} onChange={handleFormChange} required>
                  <option value="">
                    {services.length === 0 ? 'No services offered yet' : 'Choose a service'}
                  </option>
                  {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name} — {formatMoney(service.standard_cost)}
                      </option>
                  ))}
                </select>
              </label>

              <label>
                Date and time
                <input
                    name="appointment_date"
                    type="datetime-local"
                    value={form.appointment_date}
                    onChange={handleFormChange}
                    required
                />
              </label>
              <label className="full-width-field">
                Notes
                <textarea name="notes" rows="3" value={form.notes} onChange={handleFormChange} />
              </label>
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Book appointment'}
              </button>
            </form>
        )}

        <div className="appointments-filters">
          <label>
            Search
            <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Customer, registration, or model"
            />
          </label>
          <label>
            Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              {statuses.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
              ))}
            </select>
          </label>
        </div>
        {loading ? (
            <p>Loading appointments...</p>
        ) : visibleAppointments.length === 0 ? (
            <p className="empty-message">No appointments found.</p>
        ) : (
            <div className="appointments-table-container">
              <table>
                <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Service</th>
                  <th>Status</th>
                </tr>
                </thead>
                <tbody>
                {visibleAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>{formatDate(appointment.appointment_date)}</td>
                      <td>{appointment.customer.full_name}</td>
                      <td>
                        {appointment.vehicle.registration}
                        <small>{appointment.vehicle.make} {appointment.vehicle.model}</small>
                      </td>
                      <td>{appointmentServiceLabel(appointment)}</td>
                      <td>
                        <select
                            value={appointment.status}
                            onChange={(event) => updateAppointmentStatus(appointment.id, event.target.value)}
                        >
                          {statuses.map((status) => (
                              <option key={status} value={status}>
                                {formatStatus(status)}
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
      </section>
  )
}

export default AppointmentsPage
