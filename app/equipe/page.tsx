import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Cabecalho from "@/components/Cabecalho";
import ConvidarForm from "@/components/ConvidarForm";
import CopiarLink from "@/components/CopiarLink";
import Excluir from "@/components/Excluir";
import { db } from "@/lib/supabase";
import { getEmpresa } from "@/lib/empresa";
import { meuPapel } from "@/lib/papel";
import { cabeOtro, FUNCIONARIOS_INCLUIDOS } from "@/lib/assentos";
import { situacaoEquipe } from "@/lib/equipe";
import { dataBR } from "@/lib/format";
import { convidarFuncionario, cancelarConvite, removerFuncionario } from "../equipe-actions";

export const dynamic = "force-dynamic";

type Membro = { user_id: string; papel: string; nome: string | null; email: string | null };
type Convite = { id: string; nome: string | null; token: string; expira_em: string };

export default async function Equipe({ searchParams }: { searchParams: { erro?: string; ok?: string } }) {
  const emp = await getEmpresa();
  if ((await meuPapel()) !== "dono") redirect("/producao");

  const s = await situacaoEquipe(emp.id);

  const sb = db();
  const [{ data: membros }, { data: convites }] = await Promise.all([
    sb.from("membros").select("user_id, papel, nome, email").eq("empresa_id", emp.id).order("created_at"),
    sb.from("convites").select("id, nome, token, expira_em").is("usado_em", null).gt("expira_em", new Date().toISOString()).order("criado_em"),
  ]);
  const equipe = ((membros ?? []) as Membro[]).filter((m) => m.papel === "equipe");
  const dono = ((membros ?? []) as Membro[]).find((m) => m.papel === "dono");
  const pendentes = (convites ?? []) as Convite[];

  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";

  const cupoLibre = cabeOtro(s.equipe, s.pendentes);

  return (
    <>
      <Cabecalho titulo="Equipo" sub="Invita a empleados para que vean solo la producción" />
      <div className="mx-auto max-w-3xl space-y-4 p-4 lg:p-5">
        {searchParams.erro && <p className="rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
        {searchParams.ok && <p className="rounded-lg border border-ciano/40 p-3 text-sm text-ciano">{searchParams.ok}</p>}

        <section className="painel p-5">
          <h2 className="titulo mb-1">Cómo funciona</h2>
          <p className="text-sm text-ink/90">
            El empleado entra con su propio usuario, desde cualquier computador, y ve solo las <b>Órdenes de trabajo en producción</b> (ítems, cantidades, plazo y el archivo de diseño). <b>No ve valores, caja, clientes, cotizaciones ni configuración</b>.
          </p>
          <p className="mt-2 text-sm text-mute">
            Tu plan incluye hasta {FUNCIONARIOS_INCLUIDOS} empleados, sin costo adicional. Hoy tienes {s.equipe} empleado(s) y {s.pendentes} invitación(es) pendiente(s).
          </p>
        </section>

        <section className="painel p-5">
          <h2 className="titulo mb-3">Invitar empleado</h2>
          <ConvidarForm action={convidarFuncionario} />
          {!cupoLibre && (
            <p className="mt-2 text-xs text-amarelo">Ya usaste los {FUNCIONARIOS_INCLUIDOS} cupos de empleados de tu plan. Quita uno o cancela una invitación pendiente para agregar otro.</p>
          )}
          <p className="mt-2 text-xs text-mute">La invitación vale por 7 días y solo funciona una vez.</p>
        </section>

        {pendentes.length > 0 && (
          <section className="painel p-5">
            <h2 className="titulo mb-3">Invitaciones pendientes</h2>
            <ul className="space-y-3">
              {pendentes.map((c) => (
                <li key={c.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-ink">{c.nome ?? "Empleado"} <span className="text-xs text-mute">· vence el {dataBR(c.expira_em.slice(0, 10))}</span></span>
                    <Excluir action={cancelarConvite} id={c.id} texto="¿Cancelar esta invitación?" />
                  </div>
                  <CopiarLink link={`${proto}://${host}/convite/${c.token}`} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="painel p-5">
          <h2 className="titulo mb-3">Quién tiene acceso</h2>
          <ul className="divide-y divide-line text-sm">
            <li className="flex items-center justify-between py-2">
              <span className="text-ink">{dono?.email ?? "Tú"} <span className="text-xs text-mute">· dueño (acceso total)</span></span>
            </li>
            {equipe.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between py-2">
                <span className="text-ink">{m.nome ?? "Empleado"} <span className="text-xs text-mute">· {m.email} · solo producción</span></span>
                <Excluir action={removerFuncionario} id={m.user_id} texto={`¿Quitar a ${m.nome ?? "este empleado"}? Su acceso termina de inmediato.`} />
              </li>
            ))}
            {equipe.length === 0 && <li className="py-2 text-mute">Aún no hay empleados.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
