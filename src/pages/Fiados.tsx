import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { listarProductos } from '../db/productos';
import { procesarVentaFiada } from '../db/ventas';
import { db } from '../db/database';
import { useUI } from '../context/UIContext'; // <-- IMPORTAMOS
import type { Producto } from '../types/producto';

interface Props {
  tasaBcv: number;
}

export default function Fiados({ tasaBcv }: Props) {
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState<{ producto: Producto, cantidad: number }[]>([]);
  const { showToast, showConfirm } = useUI(); // <-- USAMOS EL HOOK
  
  const [clienteIdSeleccionado, setClienteIdSeleccionado] = useState<number | ''>('');
  const [nuevoClienteNombre, setNuevoClienteNombre] = useState('');
  const [mostrarNuevoCliente, setMostrarNuevoCliente] = useState(false);

  const resultados = useLiveQuery(
    () => busqueda.trim().length > 0 ? listarProductos(busqueda) : Promise.resolve([]), 
    [busqueda], []
  );
  const clientes = useLiveQuery(() => db.clientes.orderBy('nombre').toArray(), [], []);

  function agregarAlCarrito(p: Producto) {
    if (p.stock <= 0) return showToast('No hay stock de este producto', 'error');
    const existe = carrito.find(item => item.producto.id === p.id);
    if (existe) {
      if (existe.cantidad >= p.stock) return showToast('No hay más stock disponible', 'error');
      setCarrito(carrito.map(item => item.producto.id === p.id ? { ...item, cantidad: item.cantidad + 1 } : item));
    } else {
      setCarrito([...carrito, { producto: p, cantidad: 1 }]);
    }
    setBusqueda('');
  }

  function modificarCantidad(id: number, delta: number) {
    setCarrito(carrito.map(item => {
      if (item.producto.id === id) {
        const nuevaCant = item.cantidad + delta;
        if (nuevaCant > item.producto.stock || nuevaCant <= 0) return item;
        return { ...item, cantidad: nuevaCant };
      }
      return item;
    }));
  }

  async function crearClienteRapido() {
    if (!nuevoClienteNombre.trim()) return showToast('Escribe un nombre', 'error');
    const id = await db.clientes.add({
      nombre: nuevoClienteNombre.trim(),
      deuda_usd: 0,
      deuda_bs: 0,
      creado_en: new Date().toISOString()
    });
    setClienteIdSeleccionado(id);
    setNuevoClienteNombre('');
    setMostrarNuevoCliente(false);
    showToast('Cliente creado', 'success');
  }

  async function fiar() {
    if (carrito.length === 0) return showToast('La bandeja está vacía', 'error');
    if (!clienteIdSeleccionado) return showToast('Debes seleccionar un cliente deudor', 'error');

    showConfirm('¿Confirmar venta fiada?', async () => {
      try {
        await procesarVentaFiada(tasaBcv, carrito, Number(clienteIdSeleccionado));
        showToast('¡Venta fiada registrada con éxito!', 'success');
        setCarrito([]);
        setClienteIdSeleccionado('');
      } catch (error) {
        console.error(error);
        showToast('Error al fiar', 'error');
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
          placeholder="Escribe para buscar un producto para fiar..."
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
        <h3>Bandeja de Venta Fiada</h3>
        {carrito.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No hay productos seleccionados.</p>
        ) : (
          <>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cant.</th>
                  <th>Subtotal USD</th>
                  <th>Subtotal Bs</th>
                </tr>
              </thead>
              <tbody>
                {carrito.map(item => {
                  const p = item.producto;
                  const precioUnitarioUsd = (p.precio_paca_usd / p.cantidad_paca) * (1 + p.porcentaje_ganancia / 100);
                  const subtotalUsd = precioUnitarioUsd * item.cantidad;
                  return (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>
                      <td>
                        <button onClick={() => modificarCantidad(p.id!, -1)}>-</button>
                        <span style={{ margin: '0 10px' }}>{item.cantidad}</span>
                        <button onClick={() => modificarCantidad(p.id!, 1)}>+</button>
                      </td>
                      <td>${subtotalUsd.toFixed(2)}</td>
                      <td>Bs. {(subtotalUsd * tasaBcv).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={{ marginTop: '1.5rem', background: 'var(--fiado-bg)', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--warning-text)' }}>
              <h3 style={{ marginTop: 0, color: 'var(--warning-text)' }}>Asignar al Cliente</h3>
              
              {!mostrarNuevoCliente ? (
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select 
                    value={clienteIdSeleccionado} 
                    onChange={e => setClienteIdSeleccionado(Number(e.target.value))}
                    style={{ padding: '0.6rem', fontSize: '1rem', flex: 1, borderRadius: '4px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', minWidth: '200px' }}
                  >
                    <option value="">-- Seleccione un cliente --</option>
                    {clientes?.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} (Debe: ${c.deuda_usd.toFixed(2)} / Bs. {c.deuda_bs.toFixed(2)})
                      </option>
                    ))}
                  </select>
                  <button onClick={() => setMostrarNuevoCliente(true)} style={{ background: 'var(--warning-text)', border: 'none', fontWeight: 'bold', color: '#333' }}>
                    + Nuevo Cliente
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input 
                    type="text" 
                    placeholder="Nombre o alias del cliente..." 
                    value={nuevoClienteNombre}
                    onChange={e => setNuevoClienteNombre(e.target.value)}
                    style={{ padding: '0.6rem', fontSize: '1rem', flex: 1, borderRadius: '4px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', minWidth: '200px' }}
                  />
                  <button onClick={crearClienteRapido} style={{ background: '#28a745', color: 'white' }}>Guardar</button>
                  <button onClick={() => setMostrarNuevoCliente(false)}>Cancelar</button>
                </div>
              )}

              <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ margin: 0 }}>Total a Fiar: ${totalUsd.toFixed(2)}</h2>
                  <h3 style={{ margin: 0, color: 'var(--warning-text)' }}>Total Bs: {totalBs.toFixed(2)}</h3>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button onClick={() => setCarrito([])}>Limpiar</button>
                  <button onClick={fiar} style={{ background: 'var(--warning-text)', color: 'white', fontWeight: 'bold', padding: '0.8rem 2rem' }}>
                    FIAR
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}