-- Versión 9: WhatsApp oficial y asistente con IA. Las llaves se guardan cifradas; la llave que las abre vive fuera de la base.
CREATE TABLE IF NOT EXISTS plataforma(clave VARCHAR(20) CHARACTER SET ascii PRIMARY KEY, valor TEXT NOT NULL, en BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE clinicas ADD COLUMN wa_numero VARCHAR(32) CHARACTER SET ascii NULL, ADD UNIQUE KEY u_wa(wa_numero);
ALTER TABLE clinicas ADD COLUMN wa_llave TEXT NULL;
ALTER TABLE clinicas ADD COLUMN wa_nombre VARCHAR(160) NULL;
ALTER TABLE clinicas ADD COLUMN asistente TEXT NULL;
-- Lo que registra NUVIA por WhatsApp no lo capturó ninguna persona
ALTER TABLE pacientes MODIFY por BIGINT UNSIGNED NULL;
ALTER TABLE citas MODIFY por BIGINT UNSIGNED NULL;
ALTER TABLE interesados MODIFY por BIGINT UNSIGNED NULL;
CREATE TABLE IF NOT EXISTS chats(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, contacto VARCHAR(140) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, interesado_id BIGINT UNSIGNED NOT NULL, modo VARCHAR(8) NOT NULL DEFAULT 'ia',
  pendiente BIGINT NULL, visto BIGINT UNSIGNED NOT NULL DEFAULT 0, sugerido TEXT NULL, ofrecidos TEXT NULL, cita CHAR(16) NULL, en BIGINT NOT NULL,
  UNIQUE KEY u_contacto(clinica_id,contacto), KEY k_int(interesado_id), KEY k_pend(pendiente), FOREIGN KEY(clinica_id) REFERENCES clinicas(id), FOREIGN KEY(interesado_id) REFERENCES interesados(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- de: cliente, ia, equipo (desde NUVIA) o telefono (desde la app). estado de lo enviado: enviando, enviado, entregado, leido, fallo o duda.
CREATE TABLE IF NOT EXISTS chat_mensajes(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, chat_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, wamid VARCHAR(190) CHARACTER SET ascii COLLATE ascii_bin NULL, de VARCHAR(8) NOT NULL, tipo VARCHAR(20) NOT NULL DEFAULT 'text', texto TEXT NOT NULL,
  estado VARCHAR(10) NOT NULL DEFAULT '', error VARCHAR(200) NOT NULL DEFAULT '', usuario_id BIGINT UNSIGNED NULL, en BIGINT NOT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), UNIQUE KEY u_wamid(clinica_id,wamid), KEY k_chat(chat_id,id), KEY k_en(clinica_id,en), FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE, FOREIGN KEY(clinica_id,usuario_id) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS ia_usos(clinica_id BIGINT UNSIGNED NOT NULL, mes CHAR(7) CHARACTER SET ascii NOT NULL, modelo VARCHAR(40) CHARACTER SET ascii NOT NULL, respuestas INT UNSIGNED NOT NULL DEFAULT 0, entrada BIGINT UNSIGNED NOT NULL DEFAULT 0, guardada BIGINT UNSIGNED NOT NULL DEFAULT 0, leida BIGINT UNSIGNED NOT NULL DEFAULT 0, salida BIGINT UNSIGNED NOT NULL DEFAULT 0, PRIMARY KEY(clinica_id,mes,modelo), FOREIGN KEY(clinica_id) REFERENCES clinicas(id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO version_esquema VALUES(9,UNIX_TIMESTAMP());
