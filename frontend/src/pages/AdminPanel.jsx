import { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '../services/api';
import Sidebar from '../components/Sidebar';

export default function AdminPanel() {
  const [tab, setTab] = useState('dashboard');
  const [dashStats, setDashStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [page, setPage] = useState(1);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getDashboard();
      setDashStats(data.data.stats);
    } finally { setLoading(false); }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getUsers({ page, limit: 10 });
      setUsers(data.data);
      setMeta(data.meta);
    } finally { setLoading(false); }
  }, [page]);

  useEffect(() => {
    if (tab === 'dashboard') fetchDashboard();
    if (tab === 'users') fetchUsers();
  }, [tab, fetchDashboard, fetchUsers]);

  const handleRoleChange = async (id, role) => {
    try {
      await adminAPI.updateRole(id, role);
      showToast(`Role updated to ${role}`);
      fetchUsers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleToggleActive = async (id) => {
    try {
      await adminAPI.toggleActive(id);
      showToast('User status updated');
      fetchUsers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete user and all their tasks? This is irreversible.')) return;
    try {
      await adminAPI.deleteUser(id);
      showToast('User deleted');
      fetchUsers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ marginBottom: 24 }}>
          <h1 className="page-title">Admin Panel</h1>
          <p className="page-sub">System management & oversight</p>
        </div>

        <div className="tabs">
          <button className={`tab-btn ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>Dashboard</button>
          <button className={`tab-btn ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>Users</button>
        </div>

        {/* Dashboard Tab */}
        {tab === 'dashboard' && (
          loading ? <div className="full-loader" style={{ minHeight: 200 }}><div className="spinner" /></div> :
          dashStats && (
            <>
              <div className="stats-grid" style={{ marginBottom: 24 }}>
                <div className="stat-card blue">
                  <div className="stat-value">{dashStats.users.total}</div>
                  <div className="stat-label">Total Users</div>
                </div>
                <div className="stat-card green">
                  <div className="stat-value">{dashStats.users.byRole?.user ?? 0}</div>
                  <div className="stat-label">Regular Users</div>
                </div>
                <div className="stat-card yellow">
                  <div className="stat-value">{dashStats.users.byRole?.admin ?? 0}</div>
                  <div className="stat-label">Admins</div>
                </div>
                <div className="stat-card blue">
                  <div className="stat-value">{dashStats.tasks.total}</div>
                  <div className="stat-label">Total Tasks</div>
                </div>
                <div className="stat-card green">
                  <div className="stat-value">{dashStats.tasks.byStatus?.completed ?? 0}</div>
                  <div className="stat-label">Completed</div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem' }}>Recent Users</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                    <tbody>
                      {dashStats.recentUsers.map((u) => (
                        <tr key={u._id}>
                          <td>{u.name}</td>
                          <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                          <td><span className={`badge ${u.role === 'admin' ? 'badge-high' : 'badge-todo'}`}>{u.role}</span></td>
                          <td style={{ color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div className="card">
            <div className="table-wrap">
              {loading ? (
                <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td style={{ fontWeight: 500 }}>{u.name}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                        <td>
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '4px 8px', borderRadius: 6, fontSize: '0.8rem', cursor: 'pointer' }}
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td>
                          <span className={`badge ${u.isActive ? 'badge-completed' : 'badge-high'}`}>
                            {u.isActive ? 'active' : 'inactive'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleToggleActive(u._id)}>
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u._id)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {meta.totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={!meta.hasPrevPage} onClick={() => setPage(p => p - 1)}>‹</button>
                <span className="page-info">Page {meta.page} of {meta.totalPages}</span>
                <button className="page-btn" disabled={!meta.hasNextPage} onClick={() => setPage(p => p + 1)}>›</button>
              </div>
            )}
          </div>
        )}
      </main>

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, background: 'var(--surface)',
          border: '1px solid var(--border)', padding: '12px 20px', borderRadius: 10,
          color: 'var(--green)', fontSize: '0.88rem', boxShadow: 'var(--shadow)', zIndex: 200,
        }}>
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
