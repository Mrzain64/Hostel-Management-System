
import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

const API_URL = '/expenses';

const emptyForm = {
  title: '',
  category: 'Electricity',
  amount: '',
  expenseDate: new Date().toISOString().split('T')[0],
  paidTo: '',
  paymentMethod: 'Cash',
  description: '',
  status: 'Paid',
};

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const categories = [
    'Electricity', 'Gas', 'Water', 'Groceries', 'Staff Salary',
    'Maintenance', 'Internet', 'Cleaning', 'Other',
  ];

  const loadExpenses = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await apiFetch(API_URL);
      setExpenses(data);
    } catch (err) {
      setError(err.message || 'Expenses load nahi huay. Backend check karo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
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
        amount: Number(form.amount),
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
      await loadExpenses();
    } catch (err) {
      setError(err.message || 'Expense save nahi hua.');
    }
  };

  const handleEdit = (expense) => {
    setForm({
      title: expense.title || '',
      category: expense.category || 'Other',
      amount: String(expense.amount ?? ''),
      expenseDate: expense.expenseDate
        ? new Date(expense.expenseDate).toISOString().split('T')[0]
        : '',
      paidTo: expense.paidTo || '',
      paymentMethod: expense.paymentMethod || 'Cash',
      description: expense.description || '',
      status: expense.status || 'Paid',
    });

    setEditingId(expense._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;

    try {
      setError('');

      await apiFetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadExpenses();
    } catch (err) {
      setError(err.message || 'Expense delete nahi hua.');
    }
  };

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      `${expense.title} ${expense.category} ${expense.paidTo || ''}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === 'All' || expense.category === categoryFilter;

    const matchesMonth =
      !monthFilter || expense.expenseDate?.slice(0, 7) === monthFilter;

    return matchesSearch && matchesCategory && matchesMonth;
  });

  const monthlyTotal = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  );

  const pendingTotal = filteredExpenses
    .filter((expense) => expense.status === 'Pending')
    .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

  const paidTotal = filteredExpenses
    .filter((expense) => expense.status === 'Paid')
    .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

  return (
    <div className="page-container">
      <h1>Expenses & Budget</h1>
      <p>Track hostel bills, purchases, salaries and maintenance expenses.</p>

      {error && <p role="alert" className="error-message">{error}</p>}

      <div className="expense-summary">
        <div className="card">
          <h3>Filtered Expenses</h3>
          <p>Rs. {monthlyTotal.toLocaleString()}</p>
        </div>
        <div className="card">
          <h3>Paid Amount</h3>
          <p>Rs. {paidTotal.toLocaleString()}</p>
        </div>
        <div className="card">
          <h3>Pending Amount</h3>
          <p>Rs. {pendingTotal.toLocaleString()}</p>
        </div>
      </div>

      <section className="card">
        <h2>{editingId ? 'Edit Expense' : 'Add New Expense'}</h2>

        <form className="expense-form" onSubmit={handleSubmit}>
          <label>
            Expense Title *
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="e.g. Electricity bill"
            />
          </label>

          <label>
            Category *
            <select name="category" value={form.category} onChange={handleChange}>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>

          <label>
            Amount (Rs.) *
            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              min="0"
              required
            />
          </label>

          <label>
            Expense Date *
            <input
              type="date"
              name="expenseDate"
              value={form.expenseDate}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Paid To / Vendor
            <input
              name="paidTo"
              value={form.paidTo}
              onChange={handleChange}
              placeholder="Vendor or recipient"
            />
          </label>

          <label>
            Payment Method
            <select
              name="paymentMethod"
              value={form.paymentMethod}
              onChange={handleChange}
            >
              {['Cash', 'Bank Transfer', 'Online', 'Other'].map((method) => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
          </label>

          <label>
            Payment Status
            <select name="status" value={form.status} onChange={handleChange}>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </label>

          <label>
            Description
            <input
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Optional details"
            />
          </label>

          <div className="expense-form-actions">
            <button type="submit">
              {editingId ? 'Update Expense' : 'Add Expense'}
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
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Expense Records</h2>

        <div className="expense-filters">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, category or vendor"
            aria-label="Search expenses"
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <label>
            Month
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            />
          </label>
          <button type="button" onClick={() => setMonthFilter('')}>
            All Dates
          </button>
        </div>

        {loading ? (
          <p>Loading expenses...</p>
        ) : filteredExpenses.length === 0 ? (
          <p>No expenses found for these filters.</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Vendor</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense._id}>
                    <td>
                      {expense.expenseDate
                        ? new Date(expense.expenseDate).toLocaleDateString()
                        : '-'}
                    </td>
                    <td>{expense.title}</td>
                    <td>{expense.category}</td>
                    <td>Rs. {Number(expense.amount).toLocaleString()}</td>
                    <td>{expense.paidTo || '-'}</td>
                    <td>{expense.paymentMethod}</td>
                    <td>{expense.status}</td>
                    <td>
                      <button type="button" onClick={() => handleEdit(expense)}>
                        Edit
                      </button>{' '}
                      <button
                        type="button"
                        className="danger-button"
                        onClick={() => handleDelete(expense._id)}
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

export default Expenses;