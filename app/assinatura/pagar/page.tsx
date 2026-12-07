import { redirect } from "next/navigation";
import Cabecalho from "@/components/Cabecalho";
import PagoCheckout from "@/components/PagoCheckout";
import MetaPixel from "@/components/MetaPixel";
import { MARCA } from "@/lib/marca";
import { getEmpresa } from "@/lib/empresa";
import { getAssinatura, precoDoPlano } from "@/lib/assinatura";
import { estadoDe } from "@/lib/assinatura-regras";
import { urlCheckout } from "@/lib/cakto";
import { brl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Pagar({ searchParams }: { searchParams: { renovar?: string } }) {
  await getEmpresa();
  const a = await getAssinatura();
  if (!a?.cakto_email) redirect("/assinatura?erro=" + encodeURIComponent("Primero indica con qué correo vas a pagar."));
  const estado = estadoDe(a);
  // Quien tiene el acceso al día solo llega aquí para renovar a propósito (?renovar=1)
  if (estado === "gratis" || (estado === "ativo" && !searchParams.renovar)) redirect("/assinatura");

  let url: string;
  try {
    url = urlCheckout({ email: a.cakto_email, nombre: a.cakto_nome ?? undefined });
  } catch (e) {
    console.error("pagar/url:", e);
    redirect("/assinatura?erro=" + encodeURIComponent("El pago todavía no está configurado. Escríbenos por WhatsApp y lo resolvemos."));
  }

  const precio = precoDoPlano();
  const primera = !a.pago_ate; // 1.er pago = venta nueva (la renovación no cuenta como compra en los anuncios)
  const eventoId = `${a.empresa_id}:${a.pago_ate ?? "primera"}`;

  return (
    <>
      <Cabecalho titulo="Pago" sub={`Suscripción ${MARCA}`} />
      <div className="mx-auto max-w-3xl space-y-4 p-4 lg:p-5">
        {primera && (
          <MetaPixel evento="InitiateCheckout" umaVez={`ic_${eventoId}`} dados={{ value: precio, currency: "USD", content_name: "Suscripción" }} />
        )}
        <PagoCheckout
          url={url}
          valor={`US$ ${precio.toFixed(2)}`}
          valorNum={precio}
          pagoAteInicial={a.pago_ate}
          primeira={primera}
          eventoId={eventoId}
        />
        <a href="/assinatura" className="text-sm text-mute underline">Volver</a>
      </div>
    </>
  );
}
