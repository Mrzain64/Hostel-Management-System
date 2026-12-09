
import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

function Staff() {
  const API_URL = '/staff';

  const emptyForm = {
    name: '',
    role: 'Warden',
    phone: '',
    email: '',
    address: '',
    salary: '',
    joiningDate: new Date().toISOString().split('T')[0],
    shift: 'Flexible',
    status: 'Active',
  };

  const [staffList, setStaffList] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStaff = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await apiFetch(API_URL);
      setStaffList(data);
    } catch (err) {
      setError(err.message || 'Staff load nahi hua. Backend check karo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const payload = {
        ...form,
        salary: Number(form.salary),
      };

      if (editingId) {
        await apiFetch(`${API_URL}/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(API_URL, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadStaff();
    } catch (err) {
      setError(err.message || 'Staff save nahi hua.');
    }
  };

  const handleEdit = (member) => {
    setForm({
      name: member.name || '',
      role: member.role || 'Warden',
      phone: member.phone || '',
      email: member.email || '',
      address: member.address || '',
      salary: String(member.salary ?? ''),
      joiningDate: member.joiningDate
        ? new Date(member.joiningDate).toISOString().split('T')[0]
        : '',
      shift: member.shift || 'Flexible',
      status: member.status || 'Active',
    });

    setEditingId(member._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this staff member?')) {
      return;
    }

    try {
      setError('');
      await apiFetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadStaff();
    } catch (err) {
      setError(err.message || 'Staff delete nahi hua.');
    }
  };

  const filteredStaff = staffList.filter((member) =>
    `${member.name} ${member.role} ${member.phone}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <h1>Staff Management</h1>
      <p>Manage hostel employees and their employment details.</p>

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <section className="card">
        <h2>{editingId ? 'Edit Staff Member' : 'Add New Staff Member'}</h2>

        <form onSubmit={handleSubmit} className="staff-form">
          <label>
            Full Name *
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Enter full name"
            />
          </label>

          <label>
            Job Role *
            <select name="role" value={form.role} onChange={handleChange} required>
              {['Warden', 'Security Guard', 'Cleaner', 'Cook', 'Maintenance', 'Other'].map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </label>

          <label>
            Phone *
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              required
              placeholder="Enter phone number"
            />
          </label>

          <label>
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter email"
            />
          </label>

          <label>
            Address
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Enter address"
            />
          </label>

          <label>
            Monthly Salary (Rs.) *
            <input
              type="number"
              name="salary"
              value={form.salary}
              onChange={handleChange}
              min="0"
              required
              placeholder="Enter salary"
            />
          </label>

          <label>
            Joining Date *
            <input
              type="date"
              name="joiningDate"
              value={form.joiningDate}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Shift
            <select name="shift" value={form.shift} onChange={handleChange}>
              {['Morning', 'Evening', 'Night', 'Flexible'].map((shift) => (
                <option key={shift} value={shift}>{shift}</option>
              ))}
            </select>
          </label>

          <label>
            Employment Status
            <select name="status" value={form.status} onChange={handleChange}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>

          <div className="staff-form-actions">
            <button type="submit">
              {editingId ? 'Update Staff' : 'Add Staff'}
            </button>

            {editingId && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setForm(emptyForm);
                  setEditingId(null);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="staff-list-header">
          <h2>Staff Members ({staffList.length})</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, role or phone"
            aria-label="Search staff"
          />
        </div>

        {loading ? (
          <p>Loading staff...</p>
        ) : filteredStaff.length === 0 ? (
          <p>No staff members found.</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Salary</th>
                  <th>Shift</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((member) => (
                  <tr key={member._id}>
                    <td>{member.name}</td>
                    <td>{member.role}</td>
                    <td>{member.phone}</td>
                    <td>Rs. {Number(member.salary).toLocaleString()}</td>
                    <td>{member.shift}</td>
                    <td>{member.status}</td>
                    <td>
                      <button type="button" onClick={() => handleEdit(member)}>
                        Edit
                      </button>{' '}
                      <button
                        type="button"
                        className="danger-button"
                        onClick={() => handleDelete(member._id)}
                      >
                        Delete
                      </button>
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

export default Staff;