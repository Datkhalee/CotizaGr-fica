"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { adminDb } from "@/lib/supabase-admin";
import { getEmpresa } from "@/lib/empresa";
import { meuPapel } from "@/lib/papel";
import { cabeOtro, FUNCIONARIOS_INCLUIDOS } from "@/lib/assentos";
import { situacaoEquipe } from "@/lib/equipe";

const volver = (m: string): never => redirect(`/equipe?erro=${encodeURIComponent(m)}`);
const ok = (m: string): never => redirect(`/equipe?ok=${encodeURIComponent(m)}`);

async function exigirDueno() {
  const emp = await getEmpresa();
  if ((await meuPapel()) !== "dono") redirect("/producao");
  return emp;
}

export async function convidarFuncionario(fd: FormData) {
  const emp = await exigirDueno();
  const nombre = String(fd.get("nome") ?? "").trim().slice(0, 80);
  if (!nombre) return volver("Escribe el nombre del empleado.");

  const { equipe, pendentes } = await situacaoEquipe(emp.id);
  if (!cabeOtro(equipe, pendentes)) {
    return volver(`Tu plan incluye hasta ${FUNCIONARIOS_INCLUIDOS} empleados. Quita uno o cancela una invitación pendiente para agregar otro.`);
  }
  const { error } = await adminDb().from("convites").insert({ empresa_id: emp.id, nome: nombre });
  if (error) {
    console.error("convidar/insert:", error.message);
    return volver("No se pudo crear la invitación.");
  }
  revalidatePath("/equipe");
  return ok("Invitación creada. Copia el enlace y envíaselo al empleado.");
}

export async function cancelarConvite(fd: FormData) {
  await exigirDueno();
  const { error } = await db().from("convites").delete().eq("id", String(fd.get("id")));
  if (error) return volver("No se pudo cancelar la invitación.");
  revalidatePath("/equipe");
  return ok("Invitación cancelada.");
}

export async function removerFuncionario(fd: FormData) {
  await exigirDueno();
  const { error } = await db().rpc("remover_membro", { p_user: String(fd.get("id")) });
  if (error) return volver("No se pudo quitar al empleado.");
  revalidatePath("/equipe");
  return ok("Empleado quitado. Su acceso se cerró.");
}
