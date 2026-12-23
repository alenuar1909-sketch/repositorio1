<?php
declare(strict_types=1);
const DIA = 86400;
const SESION = 12 * 3600;          // una jornada; después hay que volver a entrar
const TRATAMIENTOS = ['caries', 'endodoncia', 'corona', 'implante', 'extraccion', 'sellador', 'carilla'];
const HALLAZGOS = [...TRATAMIENTOS, 'ausente', 'resina', 'fractura'];
const PIEZA = '([1-4][1-8]|[5-8][1-5])'; // permanentes y de leche
const EXTRAS = ['limpieza', 'blanqueamiento', 'guarda'];
const CARAS = ['oclusal', 'mesial', 'distal', 'vestibular', 'lingual'];
const PRECIOS = ['caries' => 1200, 'endodoncia' => 4500, 'corona' => 8500, 'implante' => 18000, 'extraccion' => 1500, 'sellador' => 450, 'carilla' => 6000, 'limpieza' => 900, 'blanqueamiento' => 3800, 'guarda' => 2500];
const PERMISOS = ['pacientes.ver', 'pacientes.editar', 'clinico.ver', 'clinico.editar', 'presupuesto.ver', 'presupuesto.editar', 'pagos.ver', 'pagos.registrar', 'pagos.anular', 'agenda.ver', 'agenda.editar', 'gastos.ver', 'gastos.editar', 'inventario.ver', 'inventario.editar', 'laboratorio.ver', 'laboratorio.editar', 'reportes.ver'];
const SOLO_GERENTE = ['equipo.administrar', 'actividad.ver', 'clinica.editar'];
const ROLES = [
  'odontologo' => ['pacientes.ver', 'pacientes.editar', 'clinico.ver', 'clinico.editar', 'presupuesto.ver', 'presupuesto.editar', 'pagos.ver', 'agenda.ver', 'agenda.editar', 'inventario.ver', 'laboratorio.ver', 'laboratorio.editar'],
  'asistente' => ['pacientes.ver', 'clinico.ver', 'agenda.ver', 'agenda.editar', 'inventario.ver', 'inventario.editar', 'laboratorio.ver', 'laboratorio.editar'],
  'recepcion' => ['pacientes.ver', 'pacientes.editar', 'presupuesto.ver', 'pagos.ver', 'pagos.registrar', 'agenda.ver', 'agenda.editar', 'inventario.ver', 'laboratorio.ver'],
  'finanzas' => ['pacientes.ver', 'presupuesto.ver', 'pagos.ver', 'pagos.registrar', 'pagos.anular', 'gastos.ver', 'gastos.editar', 'inventario.ver', 'laboratorio.ver', 'reportes.ver'],
];

final class Aviso extends Exception { public function __construct(string $m, public int $http = 400, public string $tipo = 'dato') { parent::__construct($m); } }
function falla(string $m, int $http = 400, string $tipo = 'dato'): never { throw new Aviso($m, $http, $tipo); }

function config(): array {
  static $c = null; if ($c) return $c;
  foreach ([getenv('NUVIA_CONFIG') ?: '', dirname(__DIR__, 2) . '/nuvia-config.php', __DIR__ . '/config.php'] as $f) if ($f && is_file($f)) return $c = require $f;
  falla('NUVIA todavía no está instalada.', 503, 'instalar');
}
function db(): PDO {
  static $p = null; if ($p) return $p; $c = config();
  $p = new PDO($c['dsn'], $c['usuario'], $c['clave'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_STRINGIFY_FETCHES => false]);
  $p->exec("SET sql_mode='STRICT_ALL_TABLES,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO'");
  return $p;
}
function q(string $s, array $a = []): PDOStatement { $r = db()->prepare($s); $r->execute($a); return $r; }
function uno(string $s, array $a = []): ?array { return q($s, $a)->fetch() ?: null; }
function todos(string $s, array $a = []): array { return q($s, $a)->fetchAll(); }
function junto(callable $f): mixed { db()->beginTransaction(); try { $r = $f(); db()->commit(); return $r; } catch (Throwable $e) { if (db()->inTransaction()) db()->rollBack(); throw $e; } }
function js(mixed $v): string { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION); }
function ip(): string { return substr($_SERVER['REMOTE_ADDR'] ?? '', 0, 45); }

