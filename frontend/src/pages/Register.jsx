import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await register(form.firstName, form.lastName, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page auth">
      <h1>Create an account</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit}>
        <label>First name
          <input value={form.firstName} onChange={change('firstName')} required />
        </label>
        <label>Last name
          <input value={form.lastName} onChange={change('lastName')} required />
        </label>
        <label>Email
          <input type="email" value={form.email} onChange={change('email')} required />
        </label>
        <label>Password (8+ characters)
          <input type="password" value={form.password} onChange={change('password')} minLength="8" required />
        </label>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Creating account...' : 'Sign up'}
        </button>
      </form>
      <p className="muted">Already have an account? <Link to="/login">Log in</Link></p>
    </div>
  );
}
