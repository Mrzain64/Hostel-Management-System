
import { useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../utils/api'

const emptyForm = {
title: '',
message: '',
category: 'General',
priority: 'Normal',
targetAudience: 'All Students',
specificStudents: [],
publishDate: new Date().toISOString().slice(0, 10),
expiryDate: '',
status: 'Published',
}

function getStudentId(student) {
return typeof student === 'string' ? student : student?._id
}

function getStudentName(student) {
return (
student?.name ||
student?.fullName ||
student?.studentName ||
'Unnamed Student'
)
}

function getRegistration(student) {
return (
student?.registrationNumber ||
student?.registration ||
student?.rollNumber ||
''
)
}

function Notices() {
const [notices, setNotices] = useState([])
const [students, setStudents] = useState([])
const [form, setForm] = useState(emptyForm)
const [editingId, setEditingId] = useState(null)
const [search, setSearch] = useState('')
const [categoryFilter, setCategoryFilter] = useState('All')
const [studentSearch, setStudentSearch] = useState('')
const [loading, setLoading] = useState(true)
const [saving, setSaving] = useState(false)
const [error, setError] = useState('')
const [showForm, setShowForm] = useState(false)


const fetchNotices = async () => {
  try {
    const data = await apiFetch('/notices')
    setNotices(Array.isArray(data) ? data : [])
  } catch (err) {
    setError(err.message || 'Failed to load notices.')
  } finally {
    setLoading(false)
  }
}

const fetchStudents = async () => {
  try {
    const data = await apiFetch('/students')
    setStudents(Array.isArray(data) ? data : [])
  } catch (err) {
    setError(err.message || 'Failed to load students.')
  }
}

useEffect(() => {
fetchNotices()
fetchStudents()
}, [])

const updateField = (event) => {
const { name, value } = event.target


setForm((previous) => ({
  ...previous,
  [name]: value,
  ...(name === 'targetAudience' && value !== 'Specific Students'
    ? { specificStudents: [] }
    : {}),
}))


}

const toggleStudent = (studentId) => {
setForm((previous) => {
const alreadySelected = previous.specificStudents.includes(studentId)


  return {
    ...previous,
    specificStudents: alreadySelected
      ? previous.specificStudents.filter((id) => id !== studentId)
      : [...previous.specificStudents, studentId],
  }
})


}

const resetForm = () => {
setForm({
...emptyForm,
publishDate: new Date().toISOString().slice(0, 10),
})
setEditingId(null)
setStudentSearch('')
setShowForm(false)
}



const handleSubmit = async (event) => {
  event.preventDefault()

  if (saving) return

  setSaving(true)
  setError('')

  try {
    const payload = {
      ...form,
      targetAudience: form.targetAudience || 'All Students',
    }

    const savedNotice = await apiFetch(
      editingId ? `/notices/${editingId}` : '/notices',
      {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      }
    )

    if (editingId) {
      setNotices((previousNotices) =>
        previousNotices.map((notice) =>
          notice._id === editingId ? savedNotice : notice
        )
      )
    } else {
      setNotices((previousNotices) => [
        savedNotice,
        ...previousNotices,
      ])
    }

    resetForm()
  } catch (err) {
    setError(err.message || 'Failed to save notice.')
  } finally {
    setSaving(false)
  }
}
const handleEdit = (notice) => {
const selectedIds = Array.isArray(notice.specificStudents)
? notice.specificStudents.map(getStudentId).filter(Boolean)
: []


setEditingId(notice._id)
setForm({
  title: notice.title || '',
  message: notice.message || '',
  category: notice.category || 'General',
  priority: notice.priority || 'Normal',
  targetAudience: notice.targetAudience || 'All Students',
  specificStudents: selectedIds,
  publishDate: notice.publishDate
    ? new Date(notice.publishDate).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10),
  expiryDate: notice.expiryDate
    ? new Date(notice.expiryDate).toISOString().slice(0, 10)
    : '',
  status: notice.status || 'Published',
})

setStudentSearch('')
setShowForm(true)
setError('')
window.scrollTo({ top: 0, behavior: 'smooth' })


}


const handleDelete = async (id) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this notice?'
  )

  if (!confirmed) return

  try {
    await apiFetch(`/notices/${id}`, {
      method: 'DELETE',
    })

    await fetchNotices()
  } catch (err) {
    setError(err.message || 'Failed to delete notice.')
  }
}

