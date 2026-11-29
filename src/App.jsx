import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { ShopProvider, useShop } from './context/ShopContext';
import Home from './pages/Home';
import Productos from './pages/Productos';
import Carrito from './pages/Carrito';
import AdminProductos from './pages/AdminProductos';
import Pedidos from './pages/Pedidos';
import Auth from './pages/Auth';

function Nav() {
  const { cart, user, logoutUser } = useShop();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/');
  };

  return (
    <header>
      <Link className="brand" to="/">
        🍔 FoodExpress
      </Link>
      <nav style={{ alignItems: 'center' }}>
        <Link to="/">Inicio</Link>
        <Link to="/productos">Menú</Link>

        {/* Vista Cliente o Visitante */}
        {(!user || user.rol === 'CLIENTE') && (
          <Link to="/carrito">Carrito ({cart.reduce((s, p) => s + p.cantidad, 0)})</Link>
        )}

        {user && <Link to="/pedidos">{user.rol === 'ADMIN' ? 'Pedidos' : 'Mis Pedidos'}</Link>}

        {/* Vista exclusiva Administrador */}
        {user?.rol === 'ADMIN' && <Link to="/admin-productos">Administración</Link>}

        {/* Sesión / Crear Usuario */}
        {!user ? (
          <Link className="nav-cta" to="/acceso">
            Crear Usuario / Ingresar
          </Link>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="role-pill">
              {user.rol === 'ADMIN' ? '🛠️ Admin:' : '👤 Cliente:'} {user.nombre}
            </span>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              Salir
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}

export default function App() {
  return (
    <ShopProvider>
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/carrito" element={<Carrito />} />
        <Route path="/pedidos" element={<Pedidos />} />
        <Route path="/admin-productos" element={<AdminProductos />} />
        <Route path="/acceso" element={<Auth />} />
      </Routes>
      <footer>FoodExpress · Comida rica, directo a tu puerta.</footer>
    </ShopProvider>
  );
}
