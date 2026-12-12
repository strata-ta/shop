import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../context/CartContext';

export default function OrderConfirmation() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const { refresh } = useCart();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // The cart was cleared server-side on checkout — refresh the badge.
    refresh();

    const load = async () => {
      try {
        const res = await api.get(`/api/orders/${orderId}`);
        setOrder(res.data.order);
      } catch {
        setError('Could not load this order.');
      }
    };
    if (orderId) load();
  }, [orderId]);

  if (error) return <div className="page"><p className="error">{error}</p><Link to="/">Back to products</Link></div>;
  if (!order) return <div className="page"><p className="muted">Loading your order...</p></div>;

  return (
    <div className="page confirmation">
      <h1>Thank you for your order! 🎉</h1>
      <p>A confirmation email will arrive shortly{order.guestEmail ? ` at ${order.guestEmail}` : ''}.</p>

      {params.get('mock') === '1' && (
        <p className="muted">Note: this ran in payment-sandbox mode — no money moved and the order stays "pending" until Stripe keys are configured.</p>
      )}

      <div className="order-box">
        <p><strong>Order ID:</strong> {order.id.slice(0, 8)}…</p>
        <p><strong>Status:</strong> {order.status}</p>
        <p><strong>Shipping to:</strong> {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.postalCode}, {order.shippingAddress.country}</p>

        <h3>Items</h3>
        {order.items.map((item) => (
          <div className="summary-row" key={item.id}>
            <span>{item.productName} × {item.quantity}</span>
            <span>${(Number(item.unitPrice) * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div className="summary-row total">
          <span>Total</span>
          <span>${Number(order.totalAmount).toFixed(2)}</span>
        </div>
      </div>

      <Link to="/" className="btn-primary" style={{ display: 'inline-block', padding: '8px 14px' }}>
        Continue shopping
      </Link>
    </div>
  );
}
