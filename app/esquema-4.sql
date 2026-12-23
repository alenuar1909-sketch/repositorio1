-- Versión 4: administración. Agenda por doctor y consultorio, movimientos con folio, presupuestos emitidos, gastos, inventario, laboratorio y tareas.
ALTER TABLE usuarios ADD COLUMN atiende TINYINT NULL;
ALTER TABLE clinicas ADD COLUMN ajustes TEXT NULL;
ALTER TABLE clinicas ADD COLUMN logo MEDIUMTEXT NULL;
ALTER TABLE citas ADD COLUMN doctor_id BIGINT UNSIGNED NULL, ADD CONSTRAINT f_cita_doctor FOREIGN KEY(clinica_id,doctor_id) REFERENCES usuarios(clinica_id,id);
ALTER TABLE citas ADD COLUMN consultorio TINYINT UNSIGNED NULL;
ALTER TABLE citas ADD COLUMN estado VARCHAR(10) NOT NULL DEFAULT '';
ALTER TABLE pagos ADD COLUMN tipo VARCHAR(12) NOT NULL DEFAULT 'pago';
ALTER TABLE pagos ADD COLUMN folio INT UNSIGNED NULL;
ALTER TABLE pagos ADD COLUMN nota VARCHAR(200) NOT NULL DEFAULT '';
ALTER TABLE pagos ADD COLUMN motivo_baja VARCHAR(300) NULL;
ALTER TABLE pagos ADD COLUMN doctor_id BIGINT UNSIGNED NULL, ADD CONSTRAINT f_pago_doctor FOREIGN KEY(clinica_id,doctor_id) REFERENCES usuarios(clinica_id,id);
UPDATE pagos p JOIN (SELECT id,ROW_NUMBER() OVER (PARTITION BY clinica_id ORDER BY id) n FROM pagos) x ON x.id=p.id SET p.folio=x.n WHERE p.folio IS NULL;
-- Cada presupuesto emitido guarda una copia fija de lo que se le entregó al paciente.
CREATE TABLE IF NOT EXISTS presupuestos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, folio INT UNSIGNED NOT NULL,
  datos MEDIUMTEXT NOT NULL, total DECIMAL(10,2) NOT NULL, estado VARCHAR(12) NOT NULL DEFAULT 'emitido', vence DATE NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, cambio_por BIGINT UNSIGNED NULL, cambio BIGINT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), UNIQUE KEY u_folio(clinica_id,folio), KEY k_pac(clinica_id,paciente_id), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS gastos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, fecha DATE NOT NULL, concepto VARCHAR(160) NOT NULL, categoria VARCHAR(30) NOT NULL,
  monto DECIMAL(10,2) NOT NULL, metodo VARCHAR(30) NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL, motivo_baja VARCHAR(300) NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_fecha(clinica_id,fecha), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS productos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, nombre VARCHAR(120) NOT NULL, categoria VARCHAR(60) NOT NULL DEFAULT '', unidad VARCHAR(30) NOT NULL,
  proveedor VARCHAR(120) NOT NULL DEFAULT '', minimo DECIMAL(10,2) NOT NULL DEFAULT 0, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja BIGINT NULL,
  UNIQUE KEY u_clinica(clinica_id,id), UNIQUE KEY u_uid(clinica_id,uid), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- La existencia siempre es la suma de sus movimientos; ningún movimiento se edita.
CREATE TABLE IF NOT EXISTS existencias(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, producto_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, tipo VARCHAR(10) NOT NULL, cantidad DECIMAL(10,2) NOT NULL,
  lote VARCHAR(60) NOT NULL DEFAULT '', caduca DATE NULL, costo DECIMAL(10,2) NULL, nota VARCHAR(200) NOT NULL DEFAULT '', por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_prod(clinica_id,producto_id), FOREIGN KEY(clinica_id,producto_id) REFERENCES productos(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS trabajos(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, paciente_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, doctor_id BIGINT UNSIGNED NULL, tipo VARCHAR(120) NOT NULL, laboratorio VARCHAR(120) NOT NULL,
  tratamiento VARCHAR(40) NOT NULL DEFAULT '', enviado DATE NULL, entrega DATE NULL, precio DECIMAL(10,2) NOT NULL DEFAULT 0, estado VARCHAR(12) NOT NULL DEFAULT 'pendiente', nota VARCHAR(500) NOT NULL DEFAULT '',
  version INT UNSIGNED NOT NULL DEFAULT 1, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), FOREIGN KEY(clinica_id,paciente_id) REFERENCES pacientes(clinica_id,id), FOREIGN KEY(clinica_id,doctor_id) REFERENCES usuarios(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS tareas(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, clinica_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL, texto VARCHAR(300) NOT NULL, para BIGINT UNSIGNED NOT NULL, vence DATE NULL, hecha BIGINT NULL, hecha_por BIGINT UNSIGNED NULL,
  por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja BIGINT NULL,
  UNIQUE KEY u_uid(clinica_id,uid), KEY k_para(clinica_id,para), FOREIGN KEY(clinica_id,para) REFERENCES usuarios(clinica_id,id), FOREIGN KEY(clinica_id,por) REFERENCES usuarios(clinica_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO version_esquema VALUES(4,UNIX_TIMESTAMP());
