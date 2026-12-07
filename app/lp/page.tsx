/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import MetaPixel from "@/components/MetaPixel";
import CookiesAviso from "@/components/CookiesAviso";
import BarraSuporte from "@/components/BarraSuporte";
import { getEmpresaOuNull } from "@/lib/empresa";
import { MARCA, SOPORTE_WHATSAPP, precioPlanTexto } from "@/lib/marca";

/* ====== EDITA AQUÍ ====== */
// Capturas de pantalla: por defecto salen de /public/lp (mismas fotos que la landing de Brasil).
// Para usar capturas en español, reemplaza los PNG de public/lp o define NEXT_PUBLIC_LP_IMG_URL.
const IMG = process.env.NEXT_PUBLIC_LP_IMG_URL || "/lp";
/* ========================= */

const PRECIO = `US$ ${precioPlanTexto()}`; // ej. "US$ 9,90" (separador decimal según el país configurado)

export const metadata: Metadata = {
  title: `${MARCA} — Cotizaciones, órdenes de trabajo y finanzas para imprentas`,
  description:
    "Sistema para imprentas y publicidad visual: cotizaciones en PDF con tu logo, órdenes de trabajo, control de caja y equipo de producción. Sin permanencia.",
  robots: { index: true, follow: true },
  openGraph: {
    title: `${MARCA} — gestión para imprentas y publicidad visual`,
    description: "Cotizaciones en PDF, órdenes de trabajo, caja y equipo de producción en un solo lugar. Sin permanencia.",
    ...(IMG ? { images: [`${IMG}/dashboard.png`] } : {}),
    type: "website",
    locale: "es_LA",
  },
};

type Recurso = { id: string; titulo: string; chamada: string; texto: string; itens: string[]; img: string; alt: string };

const RECURSOS: Recurso[] = [
  {
    id: "dashboard", titulo: "Panel", chamada: "Todo el mes en una sola pantalla",
    texto: "Abres el sistema y ya sabes cómo va tu imprenta: cuánto vendiste, cuánto gastaste y cuánto te quedó.",
    itens: ["Facturación, gastos y ganancia neta del período", "Mejores clientes y productos más vendidos", "Gráficos comparando los últimos 6 meses", "Alertas de lo que merece tu atención ahora"],
    img: "dashboard.png", alt: `Panel financiero de ${MARCA}`,
  },
  {
    id: "orcamentos", titulo: "Cotizaciones", chamada: "Cotización profesional en PDF, con tu logo y tus colores",
    texto: "Arma la propuesta en minutos eligiendo de tu catálogo y envía un PDF presentable a tu cliente.",
    itens: ["Registra tus productos y servicios como los cobras: unidad, millar, m², metro, hora", "Cálculo automático de m² y de millares", "¿El cliente aprobó? Se convierte en orden de trabajo con un clic", "PDF con logo, colores, plazo y condiciones de pago"],
    img: "orcamentos.png", alt: "Pantalla de cotizaciones",
  },
  {
    id: "os", titulo: "Órdenes de trabajo", chamada: "Producción bajo control, del pedido a la entrega",
    texto: "Cada trabajo con su plazo, su estado y el archivo del diseño. Nada se pierde en el camino.",
    itens: ["Etapas: abierta, en producción, lista y entregada", "Alertas de atrasada, entrega hoy y entrega mañana", "Adjunta el diseño (imagen o PDF) en la propia orden", "Cobra el saldo, avisa al cliente por WhatsApp e imprime la orden"],
    img: "os.png", alt: "Pantalla de órdenes de trabajo",
  },
  {
    id: "clientes", titulo: "Clientes y pedidos", chamada: "Sabe exactamente quién te debe",
    texto: "Anticipo al aprobar, saldo en la entrega. El sistema te muestra quién debe todo y quién pagó solo una parte.",
    itens: ["Historial de pedidos y pagos por cliente", "Panel de quién falta por pagar: debe todo o pagó una parte", "Cobra el saldo con un clic, sin hojas de cálculo", "Marca de cliente nuevo"],
    img: "clientes.png", alt: "Pantalla de clientes y pedidos",
  },
  {
    id: "assessor", titulo: "Mi Asesor", chamada: "Deja de mezclar el dinero de la imprenta con el tuyo",
    texto: "El dinero que entra se divide en sobres: material, publicidad, retiro del dueño y caja de la empresa. Ves lo que ya puedes gastar.",
    itens: ["Divide lo cobrado, no solo lo vendido", "Aviso de cuándo ya alcanza para reponer material", "Retorno de lo invertido en publicidad", "Retiro del dueño sin desordenar la ganancia"],
    img: "assessor.png", alt: "Pantalla de Mi Asesor con los sobres",
  },
  {
    id: "fluxo", titulo: "Flujo de caja", chamada: "Entradas, salidas y saldo, día a día",
    texto: "Mira lo que entró, lo que salió y cuánto tienes en caja ahora, mes a mes.",
    itens: ["Saldo al inicio del mes y caja actual", "Entradas y salidas del período", "Resultado del mes de un vistazo"],
    img: "fluxo.png", alt: "Pantalla del flujo de caja",
  },
  {
    id: "faturamento", titulo: "Facturación y ganancia", chamada: "Descubre si el mes dejó ganancia de verdad",
    texto: "Compara facturación, gastos y ganancia mes a mes y mira el margen. Sin cuentas de cabeza.",
    itens: ["Facturación, gastos y ganancia lado a lado", "Margen de ganancia por mes", "Evolución en el tiempo"],
    img: "faturamento.png", alt: "Pantalla de facturación y ganancia",
  },
  {
    id: "relatorio", titulo: "Informe mensual", chamada: "El cierre del mes listo, en PDF",
    texto: "Al final del mes, un informe con los números, los sobres, el tráfico, las órdenes y recomendaciones para el siguiente.",
    itens: ["PDF listo para guardar o enviarle a tu socio", "Recomendaciones automáticas según tus números", "Meta sugerida para el próximo mes"],
    img: "relatorio.png", alt: "Pantalla del informe mensual",
  },
  {
    id: "config", titulo: "Configuración", chamada: "Con la cara de tu imprenta",
    texto: "Sube tu logo, elige los colores y completa tus datos. Todo aparece en los PDF que recibe el cliente.",
    itens: ["Logo, colores, ID fiscal y teléfono en cotizaciones y órdenes de trabajo", "Gastos fijos y caja inicial", "Plazo y forma de pago por defecto de las cotizaciones"],
    img: "config.png", alt: "Pantalla de configuración",
  },
];

