# Etapa 2. Tablero de interesados

Estado: publicada el 23 de diciembre de 2026, base en versión 8. En el sitio publicado no se ha probado con una cuenta.

Un interesado es quien escribe o llama y todavía no es paciente. Se captura a mano. NUVIA no recibe, contesta ni envía mensajes.

| Función | Estado |
|---|---|
| Tablero: Nuevo, En conversación, Cita agendada, Lo atiende una persona | Implementado y probado |
| Alta, edición, fecha para volver a escribirle, motivo al quitar y reabrir | Implementado y probado |
| Abrir WhatsApp con un saludo listo para revisar | Implementado y probado |
| Agendar: liga al paciente que ya existe o lo registra, y abre la cita | Implementado y probado |
| Pendientes en Hoy para recepción, gerente y a quien se lo pasaron | Implementado y probado |
| Conteo del mes por origen: cuántos llegaron y cuántos agendaron | Implementado y probado |
| Borrar los datos de una persona (solo gerente) | Implementado y probado |
| Recibir mensajes solo o contestar con IA | Pendiente, Etapa 3 |

## Reglas
- Es una función más de Más, Funciones, y empieza apagada en todas las clínicas. La guía de arranque pregunta por ella.
- “Cita agendada” no se marca a mano: sale de la agenda. Si la cita se cancela o la persona no viene, regresa a su etapa anterior. Sale del tablero un día después de la cita.
- Ver pide permiso de ver la agenda; cambiar pide permiso de editarla. Finanzas no lo ve.
- Si dos personas cambian la misma ficha, la segunda recibe un aviso y no pisa el cambio.
- La actividad registra los cambios sin nombre ni teléfono. Al borrar quedan solo la fecha y el origen, para el conteo. Los respaldos anteriores conservan los datos.
- El campo de notas pide no escribir datos médicos. El aviso de privacidad de la clínica debe mencionar a los interesados.

## Archivos y base
Nuevos: `app/esquema-8.sql` (tabla `interesados`, versión 8), `app/interesados.php`, `app/interesados.js`, `pruebas/interesados.js`, `pruebas/interesados-pantalla.js`. Cambiados: `app/.htaccess`, `app/api.php`, `app/organizacion.php`, `app/gestion.js`, `app/inicio.js`, `app/datos.js`, `app/app.css`, `app/index.html`, `asistente/app.js`, `asistente/cerebro.js`, `asistente/index.html`.

## Pruebas
51 comprobaciones nuevas de servidor y una suite nueva de navegador (320 a 1440 px). Todas las suites anteriores pasan. Actualización con datos y restauración del respaldo: idéntica.

Corregido: al abrir a alguien desde Hoy a veces no aparecía su ficha; la ficha tenía dos botones “Cerrar”.

## Límites
Sin probar en un iPhone o iPad real ni con una clínica. La lista del tablero muestra hasta 500 personas.
