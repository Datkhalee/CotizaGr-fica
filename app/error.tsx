"use client";
export default function Erro({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="p-8">
      <div className="painel max-w-xl p-6">
        <h2 className="titulo">No se pudieron cargar los datos</h2>
        <p className="mt-2 text-sm text-mute">{error.message}</p>
        <p className="mt-2 text-sm text-mute">
          Revisa que las variables de Supabase estén configuradas en Vercel y que el archivo supabase/schema.sql se haya ejecutado sin errores.
        </p>
        <button onClick={reset} className="botao mt-4">Intentar de nuevo</button>
      </div>
    </div>
  );
}
