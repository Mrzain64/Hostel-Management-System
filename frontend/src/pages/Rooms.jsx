
import { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'

function Rooms() {
  const [rooms, setRooms] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingRoomId, setEditingRoomId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    roomNumber: '',
    hostel: '',
    floor: '',
    capacity: '',
    occupiedBeds: 0,
  })

  const loadRooms = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await apiFetch('/rooms')
      setRooms(data)
    } catch (error) {
      setError(error.message || 'Failed to load rooms.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRooms()
  }, [])

  const resetForm = () => {
    setFormData({
      roomNumber: '',
      hostel: '',
      floor: '',
      capacity: '',
      occupiedBeds: 0,
    })
    setEditingRoomId(null)
    setShowForm(false)
  }

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleEdit = (room) => {
    setEditingRoomId(room._id)

    setFormData({
      roomNumber: room.roomNumber,
      hostel: room.hostel,
      floor: room.floor,
      capacity: room.capacity,
      occupiedBeds: room.occupiedBeds,
    })

    setShowForm(true)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const roomData = {
      ...formData,
      floor: Number(formData.floor),
      capacity: Number(formData.capacity),
      occupiedBeds: Number(formData.occupiedBeds),
    }

    try {
      const path = editingRoomId
        ? `/rooms/${editingRoomId}`
        : '/rooms'

      const method = editingRoomId ? 'PUT' : 'POST'

      await apiFetch(path, {
        method,
        body: JSON.stringify(roomData),
      })

      resetForm()
      await loadRooms()
    } catch (error) {
      setError(error.message || 'Failed to save room.')
    }
  }

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this room?'
    )

    if (!confirmed) return

    setError('')

    try {
      await apiFetch(`/rooms/${id}`, {
        method: 'DELETE',
      })

      await loadRooms()
    } catch (error) {
      setError(error.message || 'Failed to delete room.')
    }
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Rooms</h1>
          <p>Manage hostel rooms and bed capacity</p>
        </div>

        <button
          onClick={() => {
            if (showForm) {
              resetForm()
            } else {
              setError('')
              setShowForm(true)
            }
          }}
        >
          {showForm ? 'Close' : 'Add Room'}
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="form-card">
          <input
            type="text"
            name="roomNumber"
            placeholder="Room Number"
            value={formData.roomNumber}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="hostel"
            placeholder="Hostel"
            value={formData.hostel}
            onChange={handleChange}
            required
          />

          <input
            type="number"
            name="floor"
            placeholder="Floor"
            value={formData.floor}
            onChange={handleChange}
            required
          />

          <select
            name="capacity"
            value={formData.capacity}
            onChange={handleChange}
            required
          >
            <option value="">Select Room Type</option>
            <option value="1">1 Seater</option>
            <option value="2">2 Seater</option>
            <option value="3">3 Seater</option>
            <option value="4">4 Seater</option>
            <option value="5">5 Seater</option>
          </select>

          <input
            type="number"
            name="occupiedBeds"
            placeholder="Occupied Beds"
            value={formData.occupiedBeds}
            onChange={handleChange}
            min="0"
            max={formData.capacity || 5}
            required
          />

          <button type="submit">
            {editingRoomId ? 'Update Room' : 'Save Room'}
          </button>
        </form>
      )}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Room</th>
              <th>Hostel</th>
              <th>Floor</th>
              <th>Capacity</th>
              <th>Occupied</th>
              <th>Available</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {!loading && rooms.map((room) => (
              <tr key={room._id}>
                <td>{room.roomNumber}</td>
                <td>{room.hostel}</td>
                <td>{room.floor}</td>
                <td>{room.capacity}</td>
                <td>{room.occupiedBeds}</td>
                <td>{room.capacity - room.occupiedBeds}</td>

                <td>
                  {room.status === 'Maintenance'
                    ? 'Maintenance'
                    : room.occupiedBeds >= room.capacity
                      ? 'Full'
                      : 'Available'}
                </td>

                <td>
                  <button onClick={() => handleEdit(room)}>
                    Edit
                  </button>

                  <button onClick={() => handleDelete(room._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}

            {loading && (
              <tr>
                <td colSpan="8">Loading rooms...</td>
              </tr>
            )}

            {!loading && rooms.length === 0 && !error && (
              <tr>
                <td colSpan="8">No rooms found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}

export default Rooms