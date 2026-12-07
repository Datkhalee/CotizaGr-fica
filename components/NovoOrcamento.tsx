"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { criarOrcamento, atualizarOrcamento } from "@/app/actions";
import { totalItem, rotuloUnidade, type Produto } from "@/lib/produtos";
import { SERVICOS } from "@/lib/constants";
import { Valor } from "@/components/Privacidade";
import { parseMedidas, fmtM2 } from "@/lib/medidas";
import { brl, lerNumero } from "@/lib/format";
import { precoSugerido, lerMedida, type PrecoTabela } from "@/lib/etiquetaPreco";

const parseBR = lerNumero;
const r2 = (v: number) => Math.round(v * 100) / 100;
const txtBR = (v: number) => (v ? String(v) : "");

// Um item do orçamento. produto_id = null → item avulso (digitado na hora)
type Item = {
  produto_id: string | null;
  servico: string;
  unidade: string;
  descricao: string;      // nome do item (avulso) ou complemento (produto do catálogo)
  nomeProduto: string;
  tamanho: string | null; // preservado ao editar
  qtdTxt: string;
  precoTxt: string;
  largTxt: string;
  altTxt: string;
  fixo?: number;          // total original (ao editar) até mexer em qtd/preço
  lote?: boolean;         // modo "metragem total": lista de medidas somada, preço por m²
  medidasTxt?: string;    // uma medida por linha (ex: 0,45x0,80 x2)
  etq?: boolean;          // etiqueta por medida (tabela ou medida livre)
  medSel?: string;        // "2x2"... ou "outra"
  medOutra?: string;      // medida digitada (ex: 4x1)
  totalTxt?: string;      // valor total do item (sugerido pela tabela, editável)
  totalManual?: boolean;  // true depois que o usuário edita o total
};

type Padroes = { prazo: string; pagamento: string; validade: number; adicional: number };

// Formas de pagamento (vira o texto "Forma de pagamento" do PDF)
const PAG_5050 = "50% al aprobar y 50% en la entrega | Transferencia";
const PAG_PIX = "Pago total por transferencia al aprobar";
const PAG_BOLETO = "Depósito bancario";
const CARTAO_RE = /^Tarjeta de crédito hasta (\d{1,2}) cuotas$/;
type PagTipo = "5050" | "pix" | "cartao" | "boleto" | "outro";
function lerPagamento(t: string): { tipo: PagTipo; parcelas: string; outro: string } {
  const v = t.trim();
  if (!v || v === PAG_5050) return { tipo: "5050", parcelas: "3", outro: "" };
  if (v === PAG_PIX) return { tipo: "pix", parcelas: "3", outro: "" };
  if (v === PAG_BOLETO) return { tipo: "boleto", parcelas: "3", outro: "" };
  const m = v.match(CARTAO_RE);
  if (m) return { tipo: "cartao", parcelas: m[1], outro: "" };
  return { tipo: "outro", parcelas: "3", outro: v };
}
type Inicial = {
  id: string; cliente: string; data: string; validade_dias: number; prazo: string | null; pagamento: string | null;
  observacoes: string | null; bonificacao: string | null; producao_prioritaria: boolean;
  urgencia_tipo?: "valor" | "percentual"; urgencia_valor?: number | null; mostrar_prazo?: boolean; mostrar_arte?: boolean;
  envio?: boolean; valor_envio?: number | null;
  itens: { tipo: string; servico: string; tamanho: string | null; quantidade: number; descricao: string | null; valor_unitario: number; valor_total: number; medidas?: string | null }[];
};