/* ---- Validación ---- */
function texto(mixed $v, int $max, string $que, bool $obligatorio = true): string {
  if (!is_string($v) && $v !== null) falla("Revisa $que."); $v = trim(preg_replace('/[\x00-\x08\x0B-\x1F\x7F]/u', '', (string)$v) ?? '');
  if ($obligatorio && $v === '') falla("Falta $que."); if (mb_strlen($v) > $max) falla("Es demasiado largo: $que."); return $v;
}
function entero(mixed $v, int $min, int $max, string $que): int { if (!is_int($v) || $v < $min || $v > $max) falla("Revisa $que."); return $v; }
function dinero(mixed $v, string $que, float $min = 0): float { if (!is_int($v) && !is_float($v)) falla("Revisa $que."); $v = round((float)$v, 2); if ($v < $min || $v > 9999999) falla("Revisa $que."); return $v; }
function uid(mixed $v): string { if (!is_string($v) || !preg_match('/^[a-f0-9]{16}$/', $v)) falla('Dato no válido.'); return $v; }
function correo(mixed $v): string { $v = mb_strtolower(texto($v, 190, 'el correo')); if (!filter_var($v, FILTER_VALIDATE_EMAIL)) falla('Ese correo no parece válido.'); return $v; }
function claveNueva(mixed $v): string {
  if (!is_string($v) || mb_strlen($v) < 10) falla('La contraseña necesita al menos 10 caracteres.'); if (strlen($v) > 200) falla('La contraseña es demasiado larga.');
  if (preg_match('/^(.)\1+$/u', $v) || preg_match('/^(0?1234567890?|contrase|password|nuvia)/i', $v)) falla('Esa contraseña es muy fácil de adivinar.');
  return password_hash($v, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT);
}

/* ---- Freno a quien prueba contraseñas ---- */
function frena(string $llave, int $max): void {
  if (uno('SELECT COUNT(*) n FROM intentos WHERE llave=? AND en>?', [hash('sha256', $llave), time() - 900])['n'] >= $max) falla('Demasiados intentos. Espera 15 minutos.', 429, 'espera');
}
function anota(string $llave): void { q('INSERT INTO intentos(llave,en) VALUES(?,?)', [hash('sha256', $llave), time()]); if (random_int(0, 50) === 0) q('DELETE FROM intentos WHERE en<?', [time() - DIA]); }

/* ---- Sesión ---- */
function segura(): bool { return ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function galleta(string $v, int $vence): void { setcookie('nuvia', $v, ['expires' => $vence, 'path' => dirname($_SERVER['SCRIPT_NAME']) . (dirname($_SERVER['SCRIPT_NAME']) === '/' ? '' : '/'), 'secure' => segura(), 'httponly' => true, 'samesite' => 'Strict']); }
function abreSesion(int $u): void { $t = bin2hex(random_bytes(32)); q('DELETE FROM sesiones WHERE creada<?', [time() - SESION]); q('INSERT INTO sesiones VALUES(?,?,?)', [hash('sha256', $t), $u, time()]); galleta($t, time() + SESION); }
function yo(): array {
  $t = $_COOKIE['nuvia'] ?? ''; if (!is_string($t) || !preg_match('/^[a-f0-9]{64}$/', $t)) falla('Entra con tu cuenta.', 401, 'sesion');
  $u = usuario('u.id=(SELECT usuario_id FROM sesiones WHERE id=? AND creada>?)', [hash('sha256', $t), time() - SESION]);
  if (!$u) falla('Tu sesión terminó. Entra otra vez.', 401, 'sesion');
  if ($u['rol'] !== 'admin' && !$u['activa']) falla('Esta clínica está pausada. Comunícate con NUVIA.', 403, 'pausada');
  return $u;
}
function usuario(string $donde, array $a): ?array {
  $u = uno("SELECT u.id,u.clinica_id,u.rol,u.nombre,COALESCE(m.correo,u.correo) correo,COALESCE(u.cuenta_id,u.id) cuenta,c.nombre clinica,c.activa,c.permisos,c.precios,c.revision,c.org_id,o.vence,o.cancelada FROM usuarios u LEFT JOIN usuarios m ON m.id=u.cuenta_id LEFT JOIN clinicas c ON c.id=u.clinica_id LEFT JOIN organizaciones o ON o.id=c.org_id WHERE $donde AND u.activo=1", $a);
  if ($u) $u['permisos'] = permisos($u['rol'], json_decode($u['permisos'] ?? '{}', true) ?: []); return $u;
}
function permisos(string $rol, array $cambios): array { if ($rol === 'admin') return []; if ($rol === 'gerente') return [...PERMISOS, ...SOLO_GERENTE]; return array_values($cambios[$rol] ?? ROLES[$rol] ?? []); }
function puede(array $u, string $p): bool { return in_array($p, $u['permisos'], true); }
function exige(array $u, string $p): void { if (!$u['clinica_id'] || !puede($u, $p)) falla('Tu cuenta no tiene permiso para hacer eso.', 403, 'permiso'); }
function auditar(?array $u, string $accion, ?int $pac = null, mixed $antes = null, mixed $despues = null, ?int $clinica = null): void {
  q('INSERT INTO auditoria(clinica_id,usuario_id,accion,paciente_id,antes,despues,ip,en) VALUES(?,?,?,?,?,?,?,?)', [$clinica ?? $u['clinica_id'] ?? null, $u['id'] ?? null, $accion, $pac, $antes === null ? null : js($antes), $despues === null ? null : js($despues), ip(), time()]);
}
function invita(int $u): string { $t = bin2hex(random_bytes(32)); q('UPDATE invitaciones SET usada=? WHERE usuario_id=? AND usada IS NULL', [time(), $u]); q('INSERT INTO invitaciones(token,usuario_id,vence) VALUES(?,?,?)', [hash('sha256', $t), $u, time() + 3 * DIA]); return $t; }
