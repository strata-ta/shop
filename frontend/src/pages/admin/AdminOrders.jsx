import { Fragment, useEffect, useState } from 'react';
import api from '../../api/client';

const STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [error, setError] = useState(null);

  const load = async () => {
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const res = await api.get('/api/admin/orders', { params });
      setOrders(res.data.orders);
    } catch {
      setError('Failed to load orders');
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const setStatus = async (orderId, status) => {
    try {
      await api.put(`/api/admin/orders/${orderId}/status`, { status });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div>
      <div className="toolbar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      <table className="admin-table">
        <thead>
          <tr><th>Order</th><th>Placed</th><th>Status</th><th>Total</th><th>Ship to</th><th>Items</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <Fragment key={o.id}>
              <tr key={o.id}>
                <td>{o.id.slice(0, 8)}…</td>
                <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                <td>
                  <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>${Number(o.totalAmount).toFixed(2)}</td>
                <td>
                  {o.shippingAddress.city}, {o.shippingAddress.country}
                </td>
                <td>
                  <button className="btn-link" onClick={() => setExpanded(expanded === o.id ? null : o.id)}>
                    {o.items.length} item(s) {expanded === o.id ? '▲' : '▼'}
                  </button>
                </td>
              </tr>
              {expanded === o.id && (
                <tr className="order-detail-row">
                  <td colSpan="6">
                    <ul>
                      {o.items.map((item) => (
                        <li key={item.id}>{item.productName} × {item.quantity} @ ${Number(item.unitPrice).toFixed(2)}</li>
                      ))}
                    </ul>
                    <p className="muted">
                      {o.shippingAddress.street}, {o.shippingAddress.city}, {o.shippingAddress.postalCode}, {o.shippingAddress.country}
                      {o.guestEmail ? ` — guest: ${o.guestEmail}` : ''}
                    </p>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
