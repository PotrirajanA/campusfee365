function StudentFilters({ filters, departments, dropdowns, onChange }) {
  return (
    <div className="filter-bar">
      <input
        className="admin-input"
        type="search"
        name="student-filter-search"
        autoComplete="off"
        placeholder="Search name, roll no, email..."
        value={filters.search}
        onChange={(e) => onChange({ search: e.target.value })}
      />
      <select
        className="admin-input"
        value={filters.department}
        onChange={(e) => onChange({ department: e.target.value })}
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
        value={filters.joiningYear}
        onChange={(e) => onChange({ joiningYear: e.target.value })}
      >
        <option value="">All Joining Years</option>
        {dropdowns.joiningYear.map((opt) => (
          <option key={opt._id} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <select
        className="admin-input"
        value={filters.residenceType}
        onChange={(e) =>
          onChange({
            residenceType: e.target.value,
            busType: e.target.value === 'Day Scholar' ? filters.busType : '',
          })
        }
      >
        <option value="">All Types</option>
        {dropdowns.residenceType.map((opt) => (
          <option key={opt._id} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {filters.residenceType === 'Day Scholar' && (
        <select
          className="admin-input"
          value={filters.busType}
          onChange={(e) => onChange({ busType: e.target.value })}
        >
          <option value="">All Transport</option>
          {dropdowns.busType.map((opt) => (
            <option key={opt._id} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}
      <button
        type="button"
        className="filter-clear-btn"
        onClick={() =>
          onChange({
            search: '',
            department: '',
            joiningYear: '',
            residenceType: '',
            busType: '',
          })
        }
      >
        Clear
      </button>
    </div>
  );
}

export default StudentFilters;
