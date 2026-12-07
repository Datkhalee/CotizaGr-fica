import Link from "next/link";
import { redirect } from "next/navigation";
import Enviar from "@/components/Enviar";
import { getEmpresa } from "@/lib/empresa";
import { getContexto } from "@/lib/contexto";
import { sair } from "../auth-actions";
import { salvarDadosIniciais } from "../comecar-actions";

export const dynamic = "force-dynamic";

export default async function Comecar({ searchParams }: { searchParams: { erro?: string } }) {
  const emp = await getEmpresa();
  const ctx = await getContexto();
  if (ctx.papel === "equipe") redirect("/producao");
  if (ctx.ativado) redirect("/"); // datos ya completos (o ya usa el sistema): sin barrera

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Completa los datos de tu empresa</h1>
      <p className="mt-1 text-mute">
        Toma 1 minuto. Estos datos aparecen en tus cotizaciones en PDF. Después se libera todo el sistema.
      </p>

      {searchParams.erro && (
        <p className="mt-4 rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>
      )}

      <form action={salvarDadosIniciais} className="painel mt-5 space-y-3 p-5">
        <div>
          <label className="rotulo" htmlFor="nome">Nombre de la empresa</label>
          <input id="nome" name="nome" required maxLength={80} defaultValue={emp.nome} className="campo" />
        </div>
        <div>
          <label className="rotulo" htmlFor="cnpj">Identificación fiscal (NIT, RFC, RUC, RUT... opcional)</label>
          <input id="cnpj" name="cnpj" maxLength={30} defaultValue={emp.cnpj ?? ""} className="campo" placeholder="Ej.: 900.123.456-7" />
        </div>
        <div>
          <label className="rotulo" htmlFor="telefone">WhatsApp de la empresa (con código de país)</label>
          <input id="telefone" name="telefone" required inputMode="tel" defaultValue={emp.telefone ?? ""} className="campo" placeholder="+57 300 123 4567" />
        </div>
        <div>
          <label className="rotulo" htmlFor="logo">Logo (PNG o JPG, opcional)</label>
          <input id="logo" name="logo" type="file" accept="image/png,image/jpeg" className="campo" />
        </div>
        <Enviar>Guardar y entrar al sistema</Enviar>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-mute">
        <Link href="/assinatura" className="underline">Quiero suscribirme ahora</Link>
        <form action={sair}><button className="underline">Cerrar sesión</button></form>
      </div>
    </div>
  );
}
