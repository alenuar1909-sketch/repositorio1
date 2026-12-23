-- Versión 7: funciones que cada clínica enciende, guía de arranque y días de uso.
ALTER TABLE clinicas ADD COLUMN modulos TEXT NULL;
ALTER TABLE clinicas ADD COLUMN guia BIGINT NULL;
-- Las clínicas que ya existen conservan todo encendido y no ven la guía
UPDATE clinicas SET modulos='{"on":["caja","inventario","laboratorio","tendencias","automatico","gestos"],"equipo":false}',guia=UNIX_TIMESTAMP();
-- Solo guarda qué días se abrió NUVIA en cada clínica. No dice quién ni qué hizo.
CREATE TABLE IF NOT EXISTS usos(clinica_id BIGINT UNSIGNED NOT NULL, dia DATE NOT NULL, PRIMARY KEY(clinica_id,dia), FOREIGN KEY(clinica_id) REFERENCES clinicas(id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO usos SELECT DISTINCT a.clinica_id,DATE(DATE_ADD('1970-01-01',INTERVAL a.en-21600 SECOND)) FROM auditoria a JOIN usuarios u ON u.id=a.usuario_id WHERE a.clinica_id IS NOT NULL AND u.rol<>'admin';
INSERT INTO version_esquema VALUES(7,UNIX_TIMESTAMP());
