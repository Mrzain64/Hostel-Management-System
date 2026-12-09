
import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

const emptyForm = {
  itemName: '',
  category: 'Furniture',
  quantity: 1,
  condition: 'Good',
  purchaseDate: new Date().toLocaleDateString('en-CA'),
  purchaseCost: 0,
  supplier: '',
  location: '',
  notes: '',
};

function Inventory() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [conditionFilter, setConditionFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadItems() {
    setLoading(true);
    setError('');

    try {
      const data = await apiFetch('/inventory');
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm({
      ...emptyForm,
      purchaseDate: new Date().toLocaleDateString('en-CA'),
    });
    setEditingId(null);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!form.itemName.trim()) {
      setError('Please enter the item name.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        itemName: form.itemName.trim(),
        quantity: Number(form.quantity),
        purchaseCost: Number(form.purchaseCost),
      };

      await apiFetch(
        editingId ? `/inventory/${editingId}` : '/inventory',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        }
      );

      resetForm();
      await loadItems();
    } catch (err) {
      setError(err.message || 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setEditingId(item._id);
    setForm({
      itemName: item.itemName || '',
      category: item.category || 'Other',
      quantity: item.quantity ?? 1,
      condition: item.condition || 'Good',
      purchaseDate: item.purchaseDate
        ? new Date(item.purchaseDate).toLocaleDateString('en-CA')
        : '',
      purchaseCost: item.purchaseCost ?? 0,
      supplier: item.supplier || '',
      location: item.location || '',
      notes: item.notes || '',
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this item?')) {
      return;
    }

    setError('');

    try {
      await apiFetch(`/inventory/${id}`, {
        method: 'DELETE',
      });

      if (editingId === id) {
        resetForm();
      }

      await loadItems();
    } catch (err) {
      setError(err.message || 'Failed to delete item.');
    }
  }

  const categories = [
    'Furniture',
    'Appliances',
    'Electronics',
    'Kitchen',
    'Bedding',
    'Cleaning Supplies',
    'Plumbing',
    'Electrical',
    'Other',
  ];

  const filteredItems = items.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      item.itemName,
      item.category,
      item.supplier,
      item.location,
    ].some((value) => (value || '').toLowerCase().includes(query));

    const matchesCategory =
      categoryFilter === 'All' || item.category === categoryFilter;

    const matchesCondition =
      conditionFilter === 'All' || item.condition === conditionFilter;

    return matchesSearch && matchesCategory && matchesCondition;
  });

  const totalItems = filteredItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const totalValue = filteredItems.reduce(
    (total, item) =>
      total + Number(item.quantity || 0) * Number(item.purchaseCost || 0),
    0
  );

  const repairItems = filteredItems.filter(
    (item) => item.condition === 'Needs Repair' || item.condition === 'Damaged'
  ).length;

  function formatCurrency(amount) {
    return `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`;
  }

  function formatDate(date) {
    if (!date) return '—';

    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <div>
          <h1>Inventory &amp; Assets</h1>
          <p>Manage hostel furniture, appliances and supplies.</p>
        </div>

        <button
          type="button"
          onClick={loadItems}
          className="inventory-refresh"
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="inventory-error">{error}</div>}

      <div className="inventory-stats">
        <div className="inventory-stat">
          <span>Total Quantity</span>
          <strong>{totalItems}</strong>
        </div>

        <div className="inventory-stat">
          <span>Inventory Value</span>
          <strong>{formatCurrency(totalValue)}</strong>
        </div>

        <div className="inventory-stat">
          <span>Item Types</span>
          <strong>{filteredItems.length}</strong>
        </div>

        <div className="inventory-stat">
          <span>Repair / Damaged</span>
          <strong>{repairItems}</strong>
        </div>
      </div>

      <section className="inventory-card">
        <h2>{editingId ? 'Edit Inventory Item' : 'Add Inventory Item'}</h2>

        <form onSubmit={handleSubmit} className="inventory-form">
          <label>
            Item Name
            <input
              name="itemName"
              value={form.itemName}
              onChange={handleChange}
              placeholder="e.g. Single Bed"
              required
            />
          </label>

          <label>
            Category
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label>
            Quantity
            <input
              name="quantity"
              type="number"
              min="0"
              step="1"
              value={form.quantity}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Condition
            <select
              name="condition"
              value={form.condition}
              onChange={handleChange}
              required
            >
              <option value="New">New</option>
              <option value="Good">Good</option>
              <option value="Needs Repair">Needs Repair</option>
              <option value="Damaged">Damaged</option>
            </select>
          </label>

          <label>
            Purchase Date
            <input
              name="purchaseDate"
              type="date"
              value={form.purchaseDate}
              onChange={handleChange}
            />
          </label>

          <label>
            Unit Purchase Cost (Rs.)
            <input
              name="purchaseCost"
              type="number"
              min="0"
              step="0.01"
              value={form.purchaseCost}
              onChange={handleChange}
            />
          </label>

          <label>
            Supplier
            <input
              name="supplier"
              value={form.supplier}
              onChange={handleChange}
              placeholder="Supplier name"
            />
          </label>

          <label>
            Location
            <input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. Room 2"
            />
          </label>

          <label className="inventory-notes">
            Notes
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="Additional details"
              rows="2"
            />
          </label>

          <div className="inventory-form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Item'
                  : 'Add Item'}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="inventory-card">
        <div className="inventory-records-header">
          <h2>Inventory Records</h2>

          <div className="inventory-filters">
            <input
              type="search"
              placeholder="Search items..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={conditionFilter}
              onChange={(event) => setConditionFilter(event.target.value)}
              aria-label="Filter by condition"
            >
              <option value="All">All Conditions</option>
              <option value="New">New</option>
              <option value="Good">Good</option>
              <option value="Needs Repair">Needs Repair</option>
              <option value="Damaged">Damaged</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Loading inventory...</p>
        ) : filteredItems.length === 0 ? (
          <p>No inventory items found.</p>
        ) : (
          <div className="inventory-table-wrap">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Condition</th>
                  <th>Purchase Date</th>
                  <th>Unit Cost</th>
                  <th>Supplier</th>
                  <th>Location</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item._id}>
                    <td>{item.itemName}</td>
                    <td>{item.category}</td>
                    <td>{item.quantity}</td>
                    <td>
                      <span
                        className={`inventory-condition condition-${(
                          item.condition || 'good'
                        )
                          .toLowerCase()
                          .replace(/\s+/g, '-')}`}
                      >
                        {item.condition || 'Good'}
                      </span>
                    </td>
                    <td>{formatDate(item.purchaseDate)}</td>
                    <td>{formatCurrency(item.purchaseCost)}</td>
                    <td>{item.supplier || '—'}</td>
                    <td>{item.location || '—'}</td>
                    <td>
                      <div className="inventory-actions">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item._id)}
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

export default Inventory;