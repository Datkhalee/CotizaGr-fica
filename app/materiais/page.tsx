import Cabecalho from "@/components/Cabecalho";
import Excluir from "@/components/Excluir";
import Enviar from "@/components/Enviar";
import FormReset from "@/components/FormReset";
import Editar, { Campo } from "@/components/Editar";
import { Valor } from "@/components/Privacidade";
import { db } from "@/lib/supabase";
import { brl, paraCampo } from "@/lib/format";
import { criarMaterial, atualizarMaterial, excluirMaterial } from "../empresa-actions";

export const dynamic = "force-dynamic";

const UNIDADES = ["un", "m", "m²", "hoja", "millar", "kg", "l", "rollo", "caja"] as const;

type Material = {
  id: string; nome: string; unidade: string; custo_unitario: number; fornecedor: string | null;
  estoque: number | null; observacoes: string | null;
};

export default async function Materiais() {
  const { data } = await db().from("materiais").select("*").order("nome");
  const lista = ((data ?? []) as Material[]).map((m) => ({ ...m, custo_unitario: Number(m.custo_unitario), estoque: m.estoque == null ? null : Number(m.estoque) }));

  return (
    <>
      <Cabecalho titulo="Materiales" sub="Papeles, vinilos, lonas, láminas, tintas y todo lo que usas" />
      <div className="space-y-4 p-4 lg:p-5">
        <section className="painel p-5">
          <h2 className="titulo mb-3">Nuevo material</h2>
          <FormReset action={criarMaterial} className="grid grid-cols-2 gap-3 md:grid-cols-6">
            <div className="col-span-2">
              <label className="rotulo" htmlFor="nome">Nombre</label>
              <input id="nome" name="nome" required className="campo" placeholder="Ej: Vinil adhesivo blanco 1.27m" />
            </div>
            <div>
              <label className="rotulo" htmlFor="unidade">Unidad</label>
              <select id="unidade" name="unidade" className="campo">{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select>
            </div>
            <div>
              <label className="rotulo" htmlFor="custo_unitario">Costo por unidad ($)</label>
              <input id="custo_unitario" name="custo_unitario" inputMode="decimal" className="campo" placeholder="0.00" />
            </div>
            <div>
              <label className="rotulo" htmlFor="fornecedor">Proveedor</label>
              <input id="fornecedor" name="fornecedor" className="campo" />
            </div>
            <div>
              <label className="rotulo" htmlFor="estoque">Inventario (opcional)</label>
              <input id="estoque" name="estoque" inputMode="decimal" className="campo" />
            </div>
            <div className="col-span-2 md:col-span-6"><Enviar>Agregar material</Enviar></div>
          </FormReset>
        </section>

        <section className="painel overflow-x-auto p-5">
          <h2 className="titulo mb-3">Tus materiales</h2>
          {lista.length === 0 ? (
            <p className="text-sm text-mute">Aún no hay materiales registrados.</p>
          ) : (
            <table className="tabela">
              <thead>
                <tr><th>Material</th><th>Unidad</th><th className="text-right">Costo</th><th>Proveedor</th><th className="text-right">Inventario</th><th /></tr>
              </thead>
              <tbody>
                {lista.map((m) => (
                  <tr key={m.id}>
                    <td>{m.nome}</td>
                    <td>{m.unidade}</td>
                    <td className="text-right"><Valor>{brl(m.custo_unitario)}</Valor></td>
                    <td>{m.fornecedor ?? "—"}</td>
                    <td className="text-right">{m.estoque ?? "—"}</td>
                    <td className="w-16">
                      <div className="flex items-center justify-end">
                        <Editar titulo="Editar material" action={atualizarMaterial}>
                          <input type="hidden" name="id" value={m.id} />
                          <Campo nome="nome" rotulo="Nombre" valor={m.nome} largo />
                          <Campo nome="unidade" rotulo="Unidad" valor={m.unidade} opcoes={UNIDADES} />
                          <Campo nome="custo_unitario" rotulo="Costo por unidad ($)" valor={paraCampo(m.custo_unitario)} decimal />
                          <Campo nome="fornecedor" rotulo="Proveedor" valor={m.fornecedor} />
                          <Campo nome="estoque" rotulo="Inventario" valor={m.estoque} decimal />
                          <Campo nome="observacoes" rotulo="Observaciones" valor={m.observacoes} largo />
                        </Editar>
                        <Excluir action={excluirMaterial} id={m.id} texto="¿Eliminar este material?" />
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
