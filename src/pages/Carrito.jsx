import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { api } from '../services/api';

const DEFAULT_IMG = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700';

export default function Carrito() {
  const { cart, remove, change, clearCart, total, user, loginUser } = useShop();
  const [cliente, setCliente] = useState({
    nombre: '',
    apellido: '',
    correo: '',
    telefono: '',
    calle: '',
    numero: '',
    comuna: '',
    referencia: '',
    metodoPago: 'TARJETA',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (user) {
      setCliente((prev) => ({
        ...prev,
        nombre: user.nombre || '',
        apellido: user.apellido || '',
        correo: user.correo || '',
        telefono: user.telefono || '',
      }));
    }
  }, [user]);

  const handleConfirmarPedido = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      let usuarioActivo = user;
      if (!usuarioActivo) {
        const usuariosExistentes = await api.getUsuarios().catch(() => []);
        usuarioActivo = usuariosExistentes.find(
          (u) => u.correo && u.correo.toLowerCase() === cliente.correo.toLowerCase()
        );
        if (!usuarioActivo) {
          usuarioActivo = await api.crearUsuario({
            nombre: cliente.nombre,
            apellido: cliente.apellido,
            correo: cliente.correo,
            password: 'cliente123',
            telefono: cliente.telefono,
            rol: 'CLIENTE',
          });
        }
        loginUser(usuarioActivo);
      }

      const direccion = await api.crearDireccion({
        calle: cliente.calle,
        numero: cliente.numero,
        comuna: cliente.comuna,
        referencia: cliente.referencia,
        idUsuario: usuarioActivo.idUsuario,
      });

      const pedido = await api.crearPedido({
        total: total,
        estado: 'CONFIRMADO',
        idUsuario: usuarioActivo.idUsuario,
        idDireccion: direccion.idDireccion,
        idRestaurante: cart[0]?.idRestaurante || 1,
      });

      for (const item of cart) {
        await api.crearDetallePedido({
          cantidad: item.cantidad,
          precioUnitario: Number(item.precio),
          subtotal: Number(item.precio) * item.cantidad,
          idPedido: pedido.idPedido,
          idProducto: item.idProducto,
        });
      }

      await api.crearPago({
        metodoPago: cliente.metodoPago,
        monto: total,
        estado: 'PAGADO',
        idPedido: pedido.idPedido,
      });

      clearCart();
      setFeedback({
        type: 'ok',
        text: `¡Pedido #${pedido.idPedido} confirmado y guardado en la base de datos!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: 'No se pudo procesar el pedido en el backend: ' + err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container">
      <span className="eyebrow">TU PEDIDO</span>
      <h2>Carrito de compras</h2>

      {feedback && (
        <p className="notice" style={{ background: feedback.type === 'ok' ? '#e6f7ed' : '#fff0e8', color: feedback.type === 'ok' ? '#1b6b3a' : '#99401f' }}>
          {feedback.text}
        </p>
      )}

      {cart.length === 0 ? (
        <div>
          <p>Tu carrito está vacío. Agrega algo del menú.</p>
          <Link className="primary" to="/productos">Ir al Menú</Link>
        </div>
      ) : (
        <>
          <div className="cart-list">
            {cart.map((p) => (
              <div className="cart-item" key={p.idProducto}>
                <img
                  src={p.imagen || DEFAULT_IMG}
                  alt={p.nombre}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_IMG;
                  }}
                />
                <div className="grow">
                  <b>{p.nombre}</b>
                  <p>${Number(p.precio).toLocaleString('es-CL')}</p>
                </div>
                <input
                  type="number"
                  min="1"
                  value={p.cantidad}
                  onChange={(e) => change(p.idProducto, Number(e.target.value))}
                />
                <button className="remove" onClick={() => remove(p.idProducto)}>
                  Quitar
                </button>
              </div>
            ))}
          </div>

          <h3 className="total">Total: ${total.toLocaleString('es-CL')}</h3>

          <form className="admin-form" style={{ marginTop: 24 }} onSubmit={handleConfirmarPedido}>
            <h3 style={{ gridColumn: '1 / -1', margin: 0 }}>
              Datos de entrega y pago {user ? `(Sesión: ${user.nombre} ${user.apellido})` : ''}
            </h3>
            <input
              placeholder="Nombre"
              required
              value={cliente.nombre}
              onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
            />
            <input
              placeholder="Apellido"
              required
              value={cliente.apellido}
              onChange={(e) => setCliente({ ...cliente, apellido: e.target.value })}
            />
            <input
              type="email"
              placeholder="Correo electrónico"
              required
              value={cliente.correo}
              onChange={(e) => setCliente({ ...cliente, correo: e.target.value })}
            />
            <input
              placeholder="Teléfono"
              required
              value={cliente.telefono}
              onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })}
            />
            <input
              placeholder="Calle"
              required
              value={cliente.calle}
              onChange={(e) => setCliente({ ...cliente, calle: e.target.value })}
            />
            <input
              placeholder="Número"
              required
              value={cliente.numero}
              onChange={(e) => setCliente({ ...cliente, numero: e.target.value })}
            />
            <input
              placeholder="Comuna"
              required
              value={cliente.comuna}
              onChange={(e) => setCliente({ ...cliente, comuna: e.target.value })}
            />
            <input
              placeholder="Referencia (depto, timbre, etc.)"
              value={cliente.referencia}
              onChange={(e) => setCliente({ ...cliente, referencia: e.target.value })}
            />
            <select
              value={cliente.metodoPago}
              onChange={(e) => setCliente({ ...cliente, metodoPago: e.target.value })}
            >
              <option value="TARJETA">Tarjeta Débito / Crédito</option>
              <option value="TRANSFERENCIA">Transferencia Bancaria</option>
              <option value="EFECTIVO">Efectivo al recibir</option>
            </select>
            <button className="primary" type="submit" disabled={submitting}>
              {submitting ? 'Procesando pedido...' : 'Confirmar y pagar pedido'}
            </button>
          </form>
        </>
      )}
    </main>
  );
}
