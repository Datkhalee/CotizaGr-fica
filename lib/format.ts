import { LOCALE, SIMBOLO_MONEDA, ZONA_HORARIA } from "./marca";

// Nota: se mantienen los nombres (brl, dataBR...) para no tocar todas las pantallas; ahora formatean en la moneda y el país configurados.
const dosDecimales = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const brl = (v: number) => {
  const n = Number(v || 0);
  return `${n < 0 ? "-" : ""}${SIMBOLO_MONEDA} ${dosDecimales.format(Math.abs(n))}`;
};
export const num = (v: number) => new Intl.NumberFormat(LOCALE).format(v || 0);
export const pct = (v: number, d = 1) =>
  `${(isFinite(v) ? v * 100 : 0).toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d })}%`;

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MESES_LONGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const mesAtual = () => {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: ZONA_HORARIA }));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const hoje = () => {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: ZONA_HORARIA }));
  return `${mesAtual()}-${String(d.getDate()).padStart(2, "0")}`;
};
export const mesDe = (data: string) => data.slice(0, 7);
export const somaMes = (mes: string, n: number) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const mesCurto = (mes: string) => MESES[Number(mes.slice(5, 7)) - 1];
export const mesLongo = (mes: string) => `${MESES_LONGO[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
export const dataBR = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
export const ultimoDia = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return `${mes}-${String(new Date(a, m, 0).getDate()).padStart(2, "0")}`;
};

// Número para campo de formulario, siempre con punto decimal: 362.8 → "362.80"
export const paraCampo = (v: number) => Number(v || 0).toFixed(2);

// Lee un número escrito por una persona en cualquier formato latino: "1.500,50", "1,500.50", "1500.5", "$ 1.500", "362,8".
// Usa el separador decimal del país configurado (LOCALE) para resolver los casos ambiguos ("1.500" / "1,500").
const SEP_DECIMAL = (new Intl.NumberFormat(LOCALE).formatToParts(1.1).find((p) => p.type === "decimal")?.value ?? ",") as "," | ".";
export function lerNumero(entrada: unknown): number {
  let s = String(entrada ?? "").replace(/[^\d.,-]/g, "");
  if (!s || s === "-") return 0;
  const neg = s.startsWith("-");
  s = s.replace(/-/g, "");
  const ultPonto = s.lastIndexOf("."), ultVirg = s.lastIndexOf(",");
  let decimal: "." | "," | null = null;
  if (ultPonto >= 0 && ultVirg >= 0) decimal = ultPonto > ultVirg ? "." : ",";          // el último separador es el decimal
  else if (ultPonto >= 0 || ultVirg >= 0) {
    const sep = (ultPonto >= 0 ? "." : ",") as "." | ",";
    const cuantos = s.split(sep).length - 1;
    const tras = s.length - s.lastIndexOf(sep) - 1;
    if (cuantos > 1) decimal = null;                                                       // "1.500.000" → miles
    else if (sep === SEP_DECIMAL) decimal = sep;                                           // el separador propio del país es decimal
    else decimal = tras === 3 ? null : sep;                                                // "1.500" (país con coma) → miles; "1.5" → decimal
  }
  const limpio = decimal
    ? s.split(decimal === "." ? "," : ".").join("").replace(decimal, ".")
    : s.replace(/[.,]/g, "");
  const v = Number(limpio);
  return isFinite(v) ? (neg ? -v : v) : 0;
}