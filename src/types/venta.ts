export interface Venta {
  id?: number;
  fecha: string;
  total_usd: number;
  total_bs: number;
  tasa_bcv: number;
  tipo: 'contado' | 'fiado';
  cliente_id?: number;
  cliente_nombre?: string; // <-- NUEVO
}