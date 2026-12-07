import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { db } from "@/lib/supabase";
import { brl } from "@/lib/format";
import { getEmpresa, coresPdf, pdfTxt, desenharLogo, telefoneBR, rodapeInfo } from "@/lib/empresa";
import { parseMedidas } from "@/lib/medidas";
import { LOCALE } from "@/lib/marca";

const PRETO_FAIXA = rgb(0.09, 0.09, 0.09);
const PRETO = rgb(0.11, 0.11, 0.11);
const CINZA = rgb(0.4, 0.42, 0.41);
const LINHA = rgb(0.87, 0.87, 0.87);
const BRANCO = rgb(1, 1, 1);

const mm = (v: number) => v * 2.834645669; // mm → pt

function quebraTexto(font: any, size: number, texto: string, larguraMax: number) {
  const palavras = texto.split(" ");
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const teste = (atual + " " + p).trim();
    if (font.widthOfTextAtSize(teste, size) > larguraMax && atual) {
      linhas.push(atual);
      atual = p;
    } else {
      atual = teste;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

// true = el PDF avisa "Envío: incluido en el valor total" (sin mostrar el valor). Por defecto: no avisa nada.
const AVISAR_ENVIO_INCLUSO = false;

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const id = params.id;
  const emp = await getEmpresa();
  const { PRIM, SEC, MIX } = coresPdf(emp);
  const s = db();
  const { data: cfgP } = await s.from("config").select("adicional_prioridade").maybeSingle();
  const adicional = Number(cfgP?.adicional_prioridade ?? 0);
  const { data: orc, error } = await s.from("orcamentos").select("*").eq("id", id).single();
  if (error || !orc) return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  const { data: itensRaw } = await s.from("orcamento_itens").select("*").eq("orcamento_id", id).order("ordem");
  const itens = (itensRaw ?? []).map((i) => ({ ...i, valor_unitario: Number(i.valor_unitario), valor_total: Number(i.valor_total) }));

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Propuesta comercial - ${orc.cliente}`);
  const W = mm(210), H = mm(297), M = mm(20);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  let page = pdf.addPage([W, H]);

  // pdf-lib solo escribe Latin-1 (acentos, ñ, ¿, ¡ funcionan); el resto de caracteres se quita para no romper el PDF
  const limpa = (t: string) => String(t ?? "").replace(/[^\x20-\x7E\xA0-\xFF–—•]/g, "");
  const drawText = (text: string, x: number, y: number, opts: { size?: number; font?: any; color?: any; align?: "left" | "right" } = {}) => {
    const { size = 10, font = reg, color = PRETO, align = "left" } = opts;
    const t = limpa(text);
    const w = font.widthOfTextAtSize(t, size);
    const xx = align === "right" ? x - w : x;
    page.drawText(t, { x: xx, y, size, font, color });
  };

  const faixaPretaH = mm(9);
  const faixaCorH = mm(4);
  const terco = W / 3;
  const topoConteudo = H - faixaPretaH - faixaCorH;

  // Pie de página: medidas calculadas una vez (valen para todas las páginas)
  const faixaBaixoY = faixaPretaH + faixaCorH;
  const agradece = "Gracias por la oportunidad.";
  const info = rodapeInfo(emp, (t) => reg.widthOfTextAtSize(t, 8), W - 2 * M - reg.widthOfTextAtSize(agradece, 8) - mm(8), W - 2 * M);
  const passo = mm(3.8);
  const yNome = faixaBaixoY + mm(3) + Math.max(1, info.length) * passo; // las líneas quedan sobre la franja de color
  // Nada del contenido puede bajar de este límite (queda sobre la línea del pie)
  const limiteY = yNome + mm(5) + mm(8);

  // Marco de la página actual: fondo, franjas de arriba y de abajo, texto del pie
  const desenharMoldura = () => {
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: BRANCO });

    // franja superior: negra + 3 colores pegados abajo
    page.drawRectangle({ x: 0, y: H - faixaPretaH, width: W, height: faixaPretaH, color: PRETO_FAIXA });
    page.drawRectangle({ x: 0, y: H - faixaPretaH - faixaCorH, width: terco, height: faixaCorH, color: PRIM });
    page.drawRectangle({ x: terco, y: H - faixaPretaH - faixaCorH, width: terco, height: faixaCorH, color: SEC });
    page.drawRectangle({ x: 2 * terco, y: H - faixaPretaH - faixaCorH, width: W - 2 * terco, height: faixaCorH, color: MIX });

    // pie: línea fina, texto y franja negra + colores (espeja el tope)
    page.drawLine({ start: { x: M, y: yNome + mm(5) }, end: { x: W - M, y: yNome + mm(5) }, thickness: 0.7, color: LINHA });
    drawText(pdfTxt(emp.nome).toUpperCase(), M, yNome, { size: 9, font: bold, color: PRETO });
    drawText(telefoneBR(pdfTxt(emp.telefone)), W - M, yNome, { size: 9, font: bold, color: PRIM, align: "right" });
    info.forEach((t, i) => drawText(t, M, yNome - (i + 1) * passo, { size: 8, color: CINZA }));
    drawText(agradece, W - M, yNome - passo, { size: 8, color: CINZA, align: "right" });
    page.drawRectangle({ x: 0, y: faixaPretaH, width: terco, height: faixaCorH, color: PRIM });
    page.drawRectangle({ x: terco, y: faixaPretaH, width: terco, height: faixaCorH, color: SEC });
    page.drawRectangle({ x: 2 * terco, y: faixaPretaH, width: W - 2 * terco, height: faixaCorH, color: MIX });
    page.drawRectangle({ x: 0, y: 0, width: W, height: faixaPretaH, color: PRETO_FAIXA });
  };

  // Empieza una página nueva (solo marco) y devuelve la y inicial del contenido
  const novaPagina = () => {
    page = pdf.addPage([W, H]);
    desenharMoldura();
    return topoConteudo - mm(14);
  };

  desenharMoldura();

  // Logo de la empresa (solo en la primera página, esquina superior derecha, bajo las franjas)
  await desenharLogo(pdf, page, emp, { x: W - M - mm(50), y: topoConteudo - mm(5) - mm(22), w: mm(50), h: mm(22), direita: true });

  let y = topoConteudo - mm(18);
  drawText("PROPUESTA COMERCIAL", M, y, { size: 22, font: bold, color: PRETO });
  page.drawLine({ start: { x: M, y: y - mm(3) }, end: { x: M + mm(58), y: y - mm(3) }, thickness: 1.3, color: PRIM });
  drawText(dataExtenso(orc.data), M, y - mm(9), { size: 9, color: CINZA });

  y -= mm(24);
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.7, color: LINHA });

  y -= mm(10);
  drawText("CLIENTE", M, y, { size: 8, color: CINZA });
  drawText(orc.cliente.toUpperCase(), M, y - mm(7), { size: 16, font: bold, color: PRETO });
  drawText("VALIDEZ DE LA PROPUESTA", W - M, y, { size: 8, color: CINZA, align: "right" });
  drawText(`${orc.validade_dias} días`, W - M, y - mm(6.5), { size: 11, font: bold, color: PRETO, align: "right" });

  y -= mm(17);
  drawText("A continuación presentamos los valores solicitados.", M, y, { size: 9.5, color: CINZA });
  y -= mm(11);

  // ---------- Bloque "ETIQUETAS ADHESIVAS" — franja negra con barra lateral de color ----------
  const temEtiqueta = itens.some((i) => i.tipo === "etiqueta");
  if (temEtiqueta) {
    const blocoH = mm(9);
    page.drawRectangle({ x: M, y: y - blocoH, width: W - 2 * M, height: blocoH, color: PRETO_FAIXA });
    page.drawRectangle({ x: M, y: y - blocoH, width: mm(1.6), height: blocoH, color: SEC });
    drawText("ETIQUETAS ADHESIVAS", M + mm(6), y - mm(6.3), { size: 10.5, font: bold, color: BRANCO });
    y -= blocoH;
    y -= mm(6);
    drawText("Producción a la medida según el pedido.", M, y, { size: 8, color: CINZA });
    y -= mm(8);
  }

  // ---------- Tabla ÍTEM | TAMAÑO | CANT. | UNITARIO | VALOR (salto de página automático) ----------
  const colItem = M, colTam = M + mm(78), colQtd = M + mm(108), colUni = M + mm(138), colVal = W - M;
  const cabecalhoTabela = () => {
    drawText("ÍTEM", colItem, y, { size: 8, font: bold, color: CINZA });
    drawText("TAMAÑO", colTam, y, { size: 8, font: bold, color: CINZA });
    drawText("CANT.", colQtd, y, { size: 8, font: bold, color: CINZA });
    drawText("UNITARIO", colUni, y, { size: 8, font: bold, color: CINZA, align: "right" });
    drawText("VALOR", colVal, y, { size: 8, font: bold, color: CINZA, align: "right" });
    y -= mm(2.5);
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: PRETO });
  };
  cabecalhoTabela();

  const alturaLinha = mm(9) + mm(3.5);
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i];
    if (y - alturaLinha < limiteY) {
      y = novaPagina();
      cabecalhoTabela();
    }
    y -= mm(9);
    const nomeItem = it.tipo === "etiqueta" ? (it.descricao ? `Adhesivo ${it.descricao}` : "Adhesivo") : (it.descricao ?? it.servico);
    drawText(nomeItem, colItem, y, { size: 9.5, font: bold, color: PRETO });
    drawText(it.tamanho ? (it.tipo === "etiqueta" ? `${it.tamanho} cm` : it.tamanho) : "—", colTam, y, { size: 9.5, color: CINZA });
    // ítem en "metraje total": una sola línea (metraje sumado + precio por m²), sin listar las medidas
    const area = it.medidas ? parseMedidas(it.medidas).areaTotal : 0;
    drawText(it.medidas ? "—" : `${it.quantidade} un.`, colQtd, y, { size: 9.5, color: CINZA });
    drawText(it.medidas && area ? `${brl(it.valor_total / area)}/m²` : brl(it.valor_unitario), colUni, y, { size: 9.5, color: CINZA, align: "right" });
    drawText(brl(it.valor_total), colVal, y, { size: 10, font: bold, color: PRETO, align: "right" });
    y -= mm(3.5);
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.4, color: LINHA });
  }

  // ---------- Bloque VALOR TOTAL — franja negra con barra lateral de color ----------
  // Envío: suma al valor total del cliente, pero no aparece como línea en el PDF
  const totalItens = itens.reduce((s2, i) => s2 + i.valor_total, 0);
  const valorEnvio = orc.envio ? Number(orc.valor_envio ?? 0) : 0;
  const totalGeral = totalItens + valorEnvio;
  const totalBlocoH = mm(13);
  if (y - mm(9) - totalBlocoH < limiteY) y = novaPagina() + mm(9);
  y -= mm(9);
  page.drawRectangle({ x: M, y: y - totalBlocoH, width: W - 2 * M, height: totalBlocoH, color: PRETO_FAIXA });
  page.drawRectangle({ x: M, y: y - totalBlocoH, width: mm(1.6), height: totalBlocoH, color: SEC });
  drawText("VALOR TOTAL", M + mm(6), y - mm(8.3), { size: 9.5, font: bold, color: BRANCO });
  drawText(brl(totalGeral), W - M - mm(6), y - mm(8.6), { size: 14, font: bold, color: rgb(1, 1, 1), align: "right" });
  y -= totalBlocoH;

  // ---------- Condiciones comerciales ----------
  const pctTxt = (v: number) => `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(v)}%`;
  const urgV = orc.urgencia_valor != null ? Number(orc.urgencia_valor) : 0;
  let textoUrgencia = "Opcional: entrega en hasta 48 h; consulta el recargo.";
  if (orc.urgencia_tipo === "percentual" && urgV > 0) {
    // % sobre el total cerrado de la propuesta, ya convertido en dinero
    const extra = Math.round(totalItens * urgV) / 100; // el recargo por urgencia no se aplica al envío
    textoUrgencia = `Opcional: entrega en hasta 48 h con un recargo de ${pctTxt(urgV)} sobre el valor (${brl(extra)}).`;
  } else {
    const fixo = urgV > 0 ? urgV : adicional;
    if (fixo > 0) textoUrgencia = `Opcional: entrega en hasta 48 h con un recargo de ${brl(fixo)} sobre el valor.`;
  }

  // plazo y arte final solo aparecen si están marcados en la cotización
  const cond: [string, string][] = [];
  if (orc.mostrar_prazo !== false) cond.push(["Plazo de producción", orc.prazo ?? "5 días hábiles tras la aprobación del arte"]);
  cond.push(["Forma de pago", orc.pagamento ?? "50% al aprobar y 50% en la entrega | Transferencia"]);
  if (AVISAR_ENVIO_INCLUSO && valorEnvio > 0) cond.push(["Envío", "Incluido en el valor total."]);
  if (orc.mostrar_arte !== false) cond.push(["Arte final", "Enviar en alta resolución en formato PDF, AI o CDR."]);
  if (orc.bonificacao) cond.push(["Bonificación", orc.bonificacao]);
  if (orc.producao_prioritaria) cond.push(["Producción prioritaria", textoUrgencia]);
  if (orc.observacoes) cond.push(["Observación", orc.observacoes]);

  const condLinhas = cond.map(([titulo, texto]) => ({ titulo, linhas: quebraTexto(reg, 8.5, limpa(texto), W - M - (M + mm(38))) }));
  const alturaCond = mm(15) + mm(10) + condLinhas.reduce((s2, c) => s2 + c.linhas.length * mm(4.2) + mm(4), 0);
  if (y - alturaCond < limiteY) y = novaPagina() + mm(15);

  y -= mm(15);
  drawText("CONDICIONES COMERCIALES", M, y, { size: 10.5, font: bold, color: PRETO });
  page.drawLine({ start: { x: M, y: y - mm(3) }, end: { x: M + mm(48), y: y - mm(3) }, thickness: 1.3, color: SEC });
  y -= mm(10);

  for (const { titulo, linhas } of condLinhas) {
    drawText(titulo, M, y, { size: 8.5, font: bold, color: PRETO });
    linhas.forEach((lt, j) => drawText(lt, M + mm(38), y - j * mm(4.2), { size: 8.5, color: CINZA }));
    y -= linhas.length * mm(4.2) + mm(4);
  }

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Propuesta_${orc.cliente.replace(/\s+/g, "_")}.pdf"`,
    },
  });
}

function dataExtenso(iso: string) {
  const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} de ${meses[m - 1]} de ${a}`;
}
