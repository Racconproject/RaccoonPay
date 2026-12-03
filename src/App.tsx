import { useState, useEffect } from 'react';
import Ventas from './pages/Ventas';
import Fiados from './pages/Fiados';
import Productos from './pages/Productos';
import HistorialVentas from './pages/HistorialVentas';
import Clientes from './pages/Clientes';
import { obtenerTasaBcv } from './api/bcv';
import { UIProvider } from './context/UIContext'; // IMPORTAMOS EL PROVEEDOR
import type { Producto } from './types/producto';

export default function App() {
  const [pestaña, setPestaña] = useState<'ventas' | 'fiados' | 'clientes' | 'inventario' | 'historial'>('ventas');
  const [tasaBcv, setTasaBcv] = useState<number>(0);
  const [cargandoTasa, setCargandoTasa] = useState(true);
  const [carrito, setCarrito] = useState<{ producto: Producto, cantidad: number }[]>([]);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    async function cargar() {
      const tasa = await obtenerTasaBcv();
      setTasaBcv(tasa > 0 ? tasa : 36.50); 
      setCargandoTasa(false);
    }
    cargar();
  }, []);

  return (
    <UIProvider>
      <div className="app">
        <header className="app-header">
          <div className="brand-container">
            <h1>RaccoonPay</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div className="tasa-config">
              <label>Tasa BCV Oficial (Bs/$): </label>
              <input type="number" step="0.01" value={tasaBcv} readOnly />
              {cargandoTasa && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '5px' }}>Cargando...</span>}
            </div>
            
            <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </header>

        <nav className="nav-tabs">
          <button className={pestaña === 'ventas' ? 'active' : ''} onClick={() => setPestaña('ventas')}>🛒 Punto de Venta</button>
          <button className={pestaña === 'fiados' ? 'active' : ''} onClick={() => setPestaña('fiados')}>🤝 Fiar</button>
          <button className={pestaña === 'clientes' ? 'active' : ''} onClick={() => setPestaña('clientes')}>👥 Clientes</button>
          <button className={pestaña === 'inventario' ? 'active' : ''} onClick={() => setPestaña('inventario')}>📦 Inventario</button>
          <button className={pestaña === 'historial' ? 'active' : ''} onClick={() => setPestaña('historial')}>🧾 Movimientos</button>
        </nav>

        <main>
          <div key={pestaña} className="tab-transition">
            {pestaña === 'ventas' && <Ventas tasaBcv={tasaBcv} carrito={carrito} setCarrito={setCarrito} />}
            {pestaña === 'fiados' && <Fiados tasaBcv={tasaBcv} />}
            {pestaña === 'clientes' && <Clientes tasaBcv={tasaBcv} />}
            {pestaña === 'inventario' && <Productos />}
            {pestaña === 'historial' && <HistorialVentas />}
          </div>
        </main>
      </div>
    </UIProvider>
  );
}