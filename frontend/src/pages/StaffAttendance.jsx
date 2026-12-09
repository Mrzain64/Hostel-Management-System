
import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

const API_URL = '/staff-attendance';
const STAFF_URL = '/staff';

function todayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function todayDateFromRecord(date) {
  const value = new Date(date);
  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const day = String(value.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function StaffAttendance() {
  const [staff, setStaff] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(todayDate());
  const [staffId, setStaffId] = useState('');
  const [status, setStatus] = useState('Present');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [staffData, attendanceData] = await Promise.all([
        apiFetch(STAFF_URL),
        apiFetch(API_URL),
      ]);

      setStaff(Array.isArray(staffData) ? staffData : []);
      setRecords(Array.isArray(attendanceData) ? attendanceData : []);
    } catch (err) {
      setError(err.message || 'Could not load staff or attendance records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setStaffId('');
    setStatus('Present');
    setCheckIn('');
    setCheckOut('');
    setNotes('');
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!staffId || !selectedDate) {
      setError('Please select a staff member and date.');
      return;
    }

    setSaving(true);

    try {
      await apiFetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify({
            staffId,
            date: selectedDate,
            status,
            checkIn,
            checkOut,
            notes,
          }),
        }
      );

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(record) {
    setEditingId(record._id);
    setStaffId(record.staffId?._id || '');
    setSelectedDate(todayDateFromRecord(record.date));
    setStatus(record.status);
    setCheckIn(record.checkIn || '');
    setCheckOut(record.checkOut || '');
    setNotes(record.notes || '');
    setError('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this attendance record?')) {
      return;
    }

    setError('');

    try {
      await apiFetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });

      if (editingId === id) {
        resetForm();
      }

      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete attendance.');
    }
  }

  const filteredRecords = records.filter((record) => {
    const name = record.staffId?.name || '';
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase());
    const matchesDate = todayDateFromRecord(record.date) === selectedDate;

    return matchesSearch && matchesDate;
  });

  const presentCount = filteredRecords.filter(
    (record) => record.status === 'Present'
  ).length;

  const absentCount = filteredRecords.filter(
    (record) => record.status === 'Absent'
  ).length;

  const lateCount = filteredRecords.filter(
    (record) => record.status === 'Late'
  ).length;

  const leaveCount = filteredRecords.filter(
    (record) => record.status === 'Leave'
  ).length;

  return (
    <div className="attendance-page">
      <div className="attendance-header">
        <div>
          <h1>Staff Attendance</h1>
          <p>Mark and manage daily staff attendance.</p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="attendance-refresh"
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="attendance-error">{error}</div>}

      <div className="attendance-stats">
        <div className="attendance-stat">
          <span>Present</span>
          <strong>{presentCount}</strong>
        </div>
        <div className="attendance-stat">
          <span>Absent</span>
          <strong>{absentCount}</strong>
        </div>
        <div className="attendance-stat">
          <span>Late</span>
          <strong>{lateCount}</strong>
        </div>
        <div className="attendance-stat">
          <span>Leave</span>
          <strong>{leaveCount}</strong>
        </div>
      </div>

      <section className="attendance-card">
        <h2>{editingId ? 'Edit Attendance' : 'Mark Attendance'}</h2>

        <form onSubmit={handleSubmit} className="attendance-form">
          <label>
            Staff Member
            <select
              value={staffId}
              onChange={(event) => setStaffId(event.target.value)}
              required
            >
              <option value="">Select staff member</option>
              {staff.map((person) => (
                <option key={person._id} value={person._id}>
                  {person.name} — {person.role}
                </option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              required
            />
          </label>

          <label>
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              required
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
              <option value="Leave">Leave</option>
            </select>
          </label>

          <label>
            Check-in Time
            <input
              type="time"
              value={checkIn}
              onChange={(event) => setCheckIn(event.target.value)}
            />
          </label>

          <label>
            Check-out Time
            <input
              type="time"
              value={checkOut}
              onChange={(event) => setCheckOut(event.target.value)}
            />
          </label>

          <label>
            Notes
            <input
              type="text"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional notes"
            />
          </label>

          <div className="attendance-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Attendance'
                  : 'Save Attendance'}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="attendance-card">
        <div className="attendance-records-header">
          <h2>Attendance Records</h2>

          <div className="attendance-filters">
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              aria-label="Filter by date"
            />

            <input
              type="search"
              placeholder="Search staff..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p>Loading attendance...</p>
        ) : filteredRecords.length === 0 ? (
          <p>No attendance records found for this date.</p>
        ) : (
          <div className="attendance-table-wrap">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record._id}>
                    <td>{record.staffId?.name || 'Unknown staff'}</td>
                    <td>{record.staffId?.role || '—'}</td>
                    <td>
                      <span
                        className={`attendance-status status-${record.status.toLowerCase()}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>{record.checkIn || '—'}</td>
                    <td>{record.checkOut || '—'}</td>
                    <td>{record.notes || '—'}</td>
                    <td>
                      <div className="attendance-actions">
                        <button
                          type="button"
                          onClick={() => handleEdit(record)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(record._id)}
                        >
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
    </div>
  );
}

export default StaffAttendance;