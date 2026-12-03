import { db } from './database';
import type { Producto } from '../types/producto';

// Esta función hace TODO de golpe: guarda la venta, los items y resta el stock
export async function procesarVenta(tasaBcv: number, carrito: { producto: Producto, cantidad: number }[]) {
  return await db.transaction('rw', db.ventas, db.venta_items, db.productos, async () => {
    let totalUsd = 0;
    let totalBs = 0;
    
    // 1. Guardar la cabecera de la venta
    const ventaId = await db.ventas.add({
      fecha: new Date().toISOString(),
      total_usd: 0, // Se actualiza abajo
      total_bs: 0,  // Se actualiza abajo
      tasa_bcv: tasaBcv,
      tipo: 'contado' // <--- ESTA ES LA LÍNEA QUE FALTABA
    });

    // 2. Procesar items y stock
    for (const item of carrito) {
      const p = item.producto;
      const precioUnitarioUsd = (p.precio_paca_usd / p.cantidad_paca) * (1 + p.porcentaje_ganancia / 100);
      const subtotalUsd = precioUnitarioUsd * item.cantidad;
      totalUsd += subtotalUsd;
      totalBs += subtotalUsd * tasaBcv;

      await db.venta_items.add({
        venta_id: ventaId,
        producto_id: p.id!,
        nombre: p.nombre,
        cantidad: item.cantidad,
        precio_usd: precioUnitarioUsd,
        precio_bs: precioUnitarioUsd * tasaBcv
      });

      await db.productos.update(p.id!, {
        stock: p.stock - item.cantidad
      });
    }

    // 3. Actualizar la cabecera con los totales reales
    await db.ventas.update(ventaId, { total_usd: totalUsd, total_bs: totalBs });

    return ventaId;
  });
}

export async function procesarVentaFiada(tasaBcv: number, carrito: { producto: Producto, cantidad: number }[], clienteId: number) {
  return await db.transaction('rw', db.ventas, db.venta_items, db.productos, db.clientes, async () => {
    let totalUsd = 0;
    const cliente = await db.clientes.get(clienteId);
    if (!cliente) throw new Error('Cliente no encontrado');

    const ventaId = await db.ventas.add({
      fecha: new Date().toISOString(),
      total_usd: 0, total_bs: 0, tasa_bcv: tasaBcv,
      tipo: 'fiado', cliente_id: clienteId, cliente_nombre: cliente.nombre
    });

    for (const item of carrito) {
      const p = item.producto;
      const precioUnitarioUsd = (p.precio_paca_usd / p.cantidad_paca) * (1 + p.porcentaje_ganancia / 100);
      const subtotalUsd = precioUnitarioUsd * item.cantidad;
      totalUsd += subtotalUsd;

      await db.venta_items.add({
        venta_id: ventaId, producto_id: p.id!, nombre: p.nombre, cantidad: item.cantidad,
        precio_usd: precioUnitarioUsd, precio_bs: precioUnitarioUsd * tasaBcv
      });
      await db.productos.update(p.id!, { stock: p.stock - item.cantidad });
    }

    await db.ventas.update(ventaId, { total_usd: totalUsd, total_bs: totalUsd * tasaBcv });
    await db.clientes.update(clienteId, {
      deuda_usd: cliente.deuda_usd + totalUsd,
      deuda_bs: cliente.deuda_bs + (totalUsd * tasaBcv)
    });

    return ventaId;
  });
}

// NUEVA FUNCIÓN PARA ABONAR
export async function procesarAbono(clienteId: number, montoUsd: number, tasaBcv: number) {
  return await db.transaction('rw', db.clientes, db.pagos, async () => {
    const cliente = await db.clientes.get(clienteId);
    if (!cliente) throw new Error('Cliente no encontrado');
    
    const montoBs = montoUsd * tasaBcv;

    await db.pagos.add({
      cliente_id: clienteId,
      cliente_nombre: cliente.nombre,
      monto_usd: montoUsd,
      monto_bs: montoBs,
      fecha: new Date().toISOString(),
      tasa_bcv: tasaBcv
    });

    await db.clientes.update(clienteId, {
      deuda_usd: Math.max(0, cliente.deuda_usd - montoUsd),
      deuda_bs: Math.max(0, cliente.deuda_bs - montoBs)
    });
  });
}