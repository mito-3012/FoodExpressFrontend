import React, { useState, useEffect } from 'react';
import { useShop, MAX_POR_PRODUCTO } from '../context/ShopContext';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function Carrito() {
  const { cart, removeFromCart, updateQuantity, clearCart, user } = useShop();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nombre: user?.nombre || '',
    apellido: user?.apellido || '',
    correo: user?.correo || user?.email || '',
    telefono: user?.telefono || '',
    calle: '',
    numero: '',
    comuna: '',
    referencia: '',
    metodoPago: ''
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        nombre: user.nombre || prev.nombre,
        apellido: user.apellido || prev.apellido,
        correo: user.correo || user.email || prev.correo,
        telefono: user.telefono || prev.telefono
      }));
    }
  }, [user]);

  const [tarjeta, setTarjeta] = useState({
    tipo: 'CREDITO',
    numero: '',
    titular: '',
    expiracion: '',
    cvv: ''
  });

  const [loading, setLoading] = useState(false);

  const total = cart.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const handleNumeroTarjeta = (e) => {
    let val = e.target.value.replace(/\D/g, '').substring(0, 16);
    val = val.replace(/(\d{4})(?=\d)/g, '$1 ');
    setTarjeta({ ...tarjeta, numero: val });
  };

  const handleExpiracion = (e) => {
    let val = e.target.value.replace(/\D/g, '').substring(0, 4);
    if (val.length >= 3) {
      val = `${val.substring(0, 2)}/${val.substring(2, 4)}`;
    }
    setTarjeta({ ...tarjeta, expiracion: val });
  };

  const validarFechaTarjeta = (exp) => {
    if (!/^\d{2}\/\d{2}$/.test(exp)) return false;
    const [mesStr, anioStr] = exp.split('/');
    const mes = parseInt(mesStr, 10);
    const anio = 2000 + parseInt(anioStr, 10);

    if (mes < 1 || mes > 12) return false;

    const hoy = new Date();
    const anioActual = hoy.getFullYear();
    const mesActual = hoy.getMonth() + 1;

    if (anio < anioActual) return false;
    if (anio === anioActual && mes < mesActual) return false;

    return true;
  };

  const handlePagar = async (e) => {
    e.preventDefault();
    if (!user) return alert('Debes iniciar sesión para realizar un pedido');
    if (cart.length === 0) return alert('El carrito está vacío');
    if (cart.some((item) => item.cantidad > MAX_POR_PRODUCTO)) {
      return alert(`Máximo ${MAX_POR_PRODUCTO} unidades por producto. Ajusta las cantidades del carrito.`);
    }

    if (form.metodoPago !== 'TARJETA') return alert('Selecciona Tarjeta Débito / Crédito');

    const numLimpio = tarjeta.numero.replace(/\s/g, '');
    if (numLimpio.length < 16 || !tarjeta.titular.trim() || tarjeta.cvv.length < 3) {
      return alert('Por favor completa todos los datos de la tarjeta correctamente.');
    }

    if (!validarFechaTarjeta(tarjeta.expiracion)) {
      return alert('Fecha de vencimiento inválida o tarjeta vencida (usa formato MM/AA vigente).');
    }

    setLoading(true);
    try {
      const restaurantes = await api.getRestaurantes();

      // 1. Crear Dirección
      const dirRes = await api.crearDireccion({
        idUsuario: user.idUsuario,
        calle: form.calle,
        numero: form.numero,
        comuna: form.comuna,
        referencia: form.referencia
      });

      // 2. Crear Pedido
      const pedRes = await api.crearPedido({
        idUsuario: user.idUsuario,
        idDireccion: dirRes.idDireccion,
        estado: 'CONFIRMADO',
        total: total
      });

      // 3. Crear Detalles del Pedido incluyendo el nombre del restaurante
      for (const item of cart) {
        const rest = (restaurantes || []).find((r) => r.idRestaurante === item.idRestaurante);
        const nombreRest = rest ? rest.nombre : 'FoodExpress Kitchen';

        await api.crearDetallePedido({
          idPedido: pedRes.idPedido,
          idProducto: item.idProducto,
          cantidad: item.cantidad,
          precioUnitario: item.precio,
          subtotal: item.precio * item.cantidad,
          nombreRestaurante: nombreRest
        });
      }

      // 4. Registrar Pago con Tarjeta
      await api.crearPago({
        idPedido: pedRes.idPedido,
        metodo: 'TARJETA',
        tipoTarjeta: tarjeta.tipo,
        titularTarjeta: tarjeta.titular.toUpperCase(),
        ultimosDigitos: numLimpio.slice(-4),
        estado: 'APROBADO',
        monto: total
      });

      clearCart();
      alert('¡Pago con tarjeta aprobado y pedido confirmado!');
      navigate('/pedidos');
    } catch (error) {
      console.error(error);
      alert(error.message || 'Error al procesar el pago con tarjeta.');
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="container" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
        <h2>Tu carrito está vacío</h2>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <h2>Tu Carrito</h2>

      {/* Lista de productos */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        {cart.map((item) => (
          <div key={item.idProducto} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid #eee' }}>
            <div>
              <strong>{item.nombre}</strong>
              <p style={{ margin: 0, color: '#666' }}>${Number(item.precio).toLocaleString('es-CL')} c/u</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button type="button" className="btn-outline" onClick={() => updateQuantity(item.idProducto, item.cantidad - 1)}>-</button>
              <span>{item.cantidad}</span>
              <button
                  type="button"
                  className="btn-outline"
                  disabled={item.cantidad >= MAX_POR_PRODUCTO}
                  title={item.cantidad >= MAX_POR_PRODUCTO ? `Máximo ${MAX_POR_PRODUCTO} por producto` : ''}
                  onClick={() => updateQuantity(item.idProducto, item.cantidad + 1)}
              >
                +
              </button>
              {item.cantidad >= MAX_POR_PRODUCTO && (
                  <small style={{ color: '#99401f', fontWeight: 600 }}>Máx. {MAX_POR_PRODUCTO}</small>
              )}

              <button type="button" className="btn-danger" onClick={() => removeFromCart(item.idProducto)}>Eliminar</button>
            </div>
          </div>
        ))}
        <h3 style={{ textAlign: 'right', marginTop: '1rem' }}>Total: ${total.toLocaleString('es-CL')}</h3>
      </div>

      {/* Formulario a la izquierda y Simulación de Tarjeta al lado */}
      <div className="checkout-layout">
        <div className="card checkout-form-card">
          <h3>Datos de entrega y pago {user ? `(Sesión: ${user.nombre} ${user.apellido})` : ''}</h3>
          <form onSubmit={handlePagar} className="checkout-grid">
            <input type="text" placeholder="Nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
            <input type="text" placeholder="Apellido" value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} required />
            <input type="email" placeholder="Correo" value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} required />
            <input type="text" placeholder="Teléfono" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} required />
            <input type="text" placeholder="Calle" value={form.calle} onChange={(e) => setForm({ ...form, calle: e.target.value })} required />
            <input type="text" placeholder="Número" value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} required />
            <input type="text" placeholder="Comuna" value={form.comuna} onChange={(e) => setForm({ ...form, comuna: e.target.value })} required />
            <input type="text" placeholder="Referencia (depto, timbre, etc.)" value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} />

            <select
              value={form.metodoPago}
              onChange={(e) => setForm({ ...form, metodoPago: e.target.value })}
              required
            >
              <option value="">-- Selecciona método de pago --</option>
              <option value="TARJETA">Tarjeta Débito / Crédito</option>
            </select>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Procesando pago...' : 'Confirmar y pagar pedido'}
            </button>
          </form>
        </div>

        {/* Simulación de Tarjeta desplegada al lado */}
        {form.metodoPago === 'TARJETA' && (
          <div className="card card-simulation-panel">
            <h3>Pago con Tarjeta</h3>

            <div className={`credit-card-mockup ${tarjeta.tipo === 'DEBITO' ? 'debit-theme' : 'credit-theme'}`}>
              <div className="card-top">
                <span className="card-chip"></span>
                <span className="card-type-badge">{tarjeta.tipo === 'DEBITO' ? 'DÉBITO' : 'CRÉDITO'}</span>
              </div>
              <div className="card-number-display">
                {tarjeta.numero || '•••• •••• •••• ••••'}
              </div>
              <div className="card-bottom">
                <div>
                  <small>TITULAR</small>
                  <div>{tarjeta.titular.toUpperCase() || 'NOMBRE APELLIDO'}</div>
                </div>
                <div>
                  <small>VENCE</small>
                  <div>{tarjeta.expiracion || 'MM/AA'}</div>
                </div>
              </div>
            </div>

            <div className="card-inputs">
              <select
                value={tarjeta.tipo}
                onChange={(e) => setTarjeta({ ...tarjeta, tipo: e.target.value })}
              >
                <option value="CREDITO">Tarjeta de Crédito</option>
                <option value="DEBITO">Tarjeta de Débito</option>
              </select>

              <input
                type="text"
                placeholder="Número de tarjeta (16 dígitos)"
                value={tarjeta.numero}
                onChange={handleNumeroTarjeta}
                maxLength={19}
                required
              />

              <input
                type="text"
                placeholder="Nombre del titular"
                value={tarjeta.titular}
                onChange={(e) => setTarjeta({ ...tarjeta, titular: e.target.value })}
                required
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <input
                  type="text"
                  placeholder="MM/AA"
                  value={tarjeta.expiracion}
                  onChange={handleExpiracion}
                  maxLength={5}
                  required
                />
                <input
                  type="password"
                  placeholder="CVV"
                  value={tarjeta.cvv}
                  onChange={(e) => setTarjeta({ ...tarjeta, cvv: e.target.value.replace(/\D/g, '').substring(0, 4) })}
                  maxLength={4}
                  required
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}