import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { procesarAbono } from '../db/ventas';

export default function Clientes({ tasaBcv }: { tasaBcv: number }) {
  const clientes = useLiveQuery(() => db.clientes.orderBy('nombre').toArray(), [], []);
  
  const [clienteAbonar, setClienteAbonar] = useState<number | null>(null);
  const [montoAbono, setMontoAbono] = useState('');
  // NUEVO: Estado para elegir la moneda del abono
  const [monedaAbono, setMonedaAbono] = useState<'USD' | 'VES'>('USD');

  async function abonar(e: React.FormEvent) {
    e.preventDefault();
    if (!clienteAbonar || !montoAbono) return;
    
    const montoIngresado = parseFloat(montoAbono);
    if (isNaN(montoIngresado) || montoIngresado <= 0) return alert('Monto inválido');

    // Si eligen bolívares, convertimos a dólares para guardarlo en la deuda
    const montoUsdFinal = monedaAbono === 'USD' ? montoIngresado : montoIngresado / tasaBcv;

    await procesarAbono(clienteAbonar, montoUsdFinal, tasaBcv);
    alert('Abono registrado con éxito');
    
    // Limpiamos el formulario
    setClienteAbonar(null);
    setMontoAbono('');
    setMonedaAbono('USD');
  }

  // Cálculo en tiempo real para mostrarle al usuario
  const montoNumerico = parseFloat(montoAbono) || 0;
  const equivalente = monedaAbono === 'USD' 
    ? `Bs. ${(montoNumerico * tasaBcv).toFixed(2)}` 
    : `$${(montoNumerico / tasaBcv).toFixed(2)}`;

  return (
    <section>
      <h2>Cuentas por Cobrar (Fiados)</h2>
      <table className="tabla">
        <thead>
          <tr>
            <th>Cliente</th>
            <th className="text-right">Deuda USD</th>
            <th className="text-right">Deuda Bs</th>
            <th className="text-center">Acción</th>
          </tr>
        </thead>
        <tbody>
          {clientes?.map(c => (
            <tr key={c.id}>
              <td>{c.nombre}</td>
              <td className="text-right" style={{ color: c.deuda_usd > 0 ? '#c00' : '#0a7a6b', fontWeight: 'bold' }}>
                ${c.deuda_usd.toFixed(2)}
              </td>
              <td className="text-right" style={{ color: c.deuda_usd > 0 ? '#c00' : '#0a7a6b', fontWeight: 'bold' }}>
                Bs. {c.deuda_bs.toFixed(2)}
              </td>
              <td className="text-center">
                {c.deuda_usd > 0 && (
                  <button onClick={() => setClienteAbonar(c.id!)} style={{ background: '#d8b4e2', border: 'none', fontWeight: 'bold' }}>
                    💵 Abonar
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* MODAL PARA ABONAR */}
      {clienteAbonar && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <form onSubmit={abonar} style={{ background: 'white', padding: '2rem', borderRadius: '8px', width: '350px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Registrar Abono</h3>
            <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1.5rem' }}>
              Cliente: <strong>{clientes?.find(c => c.id === clienteAbonar)?.nombre}</strong>
            </p>

            {/* SELECTOR DE MONEDA */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <button 
                type="button"
                onClick={() => setMonedaAbono('USD')}
                style={{ flex: 1, background: monedaAbono === 'USD' ? '#0a7a6b' : '#eee', color: monedaAbono === 'USD' ? 'white' : 'black', border: 'none', padding: '0.5rem', borderRadius: '4px', fontWeight: 'bold' }}
              >
                Dólares ($)
              </button>
              <button 
                type="button"
                onClick={() => setMonedaAbono('VES')}
                style={{ flex: 1, background: monedaAbono === 'VES' ? '#0a7a6b' : '#eee', color: monedaAbono === 'VES' ? 'white' : 'black', border: 'none', padding: '0.5rem', borderRadius: '4px', fontWeight: 'bold' }}
              >
                Bolívares (Bs)
              </button>
            </div>

            <label style={{ display: 'block', marginBottom: '1rem' }}>
              Monto en {monedaAbono === 'USD' ? 'Dólares ($)' : 'Bolívares (Bs)'}:
              <input 
                type="number" 
                step="0.01" 
                min="0.01" 
                value={montoAbono} 
                onChange={e => setMontoAbono(e.target.value)} 
                style={{ width: '100%', padding: '0.6rem', marginTop: '0.3rem', fontSize: '1.1rem' }} 
                autoFocus 
              />
            </label>
            
            <p style={{ fontSize: '0.9rem', color: '#0a7a6b', fontWeight: 'bold', background: '#e0f2fe', padding: '0.5rem', borderRadius: '4px', textAlign: 'center' }}>
              Equivale a: {equivalente}
            </p>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
              <button type="submit" style={{ background: '#0a7a6b', color: 'white', flex: 1, padding: '0.6rem' }}>Guardar</button>
              <button type="button" onClick={() => setClienteAbonar(null)} style={{ flex: 1, padding: '0.6rem' }}>Cancelar</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}