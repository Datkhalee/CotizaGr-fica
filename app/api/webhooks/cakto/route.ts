import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { registrarPagamento, registrarEstorno } from "@/lib/assinatura-pagamento";
import { enviarCompraMeta } from "@/lib/meta-capi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SECRET = process.env.CAKTO_WEBHOOK_SECRET ?? "";
const PRODUCTO_ID = process.env.CAKTO_PRODUCTO_ID ?? "";
const TOLERANCIA_S = 5 * 60;

// Eventos que liberan acceso (cada mes el cliente paga un checkout único, así que el que importa es la compra aprobada)
const LIBERAN = new Set(["purchase_approved", "subscription_created", "subscription_renewed", "subscription_late_recovered", "subscription_resumed"]);
const REVERSAN = new Set(["refund", "chargeback"]);

function firmaOk(raw: string, ts: string | null, sig: string | null) {
  if (!SECRET || !ts || !sig) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > TOLERANCIA_S) return false;
  const esperado = "v1=" + crypto.createHmac("sha256", SECRET).update(`${ts}.${raw}`).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function secretoCuerpoOk(recibido: unknown) {
  if (!SECRET || typeof recibido !== "string") return false;
  const a = Buffer.from(recibido);
  const b = Buffer.from(SECRET);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const raw = await req.text();
  const ts = req.headers.get("x-cakto-timestamp");
  const sig = req.headers.get("x-cakto-signature");

  let payload: any;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const autentico = sig ? firmaOk(raw, ts, sig) : secretoCuerpoOk(payload?.secret);
  if (!autentico) return NextResponse.json({ ok: false }, { status: 401 });

  if (!PRODUCTO_ID) {
    console.error("webhook cakto: falta CAKTO_PRODUCTO_ID; no se procesa nada.");
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const evento: string = payload?.event ?? "";
  const items: any[] = Array.isArray(payload?.data) ? payload.data : [payload?.data];

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

  try {
    for (const item of items) {
      if (!item || item?.product?.id !== PRODUCTO_ID) continue;

      const email = String(item?.customer?.email ?? "").trim().toLowerCase();
      if (!email || !item.id) continue;

      // Evita procesar dos veces el mismo evento
      const { error: dupError } = await supabase.from("cakto_eventos").insert({ chave: `${evento}:${item.id}` });
      if (dupError) {
        if (dupError.code === "23505") continue; // ya procesado
        throw dupError;
      }

      if (LIBERAN.has(evento) && (evento !== "purchase_approved" || item.status === "paid")) {
        await registrarPagamento(supabase, { email }, String(item.id), item.paidAt);
        // Compra aprobada de verdad → avisa a Meta (opcional; solo si existe META_CAPI_TOKEN)
        if (evento === "purchase_approved") {
          await enviarCompraMeta({
            email,
            eventId: String(item.id),
            valor: Number(item.amount ?? item.baseAmount ?? 0) || 0,
            moneda: item.currency,
            paidAt: item.paidAt,
          });
        }
      } else if (REVERSAN.has(evento)) {
        await registrarEstorno(supabase, { email }, String(item.id));
      }
    }
  } catch (e) {
    console.error("webhook cakto falló", e);
    // un 500 aparece como fallo en el historial de Cakto y puedes reenviar el evento
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
