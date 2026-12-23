# NUVIA, fase 5: sucursales y suscripciones

Fecha: 23 de diciembre de 2026. Publicada ese día; base en vivo en la versión 5, con respaldo previo.

## Estado por función

| Función | Estado |
|---|---|
| Clientes (organizaciones) con una o varias sucursales | Implementado y probado |
| Aislamiento entre clientes y entre sucursales | Implementado y probado |
| Una persona en varias sucursales con la misma contraseña y un puesto en cada una | Implementado y probado |
| Abrir otra sucursal copiando precios, permisos, horario y formatos | Implementado y probado |
| Comparación de sucursales en Reportes | Implementado y probado |
| Planes con precio y límites de personas, sucursales, pacientes y archivos | Implementado y probado |
| Prueba con fecha, renovación, días de gracia, solo consulta y cancelación | Implementado y probado |
| Registro manual de pagos de suscripción ya recibidos | Implementado y probado |
| Cobro automático de la mensualidad | Bloqueado por dependencia externa (proveedor de pagos) |
| Avisos de vencimiento por correo o WhatsApp | Bloqueado por dependencia externa; el aviso sale dentro del sistema |
| Registro abierto para que una clínica se dé de alta sola | Pendiente: hoy la da de alta NUVIA |
| Pacientes compartidos o traspaso entre sucursales | Pendiente |
| Varios administradores de NUVIA con permisos distintos | Pendiente |
| Exportar toda la información de una clínica | Pendiente |

"Probado" quiere decir con datos inventados y en una copia local.

## Archivos

- Nuevos: `app/esquema-5.sql`, `app/organizacion.php`, `app/organizacion.js`, `pruebas/organizacion.js`, `pruebas/organizacion-pantalla.js`.
- Cambiados: `app/api.php`, `app/nucleo.php`, `app/archivo.php`, `app/datos.js`, `app/expediente.js`, `app/gestion.js`, `app/index.html`, `app/app.css`, `app/.htaccess`, `pruebas/base.sh`.

## Base de datos, versión 5

- Tablas nuevas: `planes`, `organizaciones`, `renovaciones`.
- `clinicas.org_id`: cada clínica que ya existía queda en su propia organización, sin plan, límites ni vencimiento.
- `usuarios.cuenta_id`: la ficha de una persona en otra sucursal apunta a su cuenta principal. Por eso `usuarios.correo` ahora puede quedar vacío.
- Se crea un plan inicial de $990 al mes, sin límites. Se puede editar.

## Reglas

- Cada sucursal es una clínica aparte. La clínica sale siempre de la sesión.
- Si se cambia de sucursal en una ventana, las otras no guardan: se recargan.
- El enlace que cambia la contraseña de alguien solo lo da quien es gerente en todas las sucursales donde esa persona entra.
- Al vencer hay 15 días de gracia. Después se puede consultar, imprimir, quitar accesos y revocar consentimientos, pero no guardar cambios. Nada se borra. Una suscripción cancelada no tiene días de gracia.
- Renovar suma al tiempo que quedaba o, si ya venció, desde hoy. Solo se anula el último pago, con motivo.
- El límite se revisa dentro de la misma operación. Bajar de plan no quita nada: solo impide agregar.
- El administrador de NUVIA ve clientes, uso y suscripción, nunca pacientes.

## Errores encontrados y corregidos

- Al crear un plan, el servidor devolvía un número equivocado.
- El aviso de suscripción se veía igual que una alerta médica.

## Publicar

1. Subir `esquema-5.sql` y los PHP.
2. Llamar a `instalar` con `solo_tablas` y la llave. Respalda antes de actualizar.
3. Subir JS, CSS y HTML, y vaciar la caché.
