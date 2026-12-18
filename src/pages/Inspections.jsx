import { useEffect, useState } from 'react'
import { formatDate, getData, sendData } from '../utils.js'
import './Inspections.css'

const emptyInspectionForm = {
  appointment_id: '',
  odometer: '',
  emissions_status: 'passed',
  tyre_wear: 0,
  brake_pad_wear: 0,
  suspension_lifetime_months: 0,
  exhaust_condition: 'good',
  bodywork_condition: 'good',
  result: 'passed',
  notes: '',
}

function InspectionsPage() {
  const [appointments, setAppointments] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [inspections, setInspections] = useState([])
  const [form, setForm] = useState(emptyInspectionForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [selectedInspection, setSelectedInspection] = useState(null)
  const [vehicleFilter, setVehicleFilter] = useState('all')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadInspectionPage() {
      try {
        const appointmentData = await getData('/api/appointments')
        const vehicleData = await getData('/api/vehicles')
        const inspectionData = await getData('/api/inspections')

        setAppointments(appointmentData)
        setVehicles(vehicleData)
        setInspections(inspectionData)
      } catch (loadError) {
        setError(loadError.message)
      }
      setLoading(false)
    }

    loadInspectionPage()
  }, [])

  const selectedAppointment = appointments.find(
    (appointment) => appointment.id === Number(form.appointment_id),
  )

  const visibleInspections = inspections.filter((inspection) => {
    if (vehicleFilter === 'all') {
      return true
    }
    return inspection.vehicle_id === Number(vehicleFilter)
  })

  function changeFormValue(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function startNewInspection() {
    setForm(emptyInspectionForm)
    setEditingId(null)
    setSelectedInspection(null)
    setShowForm(true)
    setError('')
  }

  function editInspection(inspection) {
    setForm({
      appointment_id: String(inspection.appointment_id),
      odometer: inspection.odometer,
      emissions_status: inspection.emissions_status,
      tyre_wear: inspection.tyre_wear,
      brake_pad_wear: inspection.brake_pad_wear,
      suspension_lifetime_months: inspection.suspension_lifetime_months,
      exhaust_condition: inspection.exhaust_condition,
      bodywork_condition: inspection.bodywork_condition,
      result: inspection.result,
      notes: inspection.notes || '',
    })
    setEditingId(inspection.id)
    setSelectedInspection(null)
    setShowForm(true)
    setError('')
  }

  async function saveInspection(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    const inspectionData = {
      appointment_id: Number(form.appointment_id),
      odometer: Number(form.odometer),
      emissions_status: form.emissions_status,
      tyre_wear: Number(form.tyre_wear),
      brake_pad_wear: Number(form.brake_pad_wear),
      suspension_lifetime_months: Number(form.suspension_lifetime_months),
      exhaust_condition: form.exhaust_condition,
      bodywork_condition: form.bodywork_condition,
      result: form.result,
      notes: form.notes || null,
    }

    try {
      const isEditing = editingId !== null
      const url = isEditing ? '/api/inspections/' + editingId : '/api/inspections'
      const method = isEditing ? 'PATCH' : 'POST'
      const savedInspection = await sendData(url, method, inspectionData)

      if (isEditing) {
        setInspections(inspections.map((inspection) =>
          inspection.id === savedInspection.id ? savedInspection : inspection,
        ))
      } else {
        setInspections([savedInspection, ...inspections])
      }

      setShowForm(false)
      setEditingId(null)
      setForm(emptyInspectionForm)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="page-content">
      <div className="page-title-row">
        <div>
          <h1>Inspections</h1>
        </div>
        <button className="primary-button" type="button" onClick={startNewInspection}>
          + New inspection
        </button>
      </div>

      {error && <p className="error-message" role="alert">{error}</p>}

      {showForm && (
        <form className="inspection-form" onSubmit={saveInspection}>
          <h2>{editingId === null ? 'New inspection' : 'Edit inspection'}</h2>

          <label>
            Appointment
            <select
              name="appointment_id"
              value={form.appointment_id}
              onChange={changeFormValue}
              required
            >
              <option value="">Choose an appointment</option>
              {appointments.map((appointment) => (
                <option key={appointment.id} value={appointment.id}>
                  {formatDate(appointment.appointment_date)} — {appointment.vehicle.registration}
                </option>
              ))}
            </select>
          </label>

          <p className="inspection-vehicle">
            Vehicle: {selectedAppointment ? selectedAppointment.vehicle.registration : 'Choose an appointment'}
          </p>

          <h3>Inspection results</h3>

          <label>
            Odometer reading (miles)
            <input
              name="odometer"
              type="number"
              min="0"
              value={form.odometer}
              onChange={changeFormValue}
              required
            />
          </label>

          <label>
            Emissions status
            <select name="emissions_status" value={form.emissions_status} onChange={changeFormValue}>
              <option value="passed">Passed</option>
              <option value="advisory">Advisory</option>
              <option value="failed">Failed</option>
              <option value="not_tested">Not tested</option>
            </select>
          </label>

          <label>
            Tyre wear (%)
            <input
              name="tyre_wear"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.tyre_wear}
              onChange={changeFormValue}
              required
            />
          </label>

          <label>
            Brake pad wear (%)
            <input
              name="brake_pad_wear"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.brake_pad_wear}
              onChange={changeFormValue}
              required
            />
          </label>

          <label>
            Suspension lifetime (months)
            <input
              name="suspension_lifetime_months"
              type="number"
              min="0"
              value={form.suspension_lifetime_months}
              onChange={changeFormValue}
              required
            />
          </label>

          <label>
            Exhaust condition
            <select name="exhaust_condition" value={form.exhaust_condition} onChange={changeFormValue}>
              <option value="good">Good</option>
              <option value="advisory">Advisory</option>
              <option value="poor">Poor</option>
            </select>
          </label>

          <label>
            Bodywork condition
            <select name="bodywork_condition" value={form.bodywork_condition} onChange={changeFormValue}>
              <option value="good">Good</option>
              <option value="advisory">Advisory</option>
              <option value="poor">Poor</option>
            </select>
          </label>

          <label>
            Overall result
            <select name="result" value={form.result} onChange={changeFormValue}>
              <option value="passed">Passed</option>
              <option value="advisory">Advisory</option>
              <option value="failed">Failed</option>
            </select>
          </label>

          <label className="inspection-full-width-field">
            Additional notes
            <textarea name="notes" rows="3" value={form.notes} onChange={changeFormValue} />
          </label>

          <div className="inspection-form-buttons inspection-full-width-field">
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId === null ? 'Save inspection' : 'Update inspection'}
            </button>
            <button className="secondary-button" type="button" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {selectedInspection && (
        <section className="inspection-details">
          <div className="inspection-details-heading">
            <h2>Inspection details</h2>
            <button className="secondary-button" type="button" onClick={() => setSelectedInspection(null)}>
              Close
            </button>
          </div>
          <p><strong>Date:</strong> {formatDate(selectedInspection.appointment_date)}</p>
          <p><strong>Vehicle:</strong> {selectedInspection.registration}</p>
          <p><strong>Mechanic(s):</strong> {selectedInspection.mechanic}</p>
          <p><strong>Result:</strong> {selectedInspection.result}</p>
          <p><strong>Odometer:</strong> {selectedInspection.odometer} miles</p>
          <p><strong>Emissions:</strong> {selectedInspection.emissions_status}</p>
          <p><strong>Tyre wear:</strong> {selectedInspection.tyre_wear}%</p>
          <p><strong>Brake pad wear:</strong> {selectedInspection.brake_pad_wear}%</p>
          <p><strong>Suspension lifetime:</strong> {selectedInspection.suspension_lifetime_months} months</p>
          <p><strong>Exhaust:</strong> {selectedInspection.exhaust_condition}</p>
          <p><strong>Bodywork:</strong> {selectedInspection.bodywork_condition}</p>
          <p><strong>Notes:</strong> {selectedInspection.notes || 'No notes'}</p>
        </section>
      )}

      <div className="previous-inspections-heading">
        <h2>Previous inspections</h2>
        <label>
          Show vehicle history
          <select value={vehicleFilter} onChange={(event) => setVehicleFilter(event.target.value)}>
            <option value="all">All vehicles</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.registration_number}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p>Loading inspections...</p>
      ) : visibleInspections.length === 0 ? (
        <p className="empty-message">No inspections found.</p>
      ) : (
        <div className="inspection-table-container">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Vehicle</th>
                <th>Mechanic</th>
                <th>Result</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleInspections.map((inspection) => (
                <tr key={inspection.id}>
                  <td>{formatDate(inspection.appointment_date)}</td>
                  <td>{inspection.registration}</td>
                  <td>{inspection.mechanic}</td>
                  <td>{inspection.result}</td>
                  <td className="inspection-row-actions">
                    <button type="button" onClick={() => setSelectedInspection(inspection)}>
                      View
                    </button>
                    <button type="button" onClick={() => editInspection(inspection)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => setVehicleFilter(String(inspection.vehicle_id))}>
                      Vehicle history
                    </button>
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

export default InspectionsPage
