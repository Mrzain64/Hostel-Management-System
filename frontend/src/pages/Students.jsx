
import { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'

function Students() {
  const [students, setStudents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingStudentId, setEditingStudentId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [accountStudent, setAccountStudent] = useState(null)
  const [accountEmail, setAccountEmail] = useState('')
  const [creatingAccount, setCreatingAccount] = useState(false)
  const [editingEmail, setEditingEmail] = useState('')
  const [loadingEmail, setLoadingEmail] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    registration: '',
    room: '',
    phone: '',
  })

  async function loadStudents() {
    setLoading(true)
    setError('')

    try {
      const data = await apiFetch('/students')
      setStudents(data)
    } catch (error) {
      setError(error.message || 'Failed to load students.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents()
  }, [])

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
  
    try {
      if (editingStudentId) {
        const updatedStudent = await apiFetch(
          `/students/${editingStudentId}`,
          {
            method: 'PUT',
            body: JSON.stringify(formData),
          }
        )
  
        setStudents((current) =>
          current.map((student) =>
            student._id === editingStudentId
              ? updatedStudent
              : student
          )
        )
  
        // Update the linked login email when the student has an account.
        if (editingEmail.trim()) {
          const result = await apiFetch(
            `/users/student-account/${editingStudentId}`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                email: editingEmail.trim().toLowerCase(),
              }),
            }
          )
  
          setSuccess(
            result.message || 'Student information and login email updated successfully.'
          )
        } else {
          setSuccess('Student information updated successfully.')
        }
      } else {
        const newStudent = await apiFetch('/students', {
          method: 'POST',
          body: JSON.stringify(formData),
        })
  
        setStudents((current) => [...current, newStudent])
        setSuccess('Student added successfully.')
      }
  
      resetForm()
    } catch (error) {
      setError(error.message || 'Failed to save student.')
    } finally {
      setSaving(false)
    }
  }
  async function handleEdit(student) {
    setEditingStudentId(student._id)
  
    setFormData({
      name: student.name || '',
      registration: student.registration || '',
      room: student.room || '',
      phone: student.phone || '',
    })
  
    setEditingEmail('')
    setShowForm(true)
    setError('')
    setSuccess('')
    setLoadingEmail(true)
  
    try {
      const account = await apiFetch(
        `/users/student-account/${student._id}`
      )
  
      setEditingEmail(account.email || '')
    } catch (error) {
      if (error.message?.includes('No login account exists')) {
        setEditingEmail('')
      } else {
        setError(error.message || 'Failed to load student email.')
      }
    } finally {
      setLoadingEmail(false)
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this student?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await apiFetch(`/students/${id}`, {
        method: 'DELETE',
      })

      setStudents((current) =>
        current.filter((student) => student._id !== id)
      )

      setSuccess('Student deleted successfully.')
    } catch (error) {
      setError(error.message || 'Failed to delete student.')
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      registration: '',
      room: '',
      phone: '',
    })

    setEditingStudentId(null)
    setShowForm(false)
  }

  function openAccountForm(student) {
    setAccountStudent(student)
    setAccountEmail('')
    setError('')
    setSuccess('')
  }

  function closeAccountForm() {
    if (creatingAccount) return

    setAccountStudent(null)
    setAccountEmail('')
  }

  async function handleCreateAccount(event) {
    event.preventDefault()
    if (!accountStudent) return

    setError('')
    setSuccess('')
    setCreatingAccount(true)

    try {
      const result = await apiFetch('/users/student-account', {
        method: 'POST',
        body: JSON.stringify({
          studentId: accountStudent._id,
          email: accountEmail.trim().toLowerCase(),
        }),
      })

      setSuccess(
        result.message ||
          'Student login account created and email sent successfully.'
      )

      setAccountStudent(null)
      setAccountEmail('')
    } catch (error) {
      setError(error.message || 'Failed to create student login account.')
    } finally {
      setCreatingAccount(false)
    }
  }

  return (
    <main className="students-page">
      <div className="students-header">
        <div>
          <p className="students-welcome">HOSTEL MANAGEMENT</p>
          <h1>Students</h1>
          <p className="students-subtitle">
            Manage hostel students and their information
          </p>
        </div>

        <button
          type="button"
          className="student-add-button"
          onClick={() => {
            setError('')
            setSuccess('')
            setShowForm(true)
          }}
        >
          <span>+</span>
          Add Student
        </button>
      </div>

      {error && (
        <div role="alert" className="student-error">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="student-success">
          {success}
        </div>
      )}

      <div className="student-summary">
        <div className="student-summary-card">
          <div className="student-summary-icon">👨‍🎓</div>
          <div>
            <span>Total Students</span>
            <strong>{students.length}</strong>
          </div>
        </div>

        <div className="student-summary-card">
          <div className="student-summary-icon">✓</div>
          <div>
            <span>Active Students</span>
            <strong>
              {students.filter((s) => s.status === 'Active').length}
            </strong>
          </div>
        </div>

        <div className="student-summary-card">
          <div className="student-summary-icon">🏠</div>
          <div>
            <span>Assigned Students</span>
            <strong>
              {students.filter((s) => s.room).length}
            </strong>
          </div>
        </div>

        <div className="student-summary-card">
          <div className="student-summary-icon">●</div>
          <div>
            <span>Inactive Students</span>
            <strong>
              {students.filter((s) => s.status !== 'Active').length}
            </strong>
          </div>
        </div>
      </div>

      {showForm && (
        <section className="student-form-card">
          <div className="student-form-header">
            <div>
              <p className="form-eyebrow">STUDENT INFORMATION</p>
              <h2>
                {editingStudentId ? 'Edit Student' : 'Add New Student'}
              </h2>
              <p>Enter the student's information below</p>
            </div>

            <button
              className="student-close-button"
              onClick={resetForm}
              type="button"
              aria-label="Close student form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="student-form-grid">
              <div className="student-form-group">
                <label htmlFor="student-name">Student Name</label>
                {editingStudentId && (
  <div className="student-form-group">
    <label htmlFor="student-email">Login Email Address</label>
    <input
      id="student-email"
      type="email"
      value={editingEmail}
      onChange={(event) => setEditingEmail(event.target.value)}
      placeholder="student@example.com"
      autoComplete="email"
      disabled={loadingEmail || saving}
      required={!loadingEmail}
    />
    {loadingEmail && <small>Loading login email...</small>}
  </div>
)}
                <input
                  id="student-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter student name"
                  required
                />
              </div>

              <div className="student-form-group">
                <label htmlFor="student-registration">
                  Registration Number
                </label>
                <input
                  id="student-registration"
                  type="text"
                  name="registration"
                  value={formData.registration}
                  onChange={handleChange}
                  placeholder="e.g. SE-2024-001"
                  required
                />
              </div>

              <div className="student-form-group">
                <label htmlFor="student-room">Room Number</label>
                <input
                  id="student-room"
                  type="text"
                  name="room"
                  value={formData.room}
                  onChange={handleChange}
                  placeholder="e.g. 204"
                  required
                />
              </div>

              <div className="student-form-group">
                <label htmlFor="student-phone">Phone Number</label>
                <input
                  id="student-phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  required
                />
              </div>
            </div>

            <div className="student-form-actions">
              <button
                type="button"
                className="student-cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="student-save-button"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingStudentId
                    ? 'Update Student'
                    : 'Save Student'}
              </button>
            </div>
          </form>
        </section>
      )}

      {accountStudent && (
        <section className="student-form-card">
          <div className="student-form-header">
            <div>
              <p className="form-eyebrow">STUDENT ACCOUNT</p>
              <h2>Create Login Account</h2>
              <p>
                Student: <strong>{accountStudent.name}</strong>
              </p>
              <p>
                Registration: {accountStudent.registration}
              </p>
            </div>

            <button
              className="student-close-button"
              onClick={closeAccountForm}
              type="button"
              disabled={creatingAccount}
              aria-label="Close account form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleCreateAccount}>
            <div className="student-form-grid">
              <div className="student-form-group">
                <label htmlFor="account-email">Student Email Address</label>
                <input
                  id="account-email"
                  type="email"
                  value={accountEmail}
                  onChange={(event) => setAccountEmail(event.target.value)}
                  placeholder="student@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <p>
              Login details will be sent to this email address. Make sure it
              belongs to the student. A temporary password will be generated
              automatically.
            </p>

            <div className="student-form-actions">
              <button
                type="button"
                className="student-cancel-button"
                onClick={closeAccountForm}
                disabled={creatingAccount}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="student-save-button"
                disabled={creatingAccount}
              >
                {creatingAccount
                  ? 'Creating Account...'
                  : 'Create Account & Send Email'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="students-list-section">
        <div className="students-list-header">
          <div>
            <p className="list-eyebrow">STUDENT DIRECTORY</p>
            <h2>All Students</h2>
            <span>
              {students.length} student
              {students.length !== 1 ? 's' : ''} registered
            </span>
          </div>

          <div className="student-list-count">
            {students.length} Records
          </div>
        </div>

        <div className="students-table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Registration</th>
                <th>Room</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="empty-students">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-students">
                    <div>
                      <span>👨‍🎓</span>
                      <strong>No students found</strong>
                      <p>Add your first student to the hostel system.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student._id}>
                    <td>
                      <div className="student-name-cell">
                        <div className="student-avatar">
                          {student.name
                            ? student.name.charAt(0).toUpperCase()
                            : '?'}
                        </div>

                        <div>
                          <strong>{student.name}</strong>
                          <span>Hostel Student</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="registration-badge">
                        {student.registration}
                      </span>
                    </td>

                    <td>
                      <span className="room-badge">
                        Room {student.room}
                      </span>
                    </td>

                    <td>
                      <span className="phone-text">{student.phone}</span>
                    </td>

                    <td>
                      <span
                        className={
                          student.status === 'Active'
                            ? 'student-status active'
                            : 'student-status inactive'
                        }
                      >
                        <span className="status-dot"></span>
                        {student.status || 'Inactive'}
                      </span>
                    </td>

                    <td>
                      <div className="student-action-buttons">
                        <button
                          type="button"
                          className="student-edit-button"
                          onClick={() => handleEdit(student)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="student-edit-button"
                          onClick={() => openAccountForm(student)}
                        >
                          Create Login
                        </button>

                        <button
                          type="button"
                          className="student-delete-button"
                          onClick={() => handleDelete(student._id)}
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

export default Students
