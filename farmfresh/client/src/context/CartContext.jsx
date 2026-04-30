import { createContext, useContext, useState, useEffect } from 'react';
import { calcTotal } from '../utils/units';


const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ff_cart') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem('ff_cart', JSON.stringify(items));
  }, [items]);

  const addItem = (product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product._id);
      if (existing) {
        return prev.map((i) => i.productId === product._id ? { ...i, quantity: i.quantity + qty } : i);
      }
      return [...prev, {
        productId: product._id,
        cropName: product.cropName,
        pricePerKg: product.pricePerKg,
        image: product.image,
        farmerId: product.farmer?._id || product.farmer,
        farmerName: product.farmer?.name || 'Farmer',
        unit: product.unit || 'kg',
        quantity: qty,
        maxQty: product.quantity,
        minOrder: product.minOrder || 0.5,
      }];

    });
  };

  const updateQty = (productId, qty) => {
    if (qty <= 0) return removeItem(productId);
    setItems((prev) => prev.map((i) => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const removeItem = (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId));

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const totalAmount = items.reduce((s, i) => s + calcTotal(i.quantity, i.unit, i.pricePerKg), 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, removeItem, clearCart, totalItems, totalAmount }}>
      {children}
    </CartContext.Provider>
  );
};
