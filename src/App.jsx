import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ShopProvider, useShop } from './context/ShopContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Productos from './pages/Productos';
import Carrito from './pages/Carrito';
import Pedidos from './pages/Pedidos';
import AdminProductos from './pages/AdminProductos';
import Login from './pages/Login';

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
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/carrito" element={<Carrito />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/pedidos"
          element={
            <RutaAutenticada>
              <Pedidos />
            </RutaAutenticada>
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
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ShopProvider>
  );
}