export const SERVICOS = [
  "Impresión digital",
  "Adhesivos/Etiquetas",
  "Banners/Lonas",
  "Placas/Señalización",
  "Offset",
  "Otros",
] as const;

export const CATEGORIAS_GASTO = [
  "Material",
  "Publicidad (Ads)",
  "Cuotas de equipos",
  "Gastos fijos",
  "Embalaje/Envío",
  "Retiro del dueño",
  "Impuestos",
  "Caja de la empresa",
  "Otros",
] as const;

// Retiro del dueño: sale de la caja, pero no es gasto de la operación (no entra en la ganancia)
export const NAO_DESPESA = ["Retiro del dueño"];

// Límites (% del total de gastos) para el semáforo de las categorías
export const LIMITES: Record<string, { amarelo: number; vermelho: number }> = {
  "Publicidad (Ads)": { amarelo: 0.15, vermelho: 0.25 },
  Material: { amarelo: 0.4, vermelho: 0.6 },
  "Cuotas de equipos": { amarelo: 0.2, vermelho: 0.35 },
  "Gastos fijos": { amarelo: 0.2, vermelho: 0.3 },
  "Embalaje/Envío": { amarelo: 0.08, vermelho: 0.15 },
  Otros: { amarelo: 0.1, vermelho: 0.2 },
  "Retiro del dueño": { amarelo: 2, vermelho: 2 },
  Impuestos: { amarelo: 2, vermelho: 2 },
  "Caja de la empresa": { amarelo: 2, vermelho: 2 },
};

export const CORES = ["#00AEEF", "#EC008C", "#FFF200", "#F5F5F5", "#6B6B6B", "#33C3F2", "#F0339C"];

export const FORMAS = ["Efectivo", "Transferencia", "Tarjeta", "Otro"] as const;
