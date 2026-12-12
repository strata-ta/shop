import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Checkout() {
  const { items, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    street: '', city: '', postalCode: '', country: '', guestEmail: '', notes: '',
  });

  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.post('/api/orders/checkout', {
        street: form.street,
        city: form.city,
        postalCode: form.postalCode,
        country: form.country,
        guestEmail: user ? undefined : form.guestEmail,
        notes: form.notes || undefined,
      });

      // Real Stripe flow: leave our site for the hosted payment page.
      // Mock flow (no Stripe keys yet): go straight to confirmation.
      if (res.data.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        navigate(`/order-confirmation?orderId=${res.data.orderId}&mock=1`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed');
    } finally {
      setBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="page">
        <h1>Checkout</h1>
        <p className="muted">Your cart is empty — add something first.</p>
      </div>
    );
  }

  return (
    <div className="page checkout">
      <h1>Checkout</h1>
      {error && <p className="error">{error}</p>}

      <div className="checkout-grid">
        <form onSubmit={submit}>
          {!user && (
            <label>Email (for your order confirmation)
              <input type="email" value={form.guestEmail} onChange={change('guestEmail')} required />
            </label>
          )}
          <label>Street address
            <input value={form.street} onChange={change('street')} required />
          </label>
          <label>City
            <input value={form.city} onChange={change('city')} required />
          </label>
          <label>Postal code
            <input value={form.postalCode} onChange={change('postalCode')} required />
          </label>
          <label>Country
            <input value={form.country} onChange={change('country')} required />
          </label>
          <label>Order notes (optional)
            <textarea rows="3" value={form.notes} onChange={change('notes')} />
          </label>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Placing order...' : `Place order — $${total.toFixed(2)}`}
          </button>
        </form>

        <div className="checkout-summary">
          <h3>Order summary</h3>
          {items.map((i) => (
            <div className="summary-row" key={i.productId}>
              <span>{i.name} × {i.quantity}</span>
              <span>${(i.price * i.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="summary-row total">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
          <p className="muted">
            {user ? 'You are checking out with your account.' : 'You are checking out as a guest.'}
          </p>
        </div>
      </div>
    </div>
  );
}
