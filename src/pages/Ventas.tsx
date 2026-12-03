import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { listarProductos } from '../db/productos';
import { procesarVenta } from '../db/ventas';
import { useUI } from '../context/UIContext'; // <-- IMPORTAMOS
import type { Producto } from '../types/producto';

interface Props {
  tasaBcv: number;
  carrito: { producto: Producto, cantidad: number }[];
  setCarrito: React.Dispatch<React.SetStateAction<{ producto: Producto, cantidad: number }[]>>;
}

export default function Ventas({ tasaBcv, carrito, setCarrito }: Props) {
  const [busqueda, setBusqueda] = useState('');
  const { showToast, showConfirm } = useUI(); // <-- USAMOS EL HOOK
  
  const resultados = useLiveQuery(
    () => busqueda.trim().length > 0 ? listarProductos(busqueda) : Promise.resolve([]), 
    [busqueda], 
    []
  );

  function agregarAlCarrito(p: Producto) {
    if (p.stock <= 0) return showToast('No hay stock de este producto', 'error');
    
    const existe = carrito.find(item => item.producto.id === p.id);
    if (existe) {
      if (existe.cantidad >= p.stock) return showToast('No hay más stock disponible', 'error');
      setCarrito(carrito.map(item => 
        item.producto.id === p.id ? { ...item, cantidad: item.cantidad + 1 } : item
      ));
    } else {
      setCarrito([...carrito, { producto: p, cantidad: 1 }]);
    }
    setBusqueda('');
  }

  function modificarCantidad(id: number, delta: number) {
    setCarrito(carrito.map(item => {
      if (item.producto.id === id) {
        const nuevaCant = item.cantidad + delta;
        if (nuevaCant > item.producto.stock) return item;
        if (nuevaCant <= 0) return item;
        return { ...item, cantidad: nuevaCant };
      }
      return item;
    }));
  }

  async function facturar() {
    if (carrito.length === 0) return;
    
    showConfirm('¿Confirmar y procesar esta venta?', async () => {
      try {
        await procesarVenta(tasaBcv, carrito);
        showToast('¡Venta realizada con éxito!', 'success');
        setCarrito([]);
      } catch (error) {
        console.error(error);
        showToast('Error al facturar', 'error');
      }
    });
  }

  const totalUsd = carrito.reduce((sum, item) => {
    const p = item.producto;
    const precioUnitario = (p.precio_paca_usd / p.cantidad_paca) * (1 + p.porcentaje_ganancia / 100);
    return sum + (precioUnitario * item.cantidad);
  }, 0);
  
  const totalBs = totalUsd * tasaBcv;

  return (
    <section>
      <div style={{ position: 'relative', marginBottom: '1rem' }}>
        <input
          type="search"
          placeholder="Escribe para buscar un producto (ej. Harina)..."
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          style={{ width: '100%', padding: '0.6rem', fontSize: '1rem', border: '1px solid var(--input-border)', borderRadius: '6px', background: 'var(--input-bg)', color: 'var(--text-main)' }}
        />
        
        {busqueda.trim().length > 0 && resultados && resultados.length > 0 && (
          <div className="dropdown-busqueda">
            {resultados.map(p => (
              <div key={p.id} onClick={() => agregarAlCarrito(p)} className="dropdown-item">
                <strong>{p.nombre}</strong> - Stock: {p.stock}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lista-seleccionados">
        <h3>Bandeja de Venta</h3>
        {carrito.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No hay productos seleccionados.</p>
        ) : (
          <>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cant.</th>
                  <th>Precio USD</th>
                  <th>Subtotal USD</th>
                  <th>Subtotal Bs</th>
                </tr>
              </thead>
              <tbody>
                {carrito.map(item => {
                  const p = item.producto;
                  const precioUnitarioUsd = (p.precio_paca_usd / p.cantidad_paca) * (1 + p.porcentaje_ganancia / 100);
                  const subtotalUsd = precioUnitarioUsd * item.cantidad;
                  const subtotalBs = subtotalUsd * tasaBcv;
                  return (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>
                      <td>
                        <button onClick={() => modificarCantidad(p.id!, -1)}>-</button>
                        <span style={{ margin: '0 10px' }}>{item.cantidad}</span>
                        <button onClick={() => modificarCantidad(p.id!, 1)}>+</button>
                      </td>
                      <td>${precioUnitarioUsd.toFixed(2)}</td>
                      <td>${subtotalUsd.toFixed(2)}</td>
                      <td>Bs. {subtotalBs.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-highlight)', padding: '1rem', borderRadius: '8px', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>Total: ${totalUsd.toFixed(2)}</h2>
                <h3 style={{ margin: 0, color: 'var(--primary)' }}>Total Bs: {totalBs.toFixed(2)}</h3>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button onClick={() => setCarrito([])} style={{ background: '#ffcccc', color: '#333' }}>Limpiar</button>
                <button onClick={facturar} style={{ background: 'var(--primary)', color: 'white', fontWeight: 'bold', padding: '0.8rem 2rem' }}>
                  FACTURAR
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}