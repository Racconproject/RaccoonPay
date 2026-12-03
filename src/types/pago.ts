export interface Pago {
  id?: number;
  cliente_id: number;
  cliente_nombre: string;
  monto_usd: number;
  monto_bs: number;
  fecha: string;
  tasa_bcv: number;
}