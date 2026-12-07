import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { estadoDe, type Assinatura } from "@/lib/assinatura-regras";

export const dynamic = "force-dynamic";

/** Estado de la suscripción de la empresa del usuario (la pantalla de pago lo consulta cada pocos segundos). */
export async function GET() {
  const { data } = await db().from("assinaturas").select("*").maybeSingle();
  const a = (data as Assinatura) ?? null;
  if (!a) return NextResponse.json({ error: "no autenticado" }, { status: 401 });
  return NextResponse.json({ estado: estadoDe(a), pagoAte: a.pago_ate });
}
