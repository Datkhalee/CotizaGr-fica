"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { trackMeta } from "@/components/MetaPixel";

export default function PagoCheckout({
  url, valor, valorNum, pagoAteInicial, primeira, eventoId,
}: {
  url: string; valor: string; valorNum: number; pagoAteInicial: string | null; primeira: boolean; eventoId: string;
}) {
  const router = useRouter();
  const [pago, setPago] = useState(false);
  const [abierto, setAbierto] = useState(false);

  // Consulta el estado cada 5 s: cuando Cakto avisa por el webhook, el acceso se libera solo.
  useEffect(() => {
    if (pago) return;
    const t = setInterval(async () => {
      try {
        const r = await fetch("/assinatura/status", { cache: "no-store" });
        if (!r.ok) return;
        const d = await r.json();
        // renovación: ya estaba "activo", así que solo vale cuando la fecha pagada avanzó
        if (d.estado === "gratis" || (d.estado === "ativo" && d.pagoAte !== pagoAteInicial)) setPago(true);
      } catch { /* sin red: intenta de nuevo */ }
    }, 5000);
    return () => clearInterval(t);
  }, [pago, pagoAteInicial]);

  // Compra confirmada: avisa a Meta una sola vez (solo el 1.er pago = venta nueva)
  useEffect(() => {
    if (!pago || !primeira) return;
    const clave = `meta_pur_${eventoId}`;
    try {
      if (localStorage.getItem(clave) === "1") return;
      localStorage.setItem(clave, "1");
    } catch { /* sin storage */ }
    trackMeta("Purchase", { value: valorNum, currency: "USD", content_name: "Suscripción" }, eventoId);
  }, [pago, primeira, eventoId, valorNum]);

  useEffect(() => {
    if (!pago) return;
    const t = setTimeout(() => { router.replace("/"); router.refresh(); }, 2500);
    return () => clearTimeout(t);
  }, [pago, router]);

  if (pago) {
    return (
      <section className="painel p-6 text-center" role="status">
        <p className="font-display text-2xl font-bold text-ciano">¡Pago confirmado!</p>
        <p className="mt-2 text-sm text-mute">Tu acceso quedó activo. Te llevamos al panel...</p>
      </section>
    );
  }

  return (
    <section className="painel p-5">
      <h2 className="titulo mb-1">Paga tu mensualidad</h2>
      <p className="mb-4 text-sm text-mute">Valor: <b className="text-ink">{valor}</b> por mes, en dólares (USD).</p>

      <div className="space-y-3">
        <p className="text-sm text-ink">
          Se abre el pago seguro en una pestaña nueva. Puedes pagar con tarjeta, PayPal o con los métodos locales de tu país (OXXO, SPEI, PSE, Nequi...).
        </p>
        <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => setAbierto(true)} className="botao inline-block">
          Ir a pagar {valor}
        </a>
        <p className="text-xs text-mute">
          Usa el <b>mismo correo</b> que indicaste en el paso anterior. Apenas se confirme el pago, esta pantalla se actualiza sola
          {abierto ? " — puedes dejarla abierta mientras pagas." : "."}
        </p>
        <p className="text-xs text-mute">Con OXXO o transferencia, la confirmación puede tardar de minutos a unas horas. Tu acceso se activa cuando llega.</p>
      </div>
    </section>
  );
}
