import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        // TaskFlow
        <span>Task Manager v1.0</span>
      </div>
      <nav>
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
          ▪ Dashboard
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''}>
            ▪ Admin Panel
          </NavLink>
        )}
        <button onClick={handleLogout}>⎋ Sign Out</button>
      </nav>
      <div className="sidebar-footer">
        <div className="user-badge">
          <div className="user-avatar">{initials}</div>
          <div>
            <div style={{ color: 'var(--text)', fontSize: '0.85rem', fontWeight: 500 }}>{user?.name}</div>
            <div style={{ fontSize: '0.72rem' }}>{user?.email}</div>
          </div>
          <span className="role-badge">{user?.role}</span>
        </div>
      </div>
    </aside>
  );
}
