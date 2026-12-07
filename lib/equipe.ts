import "server-only";
import { adminDb } from "./supabase-admin";
import type { Assinatura } from "./assinatura-regras";

/** Cuántos empleados, invitaciones pendientes y la suscripción de la empresa (leído por el servidor). */
export async function situacaoEquipe(empresaId: string) {
  const admin = adminDb();
  const [eq, pe, as] = await Promise.all([
    admin.from("membros").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId).eq("papel", "equipe"),
    admin.from("convites").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId).is("usado_em", null).gt("expira_em", new Date().toISOString()),
    admin.from("assinaturas").select("*").eq("empresa_id", empresaId).maybeSingle(),
  ]);
  return { equipe: eq.count ?? 0, pendentes: pe.count ?? 0, a: (as.data as Assinatura | null) ?? null };
}
