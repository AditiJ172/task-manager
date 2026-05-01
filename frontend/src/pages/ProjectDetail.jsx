import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format, isPast } from 'date-fns';
import './ProjectDetail.css';

const STATUSES = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

const TaskModal = ({ onClose, onSave, task, members, projectId }) => {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : '',
    assigneeId: task?.assigneeId || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave({ ...form, assigneeId: form.assigneeId || null });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2 className="modal-title">{task ? 'Edit Task' : 'New Task'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" value={form.title} required
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" rows={3} value={form.description} style={{ resize: 'vertical' }}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" value={form.dueDate}
                onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select className="form-input" value={form.assigneeId} onChange={e => setForm(f => ({ ...f, assigneeId: e.target.value }))}>
                <option value="">Unassigned</option>
                {members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : (task ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AddMemberModal = ({ onClose, onAdd, allUsers, existingIds }) => {
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const available = allUsers.filter(u => !existingIds.includes(u.id));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!userId) return;
    setLoading(true);
    try { await onAdd(userId, role); onClose(); } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2 className="modal-title">Add Member</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">User</label>
            <select className="form-input" value={userId} onChange={e => setUserId(e.target.value)} required>
              <option value="">Select user...</option>
              {available.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || !userId}>
              {loading ? <span className="spinner" /> : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskModal, setTaskModal] = useState(null); // null | 'new' | task object
  const [memberModal, setMemberModal] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');

  const load = useCallback(async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks/project/${id}`),
      ]);
      setProject(projRes.data);
      setTasks(taskRes.data);
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) navigate('/projects');
      toast.error('Failed to load project');
    } finally { setLoading(false); }
  }, [id, navigate]);

  useEffect(() => {
    load();
    api.get('/users').then(res => setAllUsers(res.data)).catch(() => {});
  }, [load]);

  const canManage = isAdmin || project?.ownerId === user?.id ||
    project?.members?.some(m => m.id === user?.id && m.ProjectMember?.role === 'admin');

  const createTask = async form => {
    try {
      const res = await api.post(`/tasks/project/${id}`, form);
      setTasks(t => [res.data, ...t]);
      toast.success('Task created!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); throw err; }
  };

  const updateTask = async (taskId, form) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, form);
      setTasks(t => t.map(tk => tk.id === taskId ? res.data : tk));
      toast.success('Task updated!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); throw err; }
  };

  const deleteTask = async taskId => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks(t => t.filter(tk => tk.id !== taskId));
      toast.success('Task deleted');
    } catch (err) { toast.error('Failed to delete task'); }
  };

  const quickStatus = async (task, status) => {
    try {
      const res = await api.put(`/tasks/${task.id}`, { ...task, status, assigneeId: task.assigneeId });
      setTasks(t => t.map(tk => tk.id === task.id ? res.data : tk));
    } catch (err) { toast.error('Failed to update status'); }
  };

  const addMember = async (userId, role) => {
    try {
      await api.post(`/projects/${id}/members`, { userId, role });
      toast.success('Member added!');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); throw err; }
  };

  const removeMember = async memberId => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${memberId}`);
      toast.success('Member removed');
      load();
    } catch (err) { toast.error('Failed to remove member'); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!project) return null;

  const existingMemberIds = project.members?.map(m => m.id) || [];
  const filtered = tasks.filter(t =>
    (filterStatus === 'all' || t.status === filterStatus) &&
    (filterPriority === 'all' || t.priority === filterPriority)
  );

  const tasksByStatus = { todo: [], in_progress: [], done: [] };
  filtered.forEach(t => { if (tasksByStatus[t.status]) tasksByStatus[t.status].push(t); });

  return (
    <div>
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/projects">Projects</Link> <span>›</span> <span>{project.name}</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">{project.description || 'No description'}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canManage && <button className="btn btn-secondary" onClick={() => setMemberModal(true)}>+ Member</button>}
          <button className="btn btn-primary" onClick={() => setTaskModal('new')}>+ Task</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>
          Tasks <span className="tab-count">{tasks.length}</span>
        </button>
        <button className={`tab ${activeTab === 'board' ? 'active' : ''}`} onClick={() => setActiveTab('board')}>Board</button>
        <button className={`tab ${activeTab === 'members' ? 'active' : ''}`} onClick={() => setActiveTab('members')}>
          Members <span className="tab-count">{project.members?.length || 0}</span>
        </button>
      </div>

      {/* Filters (tasks & board) */}
      {(activeTab === 'tasks' || activeTab === 'board') && (
        <div className="filters">
          <select className="form-input filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="form-input filter-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="all">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      )}

      {/* Tasks Table */}
      {activeTab === 'tasks' && (
        filtered.length === 0 ? (
          <div className="empty-state card" style={{ padding: 48 }}>
            <div className="empty-state-icon">📋</div>
            <h3>No tasks</h3>
            <p>Create your first task</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setTaskModal('new')}>Add Task</button>
          </div>
        ) : (
          <div className="card tasks-table-wrap">
            <table className="tasks-table">
              <thead>
                <tr>
                  <th>Title</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due Date</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(task => {
                  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'done';
                  return (
                    <tr key={task.id} className={isOverdue ? 'overdue-row' : ''}>
                      <td className="task-title-cell">
                        <div className="task-title-text">{task.title}</div>
                        {task.description && <div className="task-desc-text">{task.description}</div>}
                      </td>
                      <td>
                        <select className={`status-select badge badge-${task.status}`} value={task.status}
                          onChange={e => quickStatus(task, e.target.value)}>
                          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                        </select>
                      </td>
                      <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                      <td>{task.assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="avatar" style={{ width: 24, height: 24, fontSize: 11 }}>{task.assignee.name[0]}</div>
                          <span style={{ fontSize: 13 }}>{task.assignee.name}</span>
                        </div>
                      ) : <span style={{ color: 'var(--gray-400)', fontSize: 13 }}>—</span>}</td>
                      <td style={{ fontSize: 13, color: isOverdue ? 'var(--danger)' : 'var(--gray-600)' }}>
                        {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => setTaskModal(task)}>Edit</button>
                          {(isAdmin || canManage || task.createdById === user?.id) && (
                            <button className="btn btn-danger btn-sm" onClick={() => deleteTask(task.id)}>Del</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Board View */}
      {activeTab === 'board' && (
        <div className="board">
          {STATUSES.map(status => (
            <div className="board-column" key={status}>
              <div className="board-col-header">
                <h3 className="board-col-title">{status.replace('_', ' ')}</h3>
                <span className="tab-count">{tasksByStatus[status].length}</span>
              </div>
              <div className="board-cards">
                {tasksByStatus[status].map(task => {
                  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'done';
                  return (
                    <div className={`board-card ${isOverdue ? 'overdue' : ''}`} key={task.id}>
                      <div className="board-card-title">{task.title}</div>
                      {task.description && <div className="board-card-desc">{task.description}</div>}
                      <div className="board-card-footer">
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        {task.assignee && (
                          <div className="avatar" style={{ width: 24, height: 24, fontSize: 11 }} title={task.assignee.name}>
                            {task.assignee.name[0]}
                          </div>
                        )}
                      </div>
                      {task.dueDate && (
                        <div className="board-due" style={{ color: isOverdue ? 'var(--danger)' : 'var(--gray-400)' }}>
                          📅 {format(new Date(task.dueDate), 'MMM d')}
                          {isOverdue && ' ⚠ Overdue'}
                        </div>
                      )}
                      <div className="board-card-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => setTaskModal(task)}>Edit</button>
                        {(isAdmin || canManage || task.createdById === user?.id) && (
                          <button className="btn btn-danger btn-sm" onClick={() => deleteTask(task.id)}>Del</button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {tasksByStatus[status].length === 0 && (
                  <div className="board-empty">No tasks</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Members */}
      {activeTab === 'members' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {project.members?.length === 0 ? (
            <div className="empty-state" style={{ padding: 48 }}>No members</div>
          ) : (
            <table className="tasks-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th>{canManage && <th>Actions</th>}</tr>
              </thead>
              <tbody>
                {project.members?.map(m => (
                  <tr key={m.id}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar">{m.name[0]}</div>
                      <span>{m.name}</span>
                    </div></td>
                    <td style={{ color: 'var(--gray-500)', fontSize: 13 }}>{m.email}</td>
                    <td><span className={`badge badge-${m.ProjectMember?.role}`}>{m.ProjectMember?.role}</span></td>
                    {canManage && <td>
                      {m.id !== project.ownerId && m.id !== user?.id && (
                        <button className="btn btn-danger btn-sm" onClick={() => removeMember(m.id)}>Remove</button>
                      )}
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modals */}
      {taskModal && (
        <TaskModal
          task={taskModal === 'new' ? null : taskModal}
          members={project.members}
          projectId={id}
          onClose={() => setTaskModal(null)}
          onSave={form => taskModal === 'new' ? createTask(form) : updateTask(taskModal.id, form)}
        />
      )}
      {memberModal && (
        <AddMemberModal
          allUsers={allUsers}
          existingIds={existingMemberIds}
          onClose={() => setMemberModal(false)}
          onAdd={addMember}
        />
      )}
    </div>
  );
}
