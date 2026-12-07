import Cabecalho from "@/components/Cabecalho";
import NovoOrcamento from "@/components/NovoOrcamento";
import ListaOrcamentos from "@/components/ListaOrcamentos";
import { carregarOrcamentos, carregarProdutos, carregarPadroes } from "@/lib/data";
import { hoje } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Orcamentos() {
  const [orcamentos, produtos, padroes] = await Promise.all([carregarOrcamentos(), carregarProdutos(), carregarPadroes()]);
  const pendentes = orcamentos.filter((o) => o.status === "pendente");
  const outros = orcamentos.filter((o) => o.status !== "pendente");

  return (
    <>
      <Cabecalho titulo="Cotizaciones" sub="Arma, exporta en PDF y aprueba — la aprobada se vuelve OT" />
      <div className="space-y-4 p-4 lg:p-5">
        <section className="painel p-5">
          <h2 className="titulo mb-4">Nueva cotización</h2>
          <NovoOrcamento produtos={produtos} padroes={padroes} />
        </section>

        <section className="painel p-5">
          <h2 className="titulo mb-4">Pendientes</h2>
          <ListaOrcamentos orcamentos={pendentes} hoje={hoje()} />
        </section>

        {outros.length > 0 && (
          <details className="painel p-5">
            <summary className="titulo cursor-pointer">Historial (aprobadas y rechazadas)</summary>
            <div className="mt-4">
              <ListaOrcamentos orcamentos={outros} hoje={hoje()} />
            </div>
          </details>
        )}
      </div>
    </>
  );
}
