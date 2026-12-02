const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export async function apiFetch(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Error HTTP ${response.status}`);
  }

  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  // Productos e Ingredientes
  getProductos: () => apiFetch('/productos'),
  crearProducto: (data) => apiFetch('/productos', { method: 'POST', body: JSON.stringify(data) }),
  actualizarProducto: (id, data) => apiFetch(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarProducto: (id) => apiFetch(`/productos/${id}`, { method: 'DELETE' }),
  getIngredientes: () => apiFetch('/ingredientes'),
  crearIngrediente: (data) => apiFetch('/ingredientes', { method: 'POST', body: JSON.stringify(data) }),
  getProductoIngredientes: () => apiFetch('/producto-ingredientes'),
  crearProductoIngrediente: (data) => apiFetch('/producto-ingredientes', { method: 'POST', body: JSON.stringify(data) }),

  // Categorías y Restaurantes
  getCategorias: () => apiFetch('/categorias'),
  crearCategoria: (data) => apiFetch('/categorias', { method: 'POST', body: JSON.stringify(data) }),
  getRestaurantes: () => apiFetch('/restaurantes'),
  crearRestaurante: (data) => apiFetch('/restaurantes', { method: 'POST', body: JSON.stringify(data) }),
  actualizarRestaurante: (id, data) => apiFetch(`/restaurantes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarRestaurante: (id) => apiFetch(`/restaurantes/${id}`, { method: 'DELETE' }),

  // Usuarios y Direcciones
  getUsuarios: () => apiFetch('/usuarios'),
  crearUsuario: (data) => apiFetch('/usuarios', { method: 'POST', body: JSON.stringify(data) }),
  actualizarUsuario: (id, data) => apiFetch(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarUsuario: (id) => apiFetch(`/usuarios/${id}`, { method: 'DELETE' }),
  getDirecciones: () => apiFetch('/direcciones'),
  crearDireccion: (data) => apiFetch('/direcciones', { method: 'POST', body: JSON.stringify(data) }),

  // Carritos y Detalle Carritos (H2)
  getCarritos: () => apiFetch('/carritos'),
  crearCarrito: (data) => apiFetch('/carritos', { method: 'POST', body: JSON.stringify(data) }),
  eliminarCarrito: (id) => apiFetch(`/carritos/${id}`, { method: 'DELETE' }),
  getDetalleCarritos: () => apiFetch('/detalle-carritos'),
  crearDetalleCarrito: (data) => apiFetch('/detalle-carritos', { method: 'POST', body: JSON.stringify(data) }),
  actualizarDetalleCarrito: (id, data) => apiFetch(`/detalle-carritos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarDetalleCarrito: (id) => apiFetch(`/detalle-carritos/${id}`, { method: 'DELETE' }),

  // Pedidos, Detalles y Pagos
  getPedidos: () => apiFetch('/pedidos'),
  crearPedido: (data) => apiFetch('/pedidos', { method: 'POST', body: JSON.stringify(data) }),
  actualizarPedido: (id, data) => apiFetch(`/pedidos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getDetallePedidos: () => apiFetch('/detalle-pedidos'),
  crearDetallePedido: (data) => apiFetch('/detalle-pedidos', { method: 'POST', body: JSON.stringify(data) }),
  getPagos: () => apiFetch('/pagos'),
  crearPago: (data) => apiFetch('/pagos', { method: 'POST', body: JSON.stringify(data) }),
};