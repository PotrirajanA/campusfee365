function FeeCategoryForm({ form, isEditing, onChange, onSubmit, onCancel }) {
  return (
    <section className="admin-card">
      <h3>{isEditing ? 'Edit Fee Category' : 'Add Fee Category'}</h3>
      <form onSubmit={onSubmit} autoComplete="off">
        <div className="admin-form-grid">
          <input
            className="admin-input"
            placeholder="Category Name (e.g. Lab Fee)"
            value={form.name}
            onChange={(e) =>
              onChange({
                name: e.target.value
                  .toLowerCase()
                  .replace(/\b\w/g, (char) => char.toUpperCase()),
              })
            }
            required
          />
          <input
            className="admin-input"
            placeholder="Code (e.g. LAB)"
            value={form.code}
            onChange={(e) => onChange({ code: e.target.value.toUpperCase() })}
            disabled={isEditing}
            required
          />
          <select
            className="admin-input"
            value={form.scope}
            onChange={(e) => onChange({ scope: e.target.value })}
            required
          >
            <option value="">Select Scope</option>
            <option value="dept_year">Department &amp; Year Wise</option>
            <option value="common">Common for All</option>
          </select>
          <input
            className="admin-input"
            type="number"
            min="0"
            placeholder="Sort Order (e.g. 5)"
            value={form.sortOrder}
            onChange={(e) => onChange({ sortOrder: e.target.value })}
          />
        </div>
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
          <button type="submit" className="admin-btn-primary">
            {isEditing ? 'Update Category' : 'Add Category'}
          </button>
          <button type="button" className="admin-btn-secondary" onClick={onCancel}>
            {isEditing ? 'Cancel' : 'Clear'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default FeeCategoryForm;
