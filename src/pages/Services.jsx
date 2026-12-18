import { useEffect, useState } from 'react'
import { formatMoney, getData, sendData } from '../utils.js'
import './Services.css'

const emptyService = { name: '', category: '', standard_cost: '', description: '', is_offered: true }

function ServicesPage() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  // 'all', 'offered' or 'not_offered'
  const [offeredFilter, setOfferedFilter] = useState('all')
  // formMode is null (form hidden), 'add' or 'edit'
  const [formMode, setFormMode] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyService)

  useEffect(() => {
    async function loadServices() {
      try {
        setServices(await getData('/api/services'))
      } catch {
        setError('Could not load services.')
      }
      setLoading(false)
    }
    loadServices()
  }, [])

  // Every category used so far, for the filter and the form suggestions.
  const categories = [...new Set(services.map((service) => service.category))].sort()

  const visibleServices = services.filter((service) => {
    const searchText = search.toLowerCase()
    const matchesSearch = service.name.toLowerCase().includes(searchText) ||
      (service.description || '').toLowerCase().includes(searchText)
    const matchesCategory = categoryFilter === '' || service.category === categoryFilter
    const matchesOffered = offeredFilter === 'all' ||
      (offeredFilter === 'offered' ? service.is_offered : !service.is_offered)
    return matchesSearch && matchesCategory && matchesOffered
  })

  const editingService = services.find((service) => service.id === editingId)
  // Show a reminder when a used service is about to get a new price.
  const priceChanged = formMode === 'edit' && editingService &&
    Number(form.standard_cost) !== Number(editingService.standard_cost)

  function handleChange(event) {
    // Checkboxes store true/false in "checked"; every other input uses "value".
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm({ ...form, [event.target.name]: value })
  }

  function openAddForm() {
    if (formMode === 'add') {
      setFormMode(null)
      return
    }
    setForm(emptyService)
    setEditingId(null)
    setFormMode('add')
  }

  function openEditForm(service) {
    setForm({
      name: service.name,
      category: service.category,
      standard_cost: String(service.standard_cost),
      description: service.description || '',
      is_offered: service.is_offered,
    })
    setEditingId(service.id)
    setFormMode('edit')
  }

  function closeForm() {
    setFormMode(null)
    setEditingId(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    const details = {
      name: form.name,
      category: form.category,
      // Sent as text so the price keeps exactly two decimal places.
      standard_cost: Number(form.standard_cost).toFixed(2),
      description: form.description || null,
      is_offered: form.is_offered,
    }
    try {
      if (formMode === 'edit') {
        const updatedService = await sendData('/api/services/' + editingId, 'PATCH', details)
        setServices(services.map((service) => service.id === editingId ? updatedService : service))
      } else {
        const service = await sendData('/api/services', 'POST', details)
        setServices([...services, service])
      }
      closeForm()
    } catch (saveError) {
      setError(saveError.message)
    }
    setSaving(false)
  }

  return (
    <section className="page-content">
      <div className="page-title-row">
        <div>
          <h1>Parts &amp; services</h1>
          <p className="page-intro">Manage the services the garage offers and their standard prices.</p>
        </div>
        <button className="primary-button" type="button" onClick={openAddForm}>
          {formMode === 'add' ? 'Close form' : '+ New service'}
        </button>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}

      {formMode && (
        <form className="service-form" onSubmit={handleSubmit}>
          <h2>{formMode === 'edit' ? 'Edit ' + editingService.name : 'New service'}</h2>
          <label>
            Service name
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>
          <label>
            Category
            <input name="category" list="service-categories" value={form.category} onChange={handleChange} required />
            <datalist id="service-categories">
              {categories.map((category) => <option key={category} value={category} />)}
            </datalist>
          </label>
          <label>
            Standard price (£)
            <input name="standard_cost" type="number" min="0" step="0.01" value={form.standard_cost} onChange={handleChange} required />
          </label>
          <label className="wide-field">
            Description
            <textarea name="description" rows="2" value={form.description} onChange={handleChange} />
          </label>
          <label className="offered-checkbox wide-field">
            <input name="is_offered" type="checkbox" checked={form.is_offered} onChange={handleChange} />
            We still offer this service
          </label>

          {priceChanged && editingService.times_used > 0 && (
            <p className="price-note wide-field">
              This service is on {editingService.times_used} appointment(s). They keep the price
              they were charged ({formatMoney(editingService.standard_cost)} or earlier prices).
              Only new appointments will use {formatMoney(form.standard_cost)}.
            </p>
          )}

          <div className="form-buttons wide-field">
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : formMode === 'edit' ? 'Save changes' : 'Add service'}
            </button>
            <button className="secondary-button" type="button" onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="service-filters">
        <label>
          Search
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or description" />
        </label>
        <label>
          Category
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={offeredFilter} onChange={(event) => setOfferedFilter(event.target.value)}>
            <option value="all">All services</option>
            <option value="offered">Offered</option>
            <option value="not_offered">No longer offered</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p>Loading services...</p>
      ) : visibleServices.length === 0 ? (
        <p className="empty-message">
          {services.length === 0 ? 'No services yet. Add the first one with "+ New service".' : 'No services found.'}
        </p>
      ) : (
        <div className="service-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Standard price</th>
                <th>Used on</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleServices.map((service) => (
                <tr key={service.id} className={service.id === editingId ? 'selected-row' : ''}>
                  <td>
                    {service.name}
                    {service.description && <small>{service.description}</small>}
                  </td>
                  <td>{service.category}</td>
                  <td>{formatMoney(service.standard_cost)}</td>
                  <td>{service.times_used} appointment(s)</td>
                  <td>{service.is_offered ? 'Offered' : 'No longer offered'}</td>
                  <td>
                    <button className="secondary-button" type="button" onClick={() => openEditForm(service)}>
                      Edit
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

export default ServicesPage
