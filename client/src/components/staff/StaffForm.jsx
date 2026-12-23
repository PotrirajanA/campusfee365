function StaffForm({
  form,
  isEditing,
  dropdowns,
  onChange,
  onRoleChange,
  onSubmit,
  onCancel,
}) {
  return (
    <section className="admin-card">
      <h3>{isEditing ? 'Edit Staff' : 'Add Staff'}</h3>
      <form onSubmit={onSubmit} autoComplete="off">
        <div className="admin-form-grid">
          <input
            className="admin-input"
            placeholder="Staff Name"
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value.toUpperCase() })}
            required
          />
          <select
            className="admin-input"
            value={form.role}
            onChange={(e) => onRoleChange(e.target.value)}
            disabled={isEditing}
            required
          >
            <option value="">Select Role</option>
            {dropdowns.staffRole.map((opt) => (
              <option key={opt._id} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            className="admin-input"
            value={form.joiningYear}
            onChange={(e) => onChange({ joiningYear: e.target.value })}
            required
          >
            <option value="">Select Joining Year</option>
            {dropdowns.joiningYear.map((opt) => (
              <option key={opt._id} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            className="admin-input"
            placeholder="Staff ID (auto-generated)"
            value={form.staffId}
            readOnly
          />
          <input
            className="admin-input"
            type="email"
            placeholder="Email (auto-generated)"
            value={form.email}
            readOnly
          />
          <input
            className="admin-input"
            type="tel"
            placeholder="Mobile Number (10 digits)"
            maxLength={10}
            pattern="[0-9]{10}"
            title="Enter a valid 10-digit mobile number"
            value={form.phone}
            onChange={(e) =>
              onChange({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
            }
            required
          />
        </div>
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
          <button type="submit" className="admin-btn-primary">
            {isEditing ? 'Update Staff' : 'Add Staff'}
          </button>
          <button type="button" className="admin-btn-secondary" onClick={onCancel}>
            {isEditing ? 'Cancel' : 'Clear'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default StaffForm;
