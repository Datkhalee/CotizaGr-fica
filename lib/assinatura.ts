import "server-only";
import { cache } from "react";
import { db } from "./supabase";
import { PRECIO_PLAN_USD } from "./marca";
import type { Assinatura } from "./assinatura-regras";

/** Suscripción de la empresa del usuario con sesión (el RLS solo devuelve la suya). */
export const getAssinatura = cache(async (): Promise<Assinatura | null> => {
  const { data } = await db().from("assinaturas").select("*").maybeSingle();
  return (data as Assinatura) ?? null;
});

/** Precio mensual en dólares (el mismo que el producto de Cakto). */
export const precoDoPlano = () => PRECIO_PLAN_USD;
