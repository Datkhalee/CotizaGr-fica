import { redirect } from "next/navigation";

// El paso obligatorio ahora es /config (datos de la empresa). Se mantiene esta ruta por compatibilidad.
export default function Comecar() {
  redirect("/config");
}
