import Link from "next/link";
import { MARCA } from "@/lib/marca";

export const metadata = { title: `¡Gracias por tu compra! · ${MARCA}` };

// Página pública a la que la Cakto envía al comprador tras pagar (URL de la "página de obrigado").
export default function Gracias() {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-5 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-ciano/15 text-2xl text-ciano" aria-hidden>✓</div>
      <h1 className="font-display text-3xl font-bold">¡Felicitaciones por tu compra!</h1>
      <p className="mt-4 text-mute">
        Te recordamos que tu suscripción se renueva cada mes. Si hay atraso en el pago, el sistema se bloquea hasta que regularices.
      </p>
      <p className="mt-3 text-mute">
        Crea tu cuenta con el <b className="text-ink">mismo correo</b> que usaste en el pago: así activamos tu acceso automáticamente.
      </p>
      <Link href="/cadastro" className="botao mx-auto mt-7 px-6 py-3 text-base">Crear mi cuenta</Link>
    </div>
  );
}
