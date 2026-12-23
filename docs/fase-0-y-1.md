# NUVIA: auditoría (Fase 0) y estabilidad (Fase 1)

Fecha: 23 de diciembre de 2026

## Conclusión

**NUVIA hoy es una demostración que funciona, no un sistema clínico.** La pantalla, la voz y el flujo sirven y se conservan. Debajo no hay base de datos, usuarios, contraseñas ni archivos: al recargar la página se borra todo. **No debe usarse con pacientes reales** hasta terminar la base (Fase 2A, abajo).

## Cómo está hecho

| Parte | Qué es | Estado |
|---|---|---|
| Pantalla (`app.js`, `styles.css`) | HTML, CSS y JavaScript sin framework | Funciona. Se conserva el diseño |
| Entendimiento de órdenes (`cerebro.js`) | Reglas escritas a mano, en el navegador | Funciona. **No es un modelo de IA**: solo entiende lo previsto |
| Micrófono (`voz.js`) | Dictado del propio navegador, por internet | Corregido en Fase 1 |
| Celular como micrófono (`api.php`, `control.js`) | Código QR; el servidor pasa los mensajes y vencen a las 2 horas | Funciona, sin límite de celulares |
| Base de datos | No existe | Falta |
| Usuarios, permisos, clínicas | No existen | Falta |
| Servicios externos | Solo el dictado del navegador y abrir WhatsApp | Sin integración real |
| Hosting | Hostinger Business, PHP 8.3, sin bases de datos en este sitio | Suficiente para la página y la demo |

## Qué es real y qué es simulado

| Función | Hoy |
|---|---|
| Órdenes por voz o texto, odontograma, presupuesto, descuentos, agenda con choques, pagos parciales | Funcionan, pero solo en la memoria de la pantalla |
| Pacientes, citas, mensajes que "llegaron por WhatsApp", dinero en riesgo | Inventados |
| Radiografía | Una sola imagen real de muestra, igual para todos |
| WhatsApp | Prepara el texto y abre WhatsApp. No envía ni adjunta el PDF |
| PDF | Usa "imprimir" del navegador. Sin logo, folio, vigencia ni firma |
| Sala de espera | Misma ventana. No se sincroniza con otra pantalla |

## Fallas encontradas

| # | Falla | Gravedad | Estado |
|---|---|---|---|
| 1 | El micrófono podía quedarse "escuchando" para siempre después de la primera orden | Alta | Corregida y probada en simulación |
| 2 | "Deshacer" regresaba en silencio a otro paciente y cambiaba sus datos | Alta | Corregida y probada |
| 3 | El mismo pago se podía registrar dos veces sin aviso | Alta | Corregida y probada |
| 4 | "Puente de la 14 a la 16" se entendía como una cita a las 16:00 | Alta | Corregida: avisa que aún no lo registra |
| 5 | "Recuperado" mezclaba presupuestos aceptados con dinero cobrado | Media | Corregida: se muestran por separado |
| 6 | "Hoy" no se enteraba de los pagos del paciente | Media | Corregida y probada |
| 7 | No había "rehacer" | Media | Corregida y probada |
| 8 | "Genera el PDF" y "dentro de dos semanas" no se entendían | Media | Corregidas y probadas |
| 9 | Al recargar se pierde todo | Crítica para uso real | Pendiente: necesita base de datos |
| 10 | Sin acceso con contraseña ni registro de quién hizo cada cambio | Crítica para uso real | Pendiente: igual |
| 11 | Cualquiera que escanee el código puede dar órdenes; no se puede desconectar | Alta para uso real | Pendiente: igual |
| 12 | Un solo consultorio, citas nuevas siempre de 30 minutos | Media | Fase 4 |
| 13 | Borrar una pieza ya pagada deja saldo a favor sin explicar el motivo | Media | Fase 4 |

