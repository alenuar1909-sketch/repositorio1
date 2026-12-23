# Etapa 3. WhatsApp oficial con IA

Estado: publicada el 23 de diciembre de 2026, base en versión 9, apagada hasta capturar las llaves. Probada contra un Meta y una IA **simulados**. Nunca se ha conectado a Meta ni a la IA reales. En el sitio publicado no se ha probado con una cuenta.

| Función | Estado |
|---|---|
| Recibir mensajes y ponerlos en Interesados | Implementado y probado con simulador |
| Contestar desde NUVIA, con estado honesto (enviado, leído, no se envió, no sé) | Implementado y probado con simulador |
| Modo Sugiere: borrador que alguien revisa y envía | Implementado y probado con simulador |
| Modo Contesta: responde y agenda en horarios libres | Implementado y probado con simulador |
| Pasar a una persona dolor, urgencias, quejas, preguntas médicas y cambios de cita | Implementado y probado; falta que un odontólogo revise frases y textos |
| Ensayo para el gerente, tope mensual y conteo de uso | Implementado y probado con simulador |
| Llaves cifradas y conexión de números (solo NUVIA) | Implementado y probado con simulador |
| Conexión real con Meta y con la IA | Bloqueado por dependencia externa (cuentas, número, forma de pago) |
| Recordatorios después de 24 horas (plantillas de Meta) | Pendiente |
| Leer fotos y audios | Pendiente; hoy se pide texto y luego pasa a una persona |
| Seguir usando la app de WhatsApp en el teléfono con el mismo número | Bloqueado: pide un proveedor autorizado por Meta. El aviso de esos mensajes ya se procesa |

## Reglas
- Empieza apagada. Tres modos: Solo recibe, Sugiere, Contesta y agenda.
- Agenda el código, no la IA: la hora tiene que haberse ofrecido antes, seguir libre, y la persona tiene que haber escrito su nombre. Si el teléfono es de un paciente con otro nombre, decide una persona.
- El filtro de temas delicados corre antes de la IA. Otro filtro frena respuestas con medicamentos, diagnósticos o citas “confirmadas” que no existen. Son listas de frases: reducen el riesgo, no lo eliminan.
- El primer mensaje dice que es automático, cómo pedir una persona y dónde está el aviso de privacidad.
- Si alguien del equipo contesta, la IA se calla en esa conversación.
- A la IA le llega el texto de esa conversación y la información pública de la clínica. No le llegan teléfono, expediente ni otros pacientes. Si la persona escribe un dato médico, ese texto queda guardado; si el filtro lo detecta no se manda a la IA.
- No se reintenta solo un envío dudoso, para no mandar doble.
- Si vence la suscripción, recibe pero no contesta.

## Archivos y base
Nuevos: `app/esquema-9.sql` (versión 9: `plataforma`, `chats`, `chat_mensajes`, `ia_usos`; columnas en `clinicas`; `por` acepta vacío en `pacientes`, `citas` e `interesados`), `app/webhook.php` (única dirección pública, exige la firma de Meta), `app/whatsapp.php`, `app/whatsapp.js`, `pruebas/falso.js`, `pruebas/whatsapp.js`, `pruebas/whatsapp-pantalla.js`.
Cambiados: `.htaccess`, `api.php`, `organizacion.php/js`, `interesados.php/js`, `gestion.js`, `inicio.js`, `datos.js`, `app.css`, `index.html`, y en `asistente/`: `app.js`, `cerebro.js`, `index.html`.

La llave de cifrado es `nuvia.llave`, en la carpeta privada de archivos. No va en el respaldo de la base: si se pierde hay que volver a capturar las llaves.

## Pruebas
120 comprobaciones de servidor y una suite de navegador (320 a 1440 px). Al quitar a propósito los dos filtros, fallan 15: las pruebas sí los vigilan. Todas las suites anteriores pasan. Actualización con datos y restauración: idéntica.

Corregido: la pantalla de llaves se desbordaba en celular.

## Para conectarlo
1. En Meta: portafolio del negocio, aplicación con WhatsApp, un número y forma de pago.
2. En Anthropic: cuenta con saldo y una llave.
3. En NUVIA, cuenta de administración, “WhatsApp e IA”: guardar las llaves, copiar a Meta la dirección y el token, y conectar la clínica.
4. En la clínica: encender la función, llenar la información y el aviso de privacidad, ensayar, y empezar en Sugiere.

## Límites
Sin probar con Meta real, IA real, iPhone real ni una clínica. La calidad de las respuestas de la IA no se ha medido. Las políticas y precios de Meta se consultaron en buscador; las páginas oficiales no se pudieron abrir desde aquí.
