"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { getEmpresa } from "@/lib/empresa";
import { meuPapel } from "@/lib/papel";
import { enviarLogo } from "./empresa-actions";

const voltar = (m: string): never => redirect(`/comecar?erro=${encodeURIComponent(m)}`);
const txt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s || null;
};

/** Única etapa obligatoria: datos de la empresa. Al guardar, se libera todo el sistema. */
export async function salvarDadosIniciais(fd: FormData) {
  await getEmpresa();
  if ((await meuPapel()) !== "dono") redirect("/producao");
  const emp = await getEmpresa();

  const nome = (txt(fd.get("nome")) ?? "").slice(0, 80);
  if (!nome) return voltar("Indica el nombre de la empresa.");

  // Identificación fiscal: opcional y libre (NIT, RFC, RUC, RUT, CUIT...)
  const doc = (txt(fd.get("cnpj")) ?? "").slice(0, 30);

  const tel = String(fd.get("telefone") ?? "").replace(/[^\d+]/g, "");
  const digitos = tel.replace(/\D/g, "");
  if (digitos.length < 8 || digitos.length > 15) return voltar("Indica el WhatsApp con código de país, por ejemplo +57 300 123 4567.");

  const { error } = await db()
    .from("empresas")
    .update({ nome, cnpj: doc || null, telefone: String(fd.get("telefone") ?? "").trim() })
    .eq("id", emp.id);
  if (error) return voltar("No se pudo guardar. Inténtalo de nuevo.");

  // el logo es opcional: si falla, los datos ya están guardados y el sistema se libera igual
  const logo = fd.get("logo");
  if (logo instanceof File && logo.size > 0) {
    try {
      await enviarLogo(fd);
    } catch (e) {
      console.error("comecar/logo:", e); // la persona sube el logo después, en Configuración
    }
  }
  revalidatePath("/", "layout");
  redirect("/");
}
