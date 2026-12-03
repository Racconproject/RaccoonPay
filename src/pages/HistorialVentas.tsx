import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import type { Venta } from '../types/venta';
import type { Pago } from '../types/pago';

export default function HistorialVentas() {
  const [ventaExpandida, setVentaExpandida] = useState<number | null>(null);

  const hoy = new Date();
  const mesActualStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  const [mesSeleccionado, setMesSeleccionado] = useState<string>(mesActualStr);
  const [fechaFiltro, setFechaFiltro] = useState<string>('');

  const ventas = useLiveQuery(() => db.ventas.orderBy('fecha').reverse().toArray(), [], []);
  const pagos = useLiveQuery(() => db.pagos.orderBy('fecha').reverse().toArray(), [], []);
  const todosLosItems = useLiveQuery(() => db.venta_items.toArray(), [], []);

  const itemsPorVenta = todosLosItems.reduce((acc, item) => {
    if (!acc[item.venta_id]) acc[item.venta_id] = [];
    acc[item.venta_id].push(item);
    return acc;
  }, {} as Record<number, typeof todosLosItems>);

  const historialUnificado = [
    ...(ventas?.map(v => ({ tipo: 'venta' as const, data: v })) || []),
    ...(pagos?.map(p => ({ tipo: 'pago' as const, data: p })) || [])
  ].sort((a, b) => new Date(b.data.fecha).getTime() - new Date(a.data.fecha).getTime());

  const historialFiltrado = historialUnificado.filter(item => {
    const fecha = item.data.fecha;
    if (!fecha.startsWith(mesSeleccionado)) return false;
    if (fechaFiltro && !fecha.startsWith(fechaFiltro)) return false;
    return true;
  });

  const agrupadoPorDia = historialFiltrado.reduce((acc, item) => {
    const dia = item.data.fecha.split('T')[0];
    if (!acc[dia]) {
      acc[dia] = { fechaCompleta: new Date(item.data.fecha), items: [], total_usd: 0, total_bs: 0 };
    }
    acc[dia].items.push(item);
    
    if (item.tipo === 'pago' || (item.tipo === 'venta' && item.data.tipo !== 'fiado')) {
      acc[dia].total_usd += item.tipo === 'pago' ? item.data.monto_usd : item.data.total_usd;
      acc[dia].total_bs += item.tipo === 'pago' ? item.data.monto_bs : item.data.total_bs;
    }
    return acc;
  }, {} as Record<string, { fechaCompleta: Date, items: typeof historialUnificado, total_usd: number, total_bs: number }>);

  const diasOrdenados = Object.keys(agrupadoPorDia).sort((a, b) => b.localeCompare(a));

  const ventasContadoMes = ventas?.filter(v => v.fecha.startsWith(mesSeleccionado) && v.tipo !== 'fiado') || [];
  const pagosMes = pagos?.filter(p => p.fecha.startsWith(mesSeleccionado)) || [];

  const totalMesUsd = ventasContadoMes.reduce((sum, v) => sum + v.total_usd, 0) + pagosMes.reduce((sum, p) => sum + p.monto_usd, 0);
  const totalMesBs = ventasContadoMes.reduce((sum, v) => sum + v.total_bs, 0) + pagosMes.reduce((sum, p) => sum + p.monto_bs, 0);

  const [yearStr, monthStr] = mesSeleccionado.split('-');
  const nombreMes = new Date(Number(yearStr), Number(monthStr) - 1, 1).toLocaleDateString('es-VE', { month: 'long', year: 'numeric' });

  return (
    <section>
      <h2>Historial de Movimientos</h2>

      <div className="historial-header-card" style={{ background: 'var(--primary)', color: 'white', padding: '1.2rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 'normal', fontSize: '1rem', opacity: 0.9 }}>Ingresos Reales (Contado + Abonos)</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
            <input 
              type="month" 
              value={mesSeleccionado} 
              onChange={(e) => setMesSeleccionado(e.target.value)}
              style={{ padding: '0.3rem', borderRadius: '4px', border: 'none', fontWeight: 'bold', color: '#333' }}
            />
            <span style={{ fontSize: '0.9rem', textTransform: 'capitalize' }}>{nombreMes}</span>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>${totalMesUsd.toFixed(2)}</div>
          <div style={{ fontSize: '1.1rem' }}>Bs. {totalMesBs.toFixed(2)}</div>
        </div>
      </div>

      <div className="toolbar" style={{ marginBottom: '1rem', background: 'var(--bg-card)', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', color: 'var(--text-main)', flexWrap: 'wrap' }}>
          Buscar un día específico:
          <input 
            type="date" 
            value={fechaFiltro} 
            onChange={(e) => setFechaFiltro(e.target.value)}
            style={{ padding: '0.4rem', borderRadius: '4px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)' }}
          />
        </label>
        {fechaFiltro && (
          <button onClick={() => setFechaFiltro('')} style={{ marginLeft: 'auto', background: '#ffcccc', border: 'none', color: '#333' }}>
            Mostrar todo el mes
          </button>
        )}
      </div>

      <table className="tabla">
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Detalle</th>
            <th className="text-center">Hora</th>
            <th className="text-right">Total USD</th>
            <th className="text-right">Total Bs</th>
            <th className="text-right">Tasa Aplicada</th>
          </tr>
        </thead>
        <tbody>
          {diasOrdenados.map(diaStr => {
            const diaData = agrupadoPorDia[diaStr];
            const fechaFormateada = diaData.fechaCompleta.toLocaleDateString('es-VE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

            return (
              <React.Fragment key={diaStr}>
                <tr style={{ background: 'var(--bg-table-head)' }}>
                  <td colSpan={2} style={{ fontWeight: 'bold', color: 'var(--text-main)', textTransform: 'capitalize' }}>
                    📅 {fechaFormateada}
                  </td>
                  <td className="text-right" style={{ fontWeight: 'bold', color: 'var(--primary)' }}>
                    ${diaData.total_usd.toFixed(2)}
                  </td>
                  <td className="text-right" style={{ fontWeight: 'bold', color: 'var(--primary)' }}>
                    Bs. {diaData.total_bs.toFixed(2)}
                  </td>
                  <td></td>
                </tr>

                {diaData.items.map(item => {
                  const esVenta = item.tipo === 'venta';
                  const data = item.data;
                  const esFiado = esVenta && data.tipo === 'fiado';
                  const estaAbierta = esVenta && ventaExpandida === data.id;
                  
                  const claseFila = esFiado ? 'row-fiado' : (!esVenta ? 'row-abono' : '');
                  const icono = esFiado ? '🤝' : (!esVenta ? '💵' : '💳');

                  return (
                    <React.Fragment key={`${item.tipo}-${data.id}`}>
                      <tr 
                        onClick={() => esVenta ? setVentaExpandida(estaAbierta ? null : data.id!) : null}
                        className={`${esVenta ? "fila-clickeable" : ""} ${claseFila}`}
                        style={{ borderBottom: estaAbierta ? 'none' : '1px solid var(--border-light)' }}
                      >
                        <td style={{ textAlign: 'left', paddingLeft: '2rem' }}>
                          <strong>{icono} {esVenta ? `Ticket #${data.id}` : `Abono: ${(data as Pago).cliente_nombre}`}</strong>
                          {esFiado && ' (Fiado)'}
                          {esVenta && (estaAbierta ? ' ▼' : ' ▶')}
                        </td>
                        <td className="text-center">{new Date(data.fecha).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="text-right" style={{ fontWeight: 'bold' }}>${(esVenta ? (data as Venta).total_usd : (data as Pago).monto_usd).toFixed(2)}</td>
                        <td className="text-right" style={{ fontWeight: 'bold', color: esFiado ? 'var(--warning-text)' : (!esVenta ? 'var(--abono-text)' : 'var(--primary)') }}>
                          Bs. {(esVenta ? (data as Venta).total_bs : (data as Pago).monto_bs).toFixed(2)}
                        </td>
                        <td className="text-right">Bs. {data.tasa_bcv.toFixed(2)}</td>
                      </tr>

                      {estaAbierta && (
                        <tr>
                          <td colSpan={5} style={{ padding: 0, background: 'var(--bg-body)' }}>
                            <div style={{ padding: '1rem 2rem', borderBottom: '1px solid var(--border-color)' }}>
                              <table style={{ width: '100%', fontSize: '0.9rem', borderCollapse: 'collapse' }}>
                                <thead>
                                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                                    <th style={{ textAlign: 'left', paddingBottom: '0.5rem' }}>Producto</th>
                                    <th className="text-center" style={{ paddingBottom: '0.5rem' }}>Cant.</th>
                                    <th className="text-right" style={{ paddingBottom: '0.5rem' }}>Precio USD</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(itemsPorVenta[data.id!] || []).map(i => (
                                    <tr key={i.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                      <td style={{ padding: '0.5rem 0', textAlign: 'left', color: 'var(--text-main)' }}>{i.nombre}</td>
                                      <td className="text-center" style={{ color: 'var(--text-main)' }}>{i.cantidad}</td>
                                      <td className="text-right" style={{ color: 'var(--text-main)' }}>${i.precio_usd.toFixed(2)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}
          {diasOrdenados.length === 0 && (
            <tr><td colSpan={5} className="text-center" style={{ padding: '2rem', color: 'var(--text-muted)' }}>No hay movimientos en esta fecha/mes.</td></tr>
          )}
        </tbody>
      </table>
    </section>
  );
}