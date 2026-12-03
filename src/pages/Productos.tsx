import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { listarProductos, eliminarProducto } from '../db/productos';
import ProductoForm from '../components/ProductoForm';
import type { Producto } from '../types/producto';

export default function Productos() {
  const [filtro, setFiltro] = useState('');
  const [editando, setEditando] = useState<Producto | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);

  const productos = useLiveQuery(() => listarProductos(filtro), [filtro], []);

  return (
    <section>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar en el inventario..."
          value={filtro}
          onChange={e => setFiltro(e.target.value)}
        />
        <button onClick={() => { setEditando(null); setMostrarForm(true); }}>+ Nuevo producto</button>
      </div>

      {mostrarForm && (
        <ProductoForm inicial={editando} onCerrar={() => setMostrarForm(false)} />
      )}

      <table className="tabla">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Stock</th>
            <th>Paca (Cant x Precio)</th>
            <th>Ganancia</th>
            <th>Precio Unit. USD</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {productos?.map(p => {
            const precioBase = p.precio_paca_usd / p.cantidad_paca;
            const precioUnitario = precioBase * (1 + p.porcentaje_ganancia / 100);
            return (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.nombre}</td>
                <td>{p.stock}</td>
                <td>{p.cantidad_paca} und x ${p.precio_paca_usd.toFixed(2)}</td>
                <td>{p.porcentaje_ganancia}%</td>
                <td>${precioUnitario.toFixed(2)}</td>
                <td>
                  <button onClick={() => { setEditando(p); setMostrarForm(true); }}>Editar</button>{' '}
                  <button onClick={async () => { if(p.id && confirm('¿Eliminar?')) await eliminarProducto(p.id); }}>Eliminar</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}