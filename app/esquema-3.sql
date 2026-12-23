-- Versión 3: tratamientos repetidos en una pieza, plan por etapas y revisión de encías por versiones.
ALTER TABLE hallazgos ADD COLUMN vez TINYINT UNSIGNED NOT NULL DEFAULT 1;
ALTER TABLE pacientes ADD COLUMN plan TEXT NULL;
CREATE TABLE IF NOT EXISTS encias(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL, datos MEDIUMTEXT NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL,
  UNIQUE KEY u_version(clinica_id,paciente_id,version), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO version_esquema VALUES(3,UNIX_TIMESTAMP());
