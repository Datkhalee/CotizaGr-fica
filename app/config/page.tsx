import Cabecalho from "@/components/Cabecalho";
import Excluir from "@/components/Excluir";
import Enviar from "@/components/Enviar";
import FormReset from "@/components/FormReset";
import Calculadora from "@/components/Calculadora";
import { carregar, carregarPadroes } from "@/lib/data";
import { carregarEnvelopes } from "@/lib/assessor";
import { brl } from "@/lib/format";
import { CATEGORIAS_GASTO } from "@/lib/constants";
import { getEmpresa } from "@/lib/empresa";
import { salvarEmpresa, enviarLogo, removerLogo } from "../empresa-actions";
import { salvarConfig, criarFixa, alternarFixa, excluirFixa, atualizarFixa } from "../actions";
import { salvarAssessor, excluirEnvelope, restaurarSugestaoAssessor } from "../assessor-actions";
import BotaoConfirmar from "@/components/BotaoConfirmar";
import Editar, { Campo } from "@/components/Editar";
import { paraCampo } from "@/lib/format";
import { Valor } from "@/components/Privacidade";
import { LOCALE } from "@/lib/marca";

export const dynamic = "force-dynamic";

// "Impuestos" tiene su propia reserva, por eso no aparece como categoría de sobre
const CATS_ENV = CATEGORIAS_GASTO.filter((c) => c !== "Impuestos");
const TIPOS = [
  { v: "comum", t: "Común" },
  { v: "reposicao", t: "Reposición de material (avisa cuándo alcanza para comprar)" },
  { v: "trafego", t: "Publicidad (muestra el retorno del tráfico)" },
];

