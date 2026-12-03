import Dexie, { type Table } from 'dexie';
import type { Producto } from '../types/producto';
import type { Venta, VentaItem } from '../types/venta';
import type { Cliente } from '../types/cliente';
import type { Pago } from '../types/pago'; // <-- NUEVO

export class FacturacionDB extends Dexie {
  productos!: Table<Producto, number>;
  ventas!: Table<Venta, number>;
  venta_items!: Table<VentaItem, number>;
  clientes!: Table<Cliente, number>;
  pagos!: Table<Pago, number>; // <-- NUEVA TABLA

  constructor() {
    super('facturacion_viveres');
    this.version(4).stores({ // <-- Subimos a la versión 4
      productos: '++id, nombre, activo',
      ventas: '++id, fecha, tipo, cliente_id',
      venta_items: '++id, venta_id, producto_id',
      clientes: '++id, nombre',
      pagos: '++id, cliente_id, fecha'
    });
  }
}
export const db = new FacturacionDB();