const filteredNotices = useMemo(() => {
const query = search.trim().toLowerCase()


return notices.filter((notice) => {
  const matchesSearch =
    (notice.title || '').toLowerCase().includes(query) ||
    (notice.message || '').toLowerCase().includes(query)

  const matchesCategory =
    categoryFilter === 'All' || notice.category === categoryFilter

  return matchesSearch && matchesCategory
})


}, [notices, search, categoryFilter])

const filteredStudents = useMemo(() => {
const query = studentSearch.trim().toLowerCase()


return students.filter((student) => {
  const name = getStudentName(student).toLowerCase()
  const registration = String(getRegistration(student)).toLowerCase()

  return name.includes(query) || registration.includes(query)
})


}, [students, studentSearch])

const publishedCount = notices.filter(
(notice) => notice.status === 'Published'
).length

const draftCount = notices.filter(
(notice) => notice.status === 'Draft'
).length

const urgentCount = notices.filter(
(notice) => notice.priority === 'Urgent'
).length

const formatDate = (date) => {
if (!date) return '—'


const parsed = new Date(date)
if (Number.isNaN(parsed.getTime())) return '—'

return parsed.toLocaleDateString()


}

const audienceLabel = (notice) => {
if (notice.targetAudience !== 'Specific Students') {
return notice.targetAudience || 'All Students'
}


const count = Array.isArray(notice.specificStudents)
  ? notice.specificStudents.length
  : 0

return `Specific (${count})`


}

