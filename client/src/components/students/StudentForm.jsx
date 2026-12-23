function StudentForm({
  form,
  isEditing,
  departments,
  dropdowns,
  onChange,
  onDepartmentChange,
  onJoiningYearChange,
  onResidenceChange,
  onSubmit,
  onCancel,
}) {
  const selectedDept = departments.find((d) => d.code === form.department);
  const maxYears = selectedDept?.durationYears || dropdowns.studyYear.length;
  const availableYears = form.department
    ? dropdowns.studyYear.slice(0, maxYears)
    : dropdowns.studyYear;

  return (
    <section className="admin-card">
      <h3>{isEditing ? 'Edit Student' : 'Add Student'}</h3>
      <form onSubmit={onSubmit} autoComplete="off">
        <div className="admin-form-grid">
          <input
            className="admin-input"
            placeholder="Student Name"
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value.toUpperCase() })}
            required
          />

          <select
            className="admin-input"
            value={form.joiningYear}
            onChange={(e) => onJoiningYearChange(e.target.value)}
            disabled={isEditing}
            required
          >
            <option value="">Select Joining Year</option>
            {dropdowns.joiningYear.map((opt) => (
              <option key={opt._id} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="admin-input"
            value={form.department}
            onChange={(e) => onDepartmentChange(e.target.value)}
            disabled={isEditing}
            required
          >
            <option value="">Select Department</option>
            {departments.map((dept) => (
              <option key={dept._id} value={dept.code}>
                {dept.code} — {dept.name}
              </option>
            ))}
          </select>

          <select
            className="admin-input"
            value={form.year}
            onChange={(e) => onChange({ year: e.target.value })}
            required
          >
            <option value="">Select Year</option>
            {availableYears.map((opt) => (
              <option key={opt._id} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            className="admin-input"
            placeholder="Roll Number (auto-generated)"
            value={form.rollNo}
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
            placeholder="Phone Number (10 digits)"
            maxLength={10}
            pattern="[0-9]{10}"
            title="Enter a valid 10-digit mobile number"
            value={form.phone}
            onChange={(e) =>
              onChange({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
            }
            required
          />

          <select
            className="admin-input"
            value={form.residenceType}
            onChange={(e) => onResidenceChange(e.target.value)}
            required
          >
            <option value="">Hosteler / Day Scholar</option>
            {dropdowns.residenceType.map((opt) => (
              <option key={opt._id} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {form.residenceType === 'Day Scholar' && (
            <select
              className="admin-input"
              value={form.busType}
              onChange={(e) => onChange({ busType: e.target.value })}
              required
            >
              <option value="">Select Transport</option>
              {dropdowns.busType.map((opt) => (
                <option key={opt._id} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
          <button type="submit" className="admin-btn-primary">
            {isEditing ? 'Update Student' : 'Add Student'}
          </button>
          <button type="button" className="admin-btn-secondary" onClick={onCancel}>
            {isEditing ? 'Cancel' : 'Clear'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default StudentForm;
