function StaffFilters({ filters, dropdowns, onChange }) {
  return (
    <div className="filter-bar">
      <input
        className="admin-input"
        type="search"
        name="staff-filter-search"
        autoComplete="off"
        placeholder="Search name, staff ID, email..."
        value={filters.search}
        onChange={(e) => onChange({ search: e.target.value })}
      />
      <select
        className="admin-input"
        value={filters.role}
        onChange={(e) => onChange({ role: e.target.value })}
      >
        <option value="">All Roles</option>
        {dropdowns.staffRole.map((opt) => (
          <option key={opt._id} value={opt.value}>
            {opt.label}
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
      <button
        type="button"
        className="filter-clear-btn"
        onClick={() => onChange({ search: '', role: '', joiningYear: '' })}
      >
        Clear
      </button>
    </div>
  );
}

export default StaffFilters;
