"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { getEmpresa } from "@/lib/empresa";
import { meuPapel } from "@/lib/papel";
import { CATEGORIAS_GASTO } from "@/lib/constants";
import { hoje, lerNumero } from "@/lib/format";

const TIPOS = ["comum", "reposicao", "trafego"];
// "Impuestos" tiene tratamiento propio (reserva aparte), por eso no entra en los sobres
const CATS_OK: string[] = CATEGORIAS_GASTO.filter((c) => c !== "Impuestos");

// A sugestão que toda conta nova recebe (o cliente pode voltar a ela quando quiser)
const SUGESTAO = [
  { nome: "Material", pct: 30, categoria: "Material", extras: [] as string[], tipo: "reposicao", ordem: 1 },
  { nome: "Publicidad", pct: 20, categoria: "Publicidad (Ads)", extras: [] as string[], tipo: "trafego", ordem: 2 },
  { nome: "Retiro del dueño", pct: 30, categoria: "Retiro del dueño", extras: [] as string[], tipo: "comum", ordem: 3 },
  { nome: "Caja de la empresa", pct: 20, categoria: "Caja de la empresa", extras: ["Gastos fijos", "Cuotas de equipos"], tipo: "comum", ordem: 4 },
];

function valor(v: FormDataEntryValue | null) { return lerNumero(v); }
const txt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s || null;
};
async function run(p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(error.message);
}
const voltar = (m: string): never => redirect(`/config?erro=${encodeURIComponent(m)}#assessor`);
const ok = (m: string): never => redirect(`/config?ok=${encodeURIComponent(m)}#assessor`);
function tudo() {
  ["/", "/assessor", "/gastos", "/fluxo", "/config", "/relatorio"].forEach((p) => revalidatePath(p));
}
async function exigirDono() {
  await getEmpresa();
  if ((await meuPapel()) !== "dono") redirect("/producao");
}

type Dados = { nome: string; pct: number; categoria: string; extras: string[]; tipo: string };

/** Lê os campos de um envelope. Devolve os dados ou um texto de erro. */
function ler(fd: FormData, suf: string, principalAtual = ""): Dados | string {
  const nome = (txt(fd.get(`nome_${suf}`)) ?? "").slice(0, 40);
  if (!nome) return "Ponle nombre a todos los sobres.";
  const pct = Math.min(100, Math.max(0, valor(fd.get(`pct_${suf}`))));
  const cats = fd.getAll(`cats_${suf}`).map(String).filter((c) => CATS_OK.includes(c));
  if (!cats.length) return `Elige al menos una categoría de gasto para el sobre "${nome}".`;
  // mantém a categoria principal de antes (ela é usada nas retiradas); senão, a primeira marcada
  const categoria = cats.includes(principalAtual) ? principalAtual : cats[0];
  const tipo = TIPOS.includes(String(fd.get(`tipo_${suf}`))) ? String(fd.get(`tipo_${suf}`)) : "comum";
  return { nome, pct, categoria, extras: cats.filter((c) => c !== categoria), tipo };
}

export async function salvarAssessor(fd: FormData) {
  await exigirDono();
  const s = db();
  const empId = (await getEmpresa()).id;

  const itens: { id?: string; d: Dados }[] = [];
  for (const id of fd.getAll("env_id").map(String)) {
    const r = ler(fd, id, String(fd.get(`principal_${id}`) ?? ""));
    if (typeof r === "string") return voltar(r);
    itens.push({ id, d: r });
  }
  if (txt(fd.get("nome_novo"))) {
    const r = ler(fd, "novo");
    if (typeof r === "string") return voltar(r);
    itens.push({ d: r });
  }

  // cada categoria de gasto só pode alimentar um envelope (senão o mesmo gasto contaria duas vezes)
  const dono = new Map<string, string>();
  for (const { d } of itens) {
    for (const c of [d.categoria, ...d.extras]) {
      if (dono.has(c)) return voltar(`La categoría "${c}" está en dos sobres ("${dono.get(c)}" y "${d.nome}"). Cada categoría solo puede estar en uno.`);
      dono.set(c, d.nome);
    }
  }
  if (itens.filter((i) => i.d.tipo === "trafego").length > 1) return voltar("Solo un sobre puede ser el de publicidad (retorno del tráfico).");

  for (const { id, d } of itens) {
    if (id) await run(s.from("envelopes").update({ nome: d.nome, pct: d.pct, categoria: d.categoria, extras: d.extras, tipo: d.tipo }).eq("id", id));
  }
  const novo = itens.find((i) => !i.id);
  if (novo) {
    const { data: ult } = await s.from("envelopes").select("ordem").order("ordem", { ascending: false }).limit(1);
    await run(s.from("envelopes").insert({ ...novo.d, ordem: Number(ult?.[0]?.ordem ?? 0) + 1 }));
  }

  await run(
    s.from("config").update({
      das_mensal: valor(fd.get("das_mensal")),
      assessor_inicio: txt(fd.get("assessor_inicio")) ?? hoje(),
    }).eq("empresa_id", empId)
  );
  tudo();
  return ok("Mi Asesor guardado.");
}

export async function excluirEnvelope(fd: FormData) {
  await exigirDono();
  const id = String(fd.get("excluir") ?? "");
  if (!id) return voltar("Sobre no encontrado.");
  await run(db().from("envelopes").delete().eq("id", id));
  tudo();
  return ok("Sobre quitado. Los gastos registrados siguen guardados.");
}

export async function restaurarSugestaoAssessor() {
  await exigirDono();
  const s = db();
  const { data } = await s.from("envelopes").select("id");
  const ids = (data ?? []).map((e) => e.id as string);
  if (ids.length) await run(s.from("envelopes").delete().in("id", ids));
  await run(s.from("envelopes").insert(SUGESTAO));
  tudo();
  return ok("Volvimos a la sugerencia: Material 30%, Publicidad 20%, Retiro del dueño 30% y Caja 20%.");
}
