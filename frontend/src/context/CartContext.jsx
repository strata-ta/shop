import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);

  const refresh = async () => {
    try {
      const res = await api.get('/api/cart');
      setItems(res.data.items);
    } catch {
      // Backend or MongoDB down — cart badge just stays as-is
    }
  };

  // Load the cart once per session, and again whenever login state changes
  // (login merges the guest cart server-side, so a refetch gets the merged list)
  useEffect(() => {
    refresh();

    const onAuthChange = () => refresh();
    window.addEventListener('cart-refresh', onAuthChange);
    return () => window.removeEventListener('cart-refresh', onAuthChange);
  }, []);

  const add = async (productId, quantity) => {
    const res = await api.post('/api/cart/items', { productId, quantity });
    setItems(res.data.items);
  };

  const updateQty = async (productId, quantity) => {
    const res = await api.put(`/api/cart/items/${productId}`, { quantity });
    setItems(res.data.items);
  };

  const remove = async (productId) => {
    const res = await api.delete(`/api/cart/items/${productId}`);
    setItems(res.data.items);
  };

  const clear = async () => {
    const res = await api.delete('/api/cart');
    setItems(res.data.items);
  };

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, updateQty, remove, clear, refresh, total, totalCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
