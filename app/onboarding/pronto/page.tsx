import MetaPixel from "@/components/MetaPixel";
import { getEmpresa } from "@/lib/empresa";

export const dynamic = "force-dynamic";

// Página de paso: registra el registro completado y lleva al pago (no hay prueba gratis)
export default async function Pronto() {
  await getEmpresa();
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center px-5 text-center">
      <h1 className="font-display text-3xl font-bold">¡Cuenta creada!</h1>
      <p className="mt-2 text-mute">Último paso: activa tu suscripción para empezar a usar el sistema.</p>
      <MetaPixel evento="CompleteRegistration" umaVez="registro" dados={{ value: 0, currency: "USD" }} depois="/assinatura" />
      <a href="/assinatura" className="botao mx-auto mt-6">Continuar</a>
    </div>
  );
}
