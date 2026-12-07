"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

const txt = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const erro = (rota: string, m: string, conv = ""): never =>
  redirect(`${rota}?erro=${encodeURIComponent(m)}${conv ? `&convite=${conv}` : ""}`);

// el token de invitación solo se acepta con el formato esperado (evita redirecciones arbitrarias)
const convite = (fd: FormData) => {
  const t = String(fd.get("convite") ?? "");
  return /^[0-9a-f]{32,128}$/.test(t) ? t : "";
};

export async function entrar(fd: FormData) {
  const conv = convite(fd);
  const { error } = await db().auth.signInWithPassword({ email: txt(fd.get("email")), password: String(fd.get("senha") ?? "") });
  if (error) erro("/login", "Correo o contraseña incorrectos.", conv);
  redirect(conv ? `/convite/${conv}` : "/");
}

export async function cadastrar(fd: FormData) {
  const conv = convite(fd);
  const senha = String(fd.get("senha") ?? "");
  if (senha.length < 8) erro("/cadastro", "La contraseña debe tener al menos 8 caracteres.", conv);
  if (senha !== String(fd.get("senha2") ?? "")) erro("/cadastro", "Las contraseñas no coinciden.", conv);
  const { data, error } = await db().auth.signUp({ email: txt(fd.get("email")), password: senha });
  if (error) {
    console.error("signUp falló:", error.status, error.code, error.message);
    const m = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
    let msg = "No se pudo crear la cuenta. Revisa el correo e inténtalo de nuevo.";
    if (m.includes("already") || m.includes("registered")) msg = "Este correo ya tiene una cuenta. Inicia sesión.";
    else if (m.includes("rate") || error.status === 429) msg = "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
    else if (m.includes("signup") && m.includes("disabled")) msg = "El registro está desactivado temporalmente.";
    else if (m.includes("password")) msg = "La contraseña es muy débil. Usa al menos 8 caracteres con letras y números.";
    else if (m.includes("invalid") && m.includes("email")) msg = "El correo no es válido.";
    else if (m.includes("api key") || m.includes("jwt") || m.includes("fetch")) msg = "Error de configuración del servidor. Avísanos por WhatsApp.";
    erro("/cadastro", msg, conv);
  }
  // Con la confirmación de correo activada en Supabase todavía no hay sesión: se avisa que debe confirmar.
  if (!data?.session) redirect("/login?ok=" + encodeURIComponent("¡Cuenta creada! Confirma tu correo y luego inicia sesión.") + (conv ? `&convite=${conv}` : ""));
  redirect(conv ? `/convite/${conv}` : "/onboarding");
}

export async function sair() {
  await db().auth.signOut();
  redirect("/login");
}

export async function criarEmpresa(fd: FormData) {
  const nome = txt(fd.get("nome"));
  if (!nome) erro("/onboarding", "Indica el nombre de la empresa.");
  const { error } = await db().rpc("criar_empresa", { p_nome: nome });
  if (error) erro("/onboarding", "No se pudo crear la empresa.");
  redirect("/onboarding/pronto");
}
