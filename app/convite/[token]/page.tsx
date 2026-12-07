import Link from "next/link";
import Enviar from "@/components/Enviar";
import { MARCA } from "@/lib/marca";
import { db } from "@/lib/supabase";
import { aceitarConvite } from "../../convite-actions";

export const dynamic = "force-dynamic";
const TOKEN = /^[0-9a-f]{32,128}$/;

export default async function Convite({ params, searchParams }: { params: { token: string }; searchParams: { erro?: string } }) {
  const token = params.token;
  const s = db();
  const nome = TOKEN.test(token) ? ((await s.rpc("convite_info", { p_token: token })).data as string | null) : null;
  const { data: { user } } = await s.auth.getUser();

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <h1 className="font-display text-3xl font-bold">{MARCA}</h1>
      {!nome ? (
        <p className="mt-4 rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">
          {searchParams.erro ?? "Invitación inválida o vencida. Pide una nueva al responsable de la empresa."}
        </p>
      ) : (
        <>
          <p className="mb-6 mt-1 text-mute">Te invitaron al equipo de <b className="text-ink">{nome}</b>.</p>
          {searchParams.erro && <p className="mb-3 rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
          {user ? (
            <form action={aceitarConvite} className="painel space-y-3 p-5">
              <input type="hidden" name="token" value={token} />
              <p className="text-sm text-ink">Entrando como <b>{user.email}</b>. Tendrás acceso a las órdenes de trabajo en producción.</p>
              <Enviar>Entrar al equipo</Enviar>
            </form>
          ) : (
            <div className="painel space-y-3 p-5">
              <p className="text-sm text-ink">Crea tu cuenta o inicia sesión para aceptar la invitación.</p>
              <div className="flex flex-wrap gap-2">
                <Link href={`/cadastro?convite=${token}`} className="botao">Crear cuenta</Link>
                <Link href={`/login?convite=${token}`} className="botao2">Ya tengo cuenta</Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
