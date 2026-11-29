import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useShop } from '../context/ShopContext';

const emptyProd = {
  nombre: '',
  descripcion: '',
  precio: '',
  imagen: '',
  ingredientesTexto: '',
  disponible: true,
  idRestaurante: '',
  idCategoria: '',
};

export default function AdminProductos() {
  const { user } = useShop();
  const [items, setItems] = useState([]);
  const [restaurantes, setRestaurantes] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState(emptyProd);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState('');

  const [newRest, setNewRest] = useState({ nombre: '', direccion: '', telefono: '' });
  const [newCat, setNewCat] = useState({ nombre: '', descripcion: '' });

  const loadAll = async () => {
    try {
      const [prods, rests, cats, users] = await Promise.all([
        api.getProductos(),
        api.getRestaurantes(),
        api.getCategorias(),
        api.getUsuarios(),
      ]);
      setItems(prods || []);
      setRestaurantes(rests || []);
      setCategorias(cats || []);
      setUsuarios(users || []);
      setForm((prev) => ({
        ...prev,
        idRestaurante: prev.idRestaurante || (rests?.[0]?.idRestaurante ?? ''),
        idCategoria: prev.idCategoria || (cats?.[0]?.idCategoria ?? ''),
      }));
    } catch {
      setMsg('No se pudo conectar con el backend (http://localhost:8080/api).');
    }
  };

  useEffect(() => {
    if (user?.rol === 'ADMIN') {
      loadAll();
    }
  }, [user]);

  if (!user || user.rol !== 'ADMIN') {
    return (
      <main className="container" style={{ textAlign: 'center', maxWidth: 560 }}>
        <span className="eyebrow">ÁREA RESTRINGIDA</span>
        <h2>Panel de Administración</h2>
        <p style={{ color: '#71685f', marginBottom: 24 }}>
          Esta sección es exclusiva para usuarios con rol <b>Administrador</b>. Inicia sesión con una cuenta de administrador o crea una nueva.
        </p>
        <Link className="primary" to="/acceso">
          Ir a Iniciar Sesión / Crear Usuario
        </Link>
      </main>
    );
  }

  const saveProducto = async (e) => {
    e.preventDefault();
    setMsg('');
    const payload = {
      nombre: form.nombre,
      descripcion: form.descripcion,
      precio: Number(form.precio),
      imagen: form.imagen,
      disponible: form.disponible,
      idRestaurante: form.idRestaurante ? Number(form.idRestaurante) : null,
      idCategoria: form.idCategoria ? Number(form.idCategoria) : null,
    };

    try {
      let savedProd;
      if (editId) {
        savedProd = await api.actualizarProducto(editId, payload);
        setMsg('Producto actualizado correctamente en H2.');
      } else {
        savedProd = await api.crearProducto(payload);
        setMsg('Producto guardado correctamente en H2.');
      }

      // If ingredients were entered separated by comma, save them and link to product
      if (form.ingredientesTexto.trim() && savedProd?.idProducto) {
        const listaIng = form.ingredientesTexto
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        for (const nomIng of listaIng) {
          const ing = await api.crearIngrediente({ nombre: nomIng, descripcion: 'Ingrediente del producto' });
          await api.crearProductoIngrediente({
            idProducto: savedProd.idProducto,
            idIngrediente: ing.idIngrediente,
          });
        }
      }

      setEditId(null);
      setForm({
        ...emptyProd,
        idRestaurante: restaurantes[0]?.idRestaurante ?? '',
        idCategoria: categorias[0]?.idCategoria ?? '',
      });
      loadAll();
    } catch (err) {
      setMsg('Error al guardar producto: ' + err.message);
    }
  };

  const startEdit = (p) => {
    setEditId(p.idProducto);
    setForm({
      nombre: p.nombre || '',
      descripcion: p.descripcion || '',
      precio: p.precio ?? '',
      imagen: p.imagen || '',
      ingredientesTexto: '',
      disponible: p.disponible ?? true,
      idRestaurante: p.idRestaurante ?? '',
      idCategoria: p.idCategoria ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const delProducto = async (id) => {
    if (!confirm('¿Eliminar producto?')) return;
    try {
      await api.eliminarProducto(id);
      setMsg('Producto eliminado.');
      loadAll();
    } catch (err) {
      setMsg('Error al eliminar: ' + err.message);
    }
  };

  const handleCreateRest = async (e) => {
    e.preventDefault();
    if (!newRest.nombre.trim()) return;
    try {
      const created = await api.crearRestaurante({ ...newRest, estado: true });
      setNewRest({ nombre: '', direccion: '', telefono: '' });
      setMsg(`Restaurante "${created.nombre}" creado.`);
      await loadAll();
      setForm((f) => ({ ...f, idRestaurante: created.idRestaurante }));
    } catch (err) {
      setMsg('Error al crear restaurante: ' + err.message);
    }
  };

  const handleCreateCat = async (e) => {
    e.preventDefault();
    if (!newCat.nombre.trim()) return;
    try {
      const created = await api.crearCategoria(newCat);
      setNewCat({ nombre: '', descripcion: '' });
      setMsg(`Categoría "${created.nombre}" creada.`);
      await loadAll();
      setForm((f) => ({ ...f, idCategoria: created.idCategoria }));
    } catch (err) {
      setMsg('Error al crear categoría: ' + err.message);
    }
  };

  return (
    <main className="container">
      <span className="eyebrow">PANEL DE ADMINISTRACIÓN</span>
      <h2>Gestión de catálogo, productos y usuarios</h2>
      {msg && <p className="notice">{msg}</p>}

      <div className="admin-grid-top">
        <form className="mini-card" onSubmit={handleCreateRest}>
          <h4>1. Crear Restaurante</h4>
          <input
            placeholder="Nombre restaurante (ej. Burger House)"
            value={newRest.nombre}
            required
            onChange={(e) => setNewRest({ ...newRest, nombre: e.target.value })}
          />
          <input
            placeholder="Dirección"
            value={newRest.direccion}
            onChange={(e) => setNewRest({ ...newRest, direccion: e.target.value })}
          />
          <button type="submit">Guardar restaurante</button>
        </form>

        <form className="mini-card" onSubmit={handleCreateCat}>
          <h4>2. Crear Categoría</h4>
          <input
            placeholder="Nombre categoría (ej. Hamburguesas)"
            value={newCat.nombre}
            required
            onChange={(e) => setNewCat({ ...newCat, nombre: e.target.value })}
          />
          <input
            placeholder="Descripción"
            value={newCat.descripcion}
            onChange={(e) => setNewCat({ ...newCat, descripcion: e.target.value })}
          />
          <button type="submit">Guardar categoría</button>
        </form>
      </div>

      <h3 style={{ marginTop: 28 }}>{editId ? `Editando producto #${editId}` : '3. Nuevo Producto'}</h3>
      <form className="admin-form" onSubmit={saveProducto}>
        <input
          placeholder="Nombre del producto"
          value={form.nombre}
          required
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
        />
        <input
          type="number"
          placeholder="Precio (ej. 5990)"
          value={form.precio}
          required
          onChange={(e) => setForm({ ...form, precio: e.target.value })}
        />
        <input
          placeholder="Descripción general del plato"
          value={form.descripcion}
          required
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
        />
        <input
          placeholder="URL imagen (https://...)"
          value={form.imagen}
          onChange={(e) => setForm({ ...form, imagen: e.target.value })}
        />
        <input
          style={{ gridColumn: '1 / -1' }}
          placeholder="Detalle de ingredientes separados por coma (ej. Pan brioche, Carne 180g, Queso cheddar, Tocino)"
          value={form.ingredientesTexto}
          onChange={(e) => setForm({ ...form, ingredientesTexto: e.target.value })}
        />
        <select
          value={form.idRestaurante}
          onChange={(e) => setForm({ ...form, idRestaurante: e.target.value })}
        >
          <option value="">-- Seleccionar Restaurante --</option>
          {restaurantes.map((r) => (
            <option key={r.idRestaurante} value={r.idRestaurante}>
              Restaurante: {r.nombre}
            </option>
          ))}
        </select>
        <select
          value={form.idCategoria}
          onChange={(e) => setForm({ ...form, idCategoria: e.target.value })}
        >
          <option value="">-- Seleccionar Categoría --</option>
          {categorias.map((c) => (
            <option key={c.idCategoria} value={c.idCategoria}>
              Categoría: {c.nombre}
            </option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="primary" type="submit">
            {editId ? 'Actualizar producto' : 'Guardar producto'}
          </button>
          {editId && (
            <button
              type="button"
              className="remove"
              onClick={() => {
                setEditId(null);
                setForm(emptyProd);
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="admin-list">
        <h3>Productos registrados ({items.length})</h3>
        {items.map((p) => (
          <div key={p.idProducto}>
            <div>
              <b>{p.nombre}</b> — ${Number(p.precio).toLocaleString('es-CL')}
              <small style={{ display: 'block', color: '#7a7269' }}>{p.descripcion}</small>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => startEdit(p)}>Editar</button>
              <button className="remove" onClick={() => delProducto(p.idProducto)}>
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-list" style={{ marginTop: 36 }}>
        <h3>Usuarios registrados en H2 ({usuarios.length})</h3>
        {usuarios.map((u) => (
          <div key={u.idUsuario}>
            <div>
              <b>{u.nombre} {u.apellido}</b> — {u.correo}
              <small style={{ display: 'block', color: '#7a7269' }}>Tel: {u.telefono || 'Sin teléfono'}</small>
            </div>
            <span className="badge-status" style={{ background: u.rol === 'ADMIN' ? '#fff0e8' : '#e6f7ed', color: u.rol === 'ADMIN' ? '#e85d2a' : '#1b6b3a' }}>
              {u.rol}
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
