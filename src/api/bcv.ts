export async function obtenerTasaBcv(): Promise<number> {
  try {
    const res = await fetch('https://bcvhoy.com/api/tasas');
    const data = await res.json();
    
    // La API devuelve el campo "oficial" con la tasa del dólar
    // y "oficial_updated" con la fecha de vigencia.
    // Si la fecha de actualización es futura (ya publicaron la de mañana),
    // usamos "oficial_prev" que es la que rige hoy.
    const hoy = new Date().toISOString().split('T')[0];
    const fechaPublicacion = data.oficial_updated; // formato YYYY-MM-DD
    
    if (fechaPublicacion && fechaPublicacion > hoy) {
      return data.oficial_prev;
    }
    
    return data.oficial;
  } catch (error) {
    console.error('Error al obtener la tasa BCV:', error);
    return 0; // Retorna 0 si falla, para que el usuario pueda ponerla manual
  }
}