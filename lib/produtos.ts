export const UNIDADES = ["un", "millar", "m²", "m", "hora", "servicio"] as const;

export type Produto = {
  id: string; nome: string; categoria: string; unidade: string; preco: number; descricao: string | null; ativo: boolean;
};

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Total do item conforme a unidade de cobrança do produto. */
export function totalItem(unidade: string, preco: number, qtd: number, largura = 0, altura = 0) {
  if (unidade === "millar") return r2((qtd / 1000) * preco);
  if (unidade === "m²") return r2(qtd * largura * altura * preco);
  return r2(qtd * preco);
}

export const rotuloUnidade = (u: string) =>
  ({ un: "por unidad", millar: "por millar (1.000 un)", "m²": "por m²", m: "por metro", hora: "por hora", "servicio": "por servicio" } as Record<string, string>)[u] ?? `por ${u}`;
