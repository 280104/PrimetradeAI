import { useState, useEffect, useCallback } from 'react';
import { taskAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import TaskModal from '../components/TaskModal';

const statusBadge = (s) => {
  const map = { todo: 'badge-todo', 'in-progress': 'badge-in-progress', completed: 'badge-completed' };
  return <span className={`badge ${map[s] || ''}`}>{s}</span>;
};
const priorityBadge = (p) => {
  const map = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' };
  return <span className={`badge ${map[p] || ''}`}>{p}</span>;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | task object
  const [filters, setFilters] = useState({ status: '', priority: '', search: '', page: 1 });
  const [deleteId, setDeleteId] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 8 };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.search) params.search = filters.search;

      const [tasksRes, statsRes] = await Promise.all([
        taskAPI.getAll(params),
        taskAPI.getStats(),
      ]);
      setTasks(tasksRes.data.data);
      setMeta(tasksRes.data.meta);
      setStats(statsRes.data.data.stats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleDelete = async (id) => {
    try {
      await taskAPI.delete(id);
      showToast('Task deleted');
      setDeleteId(null);
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSaved = () => {
    setModal(null);
    showToast(modal?._id ? 'Task updated!' : 'Task created!');
    fetchData();
  };

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Welcome back, {user?.name}</p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="stats-grid">
            <div className="stat-card blue">
              <div className="stat-value">{stats.total ?? 0}</div>
              <div className="stat-label">Total Tasks</div>
            </div>
            <div className="stat-card yellow">
              <div className="stat-value">{stats.todo ?? 0}</div>
              <div className="stat-label">To Do</div>
            </div>
            <div className="stat-card blue">
              <div className="stat-value">{stats.inProgress ?? 0}</div>
              <div className="stat-label">In Progress</div>
            </div>
            <div className="stat-card green">
              <div className="stat-value">{stats.completed ?? 0}</div>
              <div className="stat-label">Completed</div>
            </div>
            <div className="stat-card red">
              <div className="stat-value">{stats.overdue ?? 0}</div>
              <div className="stat-label">Overdue</div>
            </div>
          </div>
        )}

        {/* Tasks Section */}
        <div className="card">
          <div className="tasks-header">
            <div className="filter-bar">
              <input className="search-input" placeholder="Search tasks..."
                value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)} />
              <select className="filter-select" value={filters.status}
                onChange={(e) => setFilter('status', e.target.value)}>
                <option value="">All Status</option>
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
              <select className="filter-select" value={filters.priority}
                onChange={(e) => setFilter('priority', e.target.value)}>
                <option value="">All Priority</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setModal('create')}>
              + New Task
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <p>No tasks found. Create your first task!</p>
              <button className="btn btn-primary" onClick={() => setModal('create')}>+ Create Task</button>
            </div>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <div key={task._id} className="task-card">
                  <div className="task-body">
                    <div className="task-title">{task.title}</div>
                    {task.description && <div className="task-desc">{task.description}</div>}
                    <div className="task-meta">
                      {statusBadge(task.status)}
                      {priorityBadge(task.priority)}
                      {task.dueDate && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      {task.tags?.map((tag) => (
                        <span key={tag} style={{ fontSize: '0.72rem', color: 'var(--accent)', background: 'var(--accent-dim)', padding: '2px 8px', borderRadius: 20 }}>{tag}</span>
                      ))}
                    </div>
                  </div>
                  <div className="task-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => setModal(task)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(task._id)}>Del</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={!meta.hasPrevPage}
                onClick={() => setFilter('page', filters.page - 1)}>‹</button>
              {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                <button key={p} className={`page-btn ${p === filters.page ? 'active' : ''}`}
                  onClick={() => setFilter('page', p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={!meta.hasNextPage}
                onClick={() => setFilter('page', filters.page + 1)}>›</button>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      {(modal === 'create' || (modal && modal._id)) && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}

      {deleteId && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 380 }}>
            <h2 className="modal-title">Confirm Delete</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Are you sure? This action cannot be undone.</p>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteId)}>Delete Task</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, background: 'var(--surface)',
          border: '1px solid var(--border)', padding: '12px 20px', borderRadius: 10,
          color: 'var(--green)', fontSize: '0.88rem', boxShadow: 'var(--shadow)', zIndex: 200,
          animation: 'modalIn 0.2s ease',
        }}>
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
