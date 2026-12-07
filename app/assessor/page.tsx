import Cabecalho from "@/components/Cabecalho";
import Enviar from "@/components/Enviar";
import FormReset from "@/components/FormReset";
import { ICheck, IAlerta, ILampada } from "@/components/Icones";
import { carregar } from "@/lib/data";
import { carregarEnvelopes, montarAssessor, categoriasDoEnvelope } from "@/lib/assessor";
import { brl, dataBR, hoje, mesAtual, mesLongo } from "@/lib/format";
import { retirarEnvelope, excluirGasto, atualizarGasto } from "../actions";
import Editar, { Campo } from "@/components/Editar";
import { paraCampo } from "@/lib/format";
import Excluir from "@/components/Excluir";
import { Valor } from "@/components/Privacidade";
import { LOCALE } from "@/lib/marca";

export const dynamic = "force-dynamic";

const COR: Record<string, { txt: string; barra: string; borda: string }> = {
  "Publicidad (Ads)": { txt: "text-ciano", barra: "bg-ciano", borda: "border-ciano/40" },
  Material: { txt: "text-magenta", barra: "bg-magenta", borda: "border-magenta/40" },
  "Retiro del dueño": { txt: "text-amarelo", barra: "bg-amarelo", borda: "border-amarelo/40" },
  "Caja de la empresa": { txt: "text-ciano", barra: "bg-ciano", borda: "border-ciano/40" },
};
// Colores de los 4 sobres sugeridos; los creados por el cliente rotan por esta paleta
const PALETA = [COR.Material, COR["Publicidad (Ads)"], COR["Retiro del dueño"], COR["Caja de la empresa"]];
const corDe = (cat: string, i: number) => COR[cat] ?? PALETA[i % PALETA.length];
const fmtX = (v: number) => `${v.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}x`;

