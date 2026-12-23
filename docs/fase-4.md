# NUVIA, fase 4: administración

Fecha: 23 de diciembre de 2026. Publicada ese día; base en vivo en la versión 4, con respaldo previo.

## Estado por función

| Función | Estado |
|---|---|
| Agenda por día, semana y mes, con filtro por doctor | Implementado y probado |
| Crear, editar, reprogramar y cancelar citas; confirmada, atendida y no vino | Implementado y probado |
| Aviso de citas encimadas por doctor, consultorio o paciente | Implementado y probado |
| Recordatorio de cita por WhatsApp | Implementado parcialmente: prepara el mensaje; una persona lo envía |
| Recordatorios automáticos | Bloqueado por dependencia externa (WhatsApp Business) |
| Pagos, devoluciones y anulaciones con motivo | Implementado y probado |
| Recibo con folio para imprimir | Implementado y probado. No es CFDI |
| Factura CFDI y cobro en línea | Bloqueado por dependencia externa |
| Gastos, caja y archivo para Excel (CSV) | Implementado y probado |
| Presupuesto editable y emitido en PDF con logotipo, folio y vigencia | Implementado y probado |
| Aceptar o rechazar un presupuesto | Implementado y probado. La firma es en papel |
| Inventario por lote y caducidad, con avisos | Implementado y probado |
| Descontar material al hacer un tratamiento | Pendiente (fase 6) |
| Trabajos de laboratorio con fechas y estado | Implementado y probado |
| Tareas del equipo | Implementado y probado |
| Horarios por empleado, comisiones y nómina | Pendiente |
| Permisos nuevos por puesto | Implementado y probado |
| Reportes por periodo y doctor | Implementado y probado |

"Probado" quiere decir con datos inventados y en una copia local. Falta usarlo con una clínica y en un iPhone o iPad reales.

## Archivos

- Nuevos: `app/esquema-4.sql`, `app/gestion.php`, `app/gestion.js`, `pruebas/gestion.js`, `pruebas/gestion-pantalla.js`.
- Cambiados: `app/api.php`, `app/nucleo.php`, `app/expediente.php`, `app/expediente.js`, `app/datos.js`, `app/index.html`, `app/app.css`, `app/.htaccess`, `asistente/app.js`, `asistente/cerebro.js`, `asistente/index.html`, `pruebas/base.sh`.

## Base de datos, versión 4

Solo agrega. Nada se borra ni se cambia de tipo.

- `usuarios.atiende`; `clinicas.ajustes` y `clinicas.logo`.
- `citas`: doctor, consultorio y estado.
- `pagos`: tipo, folio, nota, motivo de anulación y doctor. Los pagos anteriores reciben folio en su orden.
- Tablas nuevas: `presupuestos`, `gastos`, `productos`, `existencias`, `trabajos`, `tareas`.

## Reglas

- El servidor calcula el presupuesto. Si no coincide con lo que se ve en pantalla, no se emite.
- Un presupuesto emitido guarda una copia fija. Emitir otro reemplaza al que no tenía respuesta.
- No se devuelve más de lo pagado. Anular no borra: queda quién, cuándo y por qué.
- Los folios de pagos y presupuestos son consecutivos por clínica y no se reutilizan.
- La existencia de un producto es la suma de sus movimientos y nunca queda en negativo.
- Una cita sin doctor o sin consultorio cuenta como si ocupara toda la clínica en ese horario.
- Los reportes salen solo de movimientos guardados. Lo presupuestado no se presenta como cobrado.
- Cada consulta y cada cambio valida permiso y clínica en el servidor.

## Límites

- Si una clínica ya cambió los permisos de un puesto, los permisos nuevos aparecen apagados hasta que el gerente los active.
- "Quién los marcó como hechos" indica quién registró el tratamiento, no necesariamente quién lo hizo.
- "Por cobrar" muestra el saldo de hoy, no el de una fecha pasada, y solo de presupuestos aceptados.
- La agenda en pantalla abarca 62 días atrás. Los reportes consultan todo el historial, hasta un año por consulta.
- La hora de las citas usa la del aparato. La zona horaria de la clínica se usa en reportes y vigencias.

## Pruebas

`gestion.js` (servidor) y `gestion-pantalla.js` (navegador), además de todas las anteriores. La actualización de la versión 3 a la 4 se probó con pagos y citas, y el respaldo previo se restauró idéntico.

## Errores encontrados y corregidos

- El descuento escrito en pesos perdía los centavos.
- Las horas de la agenda no coincidían con su renglón.
- La voz no entendía "abre la clínica" y confundía "caja" con la cuenta del paciente.
- Los botones chicos medían menos de 44 px en el celular.

## Publicar

1. Subir primero `esquema-4.sql` y los archivos PHP.
2. Llamar a `instalar` con `solo_tablas` y la llave. Hace un respaldo antes de actualizar.
3. Subir JS, CSS y HTML, y vaciar la caché.
