import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Renders the admin pages only for signed-in admins.
// Everyone else is bounced to /login (or just home, for signed-in customers).
export default function AdminGuard() {
  const { user, loading } = useAuth();

  if (loading) return <div className="page"><p className="muted">Loading...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;

  return (
    <div className="page admin">
      <div className="admin-header">
        <h1>Admin</h1>
        <nav className="admin-nav">
          <a href="/admin">Dashboard</a>
          <a href="/admin/products">Products</a>
          <a href="/admin/orders">Orders</a>
          <a href="/admin/users">Users</a>
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
