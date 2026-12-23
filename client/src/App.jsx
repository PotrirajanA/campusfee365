import { useState } from 'react';
import Login from './pages/Login/Login';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AccountsDashboard from './pages/Accounts/AccountsDashboard';
import StudentDashboard from './pages/Student/StudentDashboard';

const STORAGE_KEY = 'sc365_user';

function loadUser() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function App() {
  const [user, setUser] = useState(loadUser);

  const handleLogin = (userData) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (user.role === 'ACCOUNTS_STAFF' || user.role === 'ACCOUNTANT') {
    return <AccountsDashboard user={user} onLogout={handleLogout} />;
  }

  if (user.role === 'STUDENT' || user.userType === 'student') {
    return <StudentDashboard user={user} onLogout={handleLogout} />;
  }

  return <AdminDashboard user={user} onLogout={handleLogout} />;
}

export default App;
