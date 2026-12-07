import "server-only";

/**
 * Cobro mensual en dólares por el checkout alojado de Cakto (tarjeta, PayPal, OXXO, SPEI, PSE, Nequi...).
 * Cakto no tiene suscripción recurrente fuera de Brasil, así que cada mes la persona paga un enlace de pago único
 * y el webhook (app/api/webhooks/cakto) extiende el acceso un mes.
 *
 * Variables de entorno:
 *  - CAKTO_CHECKOUT_URL: enlace del producto mensual (https://pay.cakto.com.br/XXXXXXX)
 *  - CAKTO_PRODUCTO_ID: id del producto en Cakto (para que el webhook ignore otros productos de la cuenta)
 *  - CAKTO_WEBHOOK_SECRET: secreto del webhook
 */
export function urlCheckout(d: { email: string; nombre?: string }) {
  const base = process.env.CAKTO_CHECKOUT_URL;
  if (!base) throw new Error("Falta configurar CAKTO_CHECKOUT_URL en las variables de entorno.");
  const u = new URL(base);
  u.searchParams.set("email", d.email);
  if (d.nombre) u.searchParams.set("name", d.nombre);
  return u.toString();
}
