import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

export default function Home() {
  const { user } = useShop();
  return (
    <main className="hero">
      <div>
        <span className="eyebrow">DELIVERY • RÁPIDO Y FÁCIL</span>
        <h1>
          Tu comida favorita,
          <br />
          <em>sin salir de casa.</em>
        </h1>
        <p>Descubre hamburguesas, pizzas, bebidas y postres preparados para disfrutar.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link className="primary" to="/productos">
            Ver menú
          </Link>
          {!user && (
            <Link className="btn-outline" style={{ padding: '12px 20px', fontSize: 16 }} to="/acceso">
              Crear usuario / Iniciar sesión
            </Link>
          )}
        </div>
      </div>
      <img src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900" alt="FoodExpress" />
    </main>
  );
}
