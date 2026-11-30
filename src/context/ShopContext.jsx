import { createContext, useContext, useEffect, useState } from 'react';

const ShopContext = createContext();

// Máximo de unidades permitidas por producto en un pedido
export const MAX_POR_PRODUCTO = 10;

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('food_cart') || '[]'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('food_user') || 'null'));

  useEffect(() => {
    localStorage.setItem('food_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('food_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('food_user');
    }
  }, [user]);

  const loginUser = (userData) => setUser(userData);
  const logoutUser = () => setUser(null);

  const add = (product) => {
    const enCarrito = cart.find((x) => x.idProducto === product.idProducto);
    if (enCarrito && enCarrito.cantidad >= MAX_POR_PRODUCTO) {
      alert(`Máximo ${MAX_POR_PRODUCTO} unidades por producto en un pedido.`);
      return;
    }
    setCart((old) => {
      const found = old.find((x) => x.idProducto === product.idProducto);
      return found
          ? old.map((x) => (x.idProducto === product.idProducto ? { ...x, cantidad: x.cantidad + 1 } : x))
          : [...old, { ...product, cantidad: 1 }];
    });
  };

  const remove = (id) => setCart((old) => old.filter((x) => x.idProducto !== id));

  const change = (id, n) =>
      setCart((old) =>
          old.map((x) =>
              x.idProducto === id ? { ...x, cantidad: Math.min(MAX_POR_PRODUCTO, Math.max(1, n)) } : x
          )
      );

  const clearCart = () => setCart([]);

  const total = cart.reduce((s, p) => s + Number(p.precio) * p.cantidad, 0);

  return (
      <ShopContext.Provider
          value={{
            cart, add, remove, change, clearCart, total, user, loginUser, logoutUser,
            // Nombres que usan Productos.jsx, Carrito.jsx y App.jsx
            addToCart: add,
            removeFromCart: remove,
            updateQuantity: change,
            logout: logoutUser
          }}
      >
        {children}
      </ShopContext.Provider>
  );
}

export const useShop = () => useContext(ShopContext);