Sobre la falla 1: hay un [reporte abierto de Safari](https://bugs.webkit.org/show_bug.cgi?id=321436) en el que el dictado se queda mudo, sin avisar, después de que la página reproduce audio. NUVIA contesta con voz, así que es la causa más probable, pero no está confirmada en tu aparato. Ahora cada etapa tiene límite de tiempo, reintenta y suelta el micrófono.

## Fase 1: entrega

1. **Implementado y probado:** fallas 1 a 8. La 1, solo con un navegador simulado.
2. **Implementado parcialmente:** PDF (sin datos de clínica, folio ni firma) y sala de espera (sin sincronizar). Los completos necesitan base de datos.
3. **Archivos:** `voz.js`, `app.js`, `cerebro.js`, `control.js`, y versiones en `index.html` y `control.html`. Pruebas en `pruebas/`.
4. **Base de datos e integraciones:** ningún cambio.
5. **Pruebas:** 97 órdenes en español, 26 casos de Fase 1 y el recorrido completo, con cuatro tamaños de pantalla. Todas pasan.
6. **Limitación:** falta probar en iPhone o iPad reales, con voz real.
7. **Respaldo:** la versión que estaba en línea antes del 23 de diciembre es el commit `952cebd`; la que está hoy en línea es el anterior a esta entrega.

## Decisión de arquitectura: dónde guardar los datos

| | A. Supabase (recomendada) | B. MySQL en tu Hostinger |
|---|---|---|
| Costo extra | Desde unos 25 USD al mes | Incluido en tu plan |
| Separar una clínica de otra | La propia base lo impide | Solo lo cuida nuestro código: un error expone datos |
| Cuentas y contraseñas | Ya resueltas | Hay que construirlas |
| Archivos privados (radiografías) | Ya resueltos | Hay que construirlos |
| Varias pantallas a la vez | Ya resuelto | Hay que construirlo |
| En contra | Otro proveedor. Los datos quedarían fuera de México y hay que decirlo en el aviso de privacidad | Hosting compartido: más trabajo y más riesgo |

Recomiendo A porque pides aislamiento en la base de datos, no solo en la pantalla. La página web y la pantalla de NUVIA se quedan en Hostinger. Antes de contratar hay que confirmar precio, respaldos y región.

## Plan

| Fase | Qué se entrega | Qué hace falta |
|---|---|---|
| **2A. Base real** | Cuentas, clínicas separadas, roles, registro de cambios, guardado permanente, demo aparte | Tu decisión A o B |
| **2B. Expediente** | Datos, historia clínica, notas que no se sobrescriben, documentos, consentimientos | Un odontólogo que revise los formatos |
| **3. Herramientas** | Odontograma con superficies, estados, dientes de leche e historial; periodontograma; plan por fases; visor de imágenes | El mismo odontólogo. DICOM va al final |
| **4. Administración** | Agenda completa, recibos, PDF profesional, inventario, laboratorio, personal, reportes | Datos y logo de una clínica piloto |
| **5. Comercial** | Registro de clínicas, suscripciones, panel de NUVIA | Cuenta en un proveedor de cobros |
| **6. Automatización** | WhatsApp oficial, IA que entienda frases libres, gestos con cámara, lectura de documentos | Cuenta de WhatsApp Business Platform y servicio de IA, con costo por uso |

Adelanté cuentas, permisos y separación de clínicas, que en tu documento van en las fases 4 y 5. Agregarlos después obligaría a rehacer el expediente.

**Palabra de activación "NUVIA":** se puede probar con la página abierta y visible. Un navegador no garantiza escucha permanente ni con la pantalla apagada; para eso haría falta una aplicación.

## Obligaciones antes del primer paciente real

- **Datos personales:** rige la [ley publicada el 20 de marzo de 2025](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf). La salud es dato sensible: se necesita consentimiento expreso y por escrito.
- **Expediente:** la [NOM-004-SSA3-2012](https://www.gob.mx/cms/uploads/attachment/file/512094/NOM-004-SSA3-2012.pdf) pide conservarlo al menos cinco años desde el último acto médico. Por eso "eliminar" será archivar, no borrar.
- **Por confirmar con un abogado:** contrato entre NUVIA y cada clínica, aviso de privacidad, y qué exigen las normas de expediente electrónico (NOM-024) y de salud bucal (NOM-013). No verifiqué estas dos.
