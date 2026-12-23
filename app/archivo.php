<?php
declare(strict_types=1);
// GET ?id=… entrega un archivo. POST con el archivo en el cuerpo y sus datos en X-Datos lo guarda. Siempre con sesión y permiso.
require __DIR__ . '/nucleo.php'; require __DIR__ . '/expediente.php'; require __DIR__ . '/gestion.php'; require __DIR__ . '/organizacion.php';
header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
try {
  $u = yo();
  if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    exige($u, 'clinico.ver'); $a = uno('SELECT * FROM archivos WHERE clinica_id=? AND uid=? AND baja IS NULL', [$u['clinica_id'], uid($_GET['id'] ?? '')]); $f = $a ? carpeta((int)$u['clinica_id']) . '/' . $a['ruta'] : '';
    if (!$a || !is_file($f)) falla('Ese archivo no está.', 404); if ($a['tipo'] === 'documento') auditar($u, 'archivo abierto', $a['paciente_id'], null, ['nombre' => $a['nombre']]);
    $n = $a['nombre'] . ['image/jpeg' => '.jpg', 'image/png' => '.png', 'image/webp' => '.webp', 'application/pdf' => '.pdf'][$a['mime']];
    header('Content-Type: ' . $a['mime']); header('Content-Length: ' . filesize($f)); header('Content-Disposition: ' . ($a['mime'] === 'application/pdf' || isset($_GET['baja']) ? 'attachment' : 'inline') . "; filename*=UTF-8''" . rawurlencode($n)); readfile($f); exit;
  }
  $o = $_SERVER['HTTP_ORIGIN'] ?? ''; $h = parse_url($o, PHP_URL_HOST) . (parse_url($o, PHP_URL_PORT) ? ':' . parse_url($o, PHP_URL_PORT) : '');
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_NUVIA'] ?? '') !== '1' || ($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/octet-stream' || ($o !== '' && $h !== ($_SERVER['HTTP_HOST'] ?? ''))) falla('No disponible.', 405);
  exige($u, 'clinico.editar'); $in = json_decode(rawurldecode($_SERVER['HTTP_X_DATOS'] ?? ''), true); if (!is_array($in)) falla('Dato no válido.'); mismaSucursal($u, $in); frenaVencida($u, 'archivo');
  $id = uid($in['uid'] ?? ''); $tipo = $in['tipo'] ?? ''; if (!in_array($tipo, TIPOS_ARCHIVO, true)) falla('Elige el tipo de archivo.'); $n = texto($in['nombre'] ?? '', 160, 'el nombre del archivo'); $t = $in['tomada'] ?? ''; $d = is_string($t) ? DateTime::createFromFormat('!Y-m-d', $t) : false; if (!$d || $d->format('Y-m-d') !== $t || $d->getTimestamp() > time() + DIA) falla('Revisa la fecha.');
  if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_ARCHIVO) falla('El archivo pesa más de 15 MB.', 413); $b = file_get_contents('php://input', false, null, 0, MAX_ARCHIVO + 1); if (!$b) falla('El archivo está vacío.'); if (strlen($b) > MAX_ARCHIVO) falla('El archivo pesa más de 15 MB.', 413);
  $r = junto(function () use ($u, $in, $id, $tipo, $n, $t, $b) { bloquea($u); $p = pacienteDe($u, $in['pac'] ?? null); if ($x = uno('SELECT paciente_id FROM archivos WHERE clinica_id=? AND uid=?', [$u['clinica_id'], $id])) { if ($x['paciente_id'] !== $p['id']) falla('Dato no válido.'); return ['id' => $id]; }
    guardaArchivo($u, $p['id'], $id, $tipo, $n, $b, $t); revisaLimite((int)$u['clinica_id'], 'espacio'); sube($u); auditar($u, 'archivo', $p['id'], null, ['nombre' => $n, 'tipo' => $tipo]); return ['id' => $id]; });
  header('Content-Type: application/json; charset=utf-8'); echo js($r);
} catch (Aviso $e) { http_response_code($e->http); header('Content-Type: application/json; charset=utf-8'); echo js(['error' => $e->getMessage(), 'tipo' => $e->tipo]); }
catch (Throwable $e) { $n = bin2hex(random_bytes(4)); error_log("nuvia $n " . get_class($e) . ' ' . $e->getMessage() . ' ' . basename($e->getFile()) . ':' . $e->getLine()); http_response_code(500); header('Content-Type: application/json; charset=utf-8'); echo js(['error' => "No se pudo guardar. Inténtalo otra vez (código $n).", 'tipo' => 'servidor']); }
