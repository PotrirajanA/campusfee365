function Sidebar({
  activeTab,
  onSelectTab,
  studentCount,
  staffCount,
  courseCount,
  onLogout,
}) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <div className="admin-brand-logo">SC</div>
        <div>
          <h2>Smart Campus 365</h2>
          <span>Admin Panel</span>
        </div>
      </div>

      <nav className="admin-nav">
        <button
          type="button"
          className={`admin-nav-btn ${activeTab === 'summary' ? 'active' : ''}`}
          onClick={() => onSelectTab('summary')}
        >
          Fee Summary
        </button>
        <button
          type="button"
          className={`admin-nav-btn ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => onSelectTab('students')}
        >
          Students ({studentCount})
        </button>
        <button
          type="button"
          className={`admin-nav-btn ${activeTab === 'staff' ? 'active' : ''}`}
          onClick={() => onSelectTab('staff')}
        >
          Staff ({staffCount})
        </button>
        <button
          type="button"
          className={`admin-nav-btn ${activeTab === 'courses' ? 'active' : ''}`}
          onClick={() => onSelectTab('courses')}
        >
          Courses ({courseCount})
        </button>
      </nav>

      <button type="button" className="admin-logout-btn" onClick={onLogout}>
        Logout
      </button>
    </aside>
  );
}

export default Sidebar;
