import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

function Reports() {
const [reports, setReports] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState('');

useEffect(() => {
let cancelled = false;


async function loadReports() {
  try {
    setLoading(true);
    setError('');

    const data = await apiFetch('/reports');

    if (!cancelled) {
      setReports(data);
    }
  } catch (err) {
    if (!cancelled) {
      setError(err.message || 'Reports loading error.');
    }
  } finally {
    if (!cancelled) {
      setLoading(false);
    }
  }
}

loadReports();

return () => {
  cancelled = true;
};


}, []);

if (loading) return <p>Reports Data Loading...</p>;
if (error) return <p>Error: {error}</p>;
if (!reports) return <p>There is no Report Available.</p>;

const money = (amount) =>
`Rs. ${Number(amount || 0).toLocaleString('en-PK')}`;

const Card = ({ title, children }) => ( <div className="report-card"> <h3>{title}</h3>
{children} </div>
);

return ( <div className="reports-page"> <h1>Reports & Analytics</h1> <p className="reports-subtitle">
Hostel performance and financial overview </p>


  <h2>Students & Rooms</h2>
  <div className="reports-grid">
    <Card title="Total Students">
      <strong>{reports.students.total}</strong>
      <p>Active: {reports.students.active}</p>
      <p>Inactive: {reports.students.inactive}</p>
    </Card>

    <Card title="Room Occupancy">
      <strong>{reports.rooms.occupancyRate}%</strong>
      <p>Total rooms: {reports.rooms.total}</p>
      <p>Occupied beds: {reports.rooms.occupiedBeds}</p>
      <p>Available beds: {reports.rooms.availableBeds}</p>
    </Card>
  </div>

  <h2>Fees & Expenses</h2>
  <div className="reports-grid">
    <Card title="Fees Collected">
      <strong>{money(reports.fees.paidTotal)}</strong>
      <p>Pending fees: {money(reports.fees.pendingTotal)}</p>
      <p>Pending fee records: {reports.fees.pendingCount}</p>
    </Card>

    <Card title="Expenses">
      <strong>
        {money(
          reports.expenses.monthly.reduce(
            (sum, month) => sum + month.expensesPaid,
            0
          )
        )}
      </strong>
      <p>Pending expenses: {money(reports.expenses.pendingTotal)}</p>
      <p>Pending expense records: {reports.expenses.pendingCount}</p>
    </Card>
  </div>

  <h2>Monthly Financial Report</h2>
  <div className="report-card report-table-wrapper">
    <table className="report-table">
      <thead>
        <tr>
          <th>Month</th>
          <th>Fees Collected</th>
          <th>Expenses Paid</th>
          <th>Difference</th>
        </tr>
      </thead>
      <tbody>
        {reports.fees.monthly.map((month) => (
          <tr key={month.month}>
            <td>{month.month}</td>
            <td>{money(month.feesCollected)}</td>
            <td>{money(month.expensesPaid)}</td>
            <td>
              {money(month.feesCollected - month.expensesPaid)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>

  <h2>Complaints & Staff</h2>
  <div className="reports-grid">
    <Card title="Complaints">
      <strong>{reports.complaints.total}</strong>
      <p>Pending: {reports.complaints.pending}</p>
      <p>In progress: {reports.complaints.inProgress}</p>
      <p>Resolved: {reports.complaints.resolved}</p>
    </Card>

    <Card title="Staff">
      <strong>{reports.staff.active} active</strong>
      <p>Total staff: {reports.staff.total}</p>
      <p>
        Present this month: {reports.staff.attendanceThisMonth.present}
      </p>
      <p>
        Absent this month: {reports.staff.attendanceThisMonth.absent}
      </p>
      <p>Late: {reports.staff.attendanceThisMonth.late}</p>
      <p>Leave: {reports.staff.attendanceThisMonth.leave}</p>
    </Card>
  </div>

  <h2>Inventory</h2>
  <div className="reports-grid">
    <Card title="Inventory Overview">
      <strong>{reports.inventory.itemTypes} item types</strong>
      <p>Total quantity: {reports.inventory.totalQuantity}</p>
      <p>
        Estimated value: {money(reports.inventory.estimatedValue)}
      </p>
      <p>
        Units needing attention: {reports.inventory.itemsNeedingAttention}
      </p>
    </Card>
  </div>
</div>


);
}

export default Reports;
