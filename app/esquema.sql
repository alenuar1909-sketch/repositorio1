-- Esquema de NUVIA, versión 1. Fechas en segundos UNIX (UTC). Nada clínico ni financiero se borra: se da de baja.
CREATE TABLE clinicas(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(120) NOT NULL, activa TINYINT NOT NULL DEFAULT 1,
  precios TEXT NOT NULL, permisos TEXT NOT NULL, revision BIGINT UNSIGNED NOT NULL DEFAULT 1, turno CHAR(16) NULL, creada BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE usuarios(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NULL, rol VARCHAR(20) NOT NULL,
  nombre VARCHAR(120) NOT NULL, correo VARCHAR(190) NOT NULL UNIQUE, clave VARCHAR(255) NULL, activo TINYINT NOT NULL DEFAULT 1, creado BIGINT NOT NULL,
  UNIQUE KEY u_clinica(clinica_id,id), FOREIGN KEY(clinica_id) REFERENCES clinicas(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE sesiones(
  id CHAR(64) PRIMARY KEY, usuario_id BIGINT UNSIGNED NOT NULL, creada BIGINT NOT NULL, KEY k_usuario(usuario_id),
  FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE invitaciones(
  token CHAR(64) PRIMARY KEY, usuario_id BIGINT UNSIGNED NOT NULL, vence BIGINT NOT NULL, usada BIGINT NULL,
  FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE intentos(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, llave CHAR(64) NOT NULL, en BIGINT NOT NULL, KEY k_llave(llave,en), KEY k_en(en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Las llaves dobles (clinica_id, id) hacen que la propia base rechace datos de un paciente de otra clínica.
CREATE TABLE pacientes(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL,
  nombre VARCHAR(120) NOT NULL, nacimiento DATE NULL, telefono VARCHAR(20) NOT NULL DEFAULT '', alergia VARCHAR(300) NOT NULL DEFAULT '', motivo VARCHAR(300) NOT NULL DEFAULT '',
  extras TEXT NOT NULL, precios TEXT NOT NULL, desc_pct DECIMAL(5,2) NOT NULL DEFAULT 0, desc_monto DECIMAL(10,2) NOT NULL DEFAULT 0,
  enviado BIGINT NULL, aceptado BIGINT NULL, aceptado_monto DECIMAL(10,2) NULL, version BIGINT UNSIGNED NOT NULL DEFAULT 1,
  por BIGINT UNSIGNED NOT NULL, creado BIGINT NOT NULL, archivado BIGINT NULL,
  UNIQUE KEY u_clinica(clinica_id,id), UNIQUE KEY u_uid(clinica_id,uid), FOREIGN KEY(clinica_id) REFERENCES clinicas(id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE hallazgos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL,
  pieza TINYINT UNSIGNED NOT NULL, tipo VARCHAR(20) NOT NULL, caras VARCHAR(80) NOT NULL DEFAULT '', por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL,
  KEY k_pac(clinica_id,paciente_id,baja), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE notas(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL,
  texto TEXT NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_pac(clinica_id,paciente_id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE pagos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL,
  monto DECIMAL(10,2) NOT NULL, metodo VARCHAR(20) NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_pac(clinica_id,paciente_id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE citas(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL,
  inicio BIGINT NOT NULL, dur SMALLINT UNSIGNED NOT NULL, que VARCHAR(120) NOT NULL, confirmada TINYINT NOT NULL DEFAULT 0, llamada TINYINT NOT NULL DEFAULT 0,
  por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_inicio(clinica_id,inicio), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE auditoria(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NULL, usuario_id BIGINT UNSIGNED NULL, accion VARCHAR(40) NOT NULL,
  paciente_id BIGINT UNSIGNED NULL, antes TEXT NULL, despues TEXT NULL, ip VARCHAR(45) NOT NULL, en BIGINT NOT NULL,
  KEY k_clinica(clinica_id,id), KEY k_pac(clinica_id,paciente_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE version_esquema(version INT PRIMARY KEY, en BIGINT NOT NULL) ENGINE=InnoDB;
INSERT INTO version_esquema VALUES(1,UNIX_TIMESTAMP());
