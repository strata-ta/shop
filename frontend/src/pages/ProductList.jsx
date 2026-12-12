import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/client';

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchInput, setSearchInput] = useState('');

  // ?category=... lives in the URL, so filtered views are shareable/bookmarkable
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.get('/api/products/meta/categories');
        setCategories(res.data.categories);
      } catch {
        // Non-critical — the page still works without a filter list
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = {};
        if (category) params.category = category;
        if (search) params.search = search;
        const res = await api.get('/api/products', { params });
        setProducts(res.data.products);
      } catch {
        setError('Could not load products');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [category, search]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  return (
    <div className="page">
      <div className="toolbar">
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('search', searchInput);
          }}
        >
          <input
            type="text"
            placeholder="Search products..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <select value={category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading && <p className="muted">Loading products...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && products.length === 0 && (
        <p className="muted">No products match your filters.</p>
      )}

      <div className="grid">
        {products.map((p) => (
          <Link to={`/products/${p.id}`} key={p.id} className="card">
            <img src={p.imageUrl} alt={p.name} />
            <h3>{p.name}</h3>
            <p className="price">${Number(p.price).toFixed(2)}</p>
            <p className="muted">{p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
