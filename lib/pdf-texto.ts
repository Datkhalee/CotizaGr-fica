// Textos y formato de los PDFs (funciones puras, sin base de datos ni red).

/** Quita los caracteres que la fuente estándar del PDF no soporta (emoji, etc.). Conserva acentos, ñ, ¿ y ¡. */
export const pdfTxt = (v: string | null | undefined) => (v ?? "").replace(/[^ -~ -ÿ]/g, "").trim();

/** Teléfono tal como lo escribió la persona (con código de país), sin reformatear. */
export function telefoneBR(v: string | null | undefined) {
  return (v ?? "").trim();
}

/** Identificación fiscal (NIT, RFC, RUC, RUT...): se muestra tal como se escribió. */
export function documentoBR(v: string | null | undefined) {
  return { rotulo: "ID fiscal", valor: (v ?? "").trim() };
}

/**
 * Líneas de información del pie de los PDFs (ID fiscal · correo · dirección), solo con lo que la empresa completó.
 * Se parte en nuevas líneas según el ancho y se limita a 3 líneas para no invadir el contenido.
 */
export function rodapeInfo(
  e: { cnpj: string | null; email: string | null; endereco: string | null }, medir: (t: string) => number, larguraPrimeira: number, larguraTotal: number,
): string[] {
  const doc = documentoBR(e.cnpj);
  const partes = [e.cnpj ? `${doc.rotulo} ${pdfTxt(doc.valor)}` : "", pdfTxt(e.email), pdfTxt(e.endereco)].filter(Boolean);
  const cortar = (t: string, max: number) => {
    if (medir(t) <= max) return t;
    let c = t;
    while (c.length > 1 && medir(c + "…") > max) c = c.slice(0, -1);
    return c.trimEnd() + "…";
  };
  const linhas: string[] = [];
  let atual = "";
  for (const p of partes) {
    const max = linhas.length === 0 ? larguraPrimeira : larguraTotal;
    const tentativa = atual ? `${atual}   ·   ${p}` : p;
    if (!atual || medir(tentativa) <= max) atual = tentativa;
    else {
      linhas.push(cortar(atual, max));
      atual = p;
    }
  }
  if (atual) linhas.push(cortar(atual, linhas.length === 0 ? larguraPrimeira : larguraTotal));
  return linhas.slice(0, 3);
}
