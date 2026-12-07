/**
 * Configuración de la versión LATAM (en español). Todo lo que cambia por marca o por país está aquí
 * o en variables de entorno, para no tener que tocar el resto del código.
 */
export const MARCA = process.env.NEXT_PUBLIC_MARCA ?? "CotizaGráfica";

/** WhatsApp de soporte: solo números, con código de país. */
export const SOPORTE_WHATSAPP = process.env.NEXT_PUBLIC_SOPORTE_WHATSAPP ?? "5519990013719";

/** Formato de números y fechas del país del servidor (es-CO, es-MX, es-PE, es-CL, es-AR...). */
export const LOCALE = process.env.NEXT_PUBLIC_LOCALE ?? "es-CO";

/** Símbolo de la moneda local que ve el cliente en sus presupuestos y su caja ("$", "S/"...). */
export const SIMBOLO_MONEDA = process.env.NEXT_PUBLIC_SIMBOLO_MONEDA ?? "$";

/** Zona horaria que define "hoy" y el mes actual. */
export const ZONA_HORARIA = process.env.NEXT_PUBLIC_ZONA_HORARIA ?? "America/Bogota";

/** Precio del plan en dólares (la suscripción siempre se cobra en US$). */
export const PRECIO_PLAN_USD = Number(process.env.NEXT_PUBLIC_PRECIO_PLAN_USD ?? 9.9) || 9.9;
export const precioPlanTexto = () =>
  PRECIO_PLAN_USD.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const TEXTO_SOPORTE = process.env.NEXT_PUBLIC_TEXTO_SOPORTE || "Soporte por WhatsApp de lunes a viernes";
