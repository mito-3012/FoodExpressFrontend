import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const ShopContext = createContext();

// Máximo de unidades permitidas por producto en un pedido
export const MAX_POR_PRODUCTO = 10;

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('food_cart') || '[]'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('food_user') || 'null'));
  const [carritoId, setCarritoId] = useState(() => {
    const saved = localStorage.getItem('food_carrito_id');
    return saved ? Number(saved) : null;
  });

  useEffect(() => {
    localStorage.setItem('food_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (carritoId) {
      localStorage.setItem('food_carrito_id', String(carritoId));
    } else {
      localStorage.removeItem('food_carrito_id');
    }
  }, [carritoId]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('food_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('food_user');
    }
  }, [user]);

  // Asegura que exista un carrito válido en H2 y devuelve su ID
  const obtenerOCrearCarritoH2 = async (usuarioActual = user) => {
    try {
      const carritos = await api.getCarritos();

      // 1. Si ya tenemos un carritoId guardado en el navegador, verificar que siga existiendo en H2
      if (carritoId) {
        const existe = (carritos || []).find((c) => c.idCarrito === carritoId);
        if (existe) return existe.idCarrito;
      }

      // 2. Si el usuario está logueado, buscar si ya tiene un carrito en H2
      if (usuarioActual?.idUsuario) {
        const carritoUsuario = (carritos || []).find((c) => c.idUsuario === usuarioActual.idUsuario);
        if (carritoUsuario) {
          setCarritoId(carritoUsuario.idCarrito);
          return carritoUsuario.idCarrito;
        }
      }

      // 3. Crear un nuevo registro en la tabla CARRITOS de H2
      const nuevo = await api.crearCarrito({
        idUsuario: usuarioActual?.idUsuario || null,
      });
      setCarritoId(nuevo.idCarrito);
      return nuevo.idCarrito;
    } catch (err) {
      console.error('Error sincronizando CARRITOS en H2:', err);
      return null;
    }
  };

  // Sincroniza un producto específico en DETALLE_CARRITOS de H2
  const sincronizarDetalleH2 = async (idCar, product, nuevaCantidad) => {
    if (!idCar) return;
    try {
      const detalles = await api.getDetalleCarritos();
      const existente = (detalles || []).find(
        (d) => d.idCarrito === idCar && d.idProducto === product.idProducto
      );

      if (nuevaCantidad <= 0) {
        if (existente) {
          await api.eliminarDetalleCarrito(existente.idDetalleCarrito);
        }
        return;
      }

      if (existente) {
        await api.actualizarDetalleCarrito(existente.idDetalleCarrito, {
          ...existente,
          cantidad: nuevaCantidad,
          precio: product.precio,
        });
      } else {
        await api.crearDetalleCarrito({
          idCarrito: idCar,
          idProducto: product.idProducto,
          cantidad: nuevaCantidad,
          precio: product.precio,
        });
      }
    } catch (err) {
      console.error('Error sincronizando DETALLE_CARRITOS en H2:', err);
    }
  };

  // Al iniciar sesión, si hay productos en el carrito, los vincula al usuario en H2
  const loginUser = async (userData) => {
    setUser(userData);
    if (cart.length > 0) {
      const idCar = await obtenerOCrearCarritoH2(userData);
      for (const item of cart) {
        await sincronizarDetalleH2(idCar, item, item.cantidad);
      }
    }
  };

  const logoutUser = () => {
    setUser(null);
    setCarritoId(null);
  };

  const add = async (product) => {
    const enCarrito = cart.find((x) => x.idProducto === product.idProducto);
    if (enCarrito && enCarrito.cantidad >= MAX_POR_PRODUCTO) {
      alert(`Máximo ${MAX_POR_PRODUCTO} unidades por producto en un pedido.`);
      return;
    }

    const nuevaCantidad = enCarrito ? enCarrito.cantidad + 1 : 1;

    setCart((old) => {
      const found = old.find((x) => x.idProducto === product.idProducto);
      return found
        ? old.map((x) =>
            x.idProducto === product.idProducto ? { ...x, cantidad: nuevaCantidad } : x
          )
        : [...old, { ...product, cantidad: 1 }];
    });

    const idCar = await obtenerOCrearCarritoH2();
    await sincronizarDetalleH2(idCar, product, nuevaCantidad);
  };

  const remove = async (id) => {
    setCart((old) => old.filter((x) => x.idProducto !== id));
    if (carritoId) {
      await sincronizarDetalleH2(carritoId, { idProducto: id, precio: 0 }, 0);
    }
  };

  const change = async (id, n) => {
    const cantidadValidada = Math.min(MAX_POR_PRODUCTO, Math.max(1, n));
    const item = cart.find((x) => x.idProducto === id);

    setCart((old) =>
      old.map((x) =>
        x.idProducto === id ? { ...x, cantidad: cantidadValidada } : x
      )
    );

    if (item) {
      const idCar = await obtenerOCrearCarritoH2();
      await sincronizarDetalleH2(idCar, item, cantidadValidada);
    }
  };

  const clearCart = async () => {
    const idCarActual = carritoId;
    setCart([]);
    setCarritoId(null);

    if (idCarActual) {
      try {
        const detalles = await api.getDetalleCarritos();
        const delCarrito = (detalles || []).filter((d) => d.idCarrito === idCarActual);
        for (const d of delCarrito) {
          await api.eliminarDetalleCarrito(d.idDetalleCarrito);
        }
        await api.eliminarCarrito(idCarActual);
      } catch (err) {
        console.error('Error limpiando carrito en H2:', err);
      }
    }
  };

  const total = cart.reduce((s, p) => s + Number(p.precio) * p.cantidad, 0);

  return (
    <ShopContext.Provider
      value={{
        cart,
        add,
        remove,
        change,
        clearCart,
        total,
        user,
        loginUser,
        logoutUser,
        // Alias usados por Productos.jsx, Carrito.jsx y App.jsx
        addToCart: add,
        removeFromCart: remove,
        updateQuantity: change,
        logout: logoutUser,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export const useShop = () => useContext(ShopContext);