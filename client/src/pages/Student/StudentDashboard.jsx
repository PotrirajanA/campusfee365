function StudentDashboard({ user, onLogout }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: '2rem' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.35rem', color: '#0f172a' }}>
            Smart Campus 365 — Student Portal
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginTop: '0.2rem' }}>
            Welcome, {user?.name} ({user?.userId}) • {user?.department} • {user?.year}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          style={{
            padding: '0.55rem 1rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            color: '#0f172a',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Logout
        </button>
      </header>
    </div>
  );
}

export default StudentDashboard;
