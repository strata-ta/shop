import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../context/CartContext';

export default function ProductDetail() {
  const { id } = useParams();
  const { add } = useCart();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/api/products/${id}`);
        setData(res.data);
      } catch {
        setError('Product not found.');
      }
    };
    load();
  }, [id]);

  if (error) return <div className="page"><p className="error">{error}</p><Link to="/">Back to products</Link></div>;
  if (!data) return <div className="page"><p className="muted">Loading...</p></div>;

  const { product, reviews, averageRating } = data;

  return (
    <div className="page detail">
      <Link to="/" className="back">&larr; Back to products</Link>

      <div className="detail-body">
        <img src={product.imageUrl} alt={product.name} className="detail-img" />

        <div className="detail-info">
          <h1>{product.name}</h1>
          <p className="category-tag">{product.category}</p>
          {averageRating && <p className="rating">★ {averageRating} / 5 ({reviews.length} reviews)</p>}
          <p className="price">${Number(product.price).toFixed(2)}</p>
          <p className="muted">{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>
          <p>{product.description}</p>

          {/* Cart wiring comes in the next step — button is here already */}
          <div className="buy-row">
            <input
              type="number"
              min="1"
              max={product.stock}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
            />
            <button
              className="btn-primary"
              disabled={product.stock === 0}
              onClick={async () => {
                setAdded(false);
                await add(product.id, qty);
                setAdded(true);
              }}
            >
              Add to cart
            </button>
            {added && <span className="added-msg">Added ✓</span>}
          </div>
        </div>
      </div>

      <div className="reviews">
        <h2>Reviews</h2>
        {reviews.length === 0 && <p className="muted">No reviews yet.</p>}
        {reviews.map((r) => (
          <div className="review" key={r._id}>
            <p><strong>{r.authorName}</strong> — {'★'.repeat(r.rating)}</p>
            <p>{r.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