export default async function Assessor({ searchParams }: { searchParams: { mes?: string } }) {
  const mes = /^\d{4}-\d{2}$/.test(searchParams.mes ?? "") ? searchParams.mes! : mesAtual();
  const [b, envelopes] = await Promise.all([carregar(), carregarEnvelopes()]);

  if (!envelopes) {
    return (
      <>
        <Cabecalho titulo="Mi Asesor" sub="División del dinero cobrado" />
        <div className="p-5">
          <div className="painel p-5 text-sm text-mute">
            Falta crear la tabla en la base de datos. Ejecuta el archivo <span className="text-ink">supabase/schema.sql</span> en el SQL Editor de Supabase y recarga la página.
          </div>
        </div>
      </>
    );
  }

  const a = montarAssessor(b, envelopes, mes);
  const hj = hoje();

  return (
    <>
      <Cabecalho titulo="Mi Asesor" sub={`El dinero cobrado, dividido por destino · ${mesLongo(mes)}`} mes={mes} />
      <div className="space-y-4 p-4 lg:p-5">
        {Math.abs(a.somaPct - 100) > 0.01 && (
          <div className="painel flex items-center gap-2 border-magenta/50 p-4 text-sm text-magenta">
            <IAlerta className="h-4 w-4" /> Los porcentajes suman {a.somaPct.toLocaleString(LOCALE)}%. Ajusta en Configuración para llegar a 100%.
          </div>
        )}
        {a.antesDoInicio && (
          <div className="painel p-4 text-sm text-mute">El asesor empieza el {dataBR(a.inicio)}. Elige un mes a partir de esa fecha.</div>
        )}

        {/* Resumo */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi rotulo="Cobrado este mes" valor={brl(a.recebidoMes - a.retiradoMes)} cls="text-ciano" sub={a.retiradoMes ? `${brl(a.recebidoMes)} cobrados − ${brl(a.retiradoMes)} retirados` : undefined} />
          <Kpi rotulo="Retirado este mes" valor={a.retiradoMes ? `−${brl(a.retiradoMes)}` : brl(0)} cls="text-magenta" />
          <Kpi rotulo={`Cobrado desde ${dataBR(a.inicio)}`} valor={brl(a.recebido - a.retirado)} cls="text-ink" sub={a.retirado ? `${brl(a.recebido)} cobrados − ${brl(a.retirado)} retirados` : undefined} />
          <Kpi rotulo="En caja ahora" valor={brl(a.emCaixa)} cls={a.emCaixa < 0 ? "text-magenta" : "text-amarelo"} sub="suma de lo disponible en los sobres" destaque />
        </div>

        {/* Envelopes */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {a.envelopes.map((e, i) => {
            const c = corDe(e.categoria, i);
            const usado = e.entrou > 0 ? Math.min(1, e.gasto / e.entrou) : e.gasto > 0 ? 1 : 0;
            return (
              <section key={e.id} className={`painel border p-5 ${c.borda}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="titulo">{e.nome}</h2>
                    <p className="text-xs text-mute">{e.pct.toLocaleString(LOCALE)}% de lo cobrado · gastos en "{categoriasDoEnvelope(e).join('", "')}"</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-mute">Disponible</div>
                    <div className={`font-display text-2xl font-bold ${e.saldo < -0.005 ? "text-magenta" : c.txt}`}><Valor>{brl(e.saldo)}</Valor></div>
                  </div>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${e.saldo < -0.005 ? "bg-magenta" : c.barra}`} style={{ width: `${usado * 100}%` }} />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  <div className="text-mute">Entró <span className="text-ink"><Valor>{brl(e.entrou)}</Valor></span></div>
                  <div className="text-right text-mute">Retirado <span className="text-ink"><Valor>{brl(e.gasto)}</Valor></span></div>
                  <div className="text-xs text-mute">este mes +<Valor>{brl(e.entrouMes)}</Valor></div>
                  <div className="text-right text-xs text-mute">este mes −<Valor>{brl(e.gastoMes)}</Valor></div>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                  {e.saldo < -0.005 && (
                    <Linha tipo="ruim">Gastaste <Valor>{brl(-e.saldo)}</Valor> más de lo que tenía el sobre. Ese dinero salió de otro destino.</Linha>
                  )}

                  {e.reposicao && (
                    e.saldo >= e.reposicao.media ? (
                      <Linha tipo="ok">Ya alcanza para reponer. Precio promedio: <Valor>{brl(e.reposicao.media)}</Valor>.</Linha>
                    ) : (
                      <Linha tipo="info">
                        Faltan <Valor>{brl(e.reposicao.media - Math.max(0, e.saldo))}</Valor> para la próxima compra (promedio de las últimas {e.reposicao.compras}: <Valor>{brl(e.reposicao.media)}</Valor>).
                      </Linha>
                    )
                  )}
                  {!e.reposicao && e.tipo === "reposicao" && (
                    <Linha tipo="info">Registra una compra de {e.nome.toLowerCase()} en Gastos para calcular el precio de reposición.</Linha>
                  )}

                  {e.tipo === "trafego" && a.roas && (
                    a.roas.mes !== null ? (
                      <Linha tipo={a.roas.mes >= 3 ? "ok" : "info"}>
                        Retorno del tráfico en el mes: {fmtX(a.roas.mes)} (cada $ 1 en publicidad se volvió <Valor>{brl(a.roas.mes)}</Valor> en ventas).
                        {a.roas.periodo !== null && ` Acumulado: ${fmtX(a.roas.periodo)}.`}
                      </Linha>
                    ) : (
                      <Linha tipo="info">Registra los gastos de publicidad en Gastos (categoría {categoriasDoEnvelope(e).join(", ")}) para ver el retorno del tráfico.</Linha>
                    )
                  )}

                  <FormReset action={retirarEnvelope} className="flex flex-wrap items-center gap-2 pt-1">
                    {categoriasDoEnvelope(e).length > 1 ? (
                      <select name="categoria" className="campo w-auto py-1.5 text-sm" aria-label="Para qué fue el gasto">
                        <option value={e.categoria}>Reserva / otros</option>
                        {categoriasDoEnvelope(e).slice(1).map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    ) : (
                      <input type="hidden" name="categoria" value={e.categoria} />
                    )}
                    <input type="hidden" name="nome" value={e.nome} />
                    <input name="valor" required inputMode="decimal" placeholder="$" className="campo w-24 py-1.5 text-sm" aria-label={`Valor retirado de ${e.nome}`} />
                    <input name="descricao" placeholder={e.categoria === "Retiro del dueño" ? "Retiro del dueño" : e.categoria === "Caja de la empresa" ? "Ej: cuota de la impresora, recibo de luz" : `Ej: compra de ${e.nome.toLowerCase()}`} className="campo min-w-[120px] flex-1 py-1.5 text-sm" aria-label="Descripción" />
                    <input name="data" type="date" defaultValue={hj} className="campo w-[140px] py-1.5 text-sm" aria-label="Fecha" />
                    <Enviar className="botao py-1.5 text-sm">Retirar</Enviar>
                  </FormReset>

                  {e.ultimas.length > 0 && (
                    <ul className="space-y-1 pt-2 text-xs">
                      {e.ultimas.map((g) => (
                        <li key={g.id} className="flex items-center justify-between gap-2 text-mute">
                          <span className="min-w-0 truncate">{dataBR(g.data)} · {g.descricao}</span>
                          <span className="flex items-center gap-1 text-ink">
                            −<Valor>{brl(g.valor)}</Valor>
                            <Editar titulo="Editar retiro" action={atualizarGasto}>
                              <input type="hidden" name="id" value={g.id} />
                              <Campo nome="descricao" rotulo="Descripción" valor={g.descricao} largo />
                              <Campo nome="valor" rotulo="Valor ($)" valor={paraCampo(g.valor)} decimal />
                              <Campo nome="data" rotulo="Fecha" valor={g.data} tipo="date" />
                            </Editar>
                            <Excluir action={excluirGasto} id={g.id} texto={`¿Eliminar el retiro de ${brl(g.valor)}? El valor vuelve al sobre.`} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        {/* Fuera de los sobres + impuestos */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="painel p-5">
            <h2 className="titulo mb-2">Gastos fuera de los sobres</h2>
            {a.fora > 0 ? (
              <>
                <p className="mb-3 text-sm text-amarelo"><Valor>{brl(a.fora)}</Valor> salieron de la caja sin sobre propio desde {dataBR(a.inicio)}.</p>
                <ul className="space-y-1 text-sm">
                  {a.foraLista.slice(0, 6).map((g) => (
                    <li key={g.id} className="flex justify-between gap-2 text-mute">
                      <span>{dataBR(g.data)} · {g.descricao} <span className="text-xs">({g.categoria})</span></span>
                      <span className="text-ink"><Valor>{brl(g.valor)}</Valor></span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Linha tipo="ok">Todo lo que salió tenía sobre.</Linha>
            )}
          </section>

          <section className="painel p-5">
            <h2 className="titulo mb-2">Impuestos</h2>
            {a.das ? (
              <div className="space-y-1 text-sm">
                <p className="text-mute">Se aparta antes de la división: hasta <Valor>{brl(a.das.mensal)}</Valor> por mes.</p>
                <p className="text-mute">Reservado <span className="text-ink"><Valor>{brl(a.das.reservado)}</Valor></span> · Pagado <span className="text-ink"><Valor>{brl(a.das.pago)}</Valor></span></p>
                <p className={a.das.saldo >= 0 ? "text-ciano" : "text-magenta"}>Saldo de impuestos: <Valor>{brl(a.das.saldo)}</Valor></p>
              </div>
            ) : (
              <p className="text-sm text-mute">Desactivado. Si tu empresa paga impuestos, indica el valor mensual en Configuración y se aparta antes de la división.</p>
            )}
          </section>
        </div>

        <p className="flex items-center gap-2 text-xs text-mute">
          <ILampada className="h-4 w-4" />
          La división usa solo el dinero cobrado, no el vendido. El saldo de cada sobre pasa al mes siguiente.
        </p>
      </div>
    </>
  );
}

function Kpi({ rotulo, valor, cls, sub, destaque }: { rotulo: string; valor: string; cls: string; sub?: string; destaque?: boolean }) {
  return (
    <div className={`painel p-4 ${destaque ? "border border-amarelo/50" : ""}`}>
      <div className="text-xs text-mute">{rotulo}</div>
      <div className={`mt-1 font-display text-xl font-bold lg:text-2xl ${cls}`}><Valor>{valor}</Valor></div>
      {sub && <div className="mt-0.5 text-[11px] text-mute"><Valor>{sub}</Valor></div>}
    </div>
  );
}

function Linha({ tipo, children }: { tipo: "ok" | "ruim" | "info"; children: React.ReactNode }) {
  const cls = tipo === "ok" ? "text-ciano" : tipo === "ruim" ? "text-magenta" : "text-mute";
  return (
    <p className={`flex items-start gap-2 ${cls}`}>
      {tipo === "ok" ? <ICheck className="mt-0.5 h-4 w-4 shrink-0" /> : tipo === "ruim" ? <IAlerta className="mt-0.5 h-4 w-4 shrink-0" /> : <ILampada className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}
