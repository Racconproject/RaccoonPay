import { useState } from 'react';
import { crearProducto, actualizarProducto } from '../db/productos';
import type { Producto } from '../types/producto';

interface Props {
  inicial: Producto | null;
  onCerrar: () => void;
}

export default function ProductoForm({ inicial, onCerrar }: Props) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [stock, setStock] = useState(inicial?.stock?.toString() ?? '0');
  const [cantPaca, setCantPaca] = useState(inicial?.cantidad_paca?.toString() ?? '1');
  const [precioPaca, setPrecioPaca] = useState(inicial?.precio_paca_usd?.toString() ?? '');
  const [ganancia, setGanancia] = useState(inicial?.porcentaje_ganancia?.toString() ?? '0');
  const [error, setError] = useState('');

  const pPaca = parseFloat(precioPaca) || 0;
  const cPaca = parseFloat(cantPaca) || 1;
  const gana = parseFloat(ganancia) || 0;
  const precioBaseUnidad = pPaca / cPaca;
  const precioFinalUnidad = precioBaseUnidad * (1 + gana / 100);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!nombre.trim()) return setError('El nombre es obligatorio');
    if (cPaca <= 0) return setError('La cantidad por paca debe ser mayor a 0');
    if (pPaca < 0 || gana < 0) return setError('Precios y ganancias no pueden ser negativos');

    const datos = {
      nombre: nombre.trim(),
      stock: parseFloat(stock) || 0,
      cantidad_paca: cPaca,
      precio_paca_usd: pPaca,
      porcentaje_ganancia: gana
    };

    if (inicial?.id) {
      await actualizarProducto(inicial.id, datos);
    } else {
      await crearProducto(datos);
    }
    onCerrar();
  }

  return (
    <form className="form-producto" onSubmit={guardar}>
      <h2>{inicial ? 'Editar producto' : 'Nuevo producto'}</h2>
      {error && <p className="error">{error}</p>}

      <label>Nombre
        <input value={nombre} onChange={e => setNombre(e.target.value)} autoFocus />
      </label>
      
      {/* AQUÍ USAMOS LA CLASE form-grid EN VEZ DE ESTILOS EN LÍNEA */}
      <div className="form-grid">
        <label>Stock Total (Unidades)
          <input type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} />
        </label>
        <label>Cantidad por Paca/Mayor
          <input type="number" min="1" value={cantPaca} onChange={e => setCantPaca(e.target.value)} />
        </label>
        <label>Precio Paca (USD)
          <input type="number" step="0.01" min="0" value={precioPaca} onChange={e => setPrecioPaca(e.target.value)} />
        </label>
        <label>% Ganancia
          <input type="number" step="0.1" min="0" value={ganancia} onChange={e => setGanancia(e.target.value)} />
        </label>
      </div>

      <div style={{ background: 'var(--bg-highlight)', padding: '0.5rem', borderRadius: '4px', marginTop: '0.5rem' }}>
        <strong>Precio Unitario Calculado: </strong> 
        ${precioFinalUnidad.toFixed(2)} (Base: ${precioBaseUnidad.toFixed(2)} + {gana}% ganancia)
      </div>

      <div className="acciones" style={{ marginTop: '1rem' }}>
        <button type="submit">Guardar Producto</button>
        <button type="button" onClick={onCerrar}>Cancelar</button>
      </div>
    </form>
  );
}