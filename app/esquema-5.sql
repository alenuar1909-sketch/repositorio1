-- Versión 5: organizaciones con varias sucursales, planes, límites y suscripción. Cada clínica que ya existe queda en su propia organización, sin límites ni fecha de vencimiento.
CREATE TABLE IF NOT EXISTS planes(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(60) NOT NULL, precio DECIMAL(10,2) NOT NULL, usuarios INT UNSIGNED NULL, sucursales INT UNSIGNED NULL, pacientes INT UNSIGNED NULL, espacio INT UNSIGNED NULL, activo TINYINT NOT NULL DEFAULT 1, creado BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS organizaciones(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(120) NOT NULL, plan_id BIGINT UNSIGNED NULL, vence DATE NULL, cancelada BIGINT NULL, notas VARCHAR(1000) NOT NULL DEFAULT '', creada BIGINT NOT NULL,
  FOREIGN KEY(plan_id) REFERENCES planes(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Pagos de la suscripción que NUVIA ya recibió. Los registra una persona; aquí no se cobra nada.
CREATE TABLE IF NOT EXISTS renovaciones(
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, org_id BIGINT UNSIGNED NOT NULL, uid CHAR(16) NOT NULL UNIQUE, monto DECIMAL(10,2) NOT NULL, metodo VARCHAR(30) NOT NULL, referencia VARCHAR(120) NOT NULL DEFAULT '', fecha DATE NOT NULL, meses TINYINT UNSIGNED NOT NULL,
  vencia DATE NULL, hasta DATE NOT NULL, por BIGINT UNSIGNED NOT NULL, en BIGINT NOT NULL, baja_por BIGINT UNSIGNED NULL, baja BIGINT NULL, motivo_baja VARCHAR(300) NULL,
  KEY k_org(org_id,id), FOREIGN KEY(org_id) REFERENCES organizaciones(id), FOREIGN KEY(por) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE clinicas ADD COLUMN org_id BIGINT UNSIGNED NULL, ADD CONSTRAINT f_clinica_org FOREIGN KEY(org_id) REFERENCES organizaciones(id);
INSERT IGNORE INTO organizaciones(id,nombre,creada) SELECT id,nombre,creada FROM clinicas WHERE org_id IS NULL;
UPDATE clinicas SET org_id=id WHERE org_id IS NULL;
-- Quien trabaja en otra sucursal tiene ahí otra ficha, sin correo ni contraseña propios: apunta a su cuenta principal.
ALTER TABLE usuarios MODIFY correo VARCHAR(190) NULL;
ALTER TABLE usuarios ADD COLUMN cuenta_id BIGINT UNSIGNED NULL, ADD CONSTRAINT f_usuario_cuenta FOREIGN KEY(cuenta_id) REFERENCES usuarios(id), ADD UNIQUE KEY u_cuenta(cuenta_id,clinica_id);
INSERT INTO planes(nombre,precio,creado) SELECT 'NUVIA mensual',990,UNIX_TIMESTAMP() FROM DUAL WHERE NOT EXISTS(SELECT id FROM planes);
INSERT INTO version_esquema VALUES(5,UNIX_TIMESTAMP());
