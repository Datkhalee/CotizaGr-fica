import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CARENCIA_DIAS, coberturaDaCobranca, dataBrasilia, type Assinatura } from "./assinatura-regras";

const DIA = 86_400_000;

/** Cómo encontrar la empresa de un pago: por el correo con el que se pagó el checkout. */
export type Quem = { email?: string };

/**
 * Libera (o prorroga) el acceso por un pago confirmado. Idempotente: el mismo pago recibido 2 veces
 * (reintento del webhook) no suma dos meses.
 * `chavePagamento`: identifica ESTE pago (id del pedido en Cakto).
 */
export async function registrarPagamento(
  admin: SupabaseClient,
  quem: Quem,
  chavePagamento: string,
  pagoEm?: string | null,
  agora = new Date(),
) {
  const a = await acharAssinatura(admin, quem);
  if (!a) {
    console.error("cakto: pago sin cuenta asociada (correo no coincide):", quem.email);
    return false;
  }
  if (a.cakto_ultimo_pago === chavePagamento) return false; // ya contado

  const pago = pagoEm ? new Date(pagoEm) : agora;
  // Una renovación adelantada no pierde días: la nueva cobertura parte de lo que ya estaba pagado (sin la gracia) o del fin de la prueba.
  const candidatos = [
    new Date(a.trial_ate),
    a.pago_ate ? new Date(new Date(a.pago_ate).getTime() - CARENCIA_DIAS * DIA) : null,
  ].filter((d): d is Date => !!d && d > pago);
  const base = candidatos.length ? new Date(Math.max(...candidatos.map((d) => d.getTime()))) : pago;
  const pagoAte = coberturaDaCobranca(dataBrasilia(base), pago);

  const { data, error } = await admin
    .from("assinaturas")
    .update({ pago_ate: pagoAte, status: "ativo", cakto_ultimo_pago: chavePagamento })
    .eq("empresa_id", a.empresa_id)
    .or(`cakto_ultimo_pago.is.null,cakto_ultimo_pago.neq.${chavePagamento}`)
    .select("empresa_id");
  if (error) throw new Error(error.message);
  return (data?.length ?? 0) > 0;
}

/** Reembolso/contracargo: quita el acceso si viene de este pago. */
export async function registrarEstorno(admin: SupabaseClient, quem: Quem, idPedido: string) {
  const a = await acharAssinatura(admin, quem);
  if (!a || a.cakto_ultimo_pago !== idPedido) return false;
  const { error } = await admin
    .from("assinaturas")
    .update({ pago_ate: new Date().toISOString(), status: "vencido" })
    .eq("empresa_id", a.empresa_id);
  if (error) throw new Error(error.message);
  return true;
}

async function acharAssinatura(admin: SupabaseClient, quem: Quem) {
  if (!quem.email) return null;
  const { data } = await admin
    .from("assinaturas")
    .select("*")
    .eq("cakto_email", quem.email.trim().toLowerCase())
    .order("trial_ate", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Assinatura | null) ?? null;
}
