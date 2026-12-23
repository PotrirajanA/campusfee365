function CourseForm({ form, isEditing, onChange, onSubmit, onCancel }) {
  return (
    <section className="admin-card">
      <h3>{isEditing ? 'Edit Course' : 'Add Course'}</h3>
      <form onSubmit={onSubmit} autoComplete="off">
        <div className="admin-form-grid">
          <input
            className="admin-input"
            placeholder="Course Name (e.g. B.Sc IT)"
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            required
          />
          <input
            className="admin-input"
            placeholder="Course Code (e.g. IT)"
            value={form.code}
            onChange={(e) => onChange({ code: e.target.value.toUpperCase() })}
            disabled={isEditing}
            required
          />
          <select
            className="admin-input"
            value={form.durationYears}
            onChange={(e) => onChange({ durationYears: e.target.value })}
            required
          >
            <option value="">Select Duration (Years)</option>
            <option value="1">1 Year</option>
            <option value="2">2 Years</option>
            <option value="3">3 Years</option>
            <option value="4">4 Years</option>
            <option value="5">5 Years</option>
          </select>
        </div>
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
          <button type="submit" className="admin-btn-primary">
            {isEditing ? 'Update Course' : 'Add Course'}
          </button>
          <button type="button" className="admin-btn-secondary" onClick={onCancel}>
            {isEditing ? 'Cancel' : 'Clear'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default CourseForm;
