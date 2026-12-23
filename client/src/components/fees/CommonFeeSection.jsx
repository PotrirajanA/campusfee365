import { useState } from 'react';

function CommonFeeSection({
  title,
  defaultDescription,
  fees,
  onSave,
  onDelete,
}) {
  const [form, setForm] = useState({ amount: '', description: defaultDescription });
  const [editingId, setEditingId] = useState(null);

  const isEditing = editingId !== null;
  const alreadySet = !isEditing && fees.length > 0;

  const resetForm = () => {
    setEditingId(null);
    setForm({ amount: '', description: defaultDescription });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const ok = await onSave(form, editingId);
    if (ok) resetForm();
  };

  const handleEdit = (fee) => {
    setEditingId(fee._id);
    setForm({
      amount: String(fee.amount),
      description: fee.description || defaultDescription,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <section className="admin-card">
        <h3>{isEditing ? `Edit ${title}` : `Add ${title}`}</h3>
        {alreadySet && (
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '0.9rem' }}>
            {title} is already set for all applicable students. Use <strong>Edit</strong> below to update the amount.
          </p>
        )}
        <form onSubmit={handleSubmit} autoComplete="off">
          <div className="admin-form-grid">
            <input
              className="admin-input"
              placeholder="Description"
              value={form.description}
              disabled
              readOnly
              style={{ background: '#f1f5f9', color: '#475569', cursor: 'not-allowed' }}
            />
            <input
              className="admin-input"
              type="number"
              min="0"
              step="1"
              placeholder="Amount (₹)"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              disabled={alreadySet}
              required
            />
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
            <button type="submit" className="admin-btn-primary" disabled={alreadySet}>
              {isEditing ? `Update ${title}` : `Add ${title}`}
            </button>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={resetForm}
              disabled={alreadySet}
            >
              {isEditing ? 'Cancel' : 'Clear'}
            </button>
          </div>
        </form>
      </section>

      <section className="admin-card">
        <h3>
          {title} Details ({fees.length})
        </h3>
        {fees.length === 0 ? (
          <div className="empty-state">No {title.toLowerCase()} set yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((fee) => (
                  <tr key={fee._id}>
                    <td>{fee.description}</td>
                    <td>₹{Number(fee.amount).toLocaleString('en-IN')}</td>
                    <td>
                      <div className="action-group">
                        <button
                          type="button"
                          className="admin-btn-edit"
                          onClick={() => handleEdit(fee)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn-danger"
                          onClick={() => onDelete(fee)}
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
    </>
  );
}

export default CommonFeeSection;
