# NUVIA, fase 6: voz, gestos, mensajes, lectura y tareas automáticas

Fecha: 23 de diciembre de 2026.

## Estado por función

| Función | Estado |
|---|---|
| Corregir de viva voz antes de confirmar ("no, era la 37") | Implementado y probado |
| Historial de órdenes, deshacer y rehacer desde ahí | Implementado y probado |
| Llamarla diciendo "NUVIA" | Implementado parcialmente: probado con dictado simulado; falta en Chrome y Safari reales |
| Control con la mano | Implementado parcialmente: el modelo real reconoce índice y puño en fotos; mano abierta y pellizco solo se probaron con puntos simulados; falta una cámara y una clínica reales |
| Mensajes de WhatsApp: textos, destinatario a la vista e historial | Implementado y probado |
| Compartir documentos desde el menú del equipo | Implementado parcialmente: probado con menú simulado; falta en iPhone y iPad |
| Leer texto de documentos en imagen | Implementado y probado con texto impreso en español |
| Leer texto de PDF escaneados o de letra a mano | Pendiente |
| Tareas automáticas (8 reglas) | Implementado y probado |
| Tendencias de 12 meses | Implementado y probado |
| Envío automático, entregado y leído en WhatsApp | Bloqueado por dependencia externa (WhatsApp Business Platform, con costo) |
| Conversación libre con inteligencia artificial | Bloqueado por dependencia externa (con costo) |

"Probado" quiere decir con datos inventados y en una copia local. Las órdenes se entienden con reglas escritas, no con un modelo de lenguaje.

## Archivos

- Nuevos: `app/esquema-6.sql`, `app/automatico.php`, `app/automatico.js`, `app/ocr/`, `asistente/gestos.js`, `asistente/vision/`, `pruebas/automatico.js`, `pruebas/automatico-pantalla.js`, `pruebas/gestos.js`.
- Cambiados: `app/api.php`, `app/gestion.php`, `app/organizacion.php`, `app/.htaccess`, `app/datos.js`, `app/gestion.js`, `app/expediente.js`, `app/index.html`, `app/app.css`, `asistente/app.js`, `asistente/cerebro.js`, `asistente/voz.js`, `asistente/index.html`, `asistente/control.html`, `asistente/styles.css`, `pruebas/comandos.js`, `pruebas/base.sh`.

## Base de datos, versión 6

- `clinicas.reglas`, `clinicas.reglas_en`, `clinicas.plantillas`.
- `tareas.auto` (única por clínica, evita duplicados) y `tareas.paciente_id`.
- Tabla `mensajes`.

## Librerías, alojadas en el propio sitio

- MediaPipe Tasks Vision 1.5.0 y modelo Hand Landmarker (Apache 2.0). Unos 22 MB, solo al encender la cámara.
- El archivo de MediaPipe se llama `vision_bundle.js` porque el servidor entrega `.mjs` como texto y el navegador lo rechaza.
- Tesseract.js 7.0.0 y datos de español (Apache 2.0 y MIT). Unos 6 MB, solo al leer un documento.

## Reglas

- Nada se le envía solo a un paciente. Las reglas automáticas solo crean tareas y vienen apagadas.
- Las reglas se revisan mientras alguien tiene NUVIA abierta, como máximo cada 15 minutos. Si nadie la abre, no corren.
- Estados de un mensaje: preparado, abierto y enviado. "Enviado" lo marca una persona y queda su nombre.
- Los gestos solo mueven, acercan, pasan imágenes y regresan. No hay ninguna acción que guarde. Con algo por confirmar no hacen nada.
- La imagen de la cámara y los documentos leídos no salen del equipo. El texto leído se guarda como nota solo después de que una persona marca que lo comparó.

## Límites de la palabra "NUVIA"

- El navegador no garantiza escucha continua: se corta cada tanto y NUVIA la reabre. Puede perder palabras en ese momento.
- Funciona solo con la pestaña a la vista. Se apaga tras 15 minutos sin usarse.
- El dictado lo hacen Google (Chrome) o Apple (Safari): oyen lo que se diga en el consultorio mientras está encendida. Viene apagada y lo explica antes de encenderla. Debe estar en el aviso de privacidad.
- Para escucha permanente y privada haría falta una aplicación propia o un detector dentro del equipo.

## Publicar

1. Subir `esquema-6.sql`, los PHP y `.htaccess`; llamar a `instalar` con `solo_tablas` y la llave.
2. Subir `app/ocr/` y `asistente/vision/`.
3. Subir JS, CSS y HTML, y vaciar la caché.
