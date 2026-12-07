import Cabecalho from "@/components/Cabecalho";
import Enviar from "@/components/Enviar";
import { Valor } from "@/components/Privacidade";
import { getEmpresa } from "@/lib/empresa";
import { getAssinatura, precoDoPlano } from "@/lib/assinatura";
import { meuPapel } from "@/lib/papel";
import { estadoDe, diasRestantes } from "@/lib/assinatura-regras";
import { db } from "@/lib/supabase";
import { dataBR } from "@/lib/format";
import { iniciarAssinatura, abrirCobranca, sairDaTelaAssinatura } from "../assinatura-actions";

export const dynamic = "force-dynamic";

export default async function Assinatura({ searchParams }: { searchParams: { erro?: string; ok?: string } }) {
  const [emp, a, papel] = await Promise.all([getEmpresa(), getAssinatura(), meuPapel()]);
  if (papel === "equipe") {
    return (
      <>
        <Cabecalho titulo="Acceso suspendido" sub={emp.nome} />
        <div className="mx-auto max-w-2xl p-4 lg:p-5">
          <p className="painel p-5 text-sm text-ink">El acceso de la empresa está suspendido por ahora. Habla con el responsable para regularizar la suscripción.</p>
          <form action={sairDaTelaAssinatura} className="mt-3"><button className="text-sm text-mute underline">Cerrar sesión</button></form>
        </div>
      </>
    );
  }
  const { data: { user } } = await db().auth.getUser();
  const estado = a ? estadoDe(a) : "expirado";
  const precio = precoDoPlano();
  const precioTxt = `US$ ${precio.toFixed(2)}`;
  const pagoAte = a?.pago_ate ? a.pago_ate.slice(0, 10) : null;
  const tieneCorreo = !!a?.cakto_email;

  return (
    <>
      <Cabecalho titulo="Suscripción" sub="Plan, pago y acceso" />
      <div className="mx-auto max-w-2xl space-y-4 p-4 lg:p-5">
        {searchParams.erro && <p className="rounded-lg border border-magenta/40 p-3 text-sm text-magenta" role="alert">{searchParams.erro}</p>}
        {searchParams.ok && <p className="rounded-lg border border-ciano/40 p-3 text-sm text-ciano">{searchParams.ok}</p>}

        <section className="painel p-5">
          <h2 className="titulo mb-1">Tu plan</h2>
          {estado === "gratis" && <p className="text-ink">Acceso libre. Sin cobros.</p>}
          {estado === "trial" && (
            <p className="text-ink">
              Prueba gratis: <b>{diasRestantes(a!.trial_ate)} día(s) restante(s)</b>. Suscríbete ahora para no perder el acceso.
            </p>
          )}
          {estado === "ativo" && (
            <p className="text-ink">
              Suscripción <b>activa</b>. Acceso garantizado hasta el <b>{dataBR(pagoAte!)}</b>. Para renovar, paga la mensualidad (botón de abajo).
            </p>
          )}
          {estado === "expirado" && (
            <p className="text-magenta">
              Tu acceso está inactivo. Activa tu suscripción para usar el sistema. <span className="text-mute">Tus datos quedan guardados.</span>
            </p>
          )}
          {estado !== "gratis" && (
            <p className="mt-2 text-sm text-mute">
              Plan mensual: <span className="font-semibold text-ink"><Valor>{precioTxt}</Valor></span> al mes · incluye hasta 2 empleados · sin cobro automático ni permanencia: cada mes decides si renuevas.
            </p>
          )}
        </section>

        {(estado === "trial" || estado === "expirado") && (
          <section className="painel p-5">
            <h2 className="titulo mb-3">Suscribirme</h2>
            <form action={iniciarAssinatura} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="nome">Nombre o razón social</label>
                <input id="nome" name="nome" defaultValue={a?.cakto_nome ?? emp.nome} required className="campo" />
              </div>
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="email">Correo con el que vas a pagar</label>
                <input id="email" name="email" type="email" defaultValue={a?.cakto_email ?? user?.email ?? ""} required className="campo" />
                <p className="mt-1 text-xs text-mute">Usa este mismo correo en el pago: así activamos tu acceso automáticamente.</p>
              </div>
              <div className="sm:col-span-2">
                <Enviar>Suscribirme por <Valor>{precioTxt}</Valor>/mes</Enviar>
                <p className="mt-2 text-xs text-mute">
                  En el siguiente paso pagas con tarjeta, PayPal o métodos locales (OXXO, SPEI, PSE, Nequi...) en un checkout seguro. El acceso se activa solo cuando se confirma el pago.
                  {estado === "trial" && " Si pagas antes de que termine la prueba, no pierdes ningún día."}
                </p>
              </div>
            </form>
          </section>
        )}

        {estado === "ativo" && tieneCorreo && (
          <section className="painel flex flex-wrap items-center gap-3 p-5">
            <form action={abrirCobranca}><button className="botao2">Renovar mensualidad</button></form>
            <p className="text-xs text-mute">Renovar antes del vencimiento suma un mes completo a tu fecha actual, sin perder días.</p>
          </section>
        )}

        {estado === "expirado" && (
          <form action={sairDaTelaAssinatura}><button className="text-sm text-mute underline">Cerrar sesión</button></form>
        )}
      </div>
    </>
  );
}
