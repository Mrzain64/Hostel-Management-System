
import { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'

const emptyForm = {
  student: '',
  room: '',
  bedNumber: '',
}

function Allocation() {
  const [students, setStudents] = useState([])
  const [rooms, setRooms] = useState([])
  const [allocations, setAllocations] = useState([])
  const [availableBeds, setAvailableBeds] = useState([])
  const [formData, setFormData] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [studentData, roomData, allocationData] = await Promise.all([
        apiFetch('/students'),
        apiFetch('/rooms'),
        apiFetch('/allocations'),
      ])

      setStudents(studentData)
      setRooms(roomData)
      setAllocations(allocationData)
    } catch (err) {
      setError(err.message || 'Failed to load allocation data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const getAvailableBeds = (roomId, currentAllocationId = null) => {
    const selectedRoom = rooms.find((room) => room._id === roomId)
    if (!selectedRoom || selectedRoom.status === 'Maintenance') return []

    const occupiedBeds = allocations
      .filter(
        (allocation) =>
          allocation.room?._id === roomId &&
          allocation.status === 'Active' &&
          allocation._id !== currentAllocationId
      )
      .map((allocation) => Number(allocation.bedNumber))

    const beds = []
    for (let bed = 1; bed <= selectedRoom.capacity; bed++) {
      if (!occupiedBeds.includes(bed)) beds.push(bed)
    }
    return beds
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setError('')
    setMessage('')

    if (name === 'room') {
      const beds = getAvailableBeds(value, editingId)
      setAvailableBeds(beds)
      setFormData((previous) => ({
        ...previous,
        room: value,
        bedNumber: '',
      }))
      return
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const resetForm = () => {
    setFormData(emptyForm)
    setAvailableBeds([])
    setEditingId(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)

    try {
      const payload = {
        student: formData.student,
        room: formData.room,
        bedNumber: Number(formData.bedNumber),
      }

      if (editingId) {
        await apiFetch(`/allocations/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        setMessage('Allocation updated successfully.')
      } else {
        await apiFetch('/allocations', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setMessage('Student allocated successfully.')
      }

      resetForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to save allocation.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (allocation) => {
    if (!allocation.student?._id || !allocation.room?._id) {
      setError('Cannot edit this allocation because its student or room is missing.')
      return
    }

    const beds = getAvailableBeds(allocation.room._id, allocation._id)
    const currentBed = Number(allocation.bedNumber)

    if (!beds.includes(currentBed)) beds.push(currentBed)
    beds.sort((a, b) => a - b)

    setEditingId(allocation._id)
    setFormData({
      student: allocation.student._id,
      room: allocation.room._id,
      bedNumber: String(currentBed),
    })
    setAvailableBeds(beds)
    setError('')
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleVacate = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to vacate this student?'
    )
    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      await apiFetch(`/allocations/${id}/vacate`, { method: 'PUT' })
      setMessage('Student vacated successfully.')
      if (editingId === id) resetForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to vacate student.')
    }
  }

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Permanently delete this allocation record? This cannot be undone.'
    )
    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      await apiFetch(`/allocations/${id}`, { method: 'DELETE' })
      setMessage('Allocation record deleted successfully.')
      if (editingId === id) resetForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to delete allocation.')
    }
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Room Allocation</h1>
          <p>Assign students to hostel rooms and beds</p>
        </div>
      </div>

      {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}
      {message && <p role="status" style={{ color: 'green' }}>{message}</p>}

      <form onSubmit={handleSubmit} className="form-card">
        <h2>{editingId ? 'Edit Allocation' : 'New Allocation'}</h2>

        <select
          name="student"
          value={formData.student}
          onChange={handleChange}
          required
        >
          <option value="">Select Student</option>
          {students.map((student) => (
            <option key={student._id} value={student._id}>
              {student.name} - {student.registration}
            </option>
          ))}
        </select>

        <select
          name="room"
          value={formData.room}
          onChange={handleChange}
          required
        >
          <option value="">Select Room</option>
          {rooms.map((room) => (
            <option
              key={room._id}
              value={room._id}
              disabled={
                room.status === 'Maintenance' ||
                (room.status === 'Full' &&
                  room._id !== formData.room &&
                  getAvailableBeds(room._id, editingId).length === 0)
              }
            >
              Room {room.roomNumber} - {room.hostel || 'Hostel not set'}
              {room.status === 'Maintenance' ? ' (Maintenance)' : ''}
            </option>
          ))}
        </select>

        {formData.room && (
          <p>
            Floor:{' '}
            {rooms.find((room) => room._id === formData.room)?.floor ?? 'Not set'}
          </p>
        )}

        <select
          name="bedNumber"
          value={formData.bedNumber}
          onChange={handleChange}
          required
          disabled={!formData.room || availableBeds.length === 0}
        >
          <option value="">Select Bed</option>
          {availableBeds.map((bed) => (
            <option key={bed} value={bed}>
              Bed {bed}
            </option>
          ))}
        </select>

        <button type="submit" disabled={loading || saving}>
          {saving
            ? 'Saving...'
            : editingId
              ? 'Update Allocation'
              : 'Allocate Bed'}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm} disabled={saving}>
            Cancel Edit
          </button>
        )}
      </form>

      <div className="table-card">
        <h2>Current Allocations</h2>

        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Hostel</th>
              <th>Floor</th>
              <th>Room</th>
              <th>Bed</th>
              <th>Status</th>
              <th>Allocated Date</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8">Loading allocations...</td>
              </tr>
            ) : allocations.length === 0 ? (
              <tr>
                <td colSpan="8">No allocations found.</td>
              </tr>
            ) : (
              allocations.map((allocation) => (
                <tr key={allocation._id}>
                  <td>{allocation.student?.name || 'Unknown'}</td>
                  <td>{allocation.room?.hostel || 'Not set'}</td>
                  <td>{allocation.room?.floor ?? 'Not set'}</td>
                  <td>{allocation.room?.roomNumber || 'Unknown'}</td>
                  <td>{allocation.bedNumber ?? '—'}</td>
                  <td>{allocation.status || 'Unknown'}</td>
                  <td>
                    {allocation.allocatedAt
                      ? new Date(allocation.allocatedAt).toLocaleDateString()
                      : 'N/A'}
                  </td>
                  <td>
                    {allocation.status === 'Active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEdit(allocation)}
                        >
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          onClick={() => handleVacate(allocation._id)}
                        >
                          Vacate
                        </button>{' '}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(allocation._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}

export default Allocation