const OUTROS = [
  { t: "Productos y servicios libres", d: "Registra lo que vende tu imprenta, con el nombre y el precio que quieras. Sirve para impresión digital, offset y publicidad visual." },
  { t: "Materiales", d: "Controla vinil, papel, lona, tinta y todo lo que compras, con costo y proveedor." },
  { t: "Gastos por categoría", d: "Registra cada gasto y sigue el peso de cada categoría en el mes." },
  { t: "Oculta los valores con 1 clic", d: "El ojito de arriba oculta todos los valores de la pantalla. Ideal para usarlo frente a un cliente." },
];

const FAQ = [
  { p: "¿Necesito instalar algo?", r: `No. ${MARCA} funciona en el navegador, en el computador o en el celular. Entras con correo y contraseña.` },
  { p: "¿Sirve para imprentas offset y para publicidad visual?", r: "Sí. Registras tus propios productos y servicios y eliges cómo cobrar: por unidad, millar, m², metro, hora o servicio." },
  { p: "¿Hay prueba gratis?", r: "No. Creas tu cuenta y activas el acceso con tu primera mensualidad. Es un precio bajo y sin permanencia: si no te sirve, no renuevas." },
  { p: "¿Cómo pago?", r: "En dólares, con tarjeta, PayPal o métodos locales (OXXO, SPEI, PSE, Nequi...). El acceso se activa apenas se confirma el pago." },
  { p: "¿Mis datos se mezclan con los de otras imprentas?", r: "No. Cada empresa tiene sus datos aislados y nadie de afuera puede ver tu información." },
  { p: "¿Cómo funciona el acceso de los empleados?", r: "Los invitas con un enlace y cada empleado crea su propio usuario. Solo ve las órdenes de trabajo en producción, sin valores. Tu plan incluye hasta 2 empleados." },
  { p: "¿Se me cobra automáticamente cada mes?", r: "No. No hay cobro automático ni permanencia: cada mes pagas tu mensualidad cuando quieras renovar. Si no pagas, simplemente se pausa el acceso (tus datos quedan guardados)." },
];

