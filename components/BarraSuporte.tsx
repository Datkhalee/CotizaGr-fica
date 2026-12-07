import { MARCA, SOPORTE_WHATSAPP, TEXTO_SOPORTE } from "@/lib/marca";

// Barra fina fija arriba (solo dentro del sistema): horario del soporte por WhatsApp.
export default function BarraSuporte() {
  return (
    <a
      href={`https://wa.me/${SOPORTE_WHATSAPP}?text=${encodeURIComponent(`¡Hola! Necesito ayuda con ${MARCA}.`)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed inset-x-0 top-0 z-50 flex h-7 items-center justify-center bg-[#C6F10E] px-3 text-center text-[12px] font-semibold leading-none text-black print:hidden"
    >
      {TEXTO_SOPORTE}
    </a>
  );
}
