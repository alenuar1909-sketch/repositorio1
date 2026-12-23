-- Versión 8: interesados, personas que escriben o llaman y todavía no son pacientes.
-- Etapa guardada: nuevo, conversacion, persona o cerrado. “Cita agendada” no se guarda: se calcula de la agenda.
CREATE TABLE IF NOT EXISTS interesados(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, nombre VARCHAR(120) NOT NULL, telefono VARCHAR(15) NOT NULL DEFAULT '', origen VARCHAR(20) NOT NULL, que VARCHAR(200) NOT NULL DEFAULT '', nota VARCHAR(1000) NOT NULL DEFAULT '',
  etapa VARCHAR(14) NOT NULL DEFAULT 'nuevo', motivo VARCHAR(200) NOT NULL DEFAULT '', para BIGINT UNSIGNED NULL, seguir DATE NULL, paciente_id BIGINT UNSIGNED NULL, version INT UNSIGNED NOT NULL DEFAULT 1, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, movido BIGINT NOT NULL, borrado BIGINT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_etapa(clinica_id,etapa,movido), KEY k_en(clinica_id,en), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id), FOREIGN KEY(clinica_id,para) REFERENCES usuarios(clinica_id,id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO version_esquema VALUES(8,UNIX_TIMESTAMP());
