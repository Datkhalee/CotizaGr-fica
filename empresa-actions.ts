"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { getEmpresa } from "@/lib/empresa";
import { lerNumero } from "@/lib/format";

const txt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s || null;
};
const num = (v: FormDataEntryValue | null) => Math.max(0, lerNumero(v));
const HEX = /^#[0-9a-fA-F]{6}$/;

async function run(p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(error.message);
}

/* ---------- Dados da empresa e cores dos PDFs ---------- */
export async function salvarEmpresa(fd: FormData) {
  const e = await getEmpresa();
  const prim = String(fd.get("cor_primaria") ?? "");
  const sec = String(fd.get("cor_secundaria") ?? "");
  // Teléfono / WhatsApp obligatorio (con código de país): es lo que libera el sistema la primera vez
  const tel = txt(fd.get("telefone"));
  const digitos = (tel ?? "").replace(/\D/g, "");
  if (digitos.length < 8 || digitos.length > 15) {
    redirect(`/config?erro=${encodeURIComponent("Indica el WhatsApp de la empresa con código de país, por ejemplo +57 300 123 4567.")}`);
  }
  // Datos mínimos de la empresa (aparecen en cotizaciones y órdenes en PDF)
  const nomeEmp = txt(fd.get("nome"));
  const emailEmp = txt(fd.get("email"));
  const enderecoEmp = txt(fd.get("endereco"));
  if (!nomeEmp) redirect(`/config?erro=${encodeURIComponent("Indica el nombre de la empresa.")}`);
  if (!emailEmp || !/^\S+@\S+\.\S+$/.test(emailEmp)) redirect(`/config?erro=${encodeURIComponent("Indica un correo electrónico válido de la empresa.")}`);
  if (!enderecoEmp) redirect(`/config?erro=${encodeURIComponent("Indica la dirección de la empresa (ciudad y país como mínimo).")}`);
  const primeiraVez = !(e.telefone ?? "").trim();
  await run(
    db().from("empresas").update({
      nome: txt(fd.get("nome")) ?? e.nome,
      cnpj: txt(fd.get("cnpj")),
      telefone: tel,
      email: txt(fd.get("email")),
      endereco: txt(fd.get("endereco")),
      cor_primaria: HEX.test(prim) ? prim : e.cor_primaria,
      cor_secundaria: HEX.test(sec) ? sec : e.cor_secundaria,
    }).eq("id", e.id)
  );
  revalidatePath("/", "layout");
  // Primera configuración completada: se libera el sistema y entra al panel
  if (primeiraVez) redirect("/");
}

/* ---------- Logo (PNG/JPG até 2 MB; confere o conteúdo real do arquivo) ---------- */
export async function enviarLogo(fd: FormData) {
  const e = await getEmpresa();
  const f = fd.get("logo");
  if (!(f instanceof File) || f.size === 0) return;
  if (f.size > 2 * 1024 * 1024) throw new Error("El logo debe pesar como máximo 2 MB.");
  const b = new Uint8Array(await f.arrayBuffer());
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (!png && !jpg) throw new Error("Sube el logo en PNG o JPG.");
  const path = `${e.id}/logo.${png ? "png" : "jpg"}`;
  const s = db();
  if (e.logo_path && e.logo_path !== path) await s.storage.from("logos").remove([e.logo_path]);
  const up = await s.storage.from("logos").upload(path, b, { upsert: true, contentType: png ? "image/png" : "image/jpeg" });
  if (up.error) throw new Error(up.error.message);
  await run(s.from("empresas").update({ logo_path: path }).eq("id", e.id));
  revalidatePath("/", "layout");
}

export async function removerLogo() {
  const e = await getEmpresa();
  const s = db();
  if (e.logo_path) await s.storage.from("logos").remove([e.logo_path]);
  await run(s.from("empresas").update({ logo_path: null }).eq("id", e.id));
  revalidatePath("/", "layout");
}

/* ---------- Materiais ---------- */
export async function criarMaterial(fd: FormData) {
  await run(
    db().from("materiais").insert({
      nome: txt(fd.get("nome")) ?? "Material",
      unidade: txt(fd.get("unidade")) ?? "un",
      custo_unitario: num(fd.get("custo_unitario")),
      fornecedor: txt(fd.get("fornecedor")),
      estoque: txt(fd.get("estoque")) ? num(fd.get("estoque")) : null,
      observacoes: txt(fd.get("observacoes")),
    })
  );
  revalidatePath("/materiais");
}

export async function atualizarMaterial(fd: FormData) {
  await run(
    db().from("materiais").update({
      nome: txt(fd.get("nome")) ?? "Material",
      unidade: txt(fd.get("unidade")) ?? "un",
      custo_unitario: num(fd.get("custo_unitario")),
      fornecedor: txt(fd.get("fornecedor")),
      estoque: txt(fd.get("estoque")) ? num(fd.get("estoque")) : null,
      observacoes: txt(fd.get("observacoes")),
    }).eq("id", String(fd.get("id")))
  );
  revalidatePath("/materiais");
}

export async function excluirMaterial(fd: FormData) {
  await run(db().from("materiais").delete().eq("id", String(fd.get("id"))));
  revalidatePath("/materiais");
}

/* ---------- Produtos e serviços ---------- */
const UNID = ["un", "millar", "m²", "m", "hora", "servicio"];
function dadosProduto(fd: FormData) {
  const u = String(fd.get("unidade") ?? "un");
  return {
    nome: txt(fd.get("nome")) ?? "Producto",
    categoria: txt(fd.get("categoria")) ?? "Otros",
    unidade: UNID.includes(u) ? u : "un",
    preco: num(fd.get("preco")),
    descricao: txt(fd.get("descricao")),
  };
}

export async function criarProduto(fd: FormData) {
  await run(db().from("produtos").insert(dadosProduto(fd)));
  revalidatePath("/produtos");
}

export async function atualizarProduto(fd: FormData) {
  await run(db().from("produtos").update(dadosProduto(fd)).eq("id", String(fd.get("id"))));
  revalidatePath("/produtos");
}

export async function excluirProduto(fd: FormData) {
  await run(db().from("produtos").delete().eq("id", String(fd.get("id"))));
  revalidatePath("/produtos");
}
