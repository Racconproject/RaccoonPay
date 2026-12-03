import { db } from './database';
import type { Producto } from '../types/producto';

export async function crearProducto(
  data: Omit<Producto, 'id' | 'creado_en' | 'activo'>
) {
  // db.productos.add devuelve el nuevo id generado automáticamente
  return db.productos.add({
    ...data,
    activo: 1,
    creado_en: new Date().toISOString()
  });
}

export async function listarProductos(filtro?: string) {
  const term = filtro?.trim().toLowerCase() ?? '';
  if (!term) {
    return db.productos.orderBy('nombre').toArray();
  }
  return db.productos
    .filter(p => p.nombre.toLowerCase().includes(term))
    .toArray();
}

export async function actualizarProducto(
  id: number,
  cambios: Partial<Producto>
) {
  return db.productos.update(id, cambios);
}

export async function eliminarProducto(id: number) {
  return db.productos.delete(id);
}