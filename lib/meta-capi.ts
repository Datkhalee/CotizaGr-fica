import crypto from "node:crypto";

/**
 * API de Conversiones de Meta (envío desde el servidor).
 * Solo funciona si existe META_CAPI_TOKEN en las variables de entorno; si no, no hace nada.
 * Nunca debe romper el webhook: cualquier error se registra y se ignora.
 */
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "2187028328728022";
const TOKEN = process.env.META_CAPI_TOKEN ?? "";
const TEST_CODE = process.env.META_TEST_EVENT_CODE ?? ""; // opcional: para ver los eventos en "Probar eventos"

const sha256 = (v: string) => crypto.createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

export async function enviarCompraMeta(d: { email: string; eventId: string; valor: number; moneda?: string; paidAt?: string | null }) {
  if (!TOKEN) return;
  try {
    const t = d.paidAt ? Math.floor(new Date(d.paidAt).getTime() / 1000) : Math.floor(Date.now() / 1000);
    const body: Record<string, unknown> = {
      data: [
        {
          event_name: "Purchase",
          event_time: Number.isFinite(t) ? t : Math.floor(Date.now() / 1000),
          event_id: d.eventId, // evita duplicados si el navegador también envía la compra
          action_source: "website",
          user_data: { em: [sha256(d.email)] },
          custom_data: { currency: (d.moneda || "USD").toUpperCase(), value: d.valor },
        },
      ],
    };
    if (TEST_CODE) body.test_event_code = TEST_CODE;
    const res = await fetch(`https://graph.facebook.com/v19.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(TOKEN)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) console.error("meta capi falló", res.status, await res.text());
  } catch (e) {
    console.error("meta capi error", e);
  }
}