return ( <main className="notices-page"> <header className="notices-header"> <div> <p className="notices-eyebrow">HOSTEL MANAGEMENT</p> <h1>Notices & Announcements</h1> <p className="notices-subtitle">
Create and manage announcements for your hostel. </p> </div>


    <button
      className="notice-primary-btn"
      type="button"
      onClick={() => {
        if (showForm && !editingId) {
          resetForm()
        } else {
          setForm({
            ...emptyForm,
            publishDate: new Date().toISOString().slice(0, 10),
          })
          setEditingId(null)
          setShowForm(true)
        }

        setError('')
      }}
    >
      {showForm && !editingId ? 'Cancel' : '+ Create Notice'}
    </button>
  </header>

  {error && (
    <div className="notice-alert" role="alert">
      {error}
    </div>
  )}

  <section className="notices-stats">
    <article className="notice-stat-card">
      <span className="notice-stat-icon">📢</span>
      <div><p>Total Notices</p><h2>{notices.length}</h2></div>
    </article>

    <article className="notice-stat-card">
      <span className="notice-stat-icon">✓</span>
      <div><p>Published</p><h2>{publishedCount}</h2></div>
    </article>

    <article className="notice-stat-card">
      <span className="notice-stat-icon">📝</span>
      <div><p>Drafts</p><h2>{draftCount}</h2></div>
    </article>

    <article className="notice-stat-card">
      <span className="notice-stat-icon">!</span>
      <div><p>Urgent Notices</p><h2>{urgentCount}</h2></div>
    </article>
  </section>

  {showForm && (
    <section className="notice-form-card">
      <div className="notice-section-heading">
        <div>
          <h2>{editingId ? 'Edit Notice' : 'Create New Notice'}</h2>
          <p>Enter the announcement details below.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="notice-form-grid">
          <label className="notice-field notice-field-full">
            Notice Title *
            <input
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="e.g. Monthly Fee Submission"
              required
              maxLength={150}
            />
          </label>

          <label className="notice-field">
            Category
            <select name="category" value={form.category} onChange={updateField}>
              {['General', 'Fee', 'Maintenance', 'Event', 'Rules', 'Other'].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="notice-field">
            Priority
            <select name="priority" value={form.priority} onChange={updateField}>
              {['Normal', 'Important', 'Urgent'].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="notice-field">
            Audience
            <select
              name="targetAudience"
              value={form.targetAudience}
              onChange={updateField}
            >
              <option value="All Students">All Students</option>
              <option value="Specific Students">Specific Students</option>
              <option value="Staff" disabled>Staff (Coming later)</option>
            </select>
          </label>

          <label className="notice-field">
            Status
            <select name="status" value={form.status} onChange={updateField}>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>
          </label>

          <label className="notice-field">
            Publish Date *
            <input
              type="date"
              name="publishDate"
              value={form.publishDate}
              onChange={updateField}
              required
            />
          </label>

          <label className="notice-field">
            Expiry Date (Optional)
            <input
              type="date"
              name="expiryDate"
              value={form.expiryDate}
              onChange={updateField}
              min={form.publishDate || undefined}
            />
          </label>

          {form.targetAudience === 'Specific Students' && (
            <div className="notice-field notice-field-full">
              <div className="specific-students-heading">
                <span>Select Students *</span>
                <span className="specific-students-count">
                  {form.specificStudents.length} selected
                </span>
              </div>

              <input
                className="specific-students-search"
                type="search"
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
                placeholder="Search by student name or registration..."
                aria-label="Search students"
              />

              {students.length === 0 ? (
                <p className="specific-students-message">
                  No students found. Make sure students have been added
                  and the Students API is working.
                </p>
              ) : filteredStudents.length === 0 ? (
                <p className="specific-students-message">
                  No students match your search.
                </p>
              ) : (
                <div className="specific-students-list">
                  {filteredStudents.map((student) => {
                    const id = getStudentId(student)

                    if (!id) return null

                    return (
                      <label className="specific-student-option" key={id}>
                        <input
                          type="checkbox"
                          checked={form.specificStudents.includes(id)}
                          onChange={() => toggleStudent(id)}
                        />

                        <span className="specific-student-details">
                          <strong>{getStudentName(student)}</strong>
                          <small>
                            {getRegistration(student) || 'No registration number'}
                          </small>
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}

              {form.specificStudents.length > 0 && (
                <button
                  type="button"
                  className="specific-students-clear"
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      specificStudents: [],
                    }))
                  }
                >
                  Clear selection
                </button>
              )}
            </div>
          )}

          <label className="notice-field notice-field-full">
            Notice Message *
            <textarea
              name="message"
              value={form.message}
              onChange={updateField}
              placeholder="Write the full announcement here..."
              rows="5"
              required
              maxLength={5000}
            />
          </label>
        </div>

        <div className="notice-form-actions">
          <button type="button" className="notice-secondary-btn" onClick={resetForm}>
            Cancel
          </button>

          <button type="submit" className="notice-primary-btn" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Update Notice' : 'Save Notice'}
          </button>
        </div>
      </form>
    </section>
  )}

  <section className="notice-directory">
    <div className="notice-directory-heading">
      <div>
        <h2>Notice Directory</h2>
        <p>All announcements saved in your database.</p>
      </div>
      <span className="notice-record-count">{filteredNotices.length} records</span>
    </div>

    <div className="notice-toolbar">
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search title or message..."
        aria-label="Search notices"
      />

      <select
        value={categoryFilter}
        onChange={(event) => setCategoryFilter(event.target.value)}
        aria-label="Filter notices by category"
      >
        <option value="All">All Categories</option>
        {['General', 'Fee', 'Maintenance', 'Event', 'Rules', 'Other'].map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
    </div>

    {loading ? (
      <p className="notice-empty-state">Loading notices...</p>
    ) : filteredNotices.length === 0 ? (
      <div className="notice-empty-state">
        <span>📭</span>
        <h3>No notices found</h3>
        <p>Create a notice or change your search filters.</p>
      </div>
    ) : (
      <div className="notice-table-wrapper">
        <table className="notice-table">
          <thead>
            <tr>
              <th>Notice</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Audience</th>
              <th>Publish Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredNotices.map((notice) => (
              <tr key={notice._id}>
                <td>
                  <div className="notice-title-cell">
                    <strong>{notice.title}</strong>
                    <p>{notice.message}</p>
                  </div>
                </td>
                <td>{notice.category}</td>
                <td>
                  <span className={`notice-priority priority-${(notice.priority || 'Normal').toLowerCase()}`}>
                    {notice.priority}
                  </span>
                </td>
                <td>{audienceLabel(notice)}</td>
                <td>{formatDate(notice.publishDate)}</td>
                <td>
                  <span className={`notice-status status-${(notice.status || 'Draft').toLowerCase()}`}>
                    {notice.status}
                  </span>
                </td>
                <td>
                  <div className="notice-row-actions">
                    <button type="button" className="notice-edit-btn" onClick={() => handleEdit(notice)}>
                      Edit
                    </button>
                    <button type="button" className="notice-delete-btn" onClick={() => handleDelete(notice._id)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
</main>


)
}

export default Notices
