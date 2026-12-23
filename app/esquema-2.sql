-- Versión 2: expediente. La historia clínica guarda una fila por versión: nunca se sobrescribe.
ALTER TABLE notas ADD COLUMN motivo_baja VARCHAR(300) NULL;
CREATE TABLE IF NOT EXISTS historias(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL, datos MEDIUMTEXT NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL,
  UNIQUE KEY u_version(clinica_id,paciente_id,version), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS archivos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL,
  tipo VARCHAR(20) NOT NULL, nombre VARCHAR(160) NOT NULL, mime VARCHAR(40) NOT NULL, bytes INT UNSIGNED NOT NULL, huella CHAR(64) NOT NULL, ruta CHAR(32) NOT NULL,
  ancho INT UNSIGNED NULL, alto INT UNSIGNED NULL, tomada DATE NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL, motivo_baja VARCHAR(300) NULL,
  UNIQUE KEY u_clinica(clinica_id,id), UNIQUE KEY u_uid(clinica_id,uid), KEY k_pac(clinica_id,paciente_id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS formatos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, titulo VARCHAR(160) NOT NULL, texto TEXT NOT NULL,
  revisado BIGINT NULL, revisado_por BIGINT UNSIGNED NULL, en BIGINT NOT NULL, baja BIGINT NULL,
  KEY k_clinica(clinica_id), FOREIGN KEY(clinica_id) REFERENCES clinicas(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- El texto se guarda tal como se firmó; cambiar el formato después no lo altera.
CREATE TABLE IF NOT EXISTS consentimientos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL,
  titulo VARCHAR(160) NOT NULL, texto TEXT NOT NULL, firmante VARCHAR(120) NOT NULL, relacion VARCHAR(60) NOT NULL, firma_id BIGINT UNSIGNED NOT NULL, huella CHAR(64) NOT NULL,
  por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, revocado BIGINT NULL, revocado_por BIGINT UNSIGNED NULL, motivo VARCHAR(300) NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_pac(clinica_id,paciente_id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id), FOREIGN KEY(clinica_id,firma_id) REFERENCES archivos(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO version_esquema VALUES(2,UNIX_TIMESTAMP());
