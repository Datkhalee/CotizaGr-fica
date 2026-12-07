import Link from "next/link";

export default function BannerAssinatura({ dias }: { dias: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 border-b border-amarelo/30 bg-amarelo/10 px-4 py-2 text-center text-sm text-amarelo">
      <span>Prueba gratis: {dias === 0 ? "termina hoy" : `${dias} ${dias > 1 ? "días restantes" : "día restante"}`}.</span>
      <Link href="/assinatura" className="font-semibold underline">Suscribirme ahora</Link>
    </div>
  );
}
