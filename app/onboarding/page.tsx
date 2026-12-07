import { redirect } from "next/navigation";
import Enviar from "@/components/Enviar";
import MetaPixel from "@/components/MetaPixel";
import { getEmpresaOuNull } from "@/lib/empresa";
import { MARCA } from "@/lib/marca";
import { criarEmpresa } from "../auth-actions";

export const dynamic = "force-dynamic";

export default async function Onboarding({ searchParams }: { searchParams: { erro?: string } }) {
  if (await getEmpresaOuNull()) redirect("/");
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <MetaPixel evento="CompleteRegistration" umaVez="registro" dados={{ content_name: `Registro ${MARCA}`, status: true }} />
      <h1 className="font-display text-3xl font-bold">Casi listo</h1>
      <p className="mb-6 mt-1 text-mute">¿Cómo se llama tu taller? Después completas logo, colores y datos en Configuración.</p>
      {searchParams.erro && <p className="mb-3 rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
      <form action={criarEmpresa} className="painel space-y-3 p-5">
        <div>
          <label className="rotulo" htmlFor="nome">Nombre de la empresa</label>
          <input id="nome" name="nome" required maxLength={80} className="campo" />
        </div>
        <Enviar>Continuar</Enviar>
      </form>
    </div>
  );
}
