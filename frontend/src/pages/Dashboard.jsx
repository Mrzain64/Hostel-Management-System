
import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

function Dashboard() {
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError('');

        const data = await apiFetch('/reports');

        if (!cancelled) {
          setReports(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message ||
              'Unable to load dashboard data. Please try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const money = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`;

  if (loading) {
    return (
      <main className="dashboard">
        <h1>Dashboard</h1>
        <p>Loading dashboard data...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="dashboard">
        <h1>Dashboard</h1>
        <p role="alert">Unable to load dashboard data.</p>
        <p>{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
        <p>
          If the problem continues, check the backend connection and
          your login session.
        </p>
      </main>
    );
  }

  if (!reports?.fees?.monthly) {
    return (
      <main className="dashboard">
        <h1>Dashboard</h1>
        <p>Dashboard data is incomplete or unavailable.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
        >
          Reload Dashboard
        </button>
      </main>
    );
  }

  const monthlyData = reports.fees.monthly;

  const currentMonth = monthlyData.length
    ? monthlyData[monthlyData.length - 1]
    : null;

  const totalRecordedFees =
    Number(reports.fees.paidTotal || 0) +
    Number(reports.fees.pendingTotal || 0);

  const feeCollectionRate = totalRecordedFees > 0
    ? Math.round(
        (Number(reports.fees.paidTotal || 0) / totalRecordedFees) * 100
      )
    : 0;

  const activities = [
    {
      icon: '👨‍🎓',
      title: 'Student Records',
      description: `${reports.students.active} active students registered`,
      time: 'Current records',
    },
    {
      icon: '🏠',
      title: 'Room Occupancy',
      description: `${reports.rooms.occupiedBeds} of ${reports.rooms.totalBeds} beds occupied`,
      time: 'Current records',
    },
    {
      icon: '₨',
      title: 'Fee Collection',
      description: `${money(reports.fees.paidTotal)} collected in total`,
      time: 'Fee records',
    },
    {
      icon: '📋',
      title: 'Complaints',
      description: `${reports.complaints.pending} complaints pending`,
      time: 'Current records',
    },
  ];

  return (
    <main className="dashboard">
      <div className="dashboard-header">
        <div>
          <p className="dashboard-welcome">HOSTEL MANAGEMENT</p>
          <h1>Dashboard</h1>
          <p className="dashboard-subtitle">
            Overview of your hostel management system
          </p>
        </div>

        <div className="dashboard-date">
          <span>●</span>
          System Overview
        </div>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <div className="dashboard-card-top">
            <div className="dashboard-icon students-icon">👨‍🎓</div>
            <span className="card-label">STUDENTS</span>
          </div>
          <p className="card-number">{reports.students.total}</p>
          <div className="card-footer">
            <span>{reports.students.active} currently active</span>
            <span className="card-arrow">↗</span>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-top">
            <div className="dashboard-icon rooms-icon">🏠</div>
            <span className="card-label">ROOMS</span>
          </div>
          <p className="card-number">{reports.rooms.total}</p>
          <div className="card-footer">
            <span>{reports.rooms.availableBeds} beds available</span>
            <span className="card-arrow">↗</span>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-top">
            <div className="dashboard-icon beds-icon">🛏️</div>
            <span className="card-label">OCCUPANCY</span>
          </div>
          <p className="card-number">{reports.rooms.occupiedBeds}</p>
          <div className="card-footer">
            <span>{reports.rooms.occupancyRate}% of beds in use</span>
            <span className="card-arrow">↗</span>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-top">
            <div className="dashboard-icon fees-icon">💰</div>
            <span className="card-label">PENDING FEES</span>
          </div>
          <p className="card-number">{reports.fees.pendingCount}</p>
          <div className="card-footer">
            <span>{money(reports.fees.pendingTotal)} outstanding</span>
            <span className="card-arrow">↗</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="recent-activity">
          <div className="section-header">
            <div>
              <h2>Hostel Summary</h2>
              <span>Overview from your saved records</span>
            </div>
          </div>

          <div className="activity-list">
            {activities.map((activity) => (
              <div className="activity-item" key={activity.title}>
                <div className="activity-icon">{activity.icon}</div>
                <div className="activity-content">
                  <strong>{activity.title}</strong>
                  <p>{activity.description}</p>
                </div>
                <span className="activity-time">{activity.time}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="quick-overview">
          <div className="section-header">
            <div>
              <h2>Quick Overview</h2>
              <span>Current hostel status</span>
            </div>
          </div>

          <div className="overview-item">
            <div>
              <strong>Room Occupancy</strong>
              <span>
                {reports.rooms.occupiedBeds} / {reports.rooms.totalBeds} beds
              </span>
            </div>
            <div className="progress">
              <div
                className="progress-bar"
                style={{
                  width: `${Math.min(
                    Number(reports.rooms.occupancyRate || 0),
                    100
                  )}%`,
                }}
              />
            </div>
            <small>{reports.rooms.occupancyRate}% occupied</small>
          </div>

          <div className="overview-item">
            <div>
              <strong>Overall Fee Collection</strong>
              <span>{money(reports.fees.paidTotal)} collected</span>
            </div>
            <div className="progress">
              <div
                className="progress-bar"
                style={{ width: `${feeCollectionRate}%` }}
              />
            </div>
            <small>{feeCollectionRate}% of recorded fees paid</small>
          </div>

          <div className="overview-item">
            <div>
              <strong>Current Month</strong>
              <span>{currentMonth?.month || 'No data available'}</span>
            </div>
            <p>Fees: {money(currentMonth?.feesCollected)}</p>
            <p>Expenses: {money(currentMonth?.expensesPaid)}</p>
            <p>
              Difference:{' '}
              {money(
                Number(currentMonth?.feesCollected || 0) -
                Number(currentMonth?.expensesPaid || 0)
              )}
            </p>
          </div>

          <div className="overview-status">
            <span className="status-dot"></span>
            <div>
              <strong>Reports API Connected</strong>
              <p>Dashboard figures are loaded from the backend.</p>
            </div>
          </div>
        </section>
      </div>

      <div className="reports-grid">
        <div className="report-card">
          <h3>Pending Complaints</h3>
          <strong>{reports.complaints.pending}</strong>
          <p>Total complaints: {reports.complaints.total}</p>
        </div>

        <div className="report-card">
          <h3>Active Staff</h3>
          <strong>{reports.staff.active}</strong>
          <p>Total staff: {reports.staff.total}</p>
        </div>

        <div className="report-card">
          <h3>Pending Expenses</h3>
          <strong>{money(reports.expenses.pendingTotal)}</strong>
          <p>{reports.expenses.pendingCount} pending records</p>
        </div>

        <div className="report-card">
          <h3>Inventory Value</h3>
          <strong>{money(reports.inventory.estimatedValue)}</strong>
          <p>{reports.inventory.totalQuantity} units recorded</p>
        </div>
      </div>
    </main>
  );
}

export default Dashboard;
