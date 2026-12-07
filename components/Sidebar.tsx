"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import Logo from "./Logo";
import { MARCA } from "@/lib/marca";
import { sair } from "@/app/auth-actions";
import { ICasa, ICarteira, IEtiqueta, IPessoas, IGrafico, IEngrenagem, IPedido, IOS, IAssessor, IRelatorio } from "./Icones";

const itensDono = [
  { href: "/", nome: "Panel", I: ICasa },
  { href: "/assessor", nome: "Mi Asesor", I: IAssessor },
  { href: "/fluxo", nome: "Flujo de caja", I: ICarteira },
  { href: "/gastos", nome: "Gastos", I: IEtiqueta },
  { href: "/clientes", nome: "Clientes", I: IPessoas },
  { href: "/os", nome: "Órdenes de trabajo", I: IOS },
  { href: "/orcamentos", nome: "Cotizaciones", I: IPedido },
  { href: "/faturamento", nome: "Ventas y ganancia", I: IGrafico },
  { href: "/relatorio", nome: "Informe mensual", I: IRelatorio },
  { href: "/produtos", nome: "Productos y servicios", I: IEtiqueta },
  { href: "/materiais", nome: "Materiales", I: IEtiqueta },
  { href: "/equipe", nome: "Equipo", I: IPessoas },
  { href: "/assinatura", nome: "Suscripción", I: ICarteira },
  { href: "/config", nome: "Configuración", I: IEngrenagem },
];

const itensEquipe = [{ href: "/producao", nome: "Producción", I: IOS }];

export default function Sidebar({ nome, logoUrl, papel }: { nome: string; logoUrl: string | null; papel: "dono" | "equipe" | null }) {
  const path = usePathname();
  const sp = useSearchParams();
  const mes = sp.get("mes");
  const q = mes ? `?mes=${mes}` : "";
  const itens = papel === "equipe" ? itensEquipe : itensDono;
  return (
    <aside className="border-line bg-[#050505] lg:sticky lg:top-7 lg:flex lg:h-[calc(100vh-1.75rem)] lg:w-[218px] lg:shrink-0 lg:flex-col lg:border-r">
      <div className="flex h-[76px] items-center border-b border-line px-5 lg:h-[100px] lg:px-7">
        <Logo nome={nome} url={logoUrl} />
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 lg:flex-col lg:border-0 lg:px-0 lg:py-5">
        {itens.map(({ href, nome, I }) => {
          const ativo = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href + q}
              className={`relative flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-4 py-2.5 text-[15px] lg:mx-2 lg:py-3 ${
                ativo ? "bg-ink/10 font-semibold text-ink" : "text-mute hover:text-ink"
              }`}
            >
              {ativo && <span className="absolute left-[-8px] top-1 bottom-1 hidden w-1 rounded-r bg-ink lg:block" />}
              <I className={`h-5 w-5 shrink-0 ${ativo ? "text-ink" : ""}`} />
              {nome}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden px-7 pb-8 lg:block">
        <form action={sair}>
          <button className="text-sm text-mute hover:text-ink" type="submit">Salir</button>
        </form>
        <p className="mt-4 text-xs text-mute/70">{MARCA}</p>
      </div>
    </aside>
  );
}
