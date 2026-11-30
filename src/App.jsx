import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { ShopProvider, useShop } from './context/ShopContext';
import Home from './pages/Home';
import Productos from './pages/Productos';
import Carrito from './pages/Carrito';
import Pedidos from './pages/Pedidos';
import AdminProductos from './pages/AdminProductos';
import Auth from './pages/Auth';

function RutaAdmin({ children }) {
  const { user } = useShop();
  if (!user || user.rol !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return children;
}

function RutaAutenticada({ children }) {
  const { user } = useShop();
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return children;
}

function AppContent() {
  const { cart, user, logout } = useShop();
  const totalItems = cart.reduce((acc, item) => acc + item.cantidad, 0);

  return (
    <>
      <header>
        <Link to="/" className="brand">FoodExpress</Link>
        <nav style={{ alignItems: 'center' }}>
          <Link to="/">Inicio</Link>
          <Link to="/productos">Carta</Link>
          <Link to="/carrito">Carrito ({totalItems})</Link>

          {user && <Link to="/pedidos">Mis Pedidos</Link>}

          {user?.rol === 'ADMIN' && (
            <Link to="/admin-productos">Admin</Link>
          )}

          {user ? (
            <>
              <span className="role-pill">{user.nombre} ({user.rol})</span>
              <button type="button" className="btn-logout" onClick={logout}>
                Salir
              </button>
            </>
          ) : (
            <Link to="/auth" className="nav-cta">Iniciar Sesión</Link>
          )}
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/carrito" element={<Carrito />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/login" element={<Auth />} />
        <Route
          path="/pedidos"
          element={
            <RutaAutenticada>
              <Pedidos />
            </RutaAutenticada>
          }
        />
        <Route
          path="/admin-productos"
          element={
            <RutaAdmin>
              <AdminProductos />
            </RutaAdmin>
          }
        />
        <Route
          path="/admin"
          element={
            <RutaAdmin>
              <AdminProductos />
            </RutaAdmin>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <footer>
        <p>© 2026 FoodExpress — Todos los derechos reservados.</p>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <ShopProvider>
      <AppContent />
    </ShopProvider>
  );
}