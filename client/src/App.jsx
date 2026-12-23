import { useState } from 'react';
import Login from './pages/Login/Login';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AccountsDashboard from './pages/Accounts/AccountsDashboard';
import StudentDashboard from './pages/Student/StudentDashboard';

function App() {
  const [user, setUser] = useState(null);

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  if (user.role === 'ACCOUNTS_STAFF' || user.role === 'ACCOUNTANT') {
    return <AccountsDashboard user={user} onLogout={() => setUser(null)} />;
  }

  if (user.role === 'STUDENT' || user.userType === 'student') {
    return <StudentDashboard user={user} onLogout={() => setUser(null)} />;
  }

  return <AdminDashboard user={user} onLogout={() => setUser(null)} />;
}

export default App;
