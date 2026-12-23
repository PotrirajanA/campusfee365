import { useEffect, useState } from 'react';
import { API_BASE_URL, getAuthHeaders } from '../../services/api';

function formatAmount(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

const CATEGORIES = [
  { key: 'tuition', label: 'Tuition Fee', bg: '#eff6ff', border: '#bfdbfe', accent: '#2563eb' },
  { key: 'exam', label: 'Exam Fee', bg: '#f5f3ff', border: '#ddd6fe', accent: '#7c3aed' },
  { key: 'hostel', label: 'Hostel Fee', bg: '#fff7ed', border: '#fed7aa', accent: '#ea580c' },
  { key: 'bus', label: 'Bus Fee', bg: '#ecfeff', border: '#a5f3fc', accent: '#0891b2' },
];

function FilterRow({ filters, departments, studyYears, onChange, onClear }) {
  const selectedDept = departments.find((d) => d.code === filters.department);
  const availableYears = filters.department
    ? studyYears.slice(0, selectedDept?.durationYears || studyYears.length)
    : studyYears;

  return (
    <div className="filter-bar">
      <select
        className="admin-input"
        value={filters.department}
        onChange={(e) => onChange({ department: e.target.value, year: '' })}
      >
        <option value="">All Departments</option>
        {departments.map((dept) => (
          <option key={dept._id} value={dept.code}>
            {dept.code} — {dept.name}
          </option>
        ))}
      </select>

      <select
        className="admin-input"
        value={filters.year}
        onChange={(e) => onChange({ ...filters, year: e.target.value })}
      >
        <option value="">All Years</option>
        {availableYears.map((yr) => (
          <option key={yr._id} value={yr.value}>
            {yr.label}
          </option>
        ))}
      </select>

      <button type="button" className="filter-clear-btn" onClick={onClear}>
        Clear
      </button>
    </div>
  );
}

function CategorySummaryCard({ category, departments, studyYears }) {
  const [filters, setFilters] = useState({ department: '', year: '' });
  const [data, setData] = useState({
    studentCount: 0,
    totalFee: 0,
    totalPaid: 0,
    totalPending: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.department) params.set('department', filters.department);
    if (filters.year) params.set('year', filters.year);
    const query = params.toString();

    setLoading(true);
    fetch(`${API_BASE_URL}/fees/category-summary${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((resData) => {
        if (resData?.[category.key]) setData(resData[category.key]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category.key, filters.department, filters.year]);

  return (
    <section
      className="admin-card"
      style={{ borderLeft: `5px solid ${category.accent}` }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          marginBottom: '1rem',
        }}
      >
        <h3 style={{ margin: 0 }}>{category.label}</h3>
        <span
          style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '0.25rem 0.75rem',
            borderRadius: '999px',
            background: category.accent,
            color: '#ffffff',
          }}
        >
          {data.studentCount} {data.studentCount === 1 ? 'Student' : 'Students'}
        </span>
      </div>

      <FilterRow
        filters={filters}
        departments={departments}
        studyYears={studyYears}
        onChange={setFilters}
        onClear={() => setFilters({ department: '', year: '' })}
      />

      {loading ? (
        <div className="empty-state">Loading...</div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
          }}
        >
          <div style={{ background: category.bg, border: `1px solid ${category.border}`, borderRadius: '10px', padding: '0.95rem 1.1rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569', marginBottom: '0.25rem' }}>
              Total
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
              {formatAmount(data.totalFee)}
            </div>
          </div>

          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '0.95rem 1.1rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#15803d', marginBottom: '0.25rem' }}>
              Paid
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#166534' }}>
              {formatAmount(data.totalPaid)}
            </div>
          </div>

          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '0.95rem 1.1rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#b45309', marginBottom: '0.25rem' }}>
              Pending
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#92400e' }}>
              {formatAmount(data.totalPending)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function FeeSummaryCards({ departments, studyYears }) {
  const [filters, setFilters] = useState({ department: '', year: '' });
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalFee: 0,
    totalPaid: 0,
    totalPending: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.department) params.set('department', filters.department);
    if (filters.year) params.set('year', filters.year);
    const query = params.toString();

    setLoading(true);
    fetch(`${API_BASE_URL}/fees/summary${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setSummary(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filters.department, filters.year]);

  return (
    <>
      <section className="admin-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <h3 style={{ margin: 0 }}>
            Overall Fee Summary ({summary.totalStudents}{' '}
            {summary.totalStudents === 1 ? 'Student' : 'Students'})
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700 }}>
            <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', background: '#dcfce7', color: '#15803d' }}>
              Paid: {summary.paidCount}
            </span>
            <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', background: '#dbeafe', color: '#1d4ed8' }}>
              Partial: {summary.partialCount}
            </span>
            <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', background: '#fef3c7', color: '#b45309' }}>
              Pending: {summary.pendingCount}
            </span>
          </div>
        </div>

        <FilterRow
          filters={filters}
          departments={departments}
          studyYears={studyYears}
          onChange={setFilters}
          onClear={() => setFilters({ department: '', year: '' })}
        />

        {loading ? (
          <div className="empty-state">Calculating summary...</div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
            }}
          >
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '1rem 1.2rem' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#1e40af', marginBottom: '0.25rem' }}>
                Total Fee
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e3a8a' }}>
                {formatAmount(summary.totalFee)}
              </div>
            </div>

            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '1rem 1.2rem' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#15803d', marginBottom: '0.25rem' }}>
                Total Paid
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#166534' }}>
                {formatAmount(summary.totalPaid)}
              </div>
            </div>

            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '1rem 1.2rem' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#b45309', marginBottom: '0.25rem' }}>
                Total Pending
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#92400e' }}>
                {formatAmount(summary.totalPending)}
              </div>
            </div>
          </div>
        )}
      </section>

      {CATEGORIES.map((category) => (
        <CategorySummaryCard
          key={category.key}
          category={category}
          departments={departments}
          studyYears={studyYears}
        />
      ))}
    </>
  );
}

export default FeeSummaryCards;
