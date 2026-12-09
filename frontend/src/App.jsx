
import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';

import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Rooms from './pages/Rooms';
import Fees from './pages/Fees';
import Complaints from './pages/Complaints';
import Notices from './pages/Notices';
import Allocation from './pages/Allocation';
import Staff from './pages/Staff';
import Expenses from './pages/Expenses';
import StaffAttendance from './pages/StaffAttendance';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Login from './pages/Login';
import './App.css';
import './StudentPortal.css';

import { getToken, getCurrentUser, apiFetch } from './utils/api';
import './App.css';

function getHomePath(user) {
  if (!user || user.mustChangePassword) return '/login';
  return user.role === 'student' ? '/student' : '/';
}

function ProtectedRoute({ children, allowedRoles }) {
  const token = getToken();
  const user = getCurrentUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.mustChangePassword) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePath(user)} replace />;
  }

  return children;
}

function AdminPage({ children }) {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      {children}
    </ProtectedRoute>
  );
}

function StudentPortal() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [activeSection, setActiveSection] = useState('Dashboard');
  const [currentPassword, setCurrentPassword] = useState('');
const [newPassword, setNewPassword] = useState('');
const [confirmPassword, setConfirmPassword] = useState('');
const [passwordMessage, setPasswordMessage] = useState('');
const [passwordError, setPasswordError] = useState('');
const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  const [allocation, setAllocation] = useState(null);
  const [fees, setFees] = useState([]);

  const [complaints, setComplaints] = useState([]);
  const [complaintTitle, setComplaintTitle] = useState('');
  const [complaintDescription, setComplaintDescription] = useState('');
  const [complaintCategory, setComplaintCategory] = useState('Maintenance');
  const [complaintPriority, setComplaintPriority] = useState('Medium');
  const [complaintMessage, setComplaintMessage] = useState('');
  const [complaintError, setComplaintError] = useState('');
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);

  const [notices, setNotices] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticesError, setNoticesError] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadStudentData() {
      setLoading(true);
      setError('');

      try {
        const [roomResult, feeResult] = await Promise.all([
          apiFetch('/student-portal/room'),
          apiFetch('/student-portal/fees'),
        ]);

        if (!cancelled) {
          setAllocation(roomResult.allocation || null);
          setFees(Array.isArray(feeResult.fees) ? feeResult.fees : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load your hostel information.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadStudentData();

    return () => {
      cancelled = true;
    };
  }, []);

  const loadComplaints = async () => {
    try {
      const result = await apiFetch('/student-complaints');
      setComplaints(
        Array.isArray(result.complaints) ? result.complaints : []
      );
      setComplaintError('');
    } catch (err) {
      setComplaintError(err.message || 'Unable to load complaints.');
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const loadNotices = async () => {
    setNoticesLoading(true);
    setNoticesError('');

    try {
      const result = await apiFetch('/student-notices');
      setNotices(Array.isArray(result.notices) ? result.notices : []);
    } catch (err) {
      setNoticesError(err.message || 'Unable to load notices.');
    } finally {
      setNoticesLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const handleComplaintSubmit = async (event) => {
    event.preventDefault();
    setComplaintError('');
    setComplaintMessage('');
    setComplaintSubmitting(true);

    try {
      await apiFetch('/student-complaints', {
        method: 'POST',
        body: JSON.stringify({
          title: complaintTitle,
          description: complaintDescription,
          category: complaintCategory,
          priority: complaintPriority,
        }),
      });

      setComplaintTitle('');
      setComplaintDescription('');
      setComplaintCategory('Maintenance');
      setComplaintPriority('Medium');
      setComplaintMessage('Complaint submitted successfully.');

      await loadComplaints();
    } catch (err) {
      setComplaintError(err.message || 'Failed to submit complaint.');
    } finally {
      setComplaintSubmitting(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
  
    if (newPassword.length < 12 || newPassword.length > 128) {
      setPasswordError('New password must be 12 to 128 characters long.');
      return;
    }
  
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
  
    if (currentPassword === newPassword) {
      setPasswordError('New password must differ from the current password.');
      return;
    }
  
    setPasswordSubmitting(true);
  
    try {
      const result = await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
  
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage(result.message || 'Password changed successfully.');
    } catch (err) {
      setPasswordError(err.message || 'Unable to change password.');
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  const activeRoom = allocation?.room;

  const totalPending = fees
    .filter((fee) => fee.status === 'Pending')
    .reduce((total, fee) => total + Number(fee.amount || 0), 0);

  const formatDate = (date) => {
    if (!date) return '—';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '—';

    return parsedDate.toLocaleDateString();
  };

  const formatAmount = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString()}`;

  const cardStyle = {
    padding: '20px',
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    minWidth: 0,
  };

  const mutedStyle = {
    color: '#6b7280',
    fontSize: '14px',
  };

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '11px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '7px',
    font: 'inherit',
  };

  const buttonStyle = {
    padding: '10px 16px',
    border: 0,
    borderRadius: '7px',
    background: '#2563eb',
    color: '#ffffff',
    cursor: 'pointer',
    fontWeight: 600,
  };

  const statusStyle = (status) => {
    const colors = {
      Pending: { background: '#fef3c7', color: '#92400e' },
      'In Progress': { background: '#dbeafe', color: '#1d4ed8' },
      Resolved: { background: '#dcfce7', color: '#166534' },
      Paid: { background: '#dcfce7', color: '#166534' },
      Published: { background: '#dcfce7', color: '#166534' },
      Urgent: { background: '#fee2e2', color: '#991b1b' },
      Important: { background: '#fef3c7', color: '#92400e' },
    };

    return {
      display: 'inline-block',
      padding: '5px 9px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: 600,
      ...(colors[status] || { background: '#f3f4f6', color: '#374151' }),
    };
  };

  return (
    <main className="student-portal">
     <div className="student-portal__container">
          <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            padding: '24px',
            background: '#ffffff',
            borderRadius: '12px',
          }}
        > 
          <div>
            <h1 style={{ margin: 0 }}>Student Portal</h1>
            <p style={mutedStyle}>
              Welcome, {user?.name || 'Student'}!
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              ...buttonStyle,
              background: '#dc2626',
            }}
          >
            Logout
          </button>
        </header>
        <div className="student-portal__layout">
        <aside className="student-portal__sidebar">
          <div className="student-portal__brand">
            <h2>Student Portal</h2>
            <p>Hostel Management</p>
          </div>

          <nav className="student-portal__menu">
            {[
              { label: 'Dashboard', id: 'student-dashboard' },
              { label: 'My Account', id: 'student-account' },
              { label: 'My Room', id: 'student-room' },
              { label: 'My Fees', id: 'student-fees' },
              { label: 'My Complaints', id: 'student-complaints' },
              { label: 'My Notices', id: 'student-notices' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={activeSection === item.label ? 'active' : ''}
               
               onClick={() => setActiveSection(item.label)}

              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        
<div className="student-portal__content">
  {activeSection === 'Dashboard' && (
    <section className="student-dashboard">
      <div className="student-dashboard__welcome">
        <p className="student-dashboard__eyebrow">STUDENT OVERVIEW</p>
        <h2>Welcome back, {user?.name || 'Student'}!</h2>
        <p>
          Here is a quick overview of your hostel accommodation and account.
        </p>
      </div>

      {loading ? (
        <section style={cardStyle}>
          Loading your dashboard...
        </section>
      ) : error ? (
        <section role="alert" style={cardStyle}>
          <p>{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={buttonStyle}
          >
            Try Again
          </button>
        </section>
      ) : (
        <div className="student-dashboard__grid">
  <article className="student-dashboard__card room-card">
    <div className="student-dashboard__card-top">
      <span className="student-dashboard__icon">🏠</span>
      <span className="student-dashboard__tag">ACCOMMODATION</span>
    </div>
    <p className="student-dashboard__label">My Room</p>
    <h3>
      {allocation && activeRoom
        ? `Room ${activeRoom.roomNumber || '—'}`
        : 'Not allocated'}
    </h3>
    <p className="student-dashboard__description">
      Check your room and allocation details.
    </p>
    <button
      type="button"
      className="student-dashboard__button"
      onClick={() => setActiveSection('My Room')}
    >
      View My Room <span>→</span>
    </button>
  </article>

  <article className="student-dashboard__card fees-card">
    <div className="student-dashboard__card-top">
      <span className="student-dashboard__icon">💳</span>
      <span className="student-dashboard__tag">PAYMENTS</span>
    </div>
    <p className="student-dashboard__label">Pending Fees</p>
    <h3>{formatAmount(totalPending)}</h3>
    <p className="student-dashboard__description">
      Review your hostel fee records.
    </p>
    <button
      type="button"
      className="student-dashboard__button"
      onClick={() => setActiveSection('My Fees')}
    >
      View My Fees <span>→</span>
    </button>
  </article>

  <article className="student-dashboard__card complaints-card">
    <div className="student-dashboard__card-top">
      <span className="student-dashboard__icon">🛠️</span>
      <span className="student-dashboard__tag">SUPPORT</span>
    </div>
    <p className="student-dashboard__label">My Complaints</p>
    <h3>{complaints.length}</h3>
    <p className="student-dashboard__description">
      Submit a complaint or check its status.
    </p>
    <button
      type="button"
      className="student-dashboard__button"
      onClick={() => setActiveSection('My Complaints')}
    >
      View Complaints <span>→</span>
    </button>
  </article>

  <article className="student-dashboard__card notices-card">
    <div className="student-dashboard__card-top">
      <span className="student-dashboard__icon">📢</span>
      <span className="student-dashboard__tag">ANNOUNCEMENTS</span>
    </div>
    <p className="student-dashboard__label">Published Notices</p>
    <h3>{notices.length}</h3>
    <p className="student-dashboard__description">
      Stay updated with hostel announcements.
    </p>
    <button
      type="button"
      className="student-dashboard__button"
      onClick={() => setActiveSection('My Notices')}
    >
      View Notices <span>→</span>
    </button>
  </article>
</div>
      )}
    </section>
  )}

         {activeSection === 'My Account' && (
          <section id="student-account" style={cardStyle}>
           <h2 style={{ marginTop: 0 }}>My Account</h2>
          <p><strong>Name:</strong> {user?.name || 'Not available'}</p>
          <p><strong>Email:</strong> {user?.email || 'Not available'}</p>
          <p><strong>Account Type:</strong> Student</p>
          <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '24px 0' }} />

<h3>Change Password</h3>

<p style={mutedStyle}>
  Use a new password that is at least 12 characters long.
</p>

{passwordMessage && (
  <p role="status" style={{ color: '#15803d' }}>
    {passwordMessage}
  </p>
)}

{passwordError && (
  <p role="alert" style={{ color: '#dc2626' }}>
    {passwordError}
  </p>
)}

<form
  onSubmit={handlePasswordChange}
  style={{ display: 'grid', gap: '12px', maxWidth: '480px' }}
>
  <input
    type="password"
    autoComplete="current-password"
    placeholder="Current password"
    value={currentPassword}
    onChange={(event) => setCurrentPassword(event.target.value)}
    style={inputStyle}
    required
  />

  <input
    type="password"
    autoComplete="new-password"
    placeholder="New password (12–128 characters)"
    value={newPassword}
    onChange={(event) => setNewPassword(event.target.value)}
    style={inputStyle}
    minLength={8}
    maxLength={20}
    required
  />

  <input
    type="password"
    autoComplete="new-password"
    placeholder="Confirm new password"
    value={confirmPassword}
    onChange={(event) => setConfirmPassword(event.target.value)}
    style={inputStyle}
    minLength={8}
    maxLength={20}
    required
  />

  <button
    type="submit"
    disabled={passwordSubmitting}
    style={{
      ...buttonStyle,
      opacity: passwordSubmitting ? 0.7 : 1,
    }}
  >
    {passwordSubmitting ? 'Changing Password...' : 'Change Password'}
  </button>
</form>
        </section>
)}
        {loading && (
          <section style={cardStyle}>
            <p>Loading your hostel information...</p>
          </section>
        )}

        {!loading && error && (
          <section
            role="alert"
            style={{
              ...cardStyle,
              borderColor: '#fecaca',
              background: '#fef2f2',
            }}
          >
            <h2 style={{ marginTop: 0 }}>Unable to load information</h2>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              style={buttonStyle}
            >
              Try Again
            </button>
          </section>
          
        )}

        {!loading && !error && (
          <>
            {/* Student Room Details */}
            
            {activeSection === 'My Room' && (
              <>
            <div className="student-room-heading">
    <div>
      <p className="student-room-eyebrow">ACCOMMODATION</p>
      <h2>My Room</h2>
      <p className="student-room-subtitle">
        Your hostel and room allocation details
      </p>
    </div>

    <div className="student-room-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width="30"
        height="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16" />
        <path d="M3 14h18M7 10h3M7 6h3M14 10h3M14 6h3M8 21v-4h8v4" />
      </svg>
    </div>
  </div>

  {allocation && activeRoom ? (
    <>
      <div className="student-room-summary">
        <div className="student-room-summary-label">YOUR ROOM</div>
        <div className="student-room-number">
          {activeRoom.roomNumber || '—'}
        </div>
        <div className="student-room-summary-bottom">
          <span>
            Bed {allocation.bedNumber ?? '—'}
          </span>
          <span className="student-room-status">
            {allocation.status || 'Allocated'}
          </span>
        </div>
      </div>

      <div className="student-room-details-grid">
        <article className="student-room-detail-card">
          <span className="student-room-detail-icon">⌂</span>
          <div>
            <p>Hostel</p>
            <h3>{activeRoom.hostel || '—'}</h3>
          </div>
        </article>

        <article className="student-room-detail-card">
          <span className="student-room-detail-icon">▦</span>
          <div>
            <p>Floor</p>
            <h3>{activeRoom.floor ?? '—'}</h3>
          </div>
        </article>

        <article className="student-room-detail-card">
          <span className="student-room-detail-icon">▤</span>
          <div>
            <p>Room Capacity</p>
            <h3>{activeRoom.capacity ?? '—'} beds</h3>
          </div>
        </article>

        <article className="student-room-detail-card">
          <span className="student-room-detail-icon">●</span>
          <div>
            <p>Room Status</p>
            <h3>{activeRoom.status || '—'}</h3>
          </div>
        </article>

        <article className="student-room-detail-card student-room-date-card">
          <span className="student-room-detail-icon">▣</span>
          <div>
            <p>Allocated On</p>
            <h3>{formatDate(allocation.allocatedAt)}</h3>
          </div>
        </article>
      </div>
    </>
  ) : (
    <div className="student-room-empty">
      <div className="student-room-empty-icon">⌂</div>
      <h3>No Active Room Allocation</h3>
      <p>
        No active room allocation was found for your account.
        Please contact the hostel administrator.
      </p>
    </div>
  )}  
</>
  )}

            {/* Student Fee Details */}
            {activeSection === 'My Fees' && (
            <section id="student-fees" style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>My Fees</h2>

              <div
                style={{
                  marginBottom: '20px',
                  padding: '16px',
                  background: '#fff7ed',
                  borderRadius: '10px',
                }}
              >
                <p style={mutedStyle}>Total Pending Fees</p>
                <h2 style={{ marginBottom: 0 }}>
                  {formatAmount(totalPending)}
                </h2>
              </div>

              {fees.length === 0 ? (
                <p style={mutedStyle}>No fee records were found.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      textAlign: 'left',
                    }}
                  >
                    <thead>
                      <tr>
                        {[
                          'Month',
                          'Amount',
                          'Due Date',
                          'Status',
                          'Payment Date',
                        ].map((heading) => (
                          <th
                            key={heading}
                            style={{
                              padding: '12px 10px',
                              borderBottom: '1px solid #e5e7eb',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {fees.map((fee) => (
                        <tr key={fee._id}>
                          <td style={{ padding: '12px 10px' }}>
                            {fee.month || '—'}
                          </td>

                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            {formatAmount(fee.amount)}
                          </td>

                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            {formatDate(fee.dueDate)}
                          </td>

                          <td style={{ padding: '12px 10px' }}>
                            <span style={statusStyle(fee.status)}>
                              {fee.status || 'Unknown'}
                            </span>
                          </td>

                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            {formatDate(fee.paymentDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            )}

            {/* Student Complaints */}
            {activeSection === 'My Complaints' && (
            <section id="student-complaints" style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>My Complaints</h2>
              <p style={mutedStyle}>
                Submit a hostel issue and track its progress.
              </p>

              {complaintError && (
                <p role="alert" style={{ color: '#dc2626' }}>
                  {complaintError}
                </p>
              )}

              {complaintMessage && (
                <p role="status" style={{ color: '#15803d' }}>
                  {complaintMessage}
                </p>
              )}

              <form
                onSubmit={handleComplaintSubmit}
                style={{
                  display: 'grid',
                  gap: '12px',
                  marginBottom: '24px',
                }}
              >
                <input
                  style={inputStyle}
                  value={complaintTitle}
                  onChange={(event) => setComplaintTitle(event.target.value)}
                  placeholder="Complaint title"
                  maxLength={120}
                  required
                />

                <select
                  style={inputStyle}
                  value={complaintCategory}
                  onChange={(event) => setComplaintCategory(event.target.value)}
                >
                  {[
                    'Maintenance',
                    'Cleanliness',
                    'Food',
                    'Electricity',
                    'Water',
                    'Internet',
                    'Security',
                    'Other',
                  ].map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <select
                  style={inputStyle}
                  value={complaintPriority}
                  onChange={(event) => setComplaintPriority(event.target.value)}
                >
                  {['Low', 'Medium', 'High'].map((priority) => (
                    <option key={priority} value={priority}>
                      {priority} Priority
                    </option>
                  ))}
                </select>

                <textarea
                  style={inputStyle}
                  value={complaintDescription}
                  onChange={(event) => setComplaintDescription(event.target.value)}
                  placeholder="Describe your problem"
                  rows={4}
                  maxLength={3000}
                  required
                />

                <button
                  type="submit"
                  disabled={complaintSubmitting}
                  style={{
                    ...buttonStyle,
                    opacity: complaintSubmitting ? 0.7 : 1,
                  }}
                >
                  {complaintSubmitting ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </form>

              <h3>Complaint History</h3>

              {complaints.length === 0 ? (
                <p style={mutedStyle}>
                  You have not submitted any complaints yet.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {complaints.map((complaint) => (
                    <article
                      key={complaint._id}
                      style={{
                        padding: '16px',
                        border: '1px solid #e5e7eb',
                        borderRadius: '10px',
                      }}
                    >
                      <h3>{complaint.title}</h3>
                      <p>{complaint.description}</p>
                      <p style={mutedStyle}>
                        Category: {complaint.category} · Priority: {complaint.priority}
                      </p>
                      <p>
                        Status:{' '}
                        <span style={statusStyle(complaint.status)}>
                          {complaint.status}
                        </span>
                      </p>
                      <p style={mutedStyle}>
                        Submitted: {formatDate(complaint.createdAt || complaint.complaintDate)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
            )}

            {/* Student Notices */}
            {activeSection === 'My Notices' && (
            <section id="student-notices" style={cardStyle}>             
             <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <h2 style={{ marginTop: 0, marginBottom: '6px' }}>My Notices</h2>
                  <p style={mutedStyle}>
                    Important announcements from your hostel administration.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadNotices}
                  disabled={noticesLoading}
                  style={buttonStyle}
                >
                  {noticesLoading ? 'Loading...' : 'Refresh Notices'}
                </button>
              </div>

              {noticesLoading ? (
                <p style={mutedStyle}>Loading notices...</p>
              ) : noticesError ? (
                <div role="alert">
                  <p style={{ color: '#dc2626' }}>{noticesError}</p>
                  <button type="button" onClick={loadNotices} style={buttonStyle}>
                    Try Again
                  </button>
                </div>
              ) : notices.length === 0 ? (
                <p style={mutedStyle}>
                  There are no published notices for you at the moment.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '14px' }}>
                  {notices.map((notice) => (
                    <article
                      key={notice._id}
                      style={{
                        padding: '18px',
                        border: '1px solid #e5e7eb',
                        borderLeft: `4px solid ${
                          notice.priority === 'Urgent'
                            ? '#dc2626'
                            : notice.priority === 'Important'
                              ? '#d97706'
                              : '#2563eb'
                        }`,
                        borderRadius: '10px',
                        background: '#ffffff',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}
                      >
                        <h3 style={{ margin: 0 }}>{notice.title}</h3>

                        <span style={statusStyle(notice.priority)}>
                          {notice.priority || 'Normal'}
                        </span>
                      </div>

                      <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                        {notice.message}
                      </p>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px 16px',
                          ...mutedStyle,
                        }}
                      >
                        <span>Category: {notice.category || 'General'}</span>
                        <span>Published: {formatDate(notice.publishDate)}</span>
                        {notice.expiryDate && (
                          <span>Expires: {formatDate(notice.expiryDate)}</span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            )}
            </>
        )}
        </div>
      </div>
      </div>
  </main>
  );
  
}
function App() {
  const token = getToken();
  const user = getCurrentUser();

  const isLoggedIn = Boolean(token && user);
  const isAdmin = isLoggedIn && user.role === 'admin';
  const showAdminLayout = isAdmin && !user.mustChangePassword;

  return (
    <div className={showAdminLayout ? 'app-shell' : 'auth-shell'}>
      {showAdminLayout && <Navbar />}

      <div className={showAdminLayout ? 'app-layout' : ''}>
        {showAdminLayout && <Sidebar />}

        <main className={showAdminLayout ? 'main-content' : ''}>
          <Routes>
            <Route
              path="/login"
              element={
                isLoggedIn && !user.mustChangePassword ? (
                  <Navigate to={getHomePath(user)} replace />
                ) : (
                  <Login />
                )
              }
            />

            <Route path="/" element={<AdminPage><Dashboard /></AdminPage>} />
            <Route path="/students" element={<AdminPage><Students /></AdminPage>} />
            <Route path="/rooms" element={<AdminPage><Rooms /></AdminPage>} />
            <Route path="/allocation" element={<AdminPage><Allocation /></AdminPage>} />
            <Route path="/fees" element={<AdminPage><Fees /></AdminPage>} />
            <Route path="/complaints" element={<AdminPage><Complaints /></AdminPage>} />
            <Route path="/notices" element={<AdminPage><Notices /></AdminPage>} />
            <Route path="/staff" element={<AdminPage><Staff /></AdminPage>} />
            <Route path="/expenses" element={<AdminPage><Expenses /></AdminPage>} />
            <Route path="/staff-attendance" element={<AdminPage><StaffAttendance /></AdminPage>} />
            <Route path="/inventory" element={<AdminPage><Inventory /></AdminPage>} />
            <Route path="/reports" element={<AdminPage><Reports /></AdminPage>} />

            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentPortal />
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={
                <Navigate
                  to={isLoggedIn ? getHomePath(user) : '/login'}
                  replace
                />
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
