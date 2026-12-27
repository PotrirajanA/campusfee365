function Sidebar({
  user,
  activeTab,
  onSelectTab,
  studentCount,
  staffCount,
  courseCount,
  onLogout,
}) {
  const tabs = [
    { key: 'summary', label: 'Fee Summary' },
    { key: 'students', label: `Students (${studentCount})` },
    { key: 'staff', label: `Staff (${staffCount})` },
    { key: 'courses', label: `Courses (${courseCount})` },
    { key: 'feeCategories', label: 'Fee Categories' },
  ];

  return (
    <>
      <header className="topbar-nav">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <div className="topbar-logo">SC</div>
            <span className="topbar-title">Smart Campus 365</span>
          </div>

          <div className="topbar-user">
            <div className="topbar-user-info">
              <div className="topbar-user-name">{user?.name || 'Admin'}</div>
              <div className="topbar-user-id">{user?.userId || 'ADMIN'}</div>
            </div>
            <span className="role-pill">{user?.roleLabel || 'College Admin'}</span>
            <span className="topbar-divider" />
            <button type="button" className="signout-btn" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="page-header-band">
        <div className="page-header-inner">
          <h1 className="page-heading">College Administration</h1>
          <p className="page-subheading">
            Manage students, staff, courses, and campus fee summary.
          </p>

          <nav className="underline-tabs">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`underline-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => onSelectTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}

export default Sidebar;
