import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/api/admin/stats');
        setStats(res.data);
      } catch {
        setError('Failed to load stats');
      }
    };
    load();
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="muted">Loading stats...</p>;

  const cards = [
    ['Paid revenue', `$${stats.revenue}`],
    ['Orders (all)', stats.totalOrders],
    ['Paid', stats.paidOrders],
    ['Pending', stats.pendingOrders],
    ['Products', stats.totalProducts],
    ['Low stock (≤5)', stats.lowStock],
    ['Customers', stats.totalUsers],
  ];

  return (
    <div className="stat-grid">
      {cards.map(([label, value]) => (
        <div className="stat-card" key={label}>
          <p className="stat-value">{value}</p>
          <p className="muted">{label}</p>
        </div>
      ))}
    </div>
  );
}
