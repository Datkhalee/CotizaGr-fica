import Link from "next/link";
import Enviar from "@/components/Enviar";
import MetaPixel from "@/components/MetaPixel";
import CookiesAviso from "@/components/CookiesAviso";
import { MARCA } from "@/lib/marca";
import { entrar } from "../auth-actions";

export default function Login({ searchParams }: { searchParams: { erro?: string; ok?: string; convite?: string } }) {
  const conv = /^[0-9a-f]{32,128}$/.test(searchParams.convite ?? "") ? searchParams.convite : "";
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <MetaPixel />
      <CookiesAviso />
      <h1 className="font-display text-3xl font-bold">{MARCA}</h1>
      <p className="mb-6 mt-1 text-mute">Inicia sesión en tu cuenta.</p>
      {searchParams.erro && <p className="mb-3 rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
      {searchParams.ok && <p className="mb-3 rounded-lg border border-ciano/40 p-3 text-sm text-ciano">{searchParams.ok}</p>}
      <form action={entrar} className="painel space-y-3 p-5">
        {conv && <input type="hidden" name="convite" value={conv} />}
        <div>
          <label className="rotulo" htmlFor="email">Correo electrónico</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="campo" />
        </div>
        <div>
          <label className="rotulo" htmlFor="senha">Contraseña</label>
          <input id="senha" name="senha" type="password" required autoComplete="current-password" className="campo" />
        </div>
        <Enviar>Iniciar sesión</Enviar>
      </form>
      <p className="mt-4 text-sm text-mute">
        ¿Aún no tienes cuenta? <Link href={conv ? `/cadastro?convite=${conv}` : "/cadastro"} className="text-ciano underline">Crear cuenta</Link>
      </p>
    </div>
  );
}
