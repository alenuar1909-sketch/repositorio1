# Fase 3: herramientas odontológicas

Borrador: ningún odontólogo la ha revisado. La pantalla lo dice en Encías y en el panel de cada pieza. Publicada el 23 de diciembre de 2026.

## Estado por función

| Función | Estado |
|---|---|
| Odontograma con caras y panel por pieza | Implementado y probado |
| Por hacer, en proceso y hecho; tratamientos repetidos en una pieza | Implementado y probado |
| Dientes de leche (51 a 85) | Implementado y probado. El dibujo es aproximado: usa la forma del permanente parecido |
| Fractura, sellador y carilla | Implementado y probado. Los precios iniciales (sellador $450, carilla $6,000) son supuestos y se editan |
| Plan por etapas (1 a 5), también en el mensaje de WhatsApp | Implementado y probado |
| Encías: sondaje, recesión, sangrado, movilidad y furca, por versiones | Implementado y probado |
| Historial de la boca por fecha | Implementado y probado |
| Visor de imágenes | Hecho en la fase 2B |
| Puentes y prótesis | Pendiente. NUVIA avisa que aún no los registra |
| DICOM | Pendiente |

## Archivos

Nuevos: `app/clinico.js`, `app/esquema-3.sql`, `pruebas/clinico.js`, `pruebas/clinico-pantalla.js`.
Cambiados: `app/` (api, expediente, nucleo, datos, estilos), `asistente/` (app, cerebro, dientes, estilos), `nuvia/index.html` (solo versión de un archivo).

## Base de datos (versión 3)

Solo agrega: `hallazgos.vez`, `pacientes.plan` y la tabla `encias`. Antes de actualizar una base existente, `instalar` guarda una copia comprimida en `nuvia-archivos/0/`, fuera de la carpeta pública. Si la copia falla, no cambia nada.

## Integraciones

Ninguna nueva.

## Pruebas (en desarrollo; en vivo se repitieron las de la demo)

- Voz: 120. Servidor: 80 + 81 + 59 (permisos, otra clínica, datos no válidos, conflictos).
- Navegador: fase 3 en 320, 390, 820 y 1440 px, y las pantallas de las fases anteriores.
- Actualización de una base versión 2 con datos ficticios, y restauración de su copia comparada dato por dato.

## Errores encontrados y corregidos

- La copia de la base dañaba los acentos al restaurarse. Ahora declara su codificación.
- Las caras del panel por pieza salían mal acomodadas.

## Limitaciones

- No probado con una cuenta en el sistema publicado, ni en un iPhone o iPad real.
- La revisión de encías sin guardar se pierde al cerrar la página (el navegador avisa antes).
- El historial agrupa los cambios hechos en el mismo segundo.
- La copia se guarda en el mismo hosting: no protege si se pierde la cuenta. La lista de respaldos de bases de Hostinger salió vacía el 23 de diciembre de 2026.

## Publicar

1. Subir PHP y SQL. 2. Llamar a `instalar` con `solo_tablas` (respalda y actualiza). 3. Subir JS, CSS y HTML. 4. Vaciar caché y comparar archivos.
