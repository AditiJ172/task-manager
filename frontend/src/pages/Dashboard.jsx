import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format, isPast } from 'date-fns';
import './Dashboard.css';

const StatCard = ({ label, value, color, icon }) => (
  <div className="stat-card card" style={{ borderTop: `3px solid ${color}` }}>
    <div className="stat-top">
      <span className="stat-icon" style={{ color }}>{icon}</span>
      <span className="stat-value" style={{ color }}>{value}</span>
    </div>
    <div className="stat-label">{label}</div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tasks/dashboard')
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  const { stats, recentTasks, overdueTasks } = data || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name}! 👋</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard label="Total Tasks" value={stats?.total || 0} color="#6366f1" icon="▣" />
        <StatCard label="To Do" value={stats?.todo || 0} color="#6b7280" icon="○" />
        <StatCard label="In Progress" value={stats?.inProgress || 0} color="#3b82f6" icon="◑" />
        <StatCard label="Completed" value={stats?.done || 0} color="#10b981" icon="●" />
      </div>

      {stats?.overdue > 0 && (
        <div className="overdue-alert" style={{ marginBottom: 24 }}>
          ⚠️ You have <strong>{stats.overdue}</strong> overdue task{stats.overdue > 1 ? 's' : ''}
        </div>
      )}

      <div className="dashboard-grid">
        {/* Recent Tasks */}
        <div className="card dash-section">
          <div className="dash-section-header">
            <h2 className="dash-section-title">Recent Tasks</h2>
            <Link to="/projects" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          {recentTasks?.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📋</div><p>No tasks yet</p></div>
          ) : (
            <div className="task-list">
              {recentTasks?.map(task => (
                <div className="task-row" key={task.id}>
                  <div className="task-row-info">
                    <div className="task-row-title">{task.title}</div>
                    <div className="task-row-meta">
                      <Link to={`/projects/${task.Project?.id}`} className="task-project-link">{task.Project?.name}</Link>
                      {task.assignee && <span>· {task.assignee.name}</span>}
                      {task.dueDate && <span style={{ color: isPast(new Date(task.dueDate)) && task.status !== 'done' ? 'var(--danger)' : 'var(--gray-400)' }}>
                        · Due {format(new Date(task.dueDate), 'MMM d')}
                      </span>}
                    </div>
                  </div>
                  <div className="task-row-badges">
                    <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                    <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overdue */}
        <div className="card dash-section">
          <div className="dash-section-header">
            <h2 className="dash-section-title" style={{ color: 'var(--danger)' }}>⚠ Overdue Tasks</h2>
          </div>
          {overdueTasks?.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">✅</div>
              <p>No overdue tasks!</p>
            </div>
          ) : (
            <div className="task-list">
              {overdueTasks?.map(task => (
                <div className="task-row overdue-row" key={task.id}>
                  <div className="task-row-info">
                    <div className="task-row-title">{task.title}</div>
                    <div className="task-row-meta">
                      <Link to={`/projects/${task.Project?.id}`} className="task-project-link">{task.Project?.name}</Link>
                      {task.dueDate && <span style={{ color: 'var(--danger)' }}>· Overdue: {format(new Date(task.dueDate), 'MMM d, yyyy')}</span>}
                    </div>
                  </div>
                  <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
