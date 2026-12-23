# NUVIA, Fase 2A: base real

Publicada en `/app/` y probada en local. En línea falta probarla con una cuenta: aún no existe el administrador ni ninguna clínica. El código está en `app/`; la demostración sigue aparte en `asistente/`, sin base de datos. Las dos usan la misma pantalla y las mismas órdenes.

## Estado

| Función | Estado |
|---|---|
| Cuentas con contraseña, enlaces de un solo uso, cierre de sesión | Implementado y probado |
| Clínicas separadas, en el servidor y con llaves en la base | Implementado y probado |
| Puestos (gerente, odontólogo, asistente, recepción, finanzas) y permisos por clínica, validados en el servidor | Implementado y probado |
| Pacientes, odontograma, notas, presupuesto, pagos y citas guardados | Implementado y probado |
| Registro de actividad: quién, cuándo, antes y después | Implementado y probado |
| Varias pantallas al día (cada 4 segundos), sin pisarse | Implementado y probado |
| Celular como micrófono: uno por pantalla y se puede desconectar | Implementado y probado |
| Administración de NUVIA: crear, pausar y reactivar clínicas | Implementado y probado |
| Precios por clínica | Implementado y probado |
| Historia clínica completa, documentos, radiografías del paciente | Pendiente: Fase 2B |
| Correos automáticos, verificación en dos pasos, una persona en dos clínicas | Pendiente |
| Cobro de suscripciones | Pendiente: Fase 5 |

## Reglas que cuida

- La clínica sale siempre de la sesión, nunca del navegador.
- Un grupo de cambios se guarda completo o no se guarda. Repetir un envío no duplica pagos, notas ni pacientes.
- Nada clínico ni financiero se borra: se da de baja y queda en el registro.
- Si dos pacientes coinciden, pregunta. Si nombras a uno que no es el abierto, no registra.
- El administrador de NUVIA ve nombres y conteos de clínicas, no pacientes. Pero puede generar un enlace para el gerente, que da acceso a la clínica; queda registrado.

## Límites

- Usa MySQL del plan actual, sin costo extra. MySQL no separa clínicas por sí solo como lo haría Supabase: lo hace el servidor, y las llaves impiden mezclar datos entre clínicas.
- Los datos no van cifrados dentro de la base más allá de lo que ofrezca el hosting.
- Carga todos los pacientes al abrir. Bien para un piloto; antes de clínicas con miles hay que cargarlos por partes.
- La sesión dura 12 horas y no se cierra sola antes.
- El micrófono sigue sin probarse en iPhone o iPad reales.
- **Solo datos inventados** hasta tener aviso de privacidad, consentimiento, contrato con la clínica, respaldo restaurado de prueba y una revisión de seguridad independiente.

## Archivos y base de datos

`app/`: `api.php`, `nucleo.php`, `datos.js`, `index.html`, `app.css`, `esquema.sql`, `.htaccess`. Cambios en `asistente/`: `app.js`, `cerebro.js`, `api.php`, `control.js`. Base nueva con 12 tablas; no hay datos anteriores que migrar.

## Desplegar

1. Crear una base vacía en el hosting.
2. Crear `config.php` a partir de `config.ejemplo.php`. No se guarda en el repositorio.
3. Subir `app/` y `asistente/`, y comprobar que `config.php`, `nucleo.php` y `esquema.sql` respondan 403. La acción `instalar` arma las tablas si la base está vacía.
4. Abrir `/app/#instalar=LLAVE` y escribir nombre y correo del administrador. Solo funciona una vez. La llave se queda en `config.php` para actualizar la base en fases siguientes.
