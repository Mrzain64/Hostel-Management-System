
import { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'

function Complaints() {
  const [students, setStudents] = useState([])
  const [complaints, setComplaints] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingComplaintId, setEditingComplaintId] = useState(null)

  const [formData, setFormData] = useState({
    student: '',
    title: '',
    description: '',
    category: 'Other',
    priority: 'Medium',
    status: 'Pending',
    complaintDate: '',
  })

  useEffect(() => {
    async function loadData() {
      try {
        const [studentsData, complaintsData] = await Promise.all([
          apiFetch('/students'),
          apiFetch('/complaints'),
        ])
  
        setStudents(studentsData)
        setComplaints(complaintsData)
      } catch (error) {
        console.error('Failed to load complaints data:', error)
        alert(error.message)
      }
    }
  
    loadData()
  }, [])
  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  
async function handleSubmit(event) {
  event.preventDefault()

  try {
    const complaintData = {
      ...formData,
      complaintDate: formData.complaintDate || undefined,
    }

    if (editingComplaintId) {
      const updatedComplaint = await apiFetch(
        `/complaints/${editingComplaintId}`,
        {
          method: 'PUT',
          body: JSON.stringify(complaintData),
        }
      )

      setComplaints((previousComplaints) =>
        previousComplaints.map((complaint) =>
          complaint._id === editingComplaintId
            ? updatedComplaint
            : complaint
        )
      )
    } else {
      const newComplaint = await apiFetch('/complaints', {
        method: 'POST',
        body: JSON.stringify(complaintData),
      })

      setComplaints((previousComplaints) => [
        newComplaint,
        ...previousComplaints,
      ])
    }

    resetForm()
  } catch (error) {
    console.error('Failed to save complaint:', error)
    alert(error.message)
  }
}
  function handleEdit(complaint) {
    setEditingComplaintId(complaint._id)

    setFormData({
      student: complaint.student?._id || '',
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      priority: complaint.priority,
      status: complaint.status,
      complaintDate: complaint.complaintDate
        ? complaint.complaintDate.split('T')[0]
        : '',
    })

    setShowForm(true)
  }

  
async function handleDelete(id) {
  const confirmed = window.confirm(
    'Are you sure you want to delete this complaint?'
  )

  if (!confirmed) {
    return
  }

  try {
    await apiFetch(`/complaints/${id}`, {
      method: 'DELETE',
    })

    setComplaints((previousComplaints) =>
      previousComplaints.filter(
        (complaint) => complaint._id !== id
      )
    )
  } catch (error) {
    console.error('Failed to delete complaint:', error)
    alert(error.message)
  }
}

  function resetForm() {
    setFormData({
      student: '',
      title: '',
      description: '',
      category: 'Other',
      priority: 'Medium',
      status: 'Pending',
      complaintDate: '',
    })

    setEditingComplaintId(null)
    setShowForm(false)
  }

  const pendingComplaints =
    complaints.filter(
      (complaint) =>
        complaint.status === 'Pending'
    ).length

  const inProgressComplaints =
    complaints.filter(
      (complaint) =>
        complaint.status === 'In Progress'
    ).length

  const resolvedComplaints =
    complaints.filter(
      (complaint) =>
        complaint.status === 'Resolved'
    ).length

  return (
    <main className="complaints-page">

      <div className="complaints-header">

        <div>
          <p className="complaints-welcome">
            HOSTEL MANAGEMENT
          </p>

          <h1>Complaints</h1>

          <p className="complaints-subtitle">
            Manage and track student complaints
          </p>
        </div>

        <button
          className="complaint-add-button"
          onClick={() => setShowForm(true)}
        >
          <span>+</span>
          Add Complaint
        </button>

      </div>


      <div className="complaint-summary">

        <div className="complaint-summary-card">
          <div className="complaint-summary-icon">
            !
          </div>

          <div>
            <span>Total Complaints</span>
            <strong>{complaints.length}</strong>
          </div>
        </div>

        <div className="complaint-summary-card">
          <div className="complaint-summary-icon">
            ●
          </div>

          <div>
            <span>Pending</span>
            <strong>{pendingComplaints}</strong>
          </div>
        </div>

        <div className="complaint-summary-card">
          <div className="complaint-summary-icon">
            ↻
          </div>

          <div>
            <span>In Progress</span>
            <strong>{inProgressComplaints}</strong>
          </div>
        </div>

        <div className="complaint-summary-card">
          <div className="complaint-summary-icon">
            ✓
          </div>

          <div>
            <span>Resolved</span>
            <strong>{resolvedComplaints}</strong>
          </div>
        </div>

      </div>


      {showForm && (
        <section className="complaint-form-card">

          <div className="complaint-form-header">

            <div>
              <p className="complaint-form-eyebrow">
                COMPLAINT INFORMATION
              </p>

              <h2>
                {editingComplaintId
                  ? 'Edit Complaint'
                  : 'Add New Complaint'}
              </h2>

              <p>
                Record and manage a student complaint
              </p>
            </div>

            <button
              type="button"
              className="complaint-close-button"
              onClick={resetForm}
            >
              ×
            </button>

          </div>


          <form onSubmit={handleSubmit}>

            <div className="complaint-form-grid">

              <div className="complaint-form-group">
                <label>Student</label>

                <select
                  name="student"
                  value={formData.student}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    Select Student
                  </option>

                  {students.map((student) => (
                    <option
                      key={student._id}
                      value={student._id}
                    >
                      {student.name} -{' '}
                      {student.registration}
                    </option>
                  ))}
                </select>
              </div>


              <div className="complaint-form-group">
                <label>Complaint Title</label>

                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter complaint title"
                  required
                />
              </div>


              <div className="complaint-form-group">
                <label>Category</label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                >
                  <option value="Maintenance">
                    Maintenance
                  </option>

                  <option value="Cleanliness">
                    Cleanliness
                  </option>

                  <option value="Food">
                    Food
                  </option>

                  <option value="Electricity">
                    Electricity
                  </option>

                  <option value="Water">
                    Water
                  </option>

                  <option value="Internet">
                    Internet
                  </option>

                  <option value="Security">
                    Security
                  </option>

                  <option value="Other">
                    Other
                  </option>
                </select>
              </div>


              <div className="complaint-form-group">
                <label>Priority</label>

                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="Low">
                    Low
                  </option>

                  <option value="Medium">
                    Medium
                  </option>

                  <option value="High">
                    High
                  </option>
                </select>
              </div>


              <div className="complaint-form-group">
                <label>Status</label>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="Pending">
                    Pending
                  </option>

                  <option value="In Progress">
                    In Progress
                  </option>

                  <option value="Resolved">
                    Resolved
                  </option>
                </select>
              </div>


              <div className="complaint-form-group">
                <label>Complaint Date</label>

                <input
                  type="date"
                  name="complaintDate"
                  value={formData.complaintDate}
                  onChange={handleChange}
                />
              </div>


              <div className="complaint-form-group full-width">
                <label>Description</label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the complaint..."
                  rows="5"
                  required
                ></textarea>
              </div>

            </div>


            <div className="complaint-form-actions">

              <button
                type="button"
                className="complaint-cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="complaint-save-button"
              >
                {editingComplaintId
                  ? 'Update Complaint'
                  : 'Save Complaint'}
              </button>

            </div>

          </form>

        </section>
      )}


      <section className="complaints-list-section">

        <div className="complaints-list-header">

          <div>
            <p className="complaint-list-eyebrow">
              COMPLAINT DIRECTORY
            </p>

            <h2>All Complaints</h2>

            <span>
              {complaints.length} complaint
              {complaints.length !== 1
                ? 's'
                : ''}{' '}
              recorded
            </span>
          </div>

          <div className="complaint-list-count">
            {complaints.length} Records
          </div>

        </div>


        <div className="complaints-table-container">

          <table className="complaints-table">

            <thead>
              <tr>
                <th>Student</th>
                <th>Complaint</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>


            <tbody>

              {complaints.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="empty-complaints"
                  >
                    <div>
                      <span>✓</span>

                      <strong>
                        No complaints found
                      </strong>

                      <p>
                        Student complaints will appear here.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                complaints.map((complaint) => (
                  <tr key={complaint._id}>

                    <td>
                      <div className="complaint-student-cell">

                        <div className="complaint-student-avatar">
                          {complaint.student?.name
                            ? complaint.student.name
                                .charAt(0)
                                .toUpperCase()
                            : '?'}
                        </div>

                        <div>
                          <strong>
                            {complaint.student?.name}
                          </strong>

                          <span>
                            {complaint.student?.registration}
                          </span>
                        </div>

                      </div>
                    </td>


                    <td>
                      <div className="complaint-title-cell">

                        <strong>
                          {complaint.title}
                        </strong>

                        <span>
                          {complaint.description}
                        </span>

                      </div>
                    </td>


                    <td>
                      <span className="complaint-category">
                        {complaint.category}
                      </span>
                    </td>


                    <td>
                      <span
                        className={
                          'complaint-priority ' +
                          complaint.priority
                            .toLowerCase()
                        }
                      >
                        {complaint.priority}
                      </span>
                    </td>


                    <td>
                      <span
                        className={
                          'complaint-status ' +
                          complaint.status
                            .toLowerCase()
                            .replace(' ', '-')
                        }
                      >
                        <span className="complaint-status-dot"></span>

                        {complaint.status}
                      </span>
                    </td>


                    <td>
                      {complaint.complaintDate
                        ? new Date(
                            complaint.complaintDate
                          ).toLocaleDateString()
                        : '-'}
                    </td>


                    <td>
                      <div className="complaint-action-buttons">

                        <button
                          className="complaint-edit-button"
                          onClick={() =>
                            handleEdit(complaint)
                          }
                        >
                          Edit
                        </button>

                        <button
                          className="complaint-delete-button"
                          onClick={() =>
                            handleDelete(
                              complaint._id
                            )
                          }
                        >
                          Delete
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

      </section>

    </main>
  )
}

export default Complaints
