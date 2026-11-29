import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useShop } from '../context/ShopContext';

export default function Auth() {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [loginForm, setLoginForm] = useState({ correo: '', password: '' });
  const [regForm, setRegForm] = useState({
    nombre: '',
    apellido: '',
    correo: '',
    password: '',
    telefono: '',
    rol: 'CLIENTE',
  });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const { loginUser } = useShop();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const usuarios = await api.getUsuarios();
      const found = usuarios.find(
        (u) =>
          u.correo?.toLowerCase() === loginForm.correo.trim().toLowerCase() &&
          u.password === loginForm.password
      );
      if (!found) {
        setMsg({ type: 'err', text: 'Correo o contraseña incorrectos. Si no tienes cuenta, regístrate en la pestaña "Crear Usuario".' });
        return;
      }
      loginUser(found);
      if (found.rol === 'ADMIN') {
        navigate('/admin-productos');
      } else {
        navigate('/productos');
      }
    } catch {
      setMsg({ type: 'err', text: 'No se pudo conectar con el backend en http://localhost:8080/api.' });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const usuarios = await api.getUsuarios().catch(() => []);
      if (usuarios.some((u) => u.correo?.toLowerCase() === regForm.correo.trim().toLowerCase())) {
        setMsg({ type: 'err', text: 'Ya existe un usuario registrado con ese correo.' });
        return;
      }
      const nuevo = await api.crearUsuario({
        nombre: regForm.nombre.trim(),
        apellido: regForm.apellido.trim(),
        correo: regForm.correo.trim(),
        password: regForm.password,
        telefono: regForm.telefono.trim(),
        rol: regForm.rol,
      });
      loginUser(nuevo);
      if (nuevo.rol === 'ADMIN') {
        navigate('/admin-productos');
      } else {
        navigate('/productos');
      }
    } catch (err) {
      setMsg({ type: 'err', text: 'Error al crear usuario: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (correo, password) => {
    setLoginForm({ correo, password });
    setMsg(null);
    try {
      const usuarios = await api.getUsuarios();
      const found = usuarios.find((u) => u.correo === correo && u.password === password);
      if (found) {
        loginUser(found);
        navigate(found.rol === 'ADMIN' ? '/admin-productos' : '/productos');
      } else {
        setMsg({ type: 'err', text: 'Cuenta demo no encontrada. Reinicia el backend o créala manualmente.' });
      }
    } catch {
      setMsg({ type: 'err', text: 'Backend no disponible.' });
    }
  };

  return (
    <main className="container" style={{ maxWidth: 640 }}>
      <span className="eyebrow">ACCESO A LA PLATAFORMA</span>
      <h2>{tab === 'login' ? 'Iniciar Sesión' : 'Crear Nuevo Usuario'}</h2>

      <div className="filter-bar" style={{ marginBottom: 20 }}>
        <button
          type="button"
          className={tab === 'login' ? 'chip active' : 'chip'}
          onClick={() => { setTab('login'); setMsg(null); }}
        >
          Iniciar Sesión
        </button>
        <button
          type="button"
          className={tab === 'register' ? 'chip active' : 'chip'}
          onClick={() => { setTab('register'); setMsg(null); }}
        >
          Crear Usuario
        </button>
      </div>

      {msg && (
        <p className="notice" style={{ background: msg.type === 'ok' ? '#e6f7ed' : '#fff0e8', color: msg.type === 'ok' ? '#1b6b3a' : '#99401f' }}>
          {msg.text}
        </p>
      )}

      {tab === 'login' ? (
        <div className="mini-card" style={{ padding: 24 }}>
          <form onSubmit={handleLogin} style={{ display: 'grid', gap: 14 }}>
            <input
              type="email"
              placeholder="Correo electrónico"
              required
              value={loginForm.correo}
              onChange={(e) => setLoginForm({ ...loginForm, correo: e.target.value })}
            />
            <input
              type="password"
              placeholder="Contraseña"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            />
            <button className="primary" type="submit" disabled={loading}>
              {loading ? 'Ingresando...' : 'Entrar'}
            </button>
          </form>

          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #eee' }}>
            <small style={{ color: '#7a7269', display: 'block', marginBottom: 8 }}>
              Accesos rápidos de prueba (precargados en H2):
            </small>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="chip" onClick={() => quickLogin('cliente@foodexpress.cl', 'cliente123')}>
                Entrar como Cliente
              </button>
              <button type="button" className="chip" onClick={() => quickLogin('admin@foodexpress.cl', 'admin123')}>
                Entrar como Administrador
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form className="mini-card" style={{ padding: 24 }} onSubmit={handleRegister}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input
              placeholder="Nombre"
              required
              value={regForm.nombre}
              onChange={(e) => setRegForm({ ...regForm, nombre: e.target.value })}
            />
            <input
              placeholder="Apellido"
              required
              value={regForm.apellido}
              onChange={(e) => setRegForm({ ...regForm, apellido: e.target.value })}
            />
          </div>
          <input
            type="email"
            placeholder="Correo electrónico"
            required
            value={regForm.correo}
            onChange={(e) => setRegForm({ ...regForm, correo: e.target.value })}
          />
          <input
            type="password"
            placeholder="Contraseña"
            required
            value={regForm.password}
            onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
          />
          <input
            placeholder="Teléfono (ej. +56912345678)"
            required
            value={regForm.telefono}
            onChange={(e) => setRegForm({ ...regForm, telefono: e.target.value })}
          />
          <label style={{ fontSize: 14, fontWeight: 600, color: '#34302b' }}>
            Tipo de cuenta (Rol):
            <select
              style={{ width: '100%', marginTop: 6, padding: 12, borderRadius: 8, border: '1px solid #ddd' }}
              value={regForm.rol}
              onChange={(e) => setRegForm({ ...regForm, rol: e.target.value })}
            >
              <option value="CLIENTE">Cliente (Comprar y realizar pedidos)</option>
              <option value="ADMIN">Administrador (Gestionar catálogo, usuarios y pedidos)</option>
            </select>
          </label>
          <button className="primary" type="submit" disabled={loading}>
            {loading ? 'Guardando en H2...' : 'Crear usuario y entrar'}
          </button>
        </form>
      )}
    </main>
  );
}
