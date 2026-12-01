import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useShop } from '../context/ShopContext';

export default function Productos() {
  const { addToCart } = useShop();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [restaurantes, setRestaurantes] = useState([]);
  const [catActiva, setCatActiva] = useState('TODAS');
  const [restActivo, setRestActivo] = useState('TODOS');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getProductos(), api.getCategorias(), api.getRestaurantes()])
      .then(([prods, cats, rests]) => {
        setProductos(prods || []);
        setCategorias(cats || []);
        setRestaurantes(rests || []);
      })
      .catch(() => setError('No se pudo cargar el catálogo desde el servidor.'));
  }, []);

  const getCategoriaNombre = (idCategoria) => {
    const cat = categorias.find((c) => c.idCategoria === idCategoria);
    return cat ? cat.nombre : 'Especialidad';
  };

  const getRestauranteNombre = (idRestaurante) => {
    const rest = restaurantes.find((r) => r.idRestaurante === idRestaurante);
    return rest ? rest.nombre : 'FoodExpress Kitchen';
  };

  const productosFiltrados = productos.filter((p) => {
    const cumpleCat = catActiva === 'TODAS' || p.idCategoria === Number(catActiva);
    const cumpleRest = restActivo === 'TODOS' || p.idRestaurante === Number(restActivo);
    return cumpleCat && cumpleRest && p.disponible !== false;
  });

  return (
    <main className="container">
      <div className="section-head">
        <div>
          <span className="eyebrow">NUESTRA CARTA</span>
          <h2 style={{ marginBottom: 0 }}>Explora nuestros platos</h2>
        </div>

        {/* Selector de Local / Restaurante */}
        <div>
          <select
            value={restActivo}
            onChange={(e) => setRestActivo(e.target.value)}
            style={{ padding: '10px 14px', borderRadius: 20, border: '1px solid #e2d8ce', fontWeight: 600, background: '#fff' }}
          >
            <option value="TODOS">Todos los locales ({restaurantes.length})</option>
            {restaurantes.map((r) => (
              <option key={r.idRestaurante} value={r.idRestaurante}>
                Local: {r.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtro por Categoría */}
      <div className="filter-bar" style={{ marginBottom: 24 }}>
        <button
          type="button"
          className={`chip ${catActiva === 'TODAS' ? 'active' : ''}`}
          onClick={() => setCatActiva('TODAS')}
        >
          Todas
        </button>
        {categorias.map((c) => (
          <button
            key={c.idCategoria}
            type="button"
            className={`chip ${catActiva === String(c.idCategoria) ? 'active' : ''}`}
            onClick={() => setCatActiva(String(c.idCategoria))}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      {error && <p className="notice">{error}</p>}

      {productosFiltrados.length === 0 && !error ? (
        <div className="empty-box">
          <p>No hay productos disponibles con los filtros seleccionados.</p>
        </div>
      ) : (
        <div className="products">
          {productosFiltrados.map((p) => (
            <div key={p.idProducto} className="product" style={{ position: 'relative' }}>
              <span className="cat-pill">{getCategoriaNombre(p.idCategoria)}</span>
              <img
                src={p.imagen || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800'}
                alt={p.nombre}
                className="product-img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800';
                }}
              />
              <div className="product-info">
                <small style={{ color: '#e85d2a', fontWeight: 700, display: 'block', marginBottom: 4 }}>
                  {getRestauranteNombre(p.idRestaurante)}
                </small>
                <h3>{p.nombre}</h3>
                <p>{p.descripcion}</p>
                <div className="price-row">
                  <b>${Number(p.precio).toLocaleString('es-CL')}</b>
                  <button type="button" onClick={() => addToCart(p)}>
                    Agregar +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}