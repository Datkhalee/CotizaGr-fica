"use client";
import { useState } from "react";
import Enviar from "./Enviar";

export default function ConvidarForm({ action }: { action: (fd: FormData) => void | Promise<void> }) {
  const [nome, setNome] = useState("");
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <div className="min-w-[220px] flex-1">
        <label className="rotulo" htmlFor="nome-func">Nombre del empleado</label>
        <input id="nome-func" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={80} className="campo" placeholder="Ej: Juan (producción)" />
      </div>
      <Enviar>Generar invitación</Enviar>
    </form>
  );
}
