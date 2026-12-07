import Link from "next/link";
import Enviar from "@/components/Enviar";
import MetaPixel from "@/components/MetaPixel";
import CookiesAviso from "@/components/CookiesAviso";
import { cadastrar } from "../auth-actions";

export default function Cadastro({ searchParams }: { searchParams: { erro?: string; convite?: string } }) {
  const conv = /^[0-9a-f]{32,128}$/.test(searchParams.convite ?? "") ? searchParams.convite : "";
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <MetaPixel />
      <CookiesAviso />
      <h1 className="font-display text-3xl font-bold">Crear cuenta</h1>
      <p className="mb-6 mt-1 text-mute">Empieza a organizar las cotizaciones, los pedidos y las finanzas de tu taller gráfico.</p>
      {searchParams.erro && <p className="mb-3 rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
      <form action={cadastrar} className="painel space-y-3 p-5">
        {conv && <input type="hidden" name="convite" value={conv} />}
        <div>
          <label className="rotulo" htmlFor="email">Correo electrónico</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="campo" />
        </div>
        <div>
          <label className="rotulo" htmlFor="senha">Contraseña (mín. 8 caracteres)</label>
          <input id="senha" name="senha" type="password" required minLength={8} autoComplete="new-password" className="campo" />
        </div>
        <div>
          <label className="rotulo" htmlFor="senha2">Repite la contraseña</label>
          <input id="senha2" name="senha2" type="password" required minLength={8} autoComplete="new-password" className="campo" />
        </div>
        <Enviar>Crear cuenta</Enviar>
      </form>
      <p className="mt-4 text-sm text-mute">
        ¿Ya tienes cuenta? <Link href={conv ? `/login?convite=${conv}` : "/login"} className="text-ciano underline">Iniciar sesión</Link>
      </p>
    </div>
  );
}
