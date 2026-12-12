import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Cart() {
  const { items, updateQty, remove, clear, total, totalCount } = useCart();
  const { user } = useAuth();

  if (totalCount === 0) {
    return (
      <div className="page">
        <h1>Your cart</h1>
        <p className="muted">Your cart is empty.</p>
        <Link to="/" className="btn-primary" style={{ display: 'inline-block', padding: '8px 14px' }}>
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Your cart</h1>

      <div className="cart-list">
        {items.map((item) => (
          <div className="cart-row" key={item.productId}>
            <img src={item.imageUrl} alt={item.name} />
            <div className="cart-info">
              <Link to={`/products/${item.productId}`}><strong>{item.name}</strong></Link>
              <p className="muted">${item.price.toFixed(2)} each</p>
            </div>
            <div className="cart-qty">
              <button className="qty-btn" onClick={() => updateQty(item.productId, item.quantity - 1)} disabled={item.quantity <= 1}>−</button>
              <span>{item.quantity}</span>
              <button className="qty-btn" onClick={() => updateQty(item.productId, item.quantity + 1)}>+</button>
            </div>
            <p className="cart-line-total">${(item.price * item.quantity).toFixed(2)}</p>
            <button className="btn-link" onClick={() => remove(item.productId)}>Remove</button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <p><strong>{totalCount}</strong> item(s)</p>
        <p className="cart-total">Total: ${total.toFixed(2)}</p>
        <Link to="/checkout" className="btn-primary" style={{ display: 'inline-block', padding: '8px 14px' }}>
          Proceed to checkout
        </Link>
        {!user && <p className="muted">You're checking out as a guest — you can also <Link to="/login">log in</Link> to save your cart.</p>}
        <button className="btn-link" onClick={clear}>Clear cart</button>
      </div>
    </div>
  );
}
