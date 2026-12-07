"use client";
import { useState } from "react";
import { Valor } from "@/components/Privacidade";
import { brl, lerNumero } from "@/lib/format";


// Reventa (tercerizado): custo do fornecedor + markup = preço de venda
export default function Calculadora({ markup }: { markup: number }) {
  const [custo, setCusto] = useState("");
  const [mk, setMk] = useState(String(markup));
  return (
    <div className="max-w-xl rounded-lg border border-line p-4">
      <div className="mb-3 font-display font-semibold">Reventa (tercerizado)</div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor="c-custo">Costo del proveedor ($)</label>
          <input id="c-custo" value={custo} onChange={(e) => setCusto(e.target.value)} inputMode="decimal" className="campo" placeholder="100.00" />
        </div>
        <div>
          <label className="rotulo" htmlFor="c-mk">Markup (%)</label>
          <input id="c-mk" value={mk} onChange={(e) => setMk(e.target.value)} inputMode="decimal" className="campo" />
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-sm text-mute">Precio de venta</span>
        <span className="font-display text-2xl font-bold text-verde"><Valor>{brl(lerNumero(custo) * (1 + lerNumero(mk) / 100))}</Valor></span>
      </div>
      <div className="text-right text-xs text-mute">Ganancia de <Valor>{brl(lerNumero(custo) * (lerNumero(mk) / 100))}</Valor></div>
    </div>
  );
}