const itemAvulso = (): Item => ({
  produto_id: null, servico: SERVICOS[0], unidade: "un", descricao: "", nomeProduto: "", tamanho: null,
  qtdTxt: "1", precoTxt: "", largTxt: "", altTxt: "",
});
const itemLote = (): Item => ({ ...itemAvulso(), unidade: "m²", lote: true, medidasTxt: "" });
const itemEtq = (): Item => ({ ...itemAvulso(), servico: "Adhesivos/Etiquetas", etq: true, medSel: "", medOutra: "", totalTxt: "", qtdTxt: "100" });
const itemDoProduto = (p: Produto): Item => ({
  produto_id: p.id, servico: p.categoria, unidade: p.unidade, descricao: "", nomeProduto: p.nome, tamanho: null,
  qtdTxt: p.unidade === "millar" ? "1000" : "1", precoTxt: txtBR(p.preco), largTxt: "", altTxt: "",
});

// Sem a tabela de preços: monta a grade a partir dos produtos de etiqueta cadastrados
// (preço por unidade; aceita também os cadastrados "por cento"). Dá preço linear por quantidade.
function gradeDosProdutos(produtos: Produto[]): PrecoTabela[] {
  const out: PrecoTabela[] = [];
  for (const p of produtos) {
    if (String(p.categoria) !== "Adhesivos/Etiquetas") continue;
    const un = String(p.unidade);
    const porUn = un === "un" ? Number(p.preco) : /cento/i.test(un) ? Number(p.preco) / 100 : null;
    const m = lerMedida(String(p.nome));
    if (porUn == null || !m || !(porUn > 0)) continue;
    for (const q of [100, 1000]) out.push({ tamanho: m.texto, quantidade: q, preco: porUn * q });
  }
  return out;
}

const qtdDe = (it: Item) => Math.max(0, parseBR(it.qtdTxt));
const totalDe = (it: Item) =>
  it.etq ? r2(parseBR(it.totalTxt ?? "")) :
  it.fixo ??
  (it.lote
    ? r2(parseMedidas(it.medidasTxt ?? "").areaTotal * parseBR(it.precoTxt))
    : totalItem(it.unidade, parseBR(it.precoTxt), qtdDe(it), parseBR(it.largTxt), parseBR(it.altTxt)));
const medidaDe = (it: Item) =>
  it.medSel === "outra" ? (lerMedida(it.medOutra ?? "")?.texto ?? "") : it.medSel ?? "";
const nomeDe = (it: Item) =>
  it.etq ? ["Etiqueta", medidaDe(it), it.descricao.trim()].filter(Boolean).join(" ") :
  it.produto_id ? [it.nomeProduto, it.descricao.trim()].filter(Boolean).join(" · ") : it.descricao.trim();

