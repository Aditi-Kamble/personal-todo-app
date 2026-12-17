import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskItem from '../components/TaskItem.jsx';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
];
const EMPTY = {
  all: 'No tasks yet. Add your first one.',
  pending: 'Nothing pending. Nice work.',
  upcoming: 'Nothing due in the next 7 days.',
  overdue: 'Nothing overdue.',
  completed: 'No completed tasks yet.',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ all: 0, pending: 0, completed: 0, overdue: 0, upcoming: 0 });
  const [status, setStatus] = useState('pending');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState('due');
  const [editing, setEditing] = useState(null); // null | {} (new) | task
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const q = new URLSearchParams({ status: status === 'all' ? '' : status, search, priority, sort });
    try {
      const [t, s] = await Promise.all([api(`/tasks?${q}`), api('/tasks/stats')]);
      setTasks(t.tasks);
      setStats(s);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, search, priority, sort]);

  // Debounce so searching doesn't fire a request on every keystroke
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  const save = async (data) => {
    if (editing?._id) await api(`/tasks/${editing._id}`, { method: 'PUT', body: data });
    else await api('/tasks', { method: 'POST', body: data });
    setEditing(null);
    load();
  };
  const toggle = async (t) => { await api(`/tasks/${t._id}/toggle`, { method: 'PATCH' }); load(); };
  const remove = async (t) => {
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    await api(`/tasks/${t._id}`, { method: 'DELETE' });
    load();
  };

  const pct = stats.all ? Math.round((stats.completed / stats.all) * 100) : 0;

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <h1>Hi {user.name.split(' ')[0]}, here is your day.</h1>
          <p className="muted">
            {stats.overdue > 0
              ? `${stats.overdue} overdue and ${stats.pending} pending in total.`
              : `${stats.pending} pending, ${stats.upcoming} due this week.`}
          </p>
        </div>
        <button className="primary" onClick={() => setEditing({})}>Add task</button>
      </section>

      <section className="progress" aria-label="Completion progress">
        <div className="bar"><span style={{ width: `${pct}%` }} /></div>
        <span className="muted">{pct}% of your tasks are done ({stats.completed} of {stats.all})</span>
      </section>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={status === t.key}
            className={`tab ${status === t.key ? 'active' : ''} ${t.key === 'overdue' && stats.overdue ? 'alert' : ''}`}
            onClick={() => setStatus(t.key)}
          >
            {t.label} <b>{stats[t.key]}</b>
          </button>
        ))}
      </div>

      <div className="filters">
        <input type="search" placeholder="Search title or description" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority">
          <option value="">Any priority</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort tasks">
          <option value="due">Sort: due date</option>
          <option value="priority">Sort: priority</option>
          <option value="newest">Sort: newest</option>
        </select>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {loading ? (
        <p className="center-note">Loading…</p>
      ) : tasks.length === 0 ? (
        <p className="empty">{search || priority ? 'No tasks match these filters.' : EMPTY[status]}</p>
      ) : (
        <ul className="tasks">
          {tasks.map((t) => (
            <TaskItem key={t._id} task={t} onToggle={toggle} onEdit={setEditing} onDelete={remove} />
          ))}
        </ul>
      )}

      {editing && <TaskForm task={editing._id ? editing : null} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}
