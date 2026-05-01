import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function Users() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isAdmin) { navigate('/dashboard'); return; }
    api.get('/users').then(res => setUsers(res.data)).catch(console.error).finally(() => setLoading(false));
  }, [isAdmin, navigate]);

  const updateRole = async (id, role) => {
    try {
      const res = await api.put(`/users/${id}/role`, { role });
      setUsers(u => u.map(usr => usr.id === id ? { ...usr, role: res.data.role } : usr));
      toast.success(`Role updated to ${role}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">{users.length} registered user{users.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <input className="form-input" placeholder="🔍 Search users..."
          value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="tasks-table" style={{ width: '100%' }}>
          <thead>
            <tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Change Role</th></tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar">{u.name[0]?.toUpperCase()}</div>
                    <span style={{ fontWeight: 500 }}>{u.name}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--gray-500)', fontSize: 13 }}>{u.email}</td>
                <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                <td style={{ fontSize: 13, color: 'var(--gray-400)' }}>{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                <td>
                  <select className="form-input" style={{ maxWidth: 130, padding: '6px 10px', fontSize: 13 }}
                    value={u.role} onChange={e => updateRole(u.id, e.target.value)}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
