import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useShop } from '../context/ShopContext';

export default function Pedidos() {
  const { user } = useShop();
  const [pedidos, setPedidos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [error, setError] = useState('');

  const loadData = () => {
    Promise.all([api.getPedidos(), api.getUsuarios(), api.getPagos()])
      .then(([peds, users, pags]) => {
        setPedidos(peds || []);
        setUsuarios(users || []);
        setPagos(pags || []);
      })
      .catch(() => setError('No se pudo conectar con el backend.'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const getUserName = (idUsuario) => {
    const u = usuarios.find((x) => x.idUsuario === idUsuario);
    return u ? `${u.nombre} ${u.apellido} (${u.correo})` : `Usuario #${idUsuario}`;
  };

  const getPagoInfo = (idPedido) => {
    const pago = pagos.find((x) => x.idPedido === idPedido);
    if (!pago) return 'Pago con Tarjeta';
    const tipo = pago.tipoTarjeta ? `(${pago.tipoTarjeta})` : '';
    const digitos = pago.ultimosDigitos ? `•••• ${pago.ultimosDigitos}` : '';
    return `Tarjeta ${tipo} ${digitos} - ${pago.estado}`;
  };

  const cambiarEstado = async (pedido, nuevoEstado) => {
    try {
      await api.actualizarPedido(pedido.idPedido, { ...pedido, estado: nuevoEstado });
      loadData();
    } catch {
      setError('Error al actualizar el estado del pedido.');
    }
  };

  const visiblePedidos = user?.rol === 'CLIENTE'
    ? pedidos.filter((p) => p.idUsuario === user.idUsuario)
    : pedidos;

  return (
    <main className="container">
      <span className="eyebrow">
        {user?.rol === 'ADMIN' ? 'GESTIÓN DE PEDIDOS (ADMIN)' : 'MIS PEDIDOS'}
      </span>
      <h2>{user?.rol === 'ADMIN' ? 'Todos los pedidos recibidos' : 'Historial de pedidos'}</h2>
      {error && <p className="notice">{error}</p>}
      {visiblePedidos.length === 0 && !error ? (
        <p>Aún no hay pedidos registrados.</p>
      ) : (
        <div className="admin-list">
          {visiblePedidos.map((p) => (
            <div key={p.idPedido}>
              <div>
                <b>Pedido #{p.idPedido}</b> — Total: ${Number(p.total).toLocaleString('es-CL')}
                <small style={{ display: 'block', color: '#7a7269' }}>
                  Cliente: {getUserName(p.idUsuario)} | Fecha: {p.fechaPedido ? new Date(p.fechaPedido).toLocaleString('es-CL') : 'Reciente'}
                </small>
                <small style={{ display: 'block', color: '#1b6b3a', fontWeight: 600, marginTop: 2 }}>
                  Pago: {getPagoInfo(p.idPedido)}
                </small>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {user?.rol === 'ADMIN' ? (
                  <select
                    value={p.estado}
                    onChange={(e) => cambiarEstado(p, e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ddd' }}
                  >
                    <option value="CONFIRMADO">CONFIRMADO</option>
                    <option value="EN_PREPARACION">EN PREPARACIÓN</option>
                    <option value="EN_CAMINO">EN CAMINO</option>
                    <option value="ENTREGADO">ENTREGADO</option>
                  </select>
                ) : (
                  <span className="badge-status">{p.estado}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}