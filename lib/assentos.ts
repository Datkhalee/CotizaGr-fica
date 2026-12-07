// Reglas de cupos de empleados (puras, sin base de datos ni red).
// En LATAM el plan es un precio fijo mensual: incluye hasta FUNCIONARIOS_INCLUIDOS empleados (sin cobro adicional).
export const FUNCIONARIOS_INCLUIDOS = 2;

/** ¿Cabe un empleado más (contando invitaciones pendientes)? */
export const cabeOtro = (equipe: number, convitesPendentes: number) => equipe + convitesPendentes < FUNCIONARIOS_INCLUIDOS;
