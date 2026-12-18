import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { formatDate, formatMoney, formatStatus } from '../utils.js'
import './Dashboard.css'

function DashboardPage() {
  const [appointments, setAppointments] = useState([])
  const [mechanics, setMechanics] = useState([])
  const [lowStockParts, setLowStockParts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [backendStatus, setBackendStatus] = useState('Checking the backend...')

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const healthResponse = await fetch('/api/health')
        const appointmentResponse = await fetch('/api/appointments')
        const mechanicResponse = await fetch('/api/mechanics')
        const partsResponse = await fetch('/api/parts?order_status=low_stock')
        if (!healthResponse.ok || !appointmentResponse.ok || !mechanicResponse.ok || !partsResponse.ok) {
          throw new Error('Could not load dashboard data.')
        }
        const health = await healthResponse.json()
        setBackendStatus(`Backend: ${health.database}`)
        setAppointments(await appointmentResponse.json())
        setMechanics(await mechanicResponse.json())
        setLowStockParts(await partsResponse.json())
      } catch (loadError) {
        setBackendStatus('Backend is not connected')
        setError(loadError.message)
      }
      setLoading(false)
    }
    loadDashboardData()
  }, [])

  const today = new Date()
  const appointmentsThisMonth = appointments.filter((appointment) => {
    const date = new Date(appointment.appointment_date)
    return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
  })
  const completedAppointments = appointmentsThisMonth.filter(
    (appointment) => appointment.status === 'completed',
  )
  const vehiclesServiced = new Set(
    completedAppointments.map((appointment) => appointment.vehicle_id),
  ).size
  const appointmentsInProgress = appointments.filter(
    (appointment) => appointment.status === 'in_progress',
  )
  const firstDayOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const lastMonthRevenue = appointments
    .filter((appointment) => {
      const date = new Date(appointment.appointment_date)
      return appointment.status === 'completed'
        && date >= firstDayOfLastMonth
        && date < firstDayOfThisMonth
    })
    .reduce((total, appointment) => total + Number(appointment.total_cost || 0), 0)
  const recentAppointments = appointments.slice(0, 5)

  return (
    <section className="page-content">
      <div className="page-title-row">
        <div>
          <h1>Dashboard</h1>
        </div>
        <NavLink className="button-link" to="/appointments">Appointments</NavLink>
      </div>
      <p className="connection-message" role="status">
        {backendStatus}
      </p>
      {error && <p className="error-message" role="alert">{error}</p>}

      {loading ? (
        <p>Loading dashboard...</p>
      ) : (
        <>
          <div className="dashboard-cards">
            <article className="dashboard-card">
              <span>Appointments this month</span>
              <strong>{appointmentsThisMonth.length}</strong>
            </article>
            <article className="dashboard-card">
              <span>Vehicles serviced</span>
              <strong>{vehiclesServiced}</strong>
            </article>
            <article className="dashboard-card">
              <span>Active mechanics</span>
              <strong>{mechanics.length}</strong>
            </article>
            <article className="dashboard-card">
              <span>Parts low in stock</span>
              <strong>{lowStockParts.length}</strong>
            </article>
            <article className="dashboard-card">
              <span>Revenue last month</span>
              <strong>{formatMoney(lastMonthRevenue)}</strong>
            </article>
          </div>

          <div className="dashboard-content-sections">
            <section className="dashboard-panel">
              <h2>Recent appointments</h2>
              {recentAppointments.length === 0 ? (
                <p>No appointments yet.</p>
              ) : (
                <div className="recent-appointments-table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Vehicle</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAppointments.map((appointment) => (
                        <tr key={appointment.id}>
                          <td>{formatDate(appointment.appointment_date)}</td>
                          <td>{appointment.customer.full_name}</td>
                          <td>{appointment.vehicle.registration}</td>
                          <td className="appointment-status">
                            {formatStatus(appointment.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <h2>Workshop summary</h2>
              <p>{appointmentsInProgress.length} appointments in progress</p>
              {appointmentsInProgress.length > 0 && (
                <ul className="dashboard-activity-list">
                  {appointmentsInProgress.slice(0, 3).map((appointment) => (
                    <li key={appointment.id}>
                      <strong>{appointment.vehicle.registration}</strong>
                      <span>{appointment.customer.full_name}</span>
                    </li>
                  ))}
                </ul>
              )}

              <h3>Parts low in stock</h3>
              {lowStockParts.length === 0 ? (
                <p>No parts marked low in stock.</p>
              ) : (
                <ul className="dashboard-activity-list">
                  {lowStockParts.slice(0, 3).map((part) => (
                    <li key={part.id}>
                      <strong>{part.name}</strong>
                      <span>{part.stock_quantity} in stock</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  )
}

export default DashboardPage
