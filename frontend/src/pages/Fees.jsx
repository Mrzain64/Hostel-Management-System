
import { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'

function Fees() {
  const [students, setStudents] = useState([])
  const [fees, setFees] = useState([])
  const [editingFee, setEditingFee] = useState(null)

  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [monthFilter, setMonthFilter] = useState('All')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const emptyForm = {
    student: '',
    amount: '',
    month: '',
    dueDate: '',
    status: 'Pending',
    paymentDate: '',
    paymentMethod: '',
  }

  const [formData, setFormData] = useState(emptyForm)

  // Fetch students and fees using authenticated API requests
  useEffect(() => {
    async function loadData() {
      try {
        const [studentsData, feesData] = await Promise.all([
          apiFetch('/students'),
          apiFetch('/fees'),
        ])

        setStudents(Array.isArray(studentsData) ? studentsData : [])
        setFees(Array.isArray(feesData) ? feesData : [])
      } catch (err) {
        console.error('Failed to load fee data:', err)
        setError(err.message || 'Failed to load students and fees.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Handle form changes
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => {
      if (name === 'status' && value === 'Pending') {
        return {
          ...previous,
          status: 'Pending',
          paymentDate: '',
          paymentMethod: '',
        }
      }

      return {
        ...previous,
        [name]: value,
      }
    })
  }

  // Search
  const handleSearch = () => {
    setSearchTerm(searchInput.trim())
  }

  // Clear filters
  const handleClearSearch = () => {
    setSearchInput('')
    setSearchTerm('')
    setStatusFilter('All')
    setMonthFilter('All')
  }

  // Reset the form
  const resetForm = () => {
    setFormData({ ...emptyForm })
    setEditingFee(null)
    setError('')
  }

  // Edit fee
  const handleEdit = (fee) => {
    setEditingFee(fee._id)
    setError('')

    setFormData({
      student: fee.student?._id || '',
      amount: fee.amount ?? '',
      month: fee.month || '',
      dueDate: fee.dueDate
        ? fee.dueDate.split('T')[0]
        : '',
      status: fee.status || 'Pending',
      paymentDate: fee.paymentDate
        ? fee.paymentDate.split('T')[0]
        : '',
      paymentMethod: fee.paymentMethod || '',
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Delete fee
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this fee record?'
    )

    if (!confirmed) return

    setError('')

    try {
      await apiFetch(`/fees/${id}`, {
        method: 'DELETE',
      })

      setFees((previousFees) =>
        previousFees.filter((fee) => fee._id !== id)
      )

      if (editingFee === id) {
        resetForm()
      }
    } catch (err) {
      console.error('Failed to delete fee:', err)
      setError(err.message || 'Failed to delete fee record.')
    }
  }

  // Create or update fee
  const handleSubmit = async (event) => {
    event.preventDefault()

    if (saving) return

    setSaving(true)
    setError('')

    try {
      const feeData = {
        student: formData.student,
        amount: Number(formData.amount),
        month: formData.month.trim(),
        dueDate: formData.dueDate,
        status: formData.status,
        paymentDate:
          formData.status === 'Paid'
            ? formData.paymentDate
            : undefined,
        paymentMethod:
          formData.status === 'Paid'
            ? formData.paymentMethod
            : undefined,
      }

      const savedFee = await apiFetch(
        editingFee ? `/fees/${editingFee}` : '/fees',
        {
          method: editingFee ? 'PUT' : 'POST',
          body: JSON.stringify(feeData),
        }
      )

      if (editingFee) {
        setFees((previousFees) =>
          previousFees.map((fee) =>
            fee._id === editingFee ? savedFee : fee
          )
        )
      } else {
        setFees((previousFees) => [...previousFees, savedFee])
      }

      resetForm()
    } catch (err) {
      console.error('Failed to save fee:', err)
      setError(err.message || 'Failed to save fee record.')
    } finally {
      setSaving(false)
    }
  }

  // Summary calculations
  const totalFees = fees.reduce(
    (total, fee) => total + Number(fee.amount || 0),
    0
  )

  const paidAmount = fees
    .filter((fee) => fee.status === 'Paid')
    .reduce((total, fee) => total + Number(fee.amount || 0), 0)

  const pendingAmount = fees
    .filter((fee) => fee.status === 'Pending')
    .reduce((total, fee) => total + Number(fee.amount || 0), 0)

  // Filter fee records
  const filteredFees = fees.filter((fee) => {
    const studentName = fee.student?.name?.toLowerCase() || ''

    const registration = (
      fee.student?.registration ||
      fee.student?.registrationNumber ||
      fee.student?.rollNumber ||
      ''
    ).toLowerCase()

    const feeMonth = fee.month?.toLowerCase() || ''
    const searchValue = searchTerm.toLowerCase()

    const matchesSearch =
      searchValue === '' ||
      studentName.includes(searchValue) ||
      registration.includes(searchValue)

    const matchesStatus =
      statusFilter === 'All' ||
      fee.status === statusFilter

    const matchesMonth =
      monthFilter === 'All' ||
      feeMonth === monthFilter.toLowerCase()

    return matchesSearch && matchesStatus && matchesMonth
  })

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Fees</h1>
          <p>Manage student hostel fees and payments</p>
        </div>
      </div>

      {error && (
        <div className="notice-alert" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="fee-summary">
        <div className="summary-card">
          <h3>Total Fees</h3>
          <p>Rs. {totalFees.toLocaleString()}</p>
        </div>

        <div className="summary-card">
          <h3>Paid Amount</h3>
          <p>Rs. {paidAmount.toLocaleString()}</p>
        </div>

        <div className="summary-card">
          <h3>Pending Amount</h3>
          <p>Rs. {pendingAmount.toLocaleString()}</p>
        </div>

        <div className="summary-card">
          <h3>Total Records</h3>
          <p>{fees.length}</p>
        </div>
      </div>

      {/* Fee Records */}
      <section className="fee-records-section">
        <div className="section-header">
          <h2>Fee Records</h2>
          <p>Search and manage existing fee records</p>
        </div>

        <div className="fee-filters">
          <input
            type="text"
            placeholder="Search student or registration..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSearch()
            }}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>

          <select
            value={monthFilter}
            onChange={(event) => setMonthFilter(event.target.value)}
          >
            <option value="All">All Months</option>
            {[...new Set(fees.map((fee) => fee.month))]
              .filter(Boolean)
              .map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
          </select>

          <button type="button" onClick={handleSearch}>
            Search
          </button>

          <button type="button" onClick={handleClearSearch}>
            Clear
          </button>
        </div>

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Amount</th>
                <th>Month</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Payment Method</th>
                <th>Payment Date</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">Loading fee records...</td>
                </tr>
              ) : filteredFees.length > 0 ? (
                filteredFees.map((fee) => (
                  <tr key={fee._id}>
                    <td>{fee.student?.name || 'Unknown Student'}</td>
                    <td>Rs. {Number(fee.amount || 0).toLocaleString()}</td>
                    <td>{fee.month}</td>
                    <td>
                      {fee.dueDate
                        ? new Date(fee.dueDate).toLocaleDateString()
                        : '-'}
                    </td>
                    <td>{fee.status}</td>
                    <td>{fee.paymentMethod || '-'}</td>
                    <td>
                      {fee.paymentDate
                        ? new Date(fee.paymentDate).toLocaleDateString()
                        : '-'}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleEdit(fee)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(fee._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8">No fee records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* New Fee Record */}
      <section className="new-fee-section">
        <div className="section-header">
          <h2>{editingFee ? 'Edit Fee Record' : 'New Fee Record'}</h2>
          <p>
            {editingFee
              ? 'Update the selected fee record'
              : 'Create a new student fee record'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="form-card">
          <select
            name="student"
            value={formData.student}
            onChange={handleChange}
            required
          >
            <option value="">Select Student</option>
            {students.map((student) => (
              <option key={student._id} value={student._id}>
                {student.name} - {student.registration || student.registrationNumber || student.rollNumber || 'No registration'}
              </option>
            ))}
          </select>

          <input
            type="number"
            name="amount"
            placeholder="Amount"
            value={formData.amount}
            onChange={handleChange}
            min="0.01"
            step="0.01"
            required
          />

          <input
            type="text"
            name="month"
            placeholder="Month e.g. October 2026"
            value={formData.month}
            onChange={handleChange}
            required
          />

          <label>Due Date</label>
          <input
            type="date"
            name="dueDate"
            value={formData.dueDate}
            onChange={handleChange}
            required
          />

          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="Pending">Pending</option>
            <option value="Paid">Paid</option>
          </select>

          {formData.status === 'Paid' && (
            <>
              <label>Payment Date</label>
              <input
                type="date"
                name="paymentDate"
                value={formData.paymentDate}
                onChange={handleChange}
                required
              />

              <select
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                required
              >
                <option value="">Select Payment Method</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Easypaisa">Easypaisa</option>
              </select>
            </>
          )}

          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingFee
                ? 'Update Fee'
                : 'Add Fee'}
          </button>

          {editingFee && (
            <button type="button" onClick={resetForm} disabled={saving}>
              Cancel Edit
            </button>
          )}
        </form>
      </section>
    </main>
  )
}

export default Fees