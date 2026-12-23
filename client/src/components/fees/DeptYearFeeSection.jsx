import { useState } from 'react';
import ConfirmModal from '../common/ConfirmModal';

function DeptYearFeeSection({
  title,
  fees,
  departments,
  studyYears,
  onBulkSave,
  onUpdate,
  onDelete,
}) {
  const [selectedDepts, setSelectedDepts] = useState([]);
  const [selectedYears, setSelectedYears] = useState([]);
  const [amount, setAmount] = useState('');
  const [editingFee, setEditingFee] = useState(null);
  const [filters, setFilters] = useState({ department: '', year: '' });
  const [addConfirmOpen, setAddConfirmOpen] = useState(false);

  const isEditing = editingFee !== null;

  const getMaxYearsForDept = (deptCode) => {
    const dept = departments.find((d) => d.code === deptCode);
    return dept?.durationYears || studyYears.length;
  };

  const getYearsForDept = (deptCode) =>
    studyYears.slice(0, getMaxYearsForDept(deptCode));

  const isPairAssigned = (deptCode, yearValue) =>
    fees.some((f) => f.department === deptCode && f.year === yearValue);

  const isDeptFullyAssigned = (deptCode) => {
    const deptYears = getYearsForDept(deptCode);
    return (
      deptYears.length > 0 &&
      deptYears.every((yr) => isPairAssigned(deptCode, yr.value))
    );
  };

  // Disable a year if ANY selected department doesn't have that year OR already has it set
  const getConflictingDepts = (yearValue) =>
    selectedDepts.filter((deptCode) => isPairAssigned(deptCode, yearValue));

  const visibleStudyYears =
    selectedDepts.length > 0
      ? studyYears.slice(0, Math.min(...selectedDepts.map(getMaxYearsForDept)))
      : studyYears;

  const isYearDisabled = (yearValue) => {
    if (selectedDepts.length === 0) return false;
    return getConflictingDepts(yearValue).length > 0;
  };

  const toggleDept = (code) => {
    const nextDepts = selectedDepts.includes(code)
      ? selectedDepts.filter((item) => item !== code)
      : [...selectedDepts, code];

    setSelectedDepts(nextDepts);

    // Auto-uncheck any selected year that exceeds duration or is already set
    const maxAllowed =
      nextDepts.length > 0
        ? Math.min(...nextDepts.map(getMaxYearsForDept))
        : studyYears.length;
    const allowedYearValues = new Set(
      studyYears.slice(0, maxAllowed).map((y) => y.value)
    );
    setSelectedYears((prevYears) =>
      prevYears.filter(
        (yr) =>
          allowedYearValues.has(yr) &&
          !nextDepts.some((deptCode) => isPairAssigned(deptCode, yr))
      )
    );
  };

  const toggleYear = (value) => {
    if (isYearDisabled(value)) return;
    setSelectedYears((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const resetForm = () => {
    setEditingFee(null);
    setSelectedDepts([]);
    setSelectedYears([]);
    setAmount('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isEditing) {
      const ok = await onUpdate(editingFee._id, { amount });
      if (ok) resetForm();
      return;
    }

    if (selectedDepts.length === 0 || selectedYears.length === 0) {
      onBulkSave({ departments: selectedDepts, years: selectedYears, amount });
      return;
    }

    setAddConfirmOpen(true);
  };

  const handleConfirmAdd = async () => {
    setAddConfirmOpen(false);
    const ok = await onBulkSave({
      departments: selectedDepts,
      years: selectedYears,
      amount,
    });
    if (ok) resetForm();
  };

  const handleEdit = (fee) => {
    setEditingFee(fee);
    setAmount(String(fee.amount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredFees = fees.filter((fee) => {
    const matchDept = !filters.department || fee.department === filters.department;
    const matchYear = !filters.year || fee.year === filters.year;
    return matchDept && matchYear;
  });

  const confirmMessage = `Add ${title} of ₹${Number(amount || 0).toLocaleString(
    'en-IN'
  )} for ${selectedDepts.join(', ')} (${selectedYears.join(', ')})?`;

  return (
    <>
      <section className="admin-card">
        <h3>{isEditing ? `Edit ${title}` : `Add ${title} (Single / Multiple)`}</h3>
        <form onSubmit={handleSubmit} autoComplete="off">
          {isEditing ? (
            <div className="admin-form-grid" style={{ marginBottom: '1rem' }}>
              <input
                className="admin-input"
                value={`${editingFee.department} — ${editingFee.departmentName}`}
                readOnly
              />
              <input className="admin-input" value={editingFee.year} readOnly />
            </div>
          ) : (
            <>
              <div className="multi-select-block">
                <span className="multi-select-label">Select Departments</span>
                <div className="multi-select-grid">
                  {departments.map((dept) => {
                    const disabled = isDeptFullyAssigned(dept.code);
                    const checked = !disabled && selectedDepts.includes(dept.code);
                    return (
                      <label
                        key={dept._id}
                        className={`check-chip ${checked ? 'selected' : ''} ${
                          disabled ? 'disabled' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleDept(dept.code)}
                        />
                        <span>
                          {dept.code}
                          {disabled ? ' (All Set)' : ''}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="multi-select-block">
                <span className="multi-select-label">Select Years</span>
                <div className="multi-select-grid">
                  {visibleStudyYears.map((yr) => {
                    const conflicts = getConflictingDepts(yr.value);
                    const disabled = selectedDepts.length > 0 && conflicts.length > 0;
                    const checked = !disabled && selectedYears.includes(yr.value);
                    return (
                      <label
                        key={yr._id}
                        className={`check-chip ${checked ? 'selected' : ''} ${
                          disabled ? 'disabled' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleYear(yr.value)}
                        />
                        <span>
                          {yr.label}
                          {disabled ? ` (Set: ${conflicts.join(', ')})` : ''}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div className="admin-form-grid" style={{ maxWidth: '280px' }}>
            <input
              className="admin-input"
              type="number"
              min="0"
              step="1"
              placeholder="Amount (₹)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
            <button type="submit" className="admin-btn-primary">
              {isEditing ? `Update ${title}` : `Add ${title}`}
            </button>
            <button type="button" className="admin-btn-secondary" onClick={resetForm}>
              {isEditing ? 'Cancel' : 'Clear'}
            </button>
          </div>
        </form>
      </section>

      <section className="admin-card">
        <h3>
          {title} List ({filteredFees.length})
        </h3>

        <div className="filter-bar">
          <select
            className="admin-input"
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id} value={dept.code}>
                {dept.code}
              </option>
            ))}
          </select>

          <select
            className="admin-input"
            value={filters.year}
            onChange={(e) => setFilters({ ...filters, year: e.target.value })}
          >
            <option value="">All Years</option>
            {studyYears.map((yr) => (
              <option key={yr._id} value={yr.value}>
                {yr.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="filter-clear-btn"
            onClick={() => setFilters({ department: '', year: '' })}
          >
            Clear
          </button>
        </div>

        {filteredFees.length === 0 ? (
          <div className="empty-state">
            {fees.length === 0
              ? `No ${title.toLowerCase()} added yet.`
              : 'No records match the selected filters.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Year</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredFees.map((fee) => (
                  <tr key={fee._id}>
                    <td>
                      {fee.department} — {fee.departmentName}
                    </td>
                    <td>{fee.year}</td>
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

      <ConfirmModal
        isOpen={addConfirmOpen}
        title={`Confirm ${title}`}
        message={confirmMessage}
        confirmLabel="Confirm & Add"
        confirmVariant="primary"
        onConfirm={handleConfirmAdd}
        onCancel={() => setAddConfirmOpen(false)}
      />
    </>
  );
}

export default DeptYearFeeSection;
