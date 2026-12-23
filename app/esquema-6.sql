-- Versión 6: tareas automáticas, plantillas y registro de mensajes de WhatsApp.
ALTER TABLE clinicas ADD COLUMN reglas TEXT NULL;
ALTER TABLE clinicas ADD COLUMN reglas_en BIGINT NULL;
ALTER TABLE clinicas ADD COLUMN plantillas TEXT NULL;
ALTER TABLE tareas ADD COLUMN auto VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NULL, ADD UNIQUE KEY u_auto(clinica_id,auto);
ALTER TABLE tareas ADD COLUMN paciente_id BIGINT UNSIGNED NULL, ADD CONSTRAINT f_tarea_pac FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id);
-- Estado: preparado, abierto (se abrió WhatsApp) o enviado (lo dijo la persona). NUVIA no puede saber si se entregó o se leyó.
CREATE TABLE IF NOT EXISTS mensajes(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, tipo VARCHAR(14) NOT NULL,
  texto TEXT NOT NULL, telefono VARCHAR(15) NOT NULL DEFAULT '', estado VARCHAR(10) NOT NULL DEFAULT 'preparado', por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, abierto BIGINT NULL, enviado BIGINT NULL, enviado_por BIGINT UNSIGNED NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_pac(clinica_id,paciente_id,id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO version_esquema VALUES(6,UNIX_TIMESTAMP());
