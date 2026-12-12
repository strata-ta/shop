import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { totalCount } = useCart();

  return (
    <nav className="navbar">
      <Link to="/" className="brand">Shop</Link>
      <div className="nav-links">
        <Link to="/">Products</Link>
        <Link to="/cart">Cart{totalCount > 0 ? ` (${totalCount})` : ''}</Link>
        {user ? (
          <>
            {user.role === 'admin' && <Link to="/admin">Admin</Link>}
            <span className="nav-user">{user.firstName}</span>
            <button onClick={logout} className="btn-link">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="btn-primary">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