export default function NovoOrcamento({ produtos, padroes, inicial, precos = [] }: { produtos: Produto[]; padroes: Padroes; inicial?: Inicial; precos?: PrecoTabela[] }) {
  const router = useRouter();
  const editando = !!inicial;
  const [cliente, setCliente] = useState(inicial?.cliente ?? "");
  const [itens, setItens] = useState<Item[]>(() =>
    (inicial?.itens ?? []).map((it) => {
      const lote = !!it.medidas;
      const area = lote ? parseMedidas(it.medidas!).areaTotal : 0;
      return {
        ...itemAvulso(),
        servico: it.servico,
        descricao: it.tipo === "etiqueta" ? `Etiqueta ${it.tamanho ?? ""} ${it.descricao ?? ""}`.trim() : it.descricao ?? "",
        tamanho: it.tamanho,
        qtdTxt: String(it.quantidade),
        precoTxt: lote ? txtBR(area ? r2(it.valor_total / area) : 0) : txtBR(r2(it.valor_total / (it.quantidade || 1))),
        fixo: it.valor_total,
        ...(lote ? { lote: true, unidade: "m²", medidasTxt: it.medidas! } : {}),
      };
    })
  );
  // forma de pagamento (seleção)
  const pagIni = lerPagamento(inicial ? inicial.pagamento ?? "" : padroes.pagamento);
  const [pagTipo, setPagTipo] = useState<PagTipo>(pagIni.tipo);
  const [parcelas, setParcelas] = useState(pagIni.parcelas);
  const [pagOutro, setPagOutro] = useState(pagIni.outro);
  const pagamentoFinal =
    pagTipo === "5050" ? PAG_5050
    : pagTipo === "pix" ? PAG_PIX
    : pagTipo === "boleto" ? PAG_BOLETO
    : pagTipo === "cartao" ? `Tarjeta de crédito hasta ${parcelas} cuotas`
    : pagOutro.trim();

  // taxa de urgência (produção prioritária): em % sobre o total ou em R$
  const urgTipoIni: "valor" | "percentual" = inicial?.urgencia_tipo ?? (padroes.adicional > 0 ? "valor" : "percentual");
  const urgValorIni = inicial?.urgencia_valor != null ? txtBR(Number(inicial.urgencia_valor)) : urgTipoIni === "valor" && padroes.adicional > 0 ? txtBR(padroes.adicional) : "";
  const [prio, setPrio] = useState(inicial?.producao_prioritaria ?? false);
  const [urgTipo, setUrgTipo] = useState<"valor" | "percentual">(urgTipoIni);
  const [urgValorTxt, setUrgValorTxt] = useState(urgValorIni);

  // o que aparece nas condições comerciais do PDF
  const [mostrarPrazo, setMostrarPrazo] = useState(inicial?.mostrar_prazo ?? true);
  const [mostrarArte, setMostrarArte] = useState(inicial?.mostrar_arte ?? true);

  // envio pelos Correios: o valor soma no total do cliente, mas não aparece no PDF nem no faturamento
  const [envio, setEnvio] = useState<"sim" | "nao">(inicial?.envio ? "sim" : "nao");
  const [envioTxt, setEnvioTxt] = useState(inicial?.envio && inicial.valor_envio ? txtBR(Number(inicial.valor_envio)) : "");

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // tabela de preços (se a página enviar) ou, senão, os produtos de etiqueta do catálogo
  const grade = precos.length ? precos : gradeDosProdutos(produtos);

  const mudar = (i: number, patch: Partial<Item>) =>
    setItens((v) =>
      v.map((it, idx) => {
        if (idx !== i) return it;
        const novo = { ...it, ...patch };
        if ("qtdTxt" in patch || "precoTxt" in patch || "largTxt" in patch || "altTxt" in patch || "medidasTxt" in patch) delete novo.fixo;
        if (novo.etq) {
          if ("totalTxt" in patch) novo.totalManual = true;
          else {
            if ("medSel" in patch || "medOutra" in patch) novo.totalManual = false;
            if (!novo.totalManual && ("medSel" in patch || "medOutra" in patch || "qtdTxt" in patch)) {
              const sug = precoSugerido(grade, medidaDe(novo), qtdDe(novo));
              novo.totalTxt = sug ? txtBR(r2(sug)) : "";
            }
          }
        }
        return novo;
      })
    );

  function escolherProduto(i: number, id: string) {
    const p = produtos.find((x) => x.id === id);
    setItens((v) =>
      v.map((it, idx) => {
        if (idx !== i) return it;
        if (it.lote) {
          // no modo metragem total o produto só define nome e preço por m²
          const base = p ? itemDoProduto(p) : { ...itemAvulso(), unidade: "m²" };
          return { ...base, unidade: "m²", qtdTxt: "1", lote: true, medidasTxt: it.medidasTxt ?? "" };
        }
        return p ? itemDoProduto(p) : { ...itemAvulso(), qtdTxt: it.qtdTxt };
      })
    );
  }

  const total = itens.reduce((s, i) => s + totalDe(i), 0);
  const valorEnvio = envio === "sim" ? Math.max(0, parseBR(envioTxt)) : 0;
  const totalGeral = r2(total + valorEnvio);

  async function salvar() {
    if (!cliente.trim()) return setErro("Indica el cliente.");
    if (!itens.length) return setErro("Agrega al menos un ítem.");
    for (const it of itens) {
      if (!nomeDe(it)) return setErro("Ponle nombre o descripción a todos los ítems.");
      if (it.lote) {
        const m = parseMedidas(it.medidasTxt ?? "");
        if (!m.areaTotal) return setErro("Escribe las medidas del metraje total (una por línea, ej: 0.45x0.80).");
        if (m.invalidas.length) return setErro(`No entendí estas medidas: ${m.invalidas.slice(0, 3).join(" | ")}`);
        continue;
      }
      if (it.etq) {
        if (!medidaDe(it)) return setErro("Elige la medida de la etiqueta (o escríbela en Otra medida, ej: 4x1).");
        if (!qtdDe(it)) return setErro("Indica la cantidad de todos los ítems.");
        if (!(totalDe(it) > 0)) return setErro("Indica el valor total de la etiqueta.");
        continue;
      }
      if (!qtdDe(it)) return setErro("Indica la cantidad de todos los ítems.");
      if (it.unidade === "m²" && (!parseBR(it.largTxt) || !parseBR(it.altTxt))) return setErro("Indica ancho y alto (en metros) de los ítems cobrados por m².");
    }
    if (envio === "sim" && !(parseBR(envioTxt) > 0)) return setErro("Indica el valor del envío o marca \"No\".");
    setErro("");
    setSalvando(true);
    const fd = new FormData(formRef.current!);
    const payload = itens.map((it) => {
      const vt = r2(totalDe(it));
      if (it.lote) {
        const m = parseMedidas(it.medidasTxt ?? "");
        return {
          tipo: "manual" as const,
          servico: it.servico,
          tamanho: `${fmtM2(m.areaTotal)} m²`,
          quantidade: 1,
          descricao: nomeDe(it),
          valor_unitario: vt,
          valor_total: vt,
          medidas: (it.medidasTxt ?? "").trim(),
        };
      }
      const q = qtdDe(it);
      return {
        tipo: "manual" as const,
        servico: it.servico,
        tamanho: it.etq ? medidaDe(it) : it.unidade === "m²" ? `${it.largTxt} x ${it.altTxt} m` : it.tamanho,
        quantidade: Math.max(1, Math.round(q)),
        descricao: nomeDe(it),
        valor_unitario: q ? r2(vt / q) : vt,
        valor_total: vt,
      };
    });
    fd.set("itens", JSON.stringify(payload));
    try {
      if (editando) {
        fd.set("id", String(inicial!.id));
        await atualizarOrcamento(fd);
        router.push("/orcamentos");
        return;
      }
      await criarOrcamento(fd);
      setCliente("");
      setItens([]);
      formRef.current?.reset();
      const p0 = lerPagamento(padroes.pagamento);
      setPagTipo(p0.tipo); setParcelas(p0.parcelas); setPagOutro(p0.outro);
      setPrio(false); setUrgTipo(urgTipoIni); setUrgValorTxt(urgValorIni);
      setMostrarPrazo(true); setMostrarArte(true);
      setEnvio("nao"); setEnvioTxt("");
    } catch (e: any) {
      setErro(e.message ?? "Error al guardar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form ref={formRef} className="space-y-4" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="col-span-2">
          <label className="rotulo" htmlFor="cliente">Cliente</label>
          <input id="cliente" name="cliente" value={cliente} onChange={(e) => setCliente(e.target.value)} required className="campo" placeholder="Nombre del cliente" />
        </div>
        <div>
          <label className="rotulo" htmlFor="data">Fecha</label>
          <input id="data" name="data" type="date" defaultValue={inicial?.data ?? new Date().toISOString().slice(0, 10)} className="campo" />
        </div>
        <div>
          <label className="rotulo" htmlFor="validade_dias">Validez (días)</label>
          <input id="validade_dias" name="validade_dias" defaultValue={String(inicial?.validade_dias ?? padroes.validade)} inputMode="numeric" className="campo" />
        </div>
        <div className="col-span-2">
          <div className="flex items-center justify-between gap-2">
            <label className="rotulo" htmlFor="prazo">Plazo de producción</label>
            <label className="flex items-center gap-1 text-[11px] text-mute">
              <input type="checkbox" name="mostrar_prazo" checked={mostrarPrazo} onChange={(e) => setMostrarPrazo(e.target.checked)} className="h-3.5 w-3.5 accent-ciano" />
              mostrar en el PDF
            </label>
          </div>
          <input id="prazo" name="prazo" defaultValue={inicial ? inicial.prazo ?? "" : padroes.prazo} className={`campo ${mostrarPrazo ? "" : "opacity-50"}`} />
        </div>
        <div className="col-span-2">
          <label className="rotulo" htmlFor="pagTipo">Forma de pago</label>
          <div className="flex gap-2">
            <select id="pagTipo" className="campo" value={pagTipo} onChange={(e) => setPagTipo(e.target.value as PagTipo)}>
              <option value="5050">50% al aprobar y 50% en la entrega</option>
              <option value="pix">Pago total al aprobar</option>
              <option value="cartao">Tarjeta de crédito (en cuotas)</option>
              <option value="boleto">Depósito bancario</option>
              <option value="outro">Otro (escribir)</option>
            </select>
            {pagTipo === "cartao" && (
              <select className="campo w-28 shrink-0" value={parcelas} onChange={(e) => setParcelas(e.target.value)} aria-label="Cuotas">
                {Array.from({ length: 12 }, (_, k) => k + 1).map((n) => <option key={n} value={String(n)}>{n}x</option>)}
              </select>
            )}
          </div>
          {pagTipo === "outro" && (
            <input className="campo mt-2" value={pagOutro} onChange={(e) => setPagOutro(e.target.value)} placeholder="Ej: 30% al aprobar y 70% en la entrega" />
          )}
          <input type="hidden" name="pagamento" value={pagamentoFinal} />
        </div>
        <div className="col-span-2 md:col-span-4">
          <div className="rotulo">¿Es para envío (paquetería)?</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="envio" value="nao" checked={envio === "nao"} onChange={() => setEnvio("nao")} className="h-4 w-4 accent-ciano" />
              <span>No</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="envio" value="sim" checked={envio === "sim"} onChange={() => setEnvio("sim")} className="h-4 w-4 accent-ciano" />
              <span>Sí</span>
            </label>
          </div>
          {envio === "sim" && (
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
              <div>
                <label className="rotulo" htmlFor="valor_envio">Valor del envío ($)</label>
                <input id="valor_envio" name="valor_envio" className="campo" inputMode="decimal" value={envioTxt} onChange={(e) => setEnvioTxt(e.target.value)} placeholder="0.00" />
              </div>
              <p className="col-span-2 flex items-end pb-2 text-xs text-mute">Se suma al total que paga el cliente. No aparece como línea en el PDF y no entra en la facturación.</p>
            </div>
          )}
        </div>
        <div className="col-span-2 md:col-span-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="producao_prioritaria" checked={prio} onChange={(e) => setPrio(e.target.checked)} className="h-4 w-4 accent-ciano" />
              <span>Ofrecer producción prioritaria (recargo por urgencia)</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="mostrar_arte" checked={mostrarArte} onChange={(e) => setMostrarArte(e.target.checked)} className="h-4 w-4 accent-ciano" />
              <span>Mostrar &quot;Arte final&quot; (enviar archivo) en el PDF</span>
            </label>
          </div>
          {prio && (
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
              <div>
                <label className="rotulo" htmlFor="urgencia_tipo">Cobrar en</label>
                <select
                  id="urgencia_tipo" name="urgencia_tipo" className="campo" value={urgTipo}
                  onChange={(e) => {
                    const t = e.target.value as "valor" | "percentual";
                    setUrgTipo(t);
                    setUrgValorTxt(t === "valor" && padroes.adicional > 0 ? txtBR(padroes.adicional) : "");
                  }}
                >
                  <option value="percentual">Porcentaje (%) sobre el total</option>
                  <option value="valor">Valor fijo ($)</option>
                </select>
              </div>
              <div>
                <label className="rotulo" htmlFor="urgencia_valor">{urgTipo === "percentual" ? "Porcentaje (%)" : "Valor ($)"}</label>
                <input
                  id="urgencia_valor" name="urgencia_valor" className="campo" inputMode="decimal" value={urgValorTxt}
                  onChange={(e) => setUrgValorTxt(e.target.value)} placeholder={urgTipo === "percentual" ? "Ex: 30" : "0,00"}
                />
              </div>
              {urgTipo === "percentual" && parseBR(urgValorTxt) > 0 && (
                <div className="col-span-2 flex items-end pb-2 text-sm text-mute">
                  <span>Recargo de <strong className="text-ink"><Valor>{brl(r2((total * parseBR(urgValorTxt)) / 100))}</Valor></strong> sobre <Valor>{brl(total)}</Valor></span>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="col-span-2 md:col-span-2">
          <label className="rotulo" htmlFor="bonificacao">Bonificación (opcional)</label>
          <input id="bonificacao" name="bonificacao" defaultValue={inicial?.bonificacao ?? ""} className="campo" placeholder="Ej: obsequio o ítem extra, sin cambio en el valor" />
        </div>
        <div className="col-span-2 md:col-span-4">
          <label className="rotulo" htmlFor="observacoes">Observaciones (opcional)</label>
          <input id="observacoes" name="observacoes" defaultValue={inicial?.observacoes ?? ""} className="campo" />
        </div>
      </div>

      <div className="rounded-lg border border-line">
        <div className="flex items-center justify-between border-b border-line p-3">
          <span className="text-sm font-semibold text-ink">Ítems de la cotización</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setItens((v) => [...v, itemAvulso()])} className="botao2 py-1 text-xs">+ Agregar ítem</button>
            <button type="button" onClick={() => setItens((v) => [...v, itemLote()])} className="botao2 py-1 text-xs">+ Metraje total</button>
            <button type="button" onClick={() => setItens((v) => [...v, itemEtq()])} className="botao2 py-1 text-xs">+ Etiqueta (medida)</button>
          </div>
        </div>
        {itens.length === 0 ? (
          <p className="p-4 text-sm text-mute">
            Aún no hay ítems. Haz clic en &quot;Agregar ítem&quot; y elige un producto de tu catálogo{produtos.length === 0 && " (regístralo en Productos y servicios)"} o escribe un ítem suelto.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {itens.map((it, i) => it.etq ? (
              <li key={i} className="grid grid-cols-2 gap-2 p-3 md:grid-cols-12">
                <div className="col-span-2 md:col-span-2">
                  <label className="rotulo">Medida</label>
                  <select className="campo" value={it.medSel ?? ""} onChange={(e) => mudar(i, { medSel: e.target.value })}>
                    <option value="">Elige...</option>
                    {[...new Set(grade.map((p) => p.tamanho))].sort((a, b) => parseFloat(a) - parseFloat(b)).map((t) => <option key={t} value={t}>{t} cm</option>)}
                    <option value="outra">Otra medida...</option>
                  </select>
                  {it.medSel === "outra" && (
                    <input className="campo mt-1" value={it.medOutra ?? ""} onChange={(e) => mudar(i, { medOutra: e.target.value })} placeholder="Ex: 4x1" autoFocus />
                  )}
                  {it.medSel === "outra" && !!it.medOutra && !medidaDe(it) && <div className="mt-1 text-[11px] text-magenta">Usa el formato 4x1</div>}
                </div>
                <div className="col-span-2 md:col-span-3">
                  <label className="rotulo">Complemento (opcional)</label>
                  <input className="campo" value={it.descricao} onChange={(e) => mudar(i, { descricao: e.target.value })} placeholder="Ej: mate, redonda" />
                </div>
                <div className="md:col-span-2">
                  <label className="rotulo">Cant.</label>
                  <input className="campo" inputMode="numeric" value={it.qtdTxt} onChange={(e) => mudar(i, { qtdTxt: e.target.value })} />
                </div>
                <div className="md:col-span-3">
                  <label className="rotulo">Valor total ($)</label>
                  <input className="campo" inputMode="decimal" value={it.totalTxt ?? ""} onChange={(e) => mudar(i, { totalTxt: e.target.value })} placeholder="0.00" />
                  <div className="mt-1 text-[11px] text-mute">{it.medSel === "outra" ? "Estimado por el área; puedes ajustar" : "Según la tabla; puedes ajustar"}</div>
                </div>
                <div className="col-span-2 flex items-end justify-between gap-2 md:col-span-2">
                  <span className="pb-2 font-display font-semibold text-ciano"><Valor>{brl(totalDe(it))}</Valor></span>
                  <button type="button" onClick={() => setItens((v) => v.filter((_, idx) => idx !== i))} className="rounded p-1.5 text-mute hover:bg-magenta/15 hover:text-magenta" aria-label="Quitar ítem">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                  </button>
                </div>
              </li>
            ) : it.lote ? (
              <li key={i} className="grid grid-cols-2 gap-2 p-3 md:grid-cols-12">
                <div className="col-span-2 md:col-span-4">
                  <label className="rotulo">Producto / servicio (por m²)</label>
                  <select className="campo" value={it.produto_id ?? ""} onChange={(e) => escolherProduto(i, e.target.value)}>
                    <option value="">Ítem suelto (escribir)</option>
                    {produtos.filter((p) => p.unidade === "m²").map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                  <div className="mt-1 text-[11px] text-mute">Metraje total · el PDF muestra una sola línea</div>
                </div>
                <div className="col-span-2 md:col-span-4">
                  <label className="rotulo">{it.produto_id ? "Complemento (opcional)" : "Descripción del ítem"}</label>
                  <input className="campo" value={it.descricao} onChange={(e) => mudar(i, { descricao: e.target.value })} placeholder={it.produto_id ? "Ej: mate" : "Ej: Impresión digital · vinil mate"} />
                </div>
                <div className="md:col-span-2">
                  <label className="rotulo">Precio (m²) ($)</label>
                  <input className="campo" inputMode="decimal" value={it.precoTxt} onChange={(e) => mudar(i, { precoTxt: e.target.value })} placeholder="0.00" />
                </div>
                <div className="col-span-2 flex items-end justify-between gap-2 md:col-span-2">
                  <span className="pb-2 font-display font-semibold text-ciano"><Valor>{brl(totalDe(it))}</Valor></span>
                  <button type="button" onClick={() => setItens((v) => v.filter((_, idx) => idx !== i))} className="rounded p-1.5 text-mute hover:bg-magenta/15 hover:text-magenta" aria-label="Quitar ítem">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                  </button>
                </div>
                <div className="col-span-2 md:col-span-12">
                  <label className="rotulo">Medidas en metros, una por línea (usa &quot;x2&quot; al final para repetir; &quot;cm&quot; convierte)</label>
                  <textarea
                    className="campo font-mono text-sm"
                    rows={6}
                    value={it.medidasTxt ?? ""}
                    onChange={(e) => mudar(i, { medidasTxt: e.target.value })}
                    placeholder={"0.45 x 0.80\n0.50 x 0.60 x2\n0.30 x 0.30 x10"}
                  />
                  {(() => {
                    const m = parseMedidas(it.medidasTxt ?? "");
                    return (
                      <div className="mt-1 text-xs text-mute">
                        {m.linhas} {m.linhas === 1 ? "medida" : "medidas"} · {m.pecas} {m.pecas === 1 ? "pieza" : "piezas"} · <strong className="text-ink">{fmtM2(m.areaTotal)} m²</strong> en total
                        {m.invalidas.length > 0 && <span className="text-magenta"> · no entendí: {m.invalidas.slice(0, 3).join(" | ")}</span>}
                      </div>
                    );
                  })()}
                </div>
              </li>
            ) : (
              <li key={i} className="grid grid-cols-2 gap-2 p-3 md:grid-cols-12">
                <div className="col-span-2 md:col-span-4">
                  <label className="rotulo">Producto / servicio</label>
                  <select className="campo" value={it.produto_id ?? ""} onChange={(e) => escolherProduto(i, e.target.value)}>
                    <option value="">Ítem suelto (escribir)</option>
                    {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                  {it.produto_id && <div className="mt-1 text-[11px] text-mute">Cobrado {rotuloUnidade(it.unidade)}</div>}
                </div>
                <div className="col-span-2 md:col-span-3">
                  <label className="rotulo">{it.produto_id ? "Complemento (opcional)" : "Descripción del ítem"}</label>
                  <input className="campo" value={it.descricao} onChange={(e) => mudar(i, { descricao: e.target.value })} placeholder={it.produto_id ? "Ej: mate, 4x4 colores" : "Qué es el ítem"} />
                </div>
                {it.unidade === "m²" && (
                  <>
                    <div className="md:col-span-1">
                      <label className="rotulo">Ancho (m)</label>
                      <input className="campo" inputMode="decimal" value={it.largTxt} onChange={(e) => mudar(i, { largTxt: e.target.value })} placeholder="1.00" />
                    </div>
                    <div className="md:col-span-1">
                      <label className="rotulo">Alto (m)</label>
                      <input className="campo" inputMode="decimal" value={it.altTxt} onChange={(e) => mudar(i, { altTxt: e.target.value })} placeholder="2.00" />
                    </div>
                  </>
                )}
                <div className="md:col-span-1">
                  <label className="rotulo">Cant.</label>
                  <input className="campo" inputMode="decimal" value={it.qtdTxt} onChange={(e) => mudar(i, { qtdTxt: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <label className="rotulo">Precio {it.unidade !== "un" ? `(${it.unidade})` : ""} ($)</label>
                  <input className="campo" inputMode="decimal" value={it.precoTxt} onChange={(e) => mudar(i, { precoTxt: e.target.value })} placeholder="0.00" />
                </div>
                <div className="col-span-2 flex items-end justify-between gap-2 md:col-span-1">
                  <span className="pb-2 font-display font-semibold text-ciano"><Valor>{brl(totalDe(it))}</Valor></span>
                  <button type="button" onClick={() => setItens((v) => v.filter((_, idx) => idx !== i))} className="rounded p-1.5 text-mute hover:bg-magenta/15 hover:text-magenta" aria-label="Quitar ítem">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {itens.length > 0 && (
          <div className="space-y-1 border-t border-line p-3">
            {valorEnvio > 0 && (
              <>
                <div className="flex items-center justify-between text-sm text-mute">
                  <span>Ítems</span>
                  <span><Valor>{brl(total)}</Valor></span>
                </div>
                <div className="flex items-center justify-between text-sm text-mute">
                  <span>Envío (no aparece en el PDF)</span>
                  <span><Valor>{brl(valorEnvio)}</Valor></span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm text-mute">Total de la cotización</span>
              <span className="font-display text-lg font-bold text-ink"><Valor>{brl(totalGeral)}</Valor></span>
            </div>
          </div>
        )}
      </div>

      {erro && <p className="text-sm text-magenta" role="alert">{erro}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={salvando} className="botao disabled:opacity-60">
          {salvando ? "Guardando..." : editando ? "Guardar cambios" : "Guardar cotización"}
        </button>
        {editando && <a href="/orcamentos" className="botao2">Cancelar</a>}
      </div>
    </form>
  );
}
