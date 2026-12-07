"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { adminDb } from "@/lib/supabase-admin";
import { getEmpresa } from "@/lib/empresa";
import { getAssinatura } from "@/lib/assinatura";

const volver = (msg: string): never => redirect(`/assinatura?erro=${encodeURIComponent(msg)}`);

/** Guarda el correo con el que se va a pagar (el webhook de Cakto identifica la cuenta por ese correo) y abre el checkout. */
export async function iniciarAssinatura(fd: FormData) {
  const emp = await getEmpresa();
  const a = await getAssinatura();
  if (!a) return volver("No encontramos tu suscripción. Cierra sesión y vuelve a entrar.");

  const nombre = String(fd.get("nome") ?? "").trim() || emp.nome;
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return volver("Escribe un correo electrónico válido.");

  const { error } = await adminDb().from("assinaturas").update({ cakto_nome: nombre, cakto_email: email }).eq("empresa_id", emp.id);
  if (error) {
    console.error("iniciarAssinatura:", error.message);
    return volver("No pudimos guardar tus datos ahora. Intenta de nuevo.");
  }
  redirect("/assinatura/pagar");
}

/** Renovar el mes: vuelve a abrir el checkout con el correo ya guardado. */
export async function abrirCobranca() {
  await getEmpresa();
  const a = await getAssinatura();
  if (!a?.cakto_email) return volver("Aún no indicaste con qué correo vas a pagar.");
  redirect("/assinatura/pagar?renovar=1");
}

export async function sairDaTelaAssinatura() {
  await db().auth.signOut();
  redirect("/login");
}
