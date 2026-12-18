import './App.css'
import DashboardPage from './pages/Dashboard.jsx'
import Mechanics from './pages/Mechanics.jsx'
import Reports from './pages/Reports.jsx'
import AppointmentsPage from './pages/Appointments.jsx'
import CustomersPage from './pages/Customers.jsx'
import ServicesPage from './pages/Services.jsx'
import PartsPage from './pages/Parts.jsx'
import InspectionsPage from './pages/Inspections.jsx'
import BillingCostsPage from './pages/BillingCosts.jsx'
import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'

const pages = [
  { name: 'Dashboard', path: '/' },
  { name: 'Appointments', path: '/appointments' },
  { name: 'Customers', path: '/customers' },
  { name: 'Mechanics', path: '/mechanics' },
  { name: 'Inspections', path: '/inspections' },
  { name: 'Parts & Inventory', path: '/parts' },
  { name: 'Services', path: '/services' },
  { name: 'Billing & Costs', path: '/costs' },
  { name: 'Reports & analytics', path: '/reports' },
]

function Sidebar() {
  return (
    <aside className="sidebar">
      <NavLink className="brand" to="/">
        <span className="brand-mark">G</span>
        <span>GaragePro</span>
      </NavLink>
      <p className="sidebar-title">MENU</p>
      <nav className="sidebar-links" aria-label="Main navigation">
        {pages.map((page) => (
          <NavLink
            key={page.path}
            to={page.path}
            end={page.path === '/'}
            className={({ isActive }) => isActive ? 'side-link active' : 'side-link'}
          >
            {page.name}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
function ThemeToggle() {
  // Remember the current theme. Start with whatever <html> already saves.
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')

    // Every time the "theme" changes, update the <html> tag.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // Storage can be blocked (e.g. private browsing), the toggle still works for this visit
    }
  }, [theme])

    // Work out what the other theme is
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

    // Show a button that switches to the other theme when clicked
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={`Switch to ${nextTheme} mode`}
    >
      {theme === 'dark' ? '☀ Light mode' : '☾ Dark mode'}
    </button>
  )
}

function Workspace() {
  const location = useLocation()
  const currentPage = pages.find((page) => page.path === location.pathname)

  return (
      <div className="app-shell">
        <Sidebar />
        <main className="main-area">
          <header className="topbar">
            <span>Workspace / {currentPage ? currentPage.name : 'Page'}</span>
            <div className="topbar-actions">
              <span>{new Date().toLocaleDateString('en-GB', { dateStyle: 'long' })}</span>
              <ThemeToggle />
            </div>
          </header>
          <Outlet />
        </main>
      </div>
  )
}

function App() {
  return (
      <BrowserRouter>
        <Routes>
          <Route element={<Workspace />}>
            <Route index element={<DashboardPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="mechanics" element={<Mechanics />} />
            <Route path="inspections" element={<InspectionsPage />} />
            <Route path="parts" element={<PartsPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="costs" element={<BillingCostsPage />} />
            <Route path="reports" element={<Reports />} />
          </Route>
        </Routes>
      </BrowserRouter>
  )
}

export default App


