import Cabecalho from "@/components/Cabecalho";
import NovoOrcamento from "@/components/NovoOrcamento";
import { carregarOrcamentos, carregarProdutos, carregarPadroes } from "@/lib/data";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function EditarOrcamento({ params }: { params: { id: string } }) {
  const id = params.id;
  const [orcs, produtos, padroes] = await Promise.all([carregarOrcamentos(), carregarProdutos(), carregarPadroes()]);
  const o = orcs.find((x) => x.id === id);
  if (!o) notFound();
  return (
    <>
      <Cabecalho titulo={`Editar cotización #${String(o.numero).padStart(4, "0")}`} sub={o.cliente} />
      <div className="p-4 lg:p-5">
        <section className="painel p-5">
          {o.status === "aprovado" && (
            <p className="mb-4 rounded-lg border border-amarelo/40 p-3 text-sm text-amarelo">
              Esta cotización ya se volvió OT. Cambiarla aquí no cambia la OT: para modificar el servicio, edita la OT.
            </p>
          )}
          <NovoOrcamento produtos={produtos} padroes={padroes} inicial={o} />
        </section>
      </div>
    </>
  );
}