export default async function Config({ searchParams }: { searchParams: { erro?: string; ok?: string } }) {
  const [b, envelopes, emp, padroes] = await Promise.all([carregar(), carregarEnvelopes(), getEmpresa(), carregarPadroes()]);
  const somaPct = (envelopes ?? []).reduce((t, e) => t + e.pct, 0);
  const c = b.config;
  const fmt = (v: number) => v.toFixed(2);

  return (
    <>
      <Cabecalho titulo="Configuración" sub="Empresa, caja, valores por defecto de la cotización y gastos fijos" />
      <div className="space-y-4 p-4 lg:p-5">
        {searchParams.erro && <p className="rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
        {searchParams.ok && <p className="rounded-lg border border-ciano/40 p-3 text-sm text-ciano">{searchParams.ok}</p>}
        {!(emp.telefone ?? "").trim() && (
          <p className="rounded-lg border border-ciano/40 bg-ciano/10 p-3 text-sm text-ink">
            <b>Último paso:</b> completa los datos de tu empresa (nombre, WhatsApp, correo y dirección son obligatorios; el ID fiscal y el logo son opcionales) y pulsa <b>Guardar datos de la empresa</b>. Después se libera todo el sistema.
          </p>
        )}
        <section className="painel p-5">
          <h2 className="titulo mb-1">Tu empresa</h2>
          <p className="mb-4 text-xs text-mute">Estos datos, el logo y los colores aparecen en los PDF de cotización, orden de trabajo e informe.</p>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
            <div className="space-y-3">
              <span className="rotulo">Logo (PNG o JPG, hasta 2 MB)</span>
              <form action={enviarLogo} className="space-y-2">
                <input name="logo" type="file" accept="image/png,image/jpeg" required className="campo" aria-label="Archivo del logo" />
                <Enviar>Subir logo</Enviar>
              </form>
              {emp.logo_path && (
                <form action={removerLogo}><button className="botao2 text-xs">Quitar logo</button></form>
              )}
            </div>
            <form action={salvarEmpresa} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><label className="rotulo" htmlFor="emp-nome">Nombre de la empresa</label><input id="emp-nome" name="nome" required defaultValue={emp.nome} className="campo" /></div>
              <div><label className="rotulo" htmlFor="emp-cnpj">ID fiscal (RUC / NIT / RFC)</label><input id="emp-cnpj" name="cnpj" defaultValue={emp.cnpj ?? ""} className="campo" /></div>
              <div><label className="rotulo" htmlFor="emp-tel">Teléfono / WhatsApp</label><input id="emp-tel" name="telefone" required defaultValue={emp.telefone ?? ""} inputMode="tel" className="campo" placeholder="+57 300 123 4567" /></div>
              <div><label className="rotulo" htmlFor="emp-email">Correo electrónico</label><input id="emp-email" name="email" type="email" required defaultValue={emp.email ?? ""} className="campo" /></div>
              <div className="sm:col-span-2"><label className="rotulo" htmlFor="emp-end">Dirección</label><input id="emp-end" name="endereco" required defaultValue={emp.endereco ?? ""} className="campo" placeholder="Calle, ciudad y país" /></div>
              <div>
                <label className="rotulo" htmlFor="emp-c1">Color principal de los PDF</label>
                <input id="emp-c1" name="cor_primaria" type="color" defaultValue={emp.cor_primaria} className="h-10 w-full cursor-pointer rounded-lg border border-line bg-bg p-1" />
              </div>
              <div>
                <label className="rotulo" htmlFor="emp-c2">Color secundario de los PDF</label>
                <input id="emp-c2" name="cor_secundaria" type="color" defaultValue={emp.cor_secundaria} className="h-10 w-full cursor-pointer rounded-lg border border-line bg-bg p-1" />
              </div>
              <div className="sm:col-span-2"><Enviar>Guardar datos de la empresa</Enviar></div>
            </form>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="painel p-5">
            <h2 className="titulo mb-4">General</h2>
            <form action={salvarConfig} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="rotulo" htmlFor="caixa_inicial">Caja inicial ($)</label>
                <input id="caixa_inicial" name="caixa_inicial" defaultValue={fmt(c.caixa_inicial)} inputMode="decimal" className="campo" />
              </div>
              <div>
                <label className="rotulo" htmlFor="adicional_prioridade">Recargo producción prioritaria ($)</label>
                <input id="adicional_prioridade" name="adicional_prioridade" defaultValue={fmt(c.adicional_prioridade)} inputMode="decimal" className="campo" />
              </div>
              <div>
                <label className="rotulo" htmlFor="markup_revenda">Margen de reventa (%)</label>
                <input id="markup_revenda" name="markup_revenda" defaultValue={fmt(c.markup_revenda)} inputMode="decimal" className="campo" />
              </div>
              <div>
                <label className="rotulo" htmlFor="validade_dias">Validez de la cotización (días)</label>
                <input id="validade_dias" name="validade_dias" defaultValue={String(padroes.validade)} inputMode="numeric" className="campo" />
              </div>
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="prazo_padrao">Plazo de producción por defecto</label>
                <input id="prazo_padrao" name="prazo_padrao" defaultValue={padroes.prazo} className="campo" />
              </div>
              <div className="sm:col-span-3">
                <label className="rotulo" htmlFor="pagamento_padrao">Forma de pago por defecto</label>
                <input id="pagamento_padrao" name="pagamento_padrao" defaultValue={padroes.pagamento} className="campo" />
              </div>
              <div className="sm:col-span-3"><Enviar>Guardar configuración</Enviar></div>
            </form>
          </section>

          <section className="painel p-5">
            <h2 className="titulo mb-3">Gastos fijos mensuales</h2>
            <table className="tabela">
              <tbody>
                {b.fixas.map((f) => (
                  <tr key={f.id} className={f.ativo ? "" : "opacity-50"}>
                    <td className="px-0">{f.nome}<div className="text-xs text-mute">{f.categoria}</div></td>
                    <td className="text-right"><Valor>{brl(f.valor)}</Valor></td>
                    <td className="w-24 text-right">
                      <form action={alternarFixa}>
                        <input type="hidden" name="id" value={f.id} />
                        <input type="hidden" name="ativo" value={String(f.ativo)} />
                        <button className="botao2 py-1 text-xs">{f.ativo ? "Pausar" : "Activar"}</button>
                      </form>
                    </td>
                    <td className="w-16 px-0">
                      <div className="flex items-center justify-end">
                        <Editar titulo="Editar gasto fijo" action={atualizarFixa}>
                          <input type="hidden" name="id" value={f.id} />
                          <Campo nome="nome" rotulo="Nombre" valor={f.nome} largo />
                          <Campo nome="categoria" rotulo="Categoría" valor={f.categoria} opcoes={CATEGORIAS_GASTO} />
                          <Campo nome="valor" rotulo="Valor ($)" valor={paraCampo(f.valor)} decimal />
                        </Editar>
                        <Excluir action={excluirFixa} id={f.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <FormReset action={criarFixa} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <input name="nome" required placeholder="Nuevo gasto" className="campo col-span-2 sm:col-span-1" aria-label="Nombre" />
              <select name="categoria" className="campo" aria-label="Categoría">{CATEGORIAS_GASTO.map((x) => <option key={x}>{x}</option>)}</select>
              <input name="valor" required inputMode="decimal" placeholder="$" className="campo" aria-label="Valor" />
              <Enviar className="botao col-span-2 sm:col-span-1">Agregar</Enviar>
            </FormReset>
          </section>
        </div>

        <section id="assessor" className="painel scroll-mt-20 p-5">
          <h2 className="titulo mb-1">Mi Asesor</h2>
          <p className="mb-4 text-xs text-mute">
            Divide el dinero cobrado como tenga sentido para tu imprenta. Los sobres de abajo son solo una sugerencia: renómbralos,
            cambia los porcentajes, elige de dónde paga cada uno y crea o quita sobres.
          </p>
          {envelopes ? (
            <form action={salvarAssessor} className="space-y-4">
              {/* botón por defecto invisible: Enter en los campos guarda (en vez de activar el primer "Quitar") */}
              <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>Guardar</button>
              <div className="space-y-3">
                {envelopes.map((e) => {
                  const marcadas = [e.categoria, ...e.extras];
                  return (
                    <div key={e.id} className="rounded-lg border border-line p-3">
                      <input type="hidden" name="env_id" value={e.id} />
                      <input type="hidden" name={`principal_${e.id}`} value={e.categoria} />
                      <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_110px_1.3fr_auto]">
                        <div className="col-span-2 md:col-span-1">
                          <label className="rotulo" htmlFor={`nome_${e.id}`}>Nombre del sobre</label>
                          <input id={`nome_${e.id}`} name={`nome_${e.id}`} defaultValue={e.nome} maxLength={40} required className="campo" />
                        </div>
                        <div>
                          <label className="rotulo" htmlFor={`pct_${e.id}`}>% de lo cobrado</label>
                          <input id={`pct_${e.id}`} name={`pct_${e.id}`} defaultValue={fmt(e.pct)} inputMode="decimal" className="campo" />
                        </div>
                        <div className="col-span-2 md:col-span-1">
                          <label className="rotulo" htmlFor={`tipo_${e.id}`}>Tipo</label>
                          <select id={`tipo_${e.id}`} name={`tipo_${e.id}`} defaultValue={e.tipo} className="campo">
                            {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.t}</option>)}
                          </select>
                        </div>
                        <div className="col-span-2 flex items-end md:col-span-1">
                          <BotaoConfirmar
                            formAction={excluirEnvelope} name="excluir" value={e.id}
                            texto={`¿Quitar el sobre "${e.nome}"? Los gastos registrados siguen guardados.`}
                            className="botao2 py-2 text-xs text-magenta"
                          >Quitar</BotaoConfirmar>
                        </div>
                      </div>
                      <fieldset className="mt-3">
                        <legend className="rotulo">Qué gastos salen de este sobre</legend>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                          {CATS_ENV.map((cat) => (
                            <label key={cat} className="flex items-center gap-1.5 text-sm">
                              <input type="checkbox" name={`cats_${e.id}`} value={cat} defaultChecked={marcadas.includes(cat)} className="h-4 w-4 accent-ciano" />
                              {cat}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                  );
                })}
              </div>

              <details className="rounded-lg border border-dashed border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold text-ciano">+ Nuevo sobre</summary>
                <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-[1fr_110px_1.3fr]">
                  <div className="col-span-2 md:col-span-1">
                    <label className="rotulo" htmlFor="nome_novo">Nombre del sobre</label>
                    <input id="nome_novo" name="nome_novo" maxLength={40} className="campo" placeholder="Ej: Reserva, Equipos" />
                  </div>
                  <div>
                    <label className="rotulo" htmlFor="pct_novo">% de lo cobrado</label>
                    <input id="pct_novo" name="pct_novo" inputMode="decimal" className="campo" placeholder="0" />
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    <label className="rotulo" htmlFor="tipo_novo">Tipo</label>
                    <select id="tipo_novo" name="tipo_novo" defaultValue="comum" className="campo">
                      {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.t}</option>)}
                    </select>
                  </div>
                </div>
                <fieldset className="mt-3">
                  <legend className="rotulo">Qué gastos salen de este sobre (cada categoría solo puede estar en un sobre)</legend>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {CATS_ENV.map((cat) => (
                      <label key={cat} className="flex items-center gap-1.5 text-sm">
                        <input type="checkbox" name="cats_novo" value={cat} className="h-4 w-4 accent-ciano" />
                        {cat}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <p className="mt-2 text-xs text-mute">Para usarla, desmarca la categoría en el sobre donde está hoy y márcala aquí. Después haz clic en Guardar asesor.</p>
              </details>

              <p className={`text-sm ${Math.abs(somaPct - 100) > 0.01 ? "text-magenta" : "text-mute"}`}>
                Suma actual: {somaPct.toLocaleString(LOCALE)}%{Math.abs(somaPct - 100) > 0.01 ? " · debe sumar 100%" : ""}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="rotulo" htmlFor="das_mensal">Impuestos mensuales a reservar ($) · 0 = desactivado</label>
                  <input id="das_mensal" name="das_mensal" defaultValue={fmt(c.das_mensal)} inputMode="decimal" className="campo" />
                </div>
                <div>
                  <label className="rotulo" htmlFor="assessor_inicio">Empezar a contar desde</label>
                  <input id="assessor_inicio" name="assessor_inicio" type="date" defaultValue={c.assessor_inicio} className="campo" />
                </div>
                <div className="flex items-end gap-2">
                  <Enviar>Guardar asesor</Enviar>
                  <BotaoConfirmar
                    formAction={restaurarSugestaoAssessor}
                    texto="¿Volver a la sugerencia (Material 30%, Publicidad 20%, Retiro del dueño 30%, Caja 20%)? Los sobres actuales serán reemplazados. Tus gastos siguen guardados."
                    className="botao2 text-xs"
                    type="submit"
                  >Volver a la sugerencia</BotaoConfirmar>
                </div>
              </div>
            </form>
          ) : (
            <p className="text-sm text-mute">No se pudieron cargar los sobres ahora. Intenta de nuevo en unos instantes.</p>
          )}
        </section>

        <section className="painel p-5">
          <h2 className="titulo mb-4">Calculadora de reventa</h2>
          <Calculadora markup={c.markup_revenda} />
        </section>

      </div>
    </>
  );
}
