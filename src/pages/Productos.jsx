import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useShop } from '../context/ShopContext';

const DEFAULT_IMG = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700';

export default function Productos() {
  const [products, setProducts] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [ingredientesMap, setIngredientesMap] = useState({});
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [detailProd, setDetailProd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { add } = useShop();

  useEffect(() => {
    Promise.all([
      api.getProductos(),
      api.getCategorias().catch(() => []),
      api.getIngredientes().catch(() => []),
      api.getProductoIngredientes().catch(() => []),
    ])
      .then(([prods, cats, ings, prodIngs]) => {
        setProducts(Array.isArray(prods) ? prods : []);
        setCategorias(Array.isArray(cats) ? cats : []);

        // Map idProducto -> array of ingredient names
        const ingById = {};
        (ings || []).forEach((i) => {
          ingById[i.idIngrediente] = i.nombre;
        });
        const map = {};
        (prodIngs || []).forEach((pi) => {
          if (!map[pi.idProducto]) map[pi.idProducto] = [];
          if (ingById[pi.idIngrediente]) {
            map[pi.idProducto].push(ingById[pi.idIngrediente]);
          }
        });
        setIngredientesMap(map);
      })
      .catch(() => {
        setError('No se pudo conectar con el backend en http://localhost:8080/api. Verifica que Spring Boot esté ejecutándose.');
      })
      .finally(() => setLoading(false));
  }, []);

  const getCategoryName = (idCat) => {
    const found = categorias.find((c) => String(c.idCategoria) === String(idCat));
    return found ? found.nombre : '';
  };

  const filtered = products.filter((p) => {
    if (p.disponible === false) return false;
    if (selectedCat !== 'ALL' && String(p.idCategoria) !== String(selectedCat)) return false;
    return true;
  });

  return (
    <main className="container">
      <div className="section-head">
        <div>
          <span className="eyebrow">NUESTRO MENÚ</span>
          <h2>Elige algo delicioso</h2>
          <p style={{ color: '#71685f', margin: '4px 0 0' }}>
            Descubre hamburguesas, pizzas, bebidas y postres preparados para disfrutar.
          </p>
        </div>

        {categorias.length > 0 && (
          <div className="filter-bar">
            <button
              className={selectedCat === 'ALL' ? 'chip active' : 'chip'}
              onClick={() => setSelectedCat('ALL')}
            >
              Todos
            </button>
            {categorias.map((c) => (
              <button
                key={c.idCategoria}
                className={String(selectedCat) === String(c.idCategoria) ? 'chip active' : 'chip'}
                onClick={() => setSelectedCat(c.idCategoria)}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="notice">{error}</p>}

      {loading ? (
        <p>Cargando productos desde el servidor...</p>
      ) : filtered.length === 0 && !error ? (
        <div className="empty-box">
          <p>No hay productos disponibles en esta categoría.</p>
        </div>
      ) : (
        <div className="products">
          {filtered.map((p) => {
            const ings = ingredientesMap[p.idProducto] || [];
            const catName = getCategoryName(p.idCategoria);
            return (
              <article className="product" key={p.idProducto}>
                <div style={{ position: 'relative' }}>
                  <img
                    src={p.imagen || DEFAULT_IMG}
                    alt={p.nombre}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_IMG;
                    }}
                  />
                  {catName && <span className="cat-pill">{catName}</span>}
                </div>
                <div className="product-info">
                  <h3>{p.nombre}</h3>
                  <p>{p.descripcion || 'Preparado al momento con ingredientes seleccionados.'}</p>

                  {ings.length > 0 && (
                    <div className="ing-tags">
                      {ings.slice(0, 4).map((ing, idx) => (
                        <span key={idx} className="ing-tag">
                          {ing}
                        </span>
                      ))}
                      {ings.length > 4 && <span className="ing-tag">+{ings.length - 4} más</span>}
                    </div>
                  )}

                  <div className="price-row" style={{ marginTop: 12 }}>
                    <b>${Number(p.precio).toLocaleString('es-CL')}</b>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => setDetailProd({ ...p, ingredientes: ings, categoria: catName })}
                      >
                        Detalle
                      </button>
                      <button type="button" onClick={() => add(p)}>
                        Agregar +
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {detailProd && (
        <div className="modal-backdrop" onClick={() => setDetailProd(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <img
              src={detailProd.imagen || DEFAULT_IMG}
              alt={detailProd.nombre}
              onError={(e) => {
                e.currentTarget.src = DEFAULT_IMG;
              }}
            />
            <div style={{ padding: 24 }}>
              {detailProd.categoria && <span className="eyebrow">{detailProd.categoria.toUpperCase()}</span>}
              <h3 style={{ fontSize: 24, margin: '6px 0 10px' }}>{detailProd.nombre}</h3>
              <p style={{ color: '#5c544c', lineHeight: 1.6 }}>{detailProd.descripcion}</p>

              <div style={{ margin: '16px 0' }}>
                <b style={{ display: 'block', marginBottom: 8, fontSize: 14 }}>¿Qué lleva este producto?</b>
                {detailProd.ingredientes && detailProd.ingredientes.length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: 20, color: '#34302b', lineHeight: 1.7 }}>
                    {detailProd.ingredientes.map((ing, idx) => (
                      <li key={idx}>{ing}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ color: '#7a7269', fontSize: 14, margin: 0 }}>{detailProd.descripcion}</p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, paddingTop: 16, borderTop: '1px solid #eee' }}>
                <b style={{ fontSize: 22, color: '#e85d2a' }}>${Number(detailProd.precio).toLocaleString('es-CL')}</b>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="remove" onClick={() => setDetailProd(null)}>
                    Cerrar
                  </button>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      add(detailProd);
                      setDetailProd(null);
                    }}
                  >
                    Agregar al carrito
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