const wa = (msg: string) => (SOPORTE_WHATSAPP ? `https://wa.me/${SOPORTE_WHATSAPP}?text=${encodeURIComponent(msg)}` : null);

export default async function LandingPage() {
  const hablar = wa(`¡Hola! Quiero saber más sobre ${MARCA}.`);
  // con sesión: el layout ya muestra la barra y su espacio; sin sesión: la propia página la muestra
  const logado = !!(await getEmpresaOuNull());
  return (
    <div className={`bg-bg text-ink${logado ? "" : " pt-7 print:pt-0"}`}>
      {!logado && <BarraSuporte />}
      <MetaPixel evento="ViewContent" dados={{ content_name: `Landing ${MARCA}`, content_category: "landing" }} />
      <CookiesAviso />
      {/* ---------- arriba ---------- */}
      <header className="sticky top-7 z-30 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3">
          <Link href="/" className="font-display text-xl font-bold">
            {MARCA}
          </Link>
          <nav className="ml-6 hidden items-center gap-5 text-sm text-mute md:flex" aria-label="Secciones">
            <a href="#recursos" className="hover:text-ink">Funciones</a>
            <a href="#equipe" className="hover:text-ink">Equipo</a>
            <a href="#preco" className="hover:text-ink">Precio</a>
            <a href="#faq" className="hover:text-ink">Preguntas</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="botao2 py-1.5 text-sm">Entrar</Link>
            <Link href="/cadastro" className="botao py-1.5 text-sm">Empezar</Link>
          </div>
        </div>
      </header>

      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_0%,rgba(0,174,239,0.20),transparent_70%)]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-14 text-center lg:pt-20">
          <p className="mx-auto mb-4 inline-block rounded-full border border-ciano/40 bg-ciano/10 px-3 py-1 text-xs font-semibold text-ciano">
            Para imprentas y publicidad visual
          </p>
          <h1 className="mx-auto max-w-4xl font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Cotizaciones, órdenes de trabajo y finanzas de tu imprenta <span className="text-ciano">en un solo lugar</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-mute">
            Basta de hojas de cálculo, cuadernos y chats. Arma cotizaciones en PDF con tu logo, controla la producción y sabe cuánto te quedó al final del mes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/cadastro" className="botao px-6 py-3 text-base">Empezar ahora</Link>
            <a href="#recursos" className="botao2 px-6 py-3 text-base">Ver el sistema por dentro</a>
          </div>
          <p className="mt-3 text-sm text-mute">Sin cobro automático · Sin permanencia</p>

          {IMG && (
            <div className="mx-auto mt-12 max-w-5xl rounded-2xl border border-line bg-panel p-2 shadow-[0_30px_80px_-20px_rgba(0,174,239,0.35)]">
              <img src={`${IMG}/dashboard.png`} alt={`Panel financiero de ${MARCA}`} className="w-full rounded-xl" />
            </div>
          )}
        </div>
      </section>

      {/* ---------- dolores ---------- */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center font-display text-3xl font-bold">Si tu imprenta funciona así, está perdiendo dinero</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ["Cotizaciones por WhatsApp y de memoria", "El cliente pide, calculas de cabeza, olvidas lo que prometiste y después no sabes si se cerró."],
            ["Hojas de cálculo que nadie actualiza", "El dinero entra y sale y, a fin de mes, nadie sabe si hubo ganancia de verdad."],
            ["Producción a punta de recados", "El empleado pregunta qué hacer, el plazo se escapa y el diseño se pierde en la conversación."],
          ].map(([t, d]) => (
            <div key={t} className="painel p-5">
              <h3 className="font-display text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-mute">{d}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-8 max-w-2xl text-center text-mute">
          {MARCA} nació dentro de una imprenta de publicidad visual, para resolver el día a día de verdad: de la cotización al dinero en caja.
        </p>
      </section>

      {/* ---------- funciones (un bloque por menú) ---------- */}
      <section id="recursos" className="scroll-mt-16 border-t border-line/70 bg-panel/30 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center font-display text-3xl font-bold">Todo lo que tu imprenta necesita, en un solo sistema</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-mute">Mira cada pantalla por dentro.</p>

          <div className="mt-14 space-y-20">
            {RECURSOS.map((r, i) => (
              <article key={r.id} id={r.id} className={`grid scroll-mt-20 items-center gap-8 ${IMG ? "lg:grid-cols-2" : ""}`}>
                <div className={IMG && i % 2 ? "lg:order-2" : ""}>
                  <p className="text-sm font-semibold uppercase tracking-wide text-ciano">{r.titulo}</p>
                  <h3 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{r.chamada}</h3>
                  <p className="mt-3 text-mute">{r.texto}</p>
                  <ul className="mt-5 space-y-2.5">
                    {r.itens.map((t) => (
                      <li key={t} className="flex gap-2.5 text-[15px]">
                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ciano/15 text-xs text-ciano" aria-hidden>✓</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {IMG && (
                  <div className={`rounded-2xl border border-line bg-panel p-2 shadow-xl ${i % 2 ? "lg:order-1" : ""}`}>
                    <img src={`${IMG}/${r.img}`} alt={r.alt} loading="lazy" className="w-full rounded-xl" />
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OUTROS.map((o) => (
              <div key={o.t} className="painel p-5">
                <h3 className="font-display text-base font-semibold">{o.t}</h3>
                <p className="mt-2 text-sm text-mute">{o.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- equipo ---------- */}
      <section id="equipe" className="scroll-mt-16 mx-auto max-w-6xl px-5 py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-ciano">Equipo</p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Tu empleado ve la producción. Solo eso.</h2>
            <p className="mt-3 text-mute">
              Invita a tu equipo con un enlace. Cada uno tiene su propio usuario y entra desde cualquier computador, viendo solo lo que necesita para producir. Los números de la empresa quedan solo contigo.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold text-ciano">El empleado ve</h3>
                <ul className="space-y-1.5 text-sm">
                  {["Órdenes de trabajo en curso", "Ítems y cantidades", "Plazo de entrega", "Observaciones", "El archivo de diseño"].map((t) => <li key={t}>✓ {t}</li>)}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold text-magenta">El empleado no ve</h3>
                <ul className="space-y-1.5 text-sm text-mute">
                  {["Valores en dinero", "Caja y gastos", "Teléfono de los clientes", "Cotizaciones", "Configuración y suscripción"].map((t) => <li key={t}>✕ {t}</li>)}
                </ul>
              </div>
            </div>
            <p className="mt-6 text-sm text-mute">
              Tu plan incluye hasta 2 empleados, sin costo adicional. Si un empleado se va, le quitas el acceso al instante.
            </p>
          </div>

          {/* demostración de la pantalla de Producción (datos ficticios) */}
          <div className="rounded-2xl border border-line bg-panel p-4 shadow-xl" aria-label="Ejemplo de la pantalla de producción del empleado">
            <p className="mb-3 text-xs text-mute">Pantalla del empleado (ejemplo)</p>
            <div className="space-y-3">
              {[
                { n: "0012", c: "Panadería Central", st: "En producción", cls: "bg-ciano/15 text-ciano", prazo: "Entrega mañana", pc: "text-amarelo", itens: ["2x Pendón 1x2 m (lona)", "500x Tarjeta de presentación 4x4 tintas"] },
                { n: "0013", c: "Autopartes Rivera", st: "Abierta", cls: "bg-amarelo/15 text-amarelo", prazo: "Entrega en 4 días", pc: "text-mute", itens: ["100x Etiqueta 5x5 cm", "1x Rotulación de puerta"] },
              ].map((o) => (
                <div key={o.n} className="rounded-xl border border-line bg-bg p-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-mute">OT #{o.n}</span>
                    <span className="font-medium">{o.c}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${o.cls}`}>{o.st}</span>
                    <span className={`ml-auto text-xs ${o.pc}`}>{o.prazo}</span>
                  </div>
                  <ul className="mt-2 space-y-0.5 text-sm">{o.itens.map((t) => <li key={t}>{t}</li>)}</ul>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="flex h-10 w-14 items-center justify-center rounded-md border border-line bg-panel text-[10px] font-semibold text-ciano">DISEÑO</span>
                    <span className="rounded-lg bg-ciano px-3 py-1.5 text-xs font-semibold text-bg">{o.st === "Abierta" ? "Iniciar producción" : "Marcar como lista"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- cómo funciona ---------- */}
      <section className="border-t border-line/70 bg-panel/30 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center font-display text-3xl font-bold">Empieza en minutos</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              ["1", "Crea tu cuenta", "Registro rápido y activas tu suscripción. Pon el logo y los colores de tu imprenta."],
              ["2", "Registra tus productos", "Como los cobras: por unidad, millar, m², metro o servicio."],
              ["3", "Emite tu primera cotización", "Elige el cliente y los ítems y envía el PDF. ¿Aprobó? Se vuelve orden de trabajo."],
            ].map(([n, t, d]) => (
              <div key={n} className="painel p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ciano font-display font-bold text-bg">{n}</span>
                <h3 className="mt-3 font-display text-lg font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-mute">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- precio ---------- */}
      <section id="preco" className="scroll-mt-16 mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center font-display text-3xl font-bold sm:text-4xl">Un precio simple</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-mute">Todo incluido. Sin costo de inscripción y sin permanencia.</p>
        <div className="mx-auto mt-10 max-w-md rounded-2xl border border-ciano/50 bg-panel p-7 shadow-[0_20px_60px_-20px_rgba(0,174,239,0.4)]">
          <p className="text-sm font-semibold uppercase tracking-wide text-ciano">Plan completo</p>
          <p className="mt-2 font-display text-5xl font-bold">{PRECIO}<span className="text-lg font-normal text-mute"> /mes</span></p>
          <ul className="mt-6 space-y-2.5 text-[15px]">
            {[
              "Todas las funciones del sistema",
              "Cotizaciones, órdenes de trabajo y clientes sin límite",
              "PDF con tu logo y tus colores",
              "Hasta 2 empleados incluidos",
              "Pago en dólares con tarjeta, PayPal, OXXO, SPEI, PSE o Nequi",
              "Sin cobro automático: tú decides cada mes si renuevas",
            ].map((t) => (
              <li key={t} className="flex gap-2.5"><span className="text-ciano" aria-hidden>✓</span><span>{t}</span></li>
            ))}
          </ul>
          <Link href="/cadastro" className="botao mt-7 w-full py-3 text-base">Empezar ahora</Link>
          <p className="mt-3 text-center text-xs text-mute">Pago seguro en dólares · Sin cobro automático</p>
        </div>
      </section>

      {/* ---------- preguntas ---------- */}
      <section id="faq" className="scroll-mt-16 border-t border-line/70 bg-panel/30 py-16">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="text-center font-display text-3xl font-bold">Preguntas frecuentes</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.p} className="painel group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">
                  {f.p}
                  <span className="text-ciano transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 text-sm text-mute">{f.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- llamada final ---------- */}
      <section className="mx-auto max-w-4xl px-5 py-20 text-center">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">Organiza tu imprenta hoy mismo</h2>
        <p className="mt-3 text-mute">Sin cobro automático ni permanencia. Si no te sirve, simplemente no renuevas.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/cadastro" className="botao px-6 py-3 text-base">Empezar ahora</Link>
          {hablar && <a href={hablar} target="_blank" rel="noopener noreferrer" className="botao2 px-6 py-3 text-base">Hablar por WhatsApp</a>}
        </div>
      </section>

      <footer className="border-t border-line/70 px-5 py-8 text-center text-sm text-mute">
        <p className="font-display text-base text-ink">{MARCA}</p>
        <p className="mt-1">Gestión para imprentas y publicidad visual.</p>
        <p className="mt-3 space-x-4">
          <Link href="/login" className="hover:text-ink">Entrar</Link>
          <Link href="/cadastro" className="hover:text-ink">Crear cuenta</Link>
          {hablar && <a href={hablar} target="_blank" rel="noopener noreferrer" className="hover:text-ink">WhatsApp</a>}
        </p>
        <p className="mt-4 text-xs">© {new Date().getFullYear()} {MARCA}. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
