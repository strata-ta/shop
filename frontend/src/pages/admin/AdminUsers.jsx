import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const emptyForm = { firstName: '', lastName: '', email: '', password: '', role: 'customer' };

export default function AdminUsers() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState(null);
  const [staff, setStaff] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [cust, st] = await Promise.all([
        api.get('/api/admin/users'),
        api.get('/api/admin/staff'),
      ]);
      setCustomers(cust.data.users);
      setStaff(st.data.users);
    } catch {
      setError('Failed to load users');
    }
  };

  useEffect(() => { load(); }, []);

  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/api/admin/users', form);
      setForm(emptyForm);
      setNotice('Account created');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Create failed');
    } finally {
      setBusy(false);
    }
  };

  const removeUser = async (u) => {
    setError(null);
    setNotice(null);
    if (!window.confirm(`Delete ${u.email}? Their past orders are kept.`)) return;
    try {
      const res = await api.delete(`/api/admin/users/${u.id}`);
      setNotice(res.data.message);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const setRole = async (u, role) => {
    setError(null);
    setNotice(null);
    try {
      const res = await api.put(`/api/admin/users/${u.id}/role`, { role });
      setNotice(res.data.message);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  const table = (rows, currentUserId, showRoleColumn) => (
    <table className="admin-table">
      <thead>
        <tr>
          <th>Name</th><th>Email</th>
          {showRoleColumn && <th>Role</th>}<th>Joined</th><th></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((u) => (
          <tr key={u.id}>
            <td>{u.firstName} {u.lastName}</td>
            <td>{u.email}</td>
            {showRoleColumn && (
              <td>
                <select value={u.role} onChange={(e) => setRole(u, e.target.value)}>
                  <option value="customer">customer</option>
                  <option value="admin">admin</option>
                </select>
              </td>
            )}
            {!showRoleColumn && <td>{u.role}</td>}
            <td>{new Date(u.createdAt).toLocaleDateString()}</td>
            <td>
              {u.id !== currentUserId && (
                <button className="btn-link" onClick={() => removeUser(u)}>Delete</button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  if (!customers || !staff) return <p className="muted">Loading users...</p>;

  return (
    <div className="admin-users">
      <div className="admin-two-col">
        <div>
          <h2>Add account</h2>
          {error && <p className="error">{error}</p>}
          {notice && <p className="added-msg">{notice}</p>}
          <form onSubmit={submit}>
            <div className="form-row">
              <label>First name<input value={form.firstName} onChange={change('firstName')} required /></label>
              <label>Last name<input value={form.lastName} onChange={change('lastName')} required /></label>
            </div>
            <label>Email<input type="email" value={form.email} onChange={change('email')} required /></label>
            <div className="form-row">
              <label>Password (8+ chars)
                <input type="password" value={form.password} onChange={change('password')} minLength="8" required />
              </label>
              <label>Role
                <select value={form.role} onChange={change('role')}>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Creating...' : 'Create account'}
              </button>
            </div>
          </form>
        </div>

        <div>
          <h2>Staff ({staff.length})</h2>
          <p className="muted">Admins manage customers and orders. You can promote or demote from the role dropdown.</p>
          {table(staff, user.id, true)}
        </div>
      </div>

      <h2>Customers ({customers.length})</h2>
      {table(customers, null, false)}
    </div>
  );
}
