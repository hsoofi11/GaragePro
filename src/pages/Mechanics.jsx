import React, { useState, useEffect } from "react";
import { getData, sendData } from '../utils.js'
import "./Dashboard.css";
import "./Appointments.css";

function Mechanics() {

  const [mechanics, setMechanics] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [editMechanic, setEditMechanic] = useState(null)

  // stores information when adding a new mechanic
  const [form, setForm] = useState({
    full_name: '',
    hourly_rate: '',
    email: '',
  })

  // stores information entered when editing a mechanic's employabilty status at the garage who's in the database
  const [editForm, setEditForm] = useState({
    full_name: '',
    hourly_rate: '',
    email: '',
    is_active: true,
  })

  // retreives the records of the mechanics in the backend
  useEffect(() => {
    async function loadData() {
      try {
        setMechanics(await getData('/api/mechanics'))
      } catch {
        setError('Could not load mechanics.')
      }
      setLoading(false)
    }

    loadData()
  }, [])

  const visibleMechanics = mechanics.filter((mechanic) => {
    const searchText = search.toLowerCase()
    return mechanic.full_name.toLowerCase().includes(searchText) ||
      String(mechanic.hourly_rate).includes(searchText) ||
      (mechanic.email || '').toLowerCase().includes(searchText) ||
      (mechanic.is_active ? 'active' : 'inactive').includes(searchText)
  })

  // updates the information in the database
  // this is used for updating whther someone still works there or not
  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    })
  }

  // adds the information about the new mechanic to the backend
  async function handleSubmit(event) {
    // prevents the page from refreshing after the form has been submitted
    event.preventDefault()
    
    // check email to see if it's valid
    // /^[^\s@]+@[^\s@]+\.[^\s@]+$/ is a regular expression (RegEx)
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    
    // .trim() removes any whitespaces from the beginning and end of the email
    // also checks to see if the email is invalid, if it's invalid an error message is displayed
    if (!emailPattern.test(form.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    // .some checks to see if at least one item from the database meets the condition
    // the condition checks to see if the full name that the user has entered is the same as another full name in the database
    const nameExists = mechanics.some(
    mechanic => mechanic.full_name.toLowerCase().trim() === form.full_name.toLowerCase().trim()
    )

    // if the full name entered is the same as one in the database
    if (nameExists) {
      setError('A mechanic with this name is already registered.')
      return
    }
    
    // .some checks to see if at least one item from the database meets the condition
    // the condition checks to see if the email address that the user has entered is the same as another email address in the database
    const emailExists = mechanics.some(
    mechanic => (mechanic.email || '').toLowerCase().trim() === form.email.toLowerCase().trim()
    )

    // if the email entered is the same as one in the database
    if (emailExists) {
      setError('This email address is already registered to another mechanic.')
      return
    }

    // removes any error messages that were previously displayed
    setError('')

    // information is currently being saved
    setSaving(true)

    try {
      // sends the details of the new mechanic to the database
      const mechanic = await sendData('/api/mechanics', 'POST', {
        full_name: form.full_name,
        hourly_rate: Number(form.hourly_rate),
        email: form.email,
      })

      // displays the new mechanic onto the front end
      setMechanics([...mechanics, mechanic])

      // closes the form for adding a new mechanic
      setShowForm(false)

      setForm({
        full_name: '',
        hourly_rate: '',
        email: '',
      })

      // if a new mechanics details couldnt be saved it will display an error message
    } catch (saveError) {
      setError(saveError.message)
    }

  // onces saving process is finished it will be set to false
  // to indicate that it has finished
    setSaving(false)
  }

  // loads the details for the mechanic the user wishes to edit
  // user can only edit whether someone still works there or not
  function handleEdit(mechanic) {
  setEditMechanic(mechanic.id)

  setEditForm({
    full_name: mechanic.full_name,
    hourly_rate: String(mechanic.hourly_rate),
    email: mechanic.email,
    is_active: mechanic.is_active ?? true,
  })
}

// saves the changes for the mechanic that the user just edited
async function handleUpdate(event) {
  // prevents the page from refreshing after the form has been submitted
  event.preventDefault()
  // removes any error messages that were previously displayed
  setError('')

  // check email to see if it's valid
  // /^[^\s@]+@[^\s@]+\.[^\s@]+$/ is a regular expression (RegEx)
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  // .trim() removes any whitespaces from the beginning and end of the email
  // also checks to see if the email is invalid, if it's invalid an error message is displayed
  if (!emailPattern.test(editForm.email.trim())) {
    setError('Please enter a valid email address.')
    return
  }

  // Checks that the hourly rate is valid
  const rate = Number(editForm.hourly_rate)

  if (!Number.isFinite(rate) || rate < 20 || rate > 60) {
    setError('Hourly rate must be between £20 and £60, with up to 2 decimal places.')
    return
  }

  // information is currently being saved
  setSaving(true)

  // Attemping to update data for mechanics
  try {
    // sends request to backend
    const updatedMechanic = await sendData(
      // attempts to identify which mechanic's data will be updated
      `/api/mechanics/${editMechanic}`,
      // tells the backend the users wants to update a mechanics data which is already present in the database
      'PATCH',
      {
        full_name: editForm.full_name,
        hourly_rate: rate,
        email: editForm.email,
        is_active: editForm.is_active,
      }
    )

    // updates the frontend with the data that user has changed
    // uses .map to go through every item in the array, it goes through the array using.id
    setMechanics(mechanics.map(mechanic => mechanic.id === editMechanic ? updatedMechanic : mechanic))

    // closes the editing form
    setEditMechanic(null)

  } catch (error) {
    setError(error.message)
  }

  // onces saving process is finished it will be set to false
  // to indicate that it has finished
  setSaving(false)
}

  return (
    <section className="page-content">

      <div className="page-title-row">
        <div>
          <h1>GaragePro Mechanics</h1>
          <p className="page-intro">
            The mechanics active this month.
          </p>
        </div>
        {/*button to display the form for adding a new mechanic*/}
        <button className="primary-button" type="button" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Close form' : '+ Add mechanic'}
        </button>
      </div>

      {showForm && (
        <form className="appointment-form" onSubmit={handleSubmit}>
          <h2>New mechanic</h2>

          <label>
            Full name
            <input name="full_name" value={form.full_name} onChange={handleChange} required />
          </label>

          <label>
            Hourly rate (£)
            <input type="number" name="hourly_rate" value={form.hourly_rate} onChange={handleChange} min="20" max="60" step = "0.01" required />
          </label>

          <label>
            Email Address
            <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="example@email.com" required />
          </label>

          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Add mechanic'}
          </button>

        </form>
        )}

      <label className="customer-search">
        Search
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Full name, hourly rate, email or status"
        />
      </label>

      {/*Error message if the data from the database doesn't load*/}
      {error && <p className="error-message" role="alert">{error}</p>}

      {/*A loading message for when the data is being collected from the database*/}
      {loading ? (
      <p>Loading mechanics...</p>
      ) : (
      <>
        <h3>Active Mechanics</h3>

        <div className="dashboard-cards">
        {visibleMechanics.filter(mechanic => mechanic.is_active !== false).map(mechanic => (
          <article className="dashboard-card" key={mechanic.id}>

          {/*Without this these fields won't be displayed when editing a persons status*/}
          <span>Mechanic Name</span>
          <strong>{mechanic.full_name}</strong>
          <span>Hourly Rate: £{Number(mechanic.hourly_rate).toFixed(2)}</span>
          <span>{mechanic.email}</span>
          
          {/* checks whether the id  of the mechanic being edited matches the one being displayed */}
          {/* ? means if the condition is true */}
          {/* form onSubmit displays the update form */}
          {editMechanic === mechanic.id ? (
          <form onSubmit={handleUpdate}>

          <div>
            <label>
              Full name
              <input type="text" value={editForm.full_name} onChange={e => setEditForm({...editForm, full_name: e.target.value})} required />
            </label>
          </div>

          <div>
            <label>
              Hourly rate (£)
              <input type="number" value={editForm.hourly_rate} onChange={e => setEditForm({ ...editForm, hourly_rate: e.target.value})} min="20" max="60" step="0.01" required />
            </label>
          </div>

          <div>
            <label>
              Email address
              <input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} required />
            </label>
          </div>

          <div>
            <label>
              Employment status
              <select value={String(editForm.is_active)} onChange={e => setEditForm({...editForm, is_active: e.target.value === 'true'})} >
                <option value="true">Still working here</option>
                <option value="false">No longer working here</option>
              </select>
            </label>
          </div>

            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            <button type="button" onClick={() => setEditMechanic(null)}>
              Cancel
            </button>

          </form>
        ) : (
          <button type="button" onClick={() => handleEdit(mechanic)}>
            Edit Mechanic
          </button>
        )}

          </article>
          ))}
        </div>

        <h3>Inactive Mechanics</h3>

        <div className="dashboard-cards">
        {visibleMechanics.filter(mechanic => mechanic.is_active === false).map(mechanic => (
          <article className="dashboard-card" key={mechanic.id}>
            
         {/*Without this these fields won't be displayed when editing a persons status*/}
          <span>Mechanic Name</span>
          <strong>{mechanic.full_name}</strong>
          <span>Hourly Rate: £{Number(mechanic.hourly_rate).toFixed(2)}</span>
          <span>{mechanic.email}</span>

          {/* checks whether the id  of the mechanic being edited matches the one being displayed */}
          {/* ? means if the condition is true */}
          {/* form onSubmit displays the update form */}
          {editMechanic === mechanic.id ? (
          <form onSubmit={handleUpdate}>

          <div>
            <label>
              Full name
              <input type="text" value={editForm.full_name} onChange={e => setEditForm({...editForm, full_name: e.target.value })} required />
            </label>
          </div>

          <div>
            <label>
              Hourly rate (£)
              <input type="number" value={editForm.hourly_rate} onChange={e => setEditForm({...editForm, hourly_rate: e.target.value})} min="20" max="60" step="0.01" required />
            </label>
          </div>

          <div>
            <label>
              Email address
              <input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} required />
            </label>
          </div>

          <div>
            <label>
              Employment status
              <select value={String(editForm.is_active)} onChange={e => setEditForm({...editForm, is_active: e.target.value === 'true'})} >
                <option value="true">Still working here</option>
                <option value="false">No longer working here</option>
              </select>
            </label>
          </div>
          
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            <button type="button" onClick={() => setEditMechanic(null)}>
              Cancel
            </button>

          </form>
        ) : (
          <button type="button" onClick={() => handleEdit(mechanic)}>
            Edit Mechanic
          </button>
        )}
      </article>
      ))}
    </div>
  </>
)}
    </section>
  );
}

export default Mechanics;
