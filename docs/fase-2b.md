# NUVIA, Fase 2B: expediente

| Función | Estado |
|---|---|
| Historia clínica con versiones: cada guardado crea una nueva y las anteriores se pueden ver | Implementado y probado |
| “Sí”, “No” y “No sabe”; lo que no se contesta queda como sin contestar | Implementado y probado |
| Avisos en la ficha según la historia (por ejemplo, anticoagulantes). Repiten lo capturado, no diagnostican | Implementado y probado |
| Notas que no se editan: se anulan con motivo y siguen visibles | Implementado y probado |
| Radiografías y fotos de cada paciente: acercar, mover e invertir, con voz o con el dedo | Implementado y probado |
| Documentos en PDF o imagen | Implementado y probado |
| Consentimientos con firma en pantalla, copia fija del texto, código de verificación y retiro con motivo | Implementado y probado |
| Formatos por clínica. No se pueden firmar hasta que el gerente los marque como revisados | Implementado y probado |
| Imprimir expediente y consentimiento | Implementado y probado |
| Contenido de la historia y de los consentimientos | Bloqueado: lo deben revisar un odontólogo y un abogado |
| Numerar piezas en radiografías reales, archivos DICOM | Pendiente: Fase 3 |

## Límites

- La firma es un trazo en pantalla, no una firma electrónica avanzada. Su validez la debe confirmar un abogado.
- El código de verificación permite detectar cambios, pero lo guarda la misma base.
- No se afirma cumplimiento de ninguna NOM.
- Los archivos viven fuera de la carpeta pública y solo se abren con sesión y permiso. No van cifrados. Máximo 15 MB por archivo y 5 GB por clínica, que salen del espacio del hosting.
- Los respaldos deben incluir la base y la carpeta `nuvia-archivos`. Falta probar una restauración.
- Probado en Chromium; falta firmar y subir fotos desde un iPhone o iPad real.

## Archivos y base de datos

Nuevos en `app/`: `expediente.php`, `archivo.php`, `expediente.js`, `formato.json`, `esquema-2.sql`. Tablas nuevas: `historias`, `archivos`, `formatos`, `consentimientos`; columna nueva `notas.motivo_baja`. La base pasa a la versión 2 sin tocar los datos anteriores.

## Pruebas

`pruebas/expediente.js` (81 comprobaciones del servidor) y `pruebas/expediente-pantalla.js` (recorrido en navegador), además de todas las anteriores.

## Desplegar

Subir `app/` y `asistente/`, y llamar a `instalar` con la llave y `solo_tablas`: actualiza la base y comprueba que se puedan guardar archivos fuera de la carpeta pública.
