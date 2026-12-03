export interface Producto {
  id?: number;
  nombre: string;
  stock: number;              // Cantidad total de unidades
  cantidad_paca: number;      // Cuántas unidades trae la paca/mayor
  precio_paca_usd: number;    // Cuánto cuesta la paca completa en USD
  porcentaje_ganancia: number;// Ej: 30 para 30%
  activo: number;
  creado_en: string;
}