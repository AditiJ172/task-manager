import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './Projects.css';

const ProjectModal = ({ onClose, onSave, project }) => {
  const [form, setForm] = useState({ name: project?.name || '', description: project?.description || '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2 className="modal-title">{project ? 'Edit Project' : 'New Project'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Project Name *</label>
            <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : (project ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function Projects() {
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');

  const loadProjects = () => {
    api.get('/projects').then(res => setProjects(res.data)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { loadProjects(); }, []);

  const createProject = async form => {
    try {
      await api.post('/projects', form);
      toast.success('Project created!');
      loadProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
      throw err;
    }
  };

  const deleteProject = async id => {
    if (!confirm('Delete this project and all its tasks?')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted');
      setProjects(p => p.filter(pr => pr.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const filtered = projects.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>

      <div style={{ marginBottom: 20 }}>
        <input className="form-input" placeholder="🔍 Search projects..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card" style={{ padding: 48 }}>
          <div className="empty-state-icon">📁</div>
          <h3>No projects yet</h3>
          <p>Create your first project to get started</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>Create Project</button>
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map(project => (
            <div className="project-card card" key={project.id}>
              <div className="project-card-header">
                <div className="project-icon">{project.name[0].toUpperCase()}</div>
                <span className={`badge badge-${project.status}`}>{project.status}</span>
              </div>
              <h3 className="project-name">{project.name}</h3>
              <p className="project-desc">{project.description || 'No description'}</p>
              <div className="project-meta">
                <div className="project-members">
                  {project.members?.slice(0, 4).map(m => (
                    <div className="avatar avatar-sm" key={m.id} title={m.name}>
                      {m.name[0].toUpperCase()}
                    </div>
                  ))}
                  {project.members?.length > 4 && <span className="members-more">+{project.members.length - 4}</span>}
                </div>
                <span className="project-member-count">{project.members?.length || 0} member{project.members?.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="project-actions">
                <Link to={`/projects/${project.id}`} className="btn btn-secondary btn-sm">Open</Link>
                {(isAdmin || project.ownerId === user?.id) && (
                  <button className="btn btn-danger btn-sm" onClick={() => deleteProject(project.id)}>Delete</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && <ProjectModal onClose={() => setShowModal(false)} onSave={createProject} />}
    </div>
  );
}
