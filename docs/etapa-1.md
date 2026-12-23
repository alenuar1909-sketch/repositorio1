# Etapa 1. Simplificar

Estado: aprobado y **publicado** el 23 de diciembre de 2026. Base en versión 7, con respaldo previo `20261223-063103-eacaa2bb.sql.gz`. Archivos en línea comparados con los del repositorio: idénticos.

Motivo: con tantas pantallas, una clínica puede sentir que pagó por algo que no usa. No se quitó ninguna función; se ordenó lo que se ve.

| Punto | Estado |
|---|---|
| Menú: Hoy, Pacientes, Agenda y un botón Más. La sala de espera vive en Hoy | Implementado y probado |
| Paciente en cuatro secciones: Resumen, Boca, Expediente, Dinero | Implementado y probado |
| Funciones apagadas de inicio (caja, inventario, laboratorio, tendencias, tareas automáticas, control con la mano) | Implementado y probado |
| Hoy según la persona | Implementado y probado |
| Arranque guiado | Implementado y probado |
| Aviso de clínicas que dejaron de entrar, en el panel de NUVIA | Implementado y probado |
| Resumen del mes para el dueño | Implementado y probado |

## Cómo funciona
- **Funciones.** El gerente las enciende en Más, Funciones. Apagar esconde la pantalla para todos y detiene sus tareas automáticas. No borra datos ni cambia permisos: los permisos se siguen revisando en el servidor. Por voz, una función apagada responde dónde se enciende.
- **Clínicas que ya existían:** conservan todo encendido y no ven la guía. Las nuevas empiezan con todo apagado. Una sucursal nueva copia lo de su sucursal de origen.
- **Hoy.** Odontólogo y asistente: siguiente paciente, con alergias y avisos. Recepción: sala, citas sin confirmar, por cobrar y presupuestos sin respuesta. Finanzas: por cobrar y resumen del mes. Gerente: todo lo anterior; ve “siguiente paciente” solo si también atiende. Todos ven sus tareas pendientes.
- **Resumen del mes.** Sale de los datos de Tendencias (citas marcadas y pagos menos devoluciones), aunque la pantalla Tendencias esté apagada. Lo ve quien tiene permiso de reportes.
- **Días de uso.** Se guarda una fila por clínica y día. No dice quién entró, qué hizo ni a qué paciente vio. Una pantalla abierta sin usarse no cuenta. El aviso sale con 7 días o más sin entrar. Conviene mencionarlo en el contrato con la clínica.

## Archivos
- Nuevos: `app/esquema-7.sql`, `app/inicio.js`, `pruebas/simple.js`, `pruebas/simple-pantalla.js`, `pruebas/ir.js`.
- Cambiados: `app/api.php`, `app/organizacion.php`, `app/automatico.php`, `app/datos.js`, `app/gestion.js`, `app/automatico.js`, `app/organizacion.js`, `app/app.css`, `app/index.html`, `asistente/app.js`, `asistente/cerebro.js`, `asistente/index.html`.

## Base de datos, versión 7
`clinicas.modulos`, `clinicas.guia` y la tabla `usos(clinica_id, dia)`. Se hace respaldo antes, como en las versiones anteriores. La migración de datos de la versión 6 a la 7 y la restauración del respaldo se probaron; el resultado fue idéntico.

## Pruebas
Servidor: 45 comprobaciones nuevas más las 558 anteriores. Navegador: las siete suites de `/app/` y las de la demostración, de 320 a 1440 px.

Errores encontrados y corregidos: los botones del menú medían menos de 44 px en celular; recepción no tenía el botón para editar los datos del paciente; en una clínica nueva sin citas se escondían los presupuestos pendientes; una prueba de reportes fallaba si se corría poco después de medianoche.

## Límites
- En el sitio en línea no se ha probado con una cuenta abierta; eso solo se hizo en la copia local.
- No se ha probado en un iPhone o iPad real, ni con gente de una clínica.
- El resumen depende de que el equipo marque las citas como atendidas o “no vino”.
- El aviso de uso se ve al abrir el panel de NUVIA; no manda correo ni WhatsApp.
- La demostración pública conserva su menú anterior.

## Cómo se publicó
1. Subir `app/*.php` y `app/esquema-7.sql`, y correr la actualización de tablas.
2. Subir los `.js` y `.css`; al final `app/index.html` y `asistente/index.html`.
3. Limpiar la caché y comparar los archivos.
