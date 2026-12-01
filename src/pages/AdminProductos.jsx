import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useShop } from '../context/ShopContext';

export default function AdminProductos() {
  const { user: currentUser } = useShop();
  const [activeTab, setActiveTab] = useState('dashboard');

  // Datos generales
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [restaurantes, setRestaurantes] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [detalles, setDetalles] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [msg, setMsg] = useState('');

  // Local seleccionado para revisar sus productos
  const [selectedRestId, setSelectedRestId] = useState(null);

  // Estados para CRUD de Restaurantes / Locales
  const [editRestId, setEditRestId] = useState(null);
  const [formRest, setFormRest] = useState({
    nombre: '',
    descripcion: '',
    direccion: '',
    telefono: '',
    imagen: '',
    estado: true
  });

  // Estados para Categoría
  const [nuevaCat, setNuevaCat] = useState({ nombre: '', descripcion: '', imagen: '' });

  // Estados para Productos del Local seleccionado
  const [editId, setEditId] = useState(null);
  const [formProd, setFormProd] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    imagen: '',
    idCategoria: '',
    ingredientesTexto: ''
  });

  // Estados para CRUD de Usuarios
  const [editUserId, setEditUserId] = useState(null);
  const [filtroRol, setFiltroRol] = useState('TODOS');
  const [formUser, setFormUser] = useState({
    nombre: '',
    apellido: '',
    correo: '',
    password: '',
    telefono: '',
    rol: 'CLIENTE'
  });

  const loadAll = async () => {
    try {
      const [prods, cats, rests, users, peds, dets, pags] = await Promise.all([
        api.getProductos(),
        api.getCategorias(),
        api.getRestaurantes(),
        api.getUsuarios(),
        api.getPedidos(),
        api.getDetallePedidos(),
        api.getPagos()
      ]);
      setProductos(prods || []);
      setCategorias(cats || []);
      setRestaurantes(rests || []);
      setUsuarios(users || []);
      setPedidos(peds || []);
      setDetalles(dets || []);
      setPagos(pags || []);
    } catch {
      setMsg('Error al cargar los datos del servidor.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // --- MÉTRICAS DASHBOARD ---
  const totalIngresos = pedidos.reduce((acc, p) => acc + Number(p.total || 0), 0);
  const totalPedidos = pedidos.length;
  const ticketPromedio = totalPedidos > 0 ? Math.round(totalIngresos / totalPedidos) : 0;
  const totalClientes = usuarios.filter((u) => u.rol === 'CLIENTE').length;
  const totalAdmins = usuarios.filter((u) => u.rol === 'ADMIN').length;

  const ventasCredito = pagos
    .filter((p) => p.tipoTarjeta === 'CREDITO')
    .reduce((acc, p) => acc + Number(p.monto || 0), 0);
  const ventasDebito = pagos
    .filter((p) => p.tipoTarjeta === 'DEBITO')
    .reduce((acc, p) => acc + Number(p.monto || 0), 0);
  const cantCredito = pagos.filter((p) => p.tipoTarjeta === 'CREDITO').length;
  const cantDebito = pagos.filter((p) => p.tipoTarjeta === 'DEBITO').length;

  const ventasPorProductoMap = {};
  detalles.forEach((d) => {
    const prod = productos.find((p) => p.idProducto === d.idProducto);
    const nombre = prod ? prod.nombre : `Producto #${d.idProducto}`;
    if (!ventasPorProductoMap[nombre]) {
      ventasPorProductoMap[nombre] = { nombre, cantidad: 0, ingresos: 0 };
    }
    ventasPorProductoMap[nombre].cantidad += Number(d.cantidad || 0);
    ventasPorProductoMap[nombre].ingresos += Number(d.subtotal || d.precioUnitario * d.cantidad || 0);
  });
  const rankingProductos = Object.values(ventasPorProductoMap).sort((a, b) => b.ingresos - a.ingresos);
  const maxIngresoProd = rankingProductos.length > 0 ? rankingProductos[0].ingresos : 1;

  const ventasPorRestauranteMap = {};
  detalles.forEach((d) => {
    const nombreRest = d.nombreRestaurante || 'FoodExpress Kitchen';
    if (!ventasPorRestauranteMap[nombreRest]) {
      ventasPorRestauranteMap[nombreRest] = { nombre: nombreRest, pedidosSet: new Set(), ingresos: 0 };
    }
    ventasPorRestauranteMap[nombreRest].pedidosSet.add(d.idPedido);
    ventasPorRestauranteMap[nombreRest].ingresos += Number(d.subtotal || d.precioUnitario * d.cantidad || 0);
  });
  const rankingRestaurantes = Object.values(ventasPorRestauranteMap).sort((a, b) => b.ingresos - a.ingresos);

  const estadosPosibles = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO'];
  const conteoEstados = estadosPosibles.map((est) => ({
    estado: est,
    cantidad: pedidos.filter((p) => p.estado === est).length
  }));

  // --- HANDLERS CRUD USUARIOS ---
  const handleSubmitUsuario = async (e) => {
    e.preventDefault();
    try {
      if (editUserId) {
        await api.actualizarUsuario(editUserId, {
          ...formUser,
          idUsuario: editUserId
        });
        setMsg('Usuario actualizado correctamente.');
      } else {
        await api.crearUsuario(formUser);
        setMsg('Usuario creado correctamente.');
      }
      resetFormUsuario();
      loadAll();
    } catch (err) {
      setMsg(err.message || 'Error al guardar el usuario.');
    }
  };

  const handleEditarUsuario = (u) => {
    setEditUserId(u.idUsuario);
    setFormUser({
      nombre: u.nombre || '',
      apellido: u.apellido || '',
      correo: u.correo || '',
      password: u.password || '',
      telefono: u.telefono || '',
      rol: u.rol || 'CLIENTE'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEliminarUsuario = async (u) => {
    if (currentUser && currentUser.idUsuario === u.idUsuario) {
      return alert('No puedes eliminar tu propio usuario administrador mientras tienes la sesión activa.');
    }
    if (!window.confirm(`¿Estás seguro de eliminar al usuario ${u.nombre} ${u.apellido}?`)) return;
    try {
      await api.eliminarUsuario(u.idUsuario);
      setMsg('Usuario eliminado correctamente.');
      loadAll();
    } catch {
      setMsg('No se pudo eliminar el usuario (puede tener pedidos asociados).');
    }
  };

  const resetFormUsuario = () => {
    setEditUserId(null);
    setFormUser({
      nombre: '',
      apellido: '',
      correo: '',
      password: '',
      telefono: '',
      rol: 'CLIENTE'
    });
  };

  // --- HANDLERS CRUD LOCALES / RESTAURANTES ---
  const handleSubmitRest = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        nombre: formRest.nombre.trim(),
        descripcion: formRest.descripcion.trim(),
        direccion: formRest.direccion.trim(),
        telefono: formRest.telefono.trim(),
        imagen: formRest.imagen.trim() || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',

        estado: formRest.estado
      };

      if (editRestId) {
        await api.actualizarRestaurante(editRestId, { ...payload, idRestaurante: editRestId });
        setMsg('Local actualizado correctamente.');
      } else {
        const creado = await api.crearRestaurante(payload);
        setMsg('Local creado correctamente.');
        if (creado?.idRestaurante) {
          setSelectedRestId(creado.idRestaurante);
        }
      }
      resetFormRest();
      loadAll();
    } catch {
      setMsg('Error al guardar el local.');
    }
  };

  const handleEditarRest = (e, r) => {
    e.stopPropagation();
    setEditRestId(r.idRestaurante);
    setFormRest({
      nombre: r.nombre || '',
      descripcion: r.descripcion || '',
      direccion: r.direccion || '',
      telefono: r.telefono || '',
      imagen: r.imagen || '',
      estado: r.estado !== false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEliminarRest = async (e, r) => {
    e.stopPropagation();
    if (!window.confirm(`¿Eliminar el local "${r.nombre}"?`)) return;
    try {
      await api.eliminarRestaurante(r.idRestaurante);
      if (selectedRestId === r.idRestaurante) {
        setSelectedRestId(null);
      }
      setMsg('Local eliminado correctamente.');
      loadAll();
    } catch {
      setMsg('No se pudo eliminar el local (verifica si tiene productos asociados).');
    }
  };

  const resetFormRest = () => {
    setEditRestId(null);
    setFormRest({
      nombre: '',
      descripcion: '',
      direccion: '',
      telefono: '',
      imagen: '',
      estado: true
    });
  };

  const handleSeleccionarLocal = (idRestaurante) => {
    setSelectedRestId(idRestaurante);
    setEditId(null);
    setFormProd({
      nombre: '',
      descripcion: '',
      precio: '',
      imagen: '',
      idCategoria: '',
      ingredientesTexto: ''
    });
  };

  // --- HANDLERS PRODUCTOS DEL LOCAL SELECCIONADO ---
  const handleSubmitProd = async (e) => {
    e.preventDefault();
    if (!selectedRestId) return alert('Selecciona primero un local.');
    const urlImagen = formProd.imagen.trim();
    if (urlImagen && !/^https?:\/\//i.test(urlImagen)) {
      return alert('La URL de la imagen debe comenzar con http:// o https://');
    }
    try {
      const payload = {
        nombre: formProd.nombre,
        descripcion: formProd.descripcion,
        precio: Number(formProd.precio),
        imagen: urlImagen || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800',

        disponible: true,
        idCategoria: Number(formProd.idCategoria || (categorias[0]?.idCategoria ?? 1)),
        idRestaurante: Number(selectedRestId)
      };

      let saved;
      if (editId) {
        saved = await api.actualizarProducto(editId, { ...payload, idProducto: editId });
        setMsg('Producto guardado');
      } else {
        saved = await api.crearProducto(payload);
        if (formProd.ingredientesTexto.trim()) {
          const nombresIng = formProd.ingredientesTexto.split(',').map((s) => s.trim()).filter(Boolean);
          for (const nom of nombresIng) {
            const ingCreado = await api.crearIngrediente({ nombre: nom, descripcion: 'Ingrediente agregado' });
            await api.crearProductoIngrediente({
              idProducto: saved.idProducto,
              idIngrediente: ingCreado.idIngrediente
            });
          }
        }
        setMsg('Producto guardado');
      }
      setEditId(null);
      setFormProd({ nombre: '', descripcion: '', precio: '', imagen: '', idCategoria: '', ingredientesTexto: '' });
      loadAll();
    } catch {
      setMsg('Error al guardar producto.');
    }
  };

  const handleEditProd = (p) => {
    setEditId(p.idProducto);
    setFormProd({
      nombre: p.nombre,
      descripcion: p.descripcion || '',
      precio: p.precio,
      imagen: p.imagen || '',
      idCategoria: p.idCategoria || '',
      ingredientesTexto: ''
    });
  };

  const handleDeleteProd = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try {
      await api.eliminarProducto(id);
      setMsg('Producto eliminado.');
      loadAll();
    } catch {
      setMsg('Error al eliminar producto.');
    }
  };

  const handleCrearCat = async (e) => {
    e.preventDefault();
    try {
      await api.crearCategoria({
        nombre: nuevaCat.nombre.trim(),
        descripcion: nuevaCat.descripcion.trim(),
        imagen: nuevaCat.imagen.trim() || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600'
      });
      setMsg('Categoría creada.');
      loadAll();
    } catch {
      setMsg('Error al crear categoría.');
    }
  };

  const usuariosFiltrados = filtroRol === 'TODOS'
    ? usuarios
    : usuarios.filter((u) => u.rol === filtroRol);

  const localActivo = restaurantes.find((r) => r.idRestaurante === selectedRestId);
  const productosDelLocal = selectedRestId
    ? productos.filter((p) => p.idRestaurante === selectedRestId)
    : [];

  return (
    <main className="container">
      <div className="section-head">
        <div>
          <span className="eyebrow">PANEL DE ADMINISTRACIÓN</span>
          <h2 style={{ marginBottom: 0 }}>Control General FoodExpress</h2>
        </div>

        {/* Navegación por pestañas */}
        <div className="filter-bar">
          <button
            type="button"
            className={`chip ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => { setActiveTab('dashboard'); setMsg(''); }}
          >
            Dashboard de Ventas
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'usuarios' ? 'active' : ''}`}
            onClick={() => { setActiveTab('usuarios'); setMsg(''); }}
          >
            Usuarios ({usuarios.length})
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'catalogo' ? 'active' : ''}`}
            onClick={() => { setActiveTab('catalogo'); setMsg(''); }}
          >
            Locales y Productos ({restaurantes.length})
          </button>
        </div>
      </div>

      {msg && <p className="notice">{msg}</p>}

      {/* =====================================================================
          PESTAÑA 1: DASHBOARD DE VENTAS
         ===================================================================== */}
      {activeTab === 'dashboard' && (
        <div className="dashboard-wrapper">
          <div className="kpi-grid">
            <div className="kpi-card kpi-highlight">
              <span className="kpi-label">INGRESOS TOTALES</span>
              <strong className="kpi-value">${totalIngresos.toLocaleString('es-CL')}</strong>
              <small>{pagos.length} pagos aprobados con tarjeta</small>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">PEDIDOS TOTALES</span>
              <strong className="kpi-value">{totalPedidos}</strong>
              <small>Órdenes procesadas</small>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">TICKET PROMEDIO</span>
              <strong className="kpi-value">${ticketPromedio.toLocaleString('es-CL')}</strong>
              <small>Promedio por compra</small>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">USUARIOS REGISTRADOS</span>
              <strong className="kpi-value">{usuarios.length}</strong>
              <small>{totalClientes} Clientes · {totalAdmins} Admins</small>
            </div>
          </div>

          <div className="dashboard-two-cols">
            <div className="card">
              <h4>Ventas por Tipo de Tarjeta</h4>
              <div className="stat-row">
                <div>
                  <strong>Tarjeta de Crédito</strong>
                  <small style={{ display: 'block', color: '#7a7269' }}>{cantCredito} transacciones</small>
                </div>
                <b style={{ color: '#24221f', fontSize: 18 }}>${ventasCredito.toLocaleString('es-CL')}</b>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill dark"
                  style={{ width: `${totalIngresos > 0 ? (ventasCredito / totalIngresos) * 100 : 0}%` }}
                />
              </div>

              <div className="stat-row" style={{ marginTop: 18 }}>
                <div>
                  <strong>Tarjeta de Débito</strong>
                  <small style={{ display: 'block', color: '#7a7269' }}>{cantDebito} transacciones</small>
                </div>
                <b style={{ color: '#e85d2a', fontSize: 18 }}>${ventasDebito.toLocaleString('es-CL')}</b>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill orange"
                  style={{ width: `${totalIngresos > 0 ? (ventasDebito / totalIngresos) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div className="card">
              <h4>Estado de los Pedidos</h4>
              <div className="status-grid">
                {conteoEstados.map((item) => (
                  <div key={item.estado} className="status-box">
                    <span className="status-count">{item.cantidad}</span>
                    <small>{item.estado.replace('_', ' ')}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="dashboard-two-cols">
            <div className="card">
              <h4>Productos Más Vendidos</h4>
              {rankingProductos.length === 0 ? (
                <p style={{ color: '#7a7269' }}>Aún no hay ventas registradas para calcular el ranking.</p>
              ) : (
                rankingProductos.map((item, idx) => (
                  <div key={item.nombre} style={{ marginBottom: 14 }}>
                    <div className="stat-row">
                      <span><b>#{idx + 1}</b> {item.nombre} <small style={{ color: '#7a7269' }}>({item.cantidad} unid.)</small></span>
                      <b>${item.ingresos.toLocaleString('es-CL')}</b>
                    </div>
                    <div className="progress-bar-bg">
                      <div
                        className="progress-bar-fill orange"
                        style={{ width: `${(item.ingresos / maxIngresoProd) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="card">
              <h4>Ventas por Restaurante</h4>
              {rankingRestaurantes.length === 0 ? (
                <p style={{ color: '#7a7269' }}>Sin datos de ventas por restaurante aún.</p>
              ) : (
                rankingRestaurantes.map((rest) => (
                  <div key={rest.nombre} className="stat-row" style={{ padding: '12px 0', borderBottom: '1px solid #f0e8df' }}>
                    <div>
                      <strong>{rest.nombre}</strong>
                      <small style={{ display: 'block', color: '#7a7269' }}>{rest.pedidosSet.size} pedido(s) atendido(s)</small>
                    </div>
                    <b style={{ color: '#1b6b3a', fontSize: 17 }}>${rest.ingresos.toLocaleString('es-CL')}</b>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card" style={{ marginTop: 20 }}>
            <h4>Últimos Pagos con Tarjeta</h4>
            {pagos.length === 0 ? (
              <p style={{ color: '#7a7269' }}>No se han registrado pagos con tarjeta todavía.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>ID Pago</th>
                      <th>Pedido</th>
                      <th>Titular</th>
                      <th>Tipo</th>
                      <th>Tarjeta</th>
                      <th>Monto</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...pagos].reverse().map((pg) => (
                      <tr key={pg.idPago}>
                        <td>#{pg.idPago}</td>
                        <td>Pedido #{pg.idPedido}</td>
                        <td>{pg.titularTarjeta || 'CLIENTE'}</td>
                        <td>{pg.tipoTarjeta || 'TARJETA'}</td>
                        <td>•••• {pg.ultimosDigitos || '****'}</td>
                        <td><b>${Number(pg.monto).toLocaleString('es-CL')}</b></td>
                        <td><span className="badge-status">{pg.estado}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 2: CRUD DE USUARIOS
         ===================================================================== */}
      {activeTab === 'usuarios' && (
        <div>
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ marginTop: 0 }}>
              {editUserId ? `Editando Usuario #${editUserId}` : 'Crear Nuevo Usuario (Cliente o Administrador)'}
            </h3>
            <form onSubmit={handleSubmitUsuario} className="admin-form" style={{ padding: 0 }}>
              <input
                type="text"
                placeholder="Nombre"
                value={formUser.nombre}
                onChange={(e) => setFormUser({ ...formUser, nombre: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Apellido"
                value={formUser.apellido}
                onChange={(e) => setFormUser({ ...formUser, apellido: e.target.value })}
                required
              />
              <input
                type="email"
                placeholder="Correo electrónico"
                value={formUser.correo}
                onChange={(e) => setFormUser({ ...formUser, correo: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Teléfono (ej: +56912345678)"
                value={formUser.telefono}
                onChange={(e) => setFormUser({ ...formUser, telefono: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder="Contraseña"
                value={formUser.password}
                onChange={(e) => setFormUser({ ...formUser, password: e.target.value })}
                required
              />
              <select
                value={formUser.rol}
                onChange={(e) => setFormUser({ ...formUser, rol: e.target.value })}
                required
              >
                <option value="CLIENTE">Rol: CLIENTE</option>
                <option value="ADMIN">Rol: ADMINISTRADOR (ADMIN)</option>
              </select>

              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
                <button type="submit">
                  {editUserId ? 'Actualizar Usuario' : 'Guardar Nuevo Usuario'}
                </button>
                {editUserId && (
                  <button type="button" className="remove" onClick={resetFormUsuario}>
                    Cancelar edición
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="section-head">
            <h3 style={{ margin: 0 }}>Usuarios Registrados ({usuariosFiltrados.length})</h3>
            <div className="filter-bar">
              <button
                type="button"
                className={`chip ${filtroRol === 'TODOS' ? 'active' : ''}`}
                onClick={() => setFiltroRol('TODOS')}
              >
                Todos ({usuarios.length})
              </button>
              <button
                type="button"
                className={`chip ${filtroRol === 'ADMIN' ? 'active' : ''}`}
                onClick={() => setFiltroRol('ADMIN')}
              >
                Administradores ({totalAdmins})
              </button>
              <button
                type="button"
                className={`chip ${filtroRol === 'CLIENTE' ? 'active' : ''}`}
                onClick={() => setFiltroRol('CLIENTE')}
              >
                Clientes ({totalClientes})
              </button>
            </div>
          </div>

          <div className="admin-list">
            {usuariosFiltrados.map((u) => (
              <div key={u.idUsuario}>
                <div>
                  <b>{u.nombre} {u.apellido}</b> — {u.correo}
                  <small style={{ display: 'block', color: '#7a7269' }}>
                    Tel: {u.telefono || 'Sin teléfono'} | ID: #{u.idUsuario}
                  </small>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className={u.rol === 'ADMIN' ? 'role-pill' : 'badge-status'}>
                    {u.rol}
                  </span>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => handleEditarUsuario(u)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="remove"
                    onClick={() => handleEliminarUsuario(u)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 3: CRUD DE LOCALES Y PRODUCTOS DEL LOCAL SELECCIONADO
         ===================================================================== */}
      {activeTab === 'catalogo' && (
        <div>
          {/* 1. Formulario CRUD de Locales / Restaurantes */}
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ marginTop: 0 }}>
              {editRestId ? `Editando Local #${editRestId}` : 'Crear Nuevo Local / Restaurante'}
            </h3>
            <form onSubmit={handleSubmitRest} className="admin-form" style={{ padding: 0 }}>
              <input
                type="text"
                placeholder="Nombre del local (ej: FoodExpress Kitchen)"
                value={formRest.nombre}
                onChange={(e) => setFormRest({ ...formRest, nombre: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Dirección (ej: Av. Principal 1234)"
                value={formRest.direccion}
                onChange={(e) => setFormRest({ ...formRest, direccion: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Teléfono (ej: +56223456789)"
                value={formRest.telefono}
                onChange={(e) => setFormRest({ ...formRest, telefono: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Descripción del local"
                value={formRest.descripcion}
                onChange={(e) => setFormRest({ ...formRest, descripcion: e.target.value })}
                required

              />
              <input
                type="text"
                placeholder="URL de Imagen del local"
                value={formRest.imagen}
                onChange={(e) => setFormRest({ ...formRest, imagen: e.target.value })}
              />
              <select
                value={formRest.estado ? 'true' : 'false'}
                onChange={(e) => setFormRest({ ...formRest, estado: e.target.value === 'true' })}
              >
                <option value="true">Estado: ACTIVO / ABIERTO</option>
                <option value="false">Estado: INACTIVO / CERRADO</option>
              </select>

              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
                <button type="submit">
                  {editRestId ? 'Actualizar Local' : 'Crear Local'}
                </button>
                {editRestId && (
                  <button type="button" className="remove" onClick={resetFormRest}>
                    Cancelar edición
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* 2. Selector de Locales (Haz clic en un local para ver/gestionar su carta) */}
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ marginBottom: 6 }}>Locales Registrados (Selecciona un local para revisar sus productos)</h3>
            <p style={{ color: '#7a7269', marginTop: 0, marginBottom: 16 }}>
              Haz clic sobre la tarjeta de un local para desplegar su menú y administrar sus productos.
            </p>

            <div className="locales-grid">
              {restaurantes.map((r) => {
                const isSelected = selectedRestId === r.idRestaurante;
                const cantProductos = productos.filter((p) => p.idRestaurante === r.idRestaurante).length;

                return (
                  <div
                    key={r.idRestaurante}
                    onClick={() => handleSeleccionarLocal(r.idRestaurante)}
                    className={`local-card ${isSelected ? 'selected' : ''}`}
                  >
                    <div className="local-card-header">
                      <div>
                        <span className="eyebrow">LOCAL #{r.idRestaurante}</span>
                        <h4 style={{ margin: '4px 0' }}>{r.nombre}</h4>
                      </div>
                      <span className={r.estado !== false ? 'badge-status' : 'role-pill'}>
                        {r.estado !== false ? 'ABIERTO' : 'CERRADO'}
                      </span>
                    </div>

                    <p style={{ margin: '6px 0', fontSize: 14, color: '#5c544d' }}>
                      {r.direccion || 'Sin dirección'} {r.telefono ? `· ${r.telefono}` : ''}
                    </p>
                    <small style={{ color: '#e85d2a', fontWeight: 700 }}>
                      {cantProductos} producto(s) en carta {isSelected ? '· REVISANDO ESTE LOCAL' : ''}
                    </small>

                    <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={(e) => handleEditarRest(e, r)}
                      >
                        Editar Local
                      </button>
                      <button
                        type="button"
                        className="remove"
                        onClick={(e) => handleEliminarRest(e, r)}
                      >
                        Eliminar Local
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Despliegue de Productos del Local Seleccionado */}
          {localActivo && (
            <div className="local-products-section">
              <div className="section-head" style={{ borderBottom: '2px solid #f0e6da', paddingBottom: 14 }}>
                <div>
                  <span className="eyebrow">REVISANDO LOCAL SELECCIONADO</span>
                  <h3 style={{ margin: '4px 0 0', fontSize: 24 }}>
                    Carta de: {localActivo.nombre} ({productosDelLocal.length} productos)
                  </h3>
                </div>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setSelectedRestId(null)}
                >
                  Cerrar vista del local
                </button>
              </div>

              {/* Formulario para agregar/editar productos en ESTE local */}
              <div className="card" style={{ marginBottom: 20 }}>
                <h4 style={{ marginTop: 0 }}>
                  {editId ? `Editando producto en ${localActivo.nombre}` : `Agregar producto a ${localActivo.nombre}`}
                </h4>
                <form onSubmit={handleSubmitProd} className="admin-form" style={{ padding: 0 }}>
                  <input
                    type="text"
                    placeholder="Nombre del producto"
                    value={formProd.nombre}
                    onChange={(e) => setFormProd({ ...formProd, nombre: e.target.value })}
                    required
                  />
                  <input
                    type="number"
                    placeholder="Precio (ej: 6990)"
                    value={formProd.precio}
                    onChange={(e) => setFormProd({ ...formProd, precio: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Descripción"
                    value={formProd.descripcion}
                    onChange={(e) => setFormProd({ ...formProd, descripcion: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    placeholder="URL Imagen"
                    value={formProd.imagen}
                    onChange={(e) => setFormProd({ ...formProd, imagen: e.target.value })}
                  />
                  {formProd.imagen.trim() && (
                    <img
                      src={formProd.imagen.trim()}
                      alt="Vista previa"
                      className="preview-img"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      onLoad={(e) => { e.currentTarget.style.display = 'block'; }}
                    />
                  )}

                  <select
                    value={formProd.idCategoria}
                    onChange={(e) => setFormProd({ ...formProd, idCategoria: e.target.value })}
                  >
                    <option value="">-- Seleccionar Categoría --</option>
                    {categorias.map((c) => (
                      <option key={c.idCategoria} value={c.idCategoria}>{c.nombre}</option>
                    ))}
                  </select>

                  {!editId ? (
                    <input
                      type="text"
                      placeholder="Ingredientes separados por coma (ej: Pan brioche, Carne 180g)"
                      value={formProd.ingredientesTexto}
                      onChange={(e) => setFormProd({ ...formProd, ingredientesTexto: e.target.value })}
                    />
                  ) : (
                    <input
                      type="text"
                      value={`Local asignado: ${localActivo.nombre}`}
                      disabled
                    />
                  )}

                  <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
                    <button type="submit">
                      {editId ? 'Actualizar Producto' : `Guardar en ${localActivo.nombre}`}
                    </button>
                    {editId && (
                      <button
                        type="button"
                        className="remove"
                        onClick={() => {
                          setEditId(null);
                          setFormProd({ nombre: '', descripcion: '', precio: '', imagen: '', idCategoria: '', ingredientesTexto: '' });
                        }}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* Lista de productos del local con formato limpio y botones Editar / Eliminar */}
              {productosDelLocal.length === 0 ? (
                <div className="empty-box">
                  <p style={{ margin: 0, color: '#7a7269' }}>
                    Este local aún no tiene productos registrados. Usa el formulario de arriba para agregar el primero.
                  </p>
                </div>
              ) : (
                <div className="admin-list">
                  {productosDelLocal.map((p) => (
                    <div key={p.idProducto}>
                      <div>
                        <b>{p.nombre}</b> — ${Number(p.precio).toLocaleString('es-CL')}
                        <small style={{ display: 'block', color: '#7a7269' }}>{p.descripcion}</small>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="btn-outline" onClick={() => handleEditProd(p)}>Editar</button>
                        <button type="button" className="remove" onClick={() => handleDeleteProd(p.idProducto)}>Eliminar</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. Gestión rápida de Categorías */}
          <div style={{ marginTop: 32 }}>
            <form onSubmit={handleCrearCat} className="mini-card" style={{ maxWidth: 520 }}>
              <h4>Crear Nueva Categoría de Productos</h4>
              <input
                type="text"
                placeholder="Nombre categoría (ej: Sushi, Postres)"
                value={nuevaCat.nombre}
                onChange={(e) => setNuevaCat({ ...nuevaCat, nombre: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Descripción"
                value={nuevaCat.descripcion}
                onChange={(e) => setNuevaCat({ ...nuevaCat, descripcion: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="URL de imagen de la categoría (https://...)"
                value={nuevaCat.imagen}
                onChange={(e) => setNuevaCat({ ...nuevaCat, imagen: e.target.value })}
              />

              <button type="submit">Agregar Categoría</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}