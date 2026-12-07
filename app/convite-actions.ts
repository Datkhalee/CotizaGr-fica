"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

const TOKEN = /^[0-9a-f]{32,128}$/;

export async function aceitarConvite(fd: FormData) {
  const token = String(fd.get("token") ?? "");
  if (!TOKEN.test(token)) redirect("/login");
  const { error } = await db().rpc("aceitar_convite", { p_token: token });
  if (error) {
    const m = error.message ?? "";
    const msg = m.includes("ya pertenece") ? "Esta cuenta ya pertenece a una empresa. Usa otro correo para entrar como empleado."
      : m.includes("cupo") ? "La empresa no tiene cupo disponible. Pídele al responsable que libere un cupo."
      : "Invitación inválida o vencida. Pide una nueva al responsable.";
    redirect(`/convite/${token}?erro=${encodeURIComponent(msg)}`);
  }
  redirect("/producao");
}
