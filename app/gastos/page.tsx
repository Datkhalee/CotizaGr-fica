import Cabecalho from "@/components/Cabecalho";
import Excluir from "@/components/Excluir";
import Editar, { Campo } from "@/components/Editar";
import { paraCampo } from "@/lib/format";
import Enviar from "@/components/Enviar";
import FormReset from "@/components/FormReset";
import { carregar } from "@/lib/data";
import { brl, dataBR, hoje, mesAtual, mesDe, mesLongo, pct } from "@/lib/format";
import { CATEGORIAS_GASTO, LIMITES } from "@/lib/constants";
import { criarGasto, excluirGasto, lancarFixas, atualizarGasto } from "../actions";
import { Valor } from "@/components/Privacidade";

export const dynamic = "force-dynamic";

export default async function Gastos({ searchParams }: { searchParams: { mes?: string } }) {
  const mes = /^\d{4}-\d{2}$/.test(searchParams.mes ?? "") ? searchParams.mes! : mesAtual();
  const b = await carregar();
  const lista = b.gastos.filter((g) => mesDe(g.data) === mes);
  const total = lista.reduce((s, g) => s + g.valor, 0);
  const porCat = CATEGORIAS_GASTO.map((c) => {
    const v = lista.filter((g) => g.categoria === c).reduce((s, g) => s + g.valor, 0);
    const p = total ? v / total : 0;
    const l = LIMITES[c];
    const st: "ok" | "alerta" | "ruim" = !v ? "ok" : p >= l.vermelho ? "ruim" : p >= l.amarelo ? "alerta" : "ok";
    return { c, v, p, st };
  });
  const cor = { ok: "text-verde", alerta: "text-amarelo", ruim: "text-vermelho" } as const;
  const rot = { ok: "OK", alerta: "Atención", ruim: "Alto" } as const;

  return (
    <>
      <Cabecalho titulo="Gastos" sub={`Gastos de ${mesLongo(mes)}`} mes={mes} />
      <div className="space-y-4 p-4 lg:p-5">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          <section className="painel p-5">
            <h2 className="titulo mb-1">Nuevo gasto</h2>
            <p className="mb-4 text-xs text-mute">Compra en cuotas: registra solo el valor de la cuota del mes e indica la cuota (ej: 2/10).</p>
            <FormReset action={criarGasto} className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <div className="col-span-2 md:col-span-3">
                <label className="rotulo" htmlFor="descricao">Descripción</label>
                <input id="descricao" name="descricao" required className="campo" placeholder="Ej: Rollo de vinil 60cm x 50m" />
              </div>
              <div>
                <label className="rotulo" htmlFor="categoria">Categoría</label>
                <select id="categoria" name="categoria" className="campo">{CATEGORIAS_GASTO.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <div>
                <label className="rotulo" htmlFor="valor">Valor ($)</label>
                <input id="valor" name="valor" required inputMode="decimal" className="campo" placeholder="362.80" />
              </div>
              <div>
                <label className="rotulo" htmlFor="data">Fecha</label>
                <input id="data" name="data" type="date" defaultValue={hoje()} className="campo" />
              </div>
              <div>
                <label className="rotulo" htmlFor="parcela">Cuota</label>
                <input id="parcela" name="parcela" className="campo" placeholder="1/84 (opcional)" />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="rotulo" htmlFor="observacoes">Observaciones</label>
                <input id="observacoes" name="observacoes" className="campo" />
              </div>
              <div className="col-span-2 flex items-end md:col-span-1"><Enviar>Guardar gasto</Enviar></div>
            </FormReset>
          </section>

          <section className="painel p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="titulo">Por categoría</h2>
              <span className="font-display font-semibold"><Valor>{brl(total)}</Valor></span>
            </div>
            <table className="tabela">
              <tbody>
                {porCat.map((x) => (
                  <tr key={x.c}>
                    <td className="px-0">{x.c}</td>
                    <td className="text-right"><Valor>{brl(x.v)}</Valor></td>
                    <td className="text-right text-mute">{pct(x.p, 0)}</td>
                    <td className={`px-0 text-right text-xs ${cor[x.st]}`}>{rot[x.st]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <form action={lancarFixas} className="mt-4">
              <input type="hidden" name="mes" value={mes} />
              <Enviar className="botao2 w-full">Registrar gastos fijos de este mes</Enviar>
              <p className="mt-1.5 text-xs text-mute">Solo registra los que aún no se registraron en el mes.</p>
            </form>
          </section>
        </div>

        <section className="painel overflow-x-auto p-5">
          <h2 className="titulo mb-3">Movimientos</h2>
          {lista.length === 0 ? (
            <p className="text-sm text-mute">No hay gastos este mes.</p>
          ) : (
            <table className="tabela min-w-[720px]">
              <thead><tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th>Cuota</th><th className="text-right">Valor</th><th /></tr></thead>
              <tbody>
                {lista.map((g) => (
                  <tr key={g.id}>
                    <td className="whitespace-nowrap text-mute">{dataBR(g.data)}</td>
                    <td>{g.descricao}{g.observacoes && <div className="text-xs text-mute">{g.observacoes}</div>}</td>
                    <td>{g.categoria}</td>
                    <td className="text-mute">{g.parcela_atual ? `${g.parcela_atual}/${g.parcela_total}` : "Al contado"}</td>
                    <td className="text-right"><Valor>{brl(g.valor)}</Valor></td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end">
                        <Editar titulo="Editar gasto" action={atualizarGasto}>
                          <input type="hidden" name="id" value={g.id} />
                          <Campo nome="descricao" rotulo="Descripción" valor={g.descricao} largo />
                          <Campo nome="categoria" rotulo="Categoría" valor={g.categoria} opcoes={CATEGORIAS_GASTO} />
                          <Campo nome="valor" rotulo="Valor ($)" valor={paraCampo(g.valor)} decimal />
                          <Campo nome="data" rotulo="Fecha" valor={g.data} tipo="date" />
                          <Campo nome="parcela" rotulo="Cuota (ej: 2/10)" valor={g.parcela_atual ? `${g.parcela_atual}/${g.parcela_total}` : ""} />
                          <Campo nome="observacoes" rotulo="Observaciones" valor={g.observacoes} largo />
                        </Editar>
                        <Excluir action={excluirGasto} id={g.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
