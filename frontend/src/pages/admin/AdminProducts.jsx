import { useEffect, useState } from 'react';
import api from '../../api/client';

const emptyForm = {
  id: null, name: '', description: '', price: '', stock: '', imageUrl: '', category: '',
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/api/admin/products');
      setProducts(res.data.products);
    } catch {
      setError('Failed to load products');
    }
  };

  useEffect(() => { load(); }, []);

  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const startEdit = (p) => setForm({
    id: p.id, name: p.name, description: p.description,
    price: p.price, stock: p.stock, imageUrl: p.imageUrl || '', category: p.category || '',
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        stock: Number(form.stock),
        imageUrl: form.imageUrl || undefined,
        category: form.category || undefined,
      };
      if (form.id) {
        await api.put(`/api/products/${form.id}`, body);
      } else {
        await api.post('/api/products', body);
      }
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (id) => {
    await api.delete(`/api/products/${id}`);
    await load();
  };

  const reactivate = async (p) => {
    await api.put(`/api/products/${p.id}`, { isActive: true });
    await load();
  };

  return (
    <div className="admin-two-col">
      <div>
        <h2>{form.id ? 'Edit product' : 'New product'}</h2>
        {error && <p className="error">{error}</p>}
        <form onSubmit={submit}>
          <label>Name<input value={form.name} onChange={change('name')} required /></label>
          <label>Description<textarea rows="3" value={form.description} onChange={change('description')} required /></label>
          <div className="form-row">
            <label>Price<input type="number" step="0.01" min="0" value={form.price} onChange={change('price')} required /></label>
            <label>Stock<input type="number" min="0" value={form.stock} onChange={change('stock')} /></label>
            <label>Category<input value={form.category} onChange={change('category')} /></label>
          </div>
          <label>Image URL<input value={form.imageUrl} onChange={change('imageUrl')} /></label>
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? 'Saving...' : form.id ? 'Save changes' : 'Create product'}
            </button>
            {form.id && <button type="button" className="btn-link" onClick={() => setForm(emptyForm)}>Cancel</button>}
          </div>
        </form>
      </div>

      <div>
        <h2>Catalog ({products.length})</h2>
        <table className="admin-table">
          <thead>
            <tr><th>Name</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className={p.isActive ? '' : 'row-muted'}>
                <td>{p.name}</td>
                <td>${Number(p.price).toFixed(2)}</td>
                <td>{p.stock}</td>
                <td>{p.isActive ? 'Active' : 'Hidden'}</td>
                <td className="row-actions">
                  <button className="btn-link" onClick={() => startEdit(p)}>Edit</button>
                  {p.isActive
                    ? <button className="btn-link" onClick={() => deactivate(p.id)}>Hide</button>
                    : <button className="btn-link" onClick={() => reactivate(p)}>Show</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
