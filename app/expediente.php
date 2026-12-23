<?php
declare(strict_types=1);
// Expediente: historia clínica por versiones, notas, archivos y consentimientos. Nada se borra ni se sobrescribe.
const TIPOS_ARCHIVO = ['radiografia', 'foto', 'documento'];
const MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_ARCHIVO = 15 * 1048576;
const MAX_CLINICA = 5 * 1073741824;

function formato(): array { static $f = null; return $f ??= json_decode(file_get_contents(__DIR__ . '/formato.json'), true, 32, JSON_THROW_ON_ERROR); }
function campos(): array { $r = []; foreach (formato()['historia'] as $s) foreach ($s['c'] as $c) $r[$c['k']] = $c; return $r; }
/* Los archivos viven fuera de la carpeta pública: solo se abren por archivo.php, con sesión y permiso. */
function carpeta(int $clinica): string {
  $d = (config()['archivos'] ?? dirname(__DIR__, 2) . '/nuvia-archivos') . '/' . $clinica;
  if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) { error_log('nuvia: no se puede crear la carpeta de archivos'); falla('No se pudo guardar el archivo. Avisa a NUVIA.', 500, 'servidor'); } return $d;
}
function pacienteDe(array $u, mixed $id): array { $p = is_int($id) ? uno('SELECT id,nombre FROM pacientes WHERE clinica_id=? AND id=? AND archivado IS NULL', [$u['clinica_id'], $id]) : null; if (!$p) falla('Ese paciente no está en tu clínica.', 404); return $p; }
function sube(array $u): void { q('UPDATE clinicas SET revision=revision+1 WHERE id=?', [$u['clinica_id']]); }
function bloquea(array $u): void { uno('SELECT id FROM clinicas WHERE id=? FOR UPDATE', [$u['clinica_id']]); }

function guardaArchivo(array $u, int $pac, string $uid, string $tipo, string $nombre, string $datos, ?string $tomada): int {
  $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($datos) ?: ''; if (!in_array($mime, MIMES, true)) falla('Solo se aceptan imágenes JPG, PNG o WebP y documentos PDF.'); $m = null;
  if ($mime !== 'application/pdf') { $m = @getimagesizefromstring($datos); if (!$m || $m[0] < 1 || $m[0] * $m[1] > 80000000) falla('No se pudo leer esa imagen.'); } elseif ($tipo !== 'documento') falla('Las radiografías y fotos deben ser JPG, PNG o WebP.');
  $c = (int)$u['clinica_id']; if (uno('SELECT COALESCE(SUM(bytes),0)+0 b FROM archivos WHERE clinica_id=?', [$c])['b'] + strlen($datos) > MAX_CLINICA) falla('Tu clínica llegó al límite de espacio. Avisa a NUVIA.');
  $ruta = bin2hex(random_bytes(16)); $f = carpeta($c) . "/$ruta"; if (@file_put_contents($f, $datos, LOCK_EX) !== strlen($datos)) { @unlink($f); falla('No se pudo guardar el archivo. Inténtalo otra vez.', 500, 'servidor'); } chmod($f, 0600);
  try { q('INSERT INTO archivos(clinica_id,paciente_id,uid,tipo,nombre,mime,bytes,huella,ruta,ancho,alto,tomada,por,en) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [$c, $pac, $uid, $tipo, $nombre, $mime, strlen($datos), hash('sha256', $datos), $ruta, $m[0] ?? null, $m[1] ?? null, $tomada, $u['id'], time()]); }
  catch (Throwable $e) { @unlink($f); throw $e; }
  return (int)db()->lastInsertId();
}
/* Lo que la pantalla principal necesita: avisos médicos y lista de imágenes */
function paraEstado(int $c, array &$pac): void {
  $campos = campos();
  foreach (todos('SELECT h.paciente_id,h.datos FROM historias h JOIN (SELECT paciente_id,MAX(version) v FROM historias WHERE clinica_id=? GROUP BY paciente_id) m ON m.paciente_id=h.paciente_id AND m.v=h.version WHERE h.clinica_id=?', [$c, $c]) as $h) if (isset($pac[$h['paciente_id']])) {
    $d = json_decode($h['datos'], true); foreach ($campos as $k => $x) if (isset($x['aviso']) && ($d[$k] ?? '') === 'si') $pac[$h['paciente_id']]['avisos'][] = $x['aviso'];
    if (in_array($d['embarazo'] ?? '', ['Embarazo', 'Lactancia'], true)) $pac[$h['paciente_id']]['avisos'][] = $d['embarazo'];
  }
  foreach (todos("SELECT paciente_id,uid,tipo,nombre,ancho,alto,tomada FROM archivos WHERE clinica_id=? AND baja IS NULL AND tipo IN('radiografia','foto') ORDER BY tomada DESC,id DESC", [$c]) as $a) if (isset($pac[$a['paciente_id']])) $pac[$a['paciente_id']]['placas'][] = ['id' => $a['uid'], 'tipo' => $a['tipo'], 'nombre' => $a['nombre'], 'w' => $a['ancho'], 'h' => $a['alto'], 'f' => $a['tomada']];
}
$EXPEDIENTE = [
  'expediente' => function (array $u, array $in) {
    exige($u, 'clinico.ver'); $p = pacienteDe($u, $in['id'] ?? null); $a = [$u['clinica_id'], $p['id']];
    if (!uno("SELECT id FROM auditoria WHERE clinica_id=? AND paciente_id=? AND usuario_id=? AND accion='expediente consultado' AND en>? LIMIT 1", [...$a, $u['id'], time() - 1800])) auditar($u, 'expediente consultado', $p['id']);
    $v = array_map(fn($x) => ['version' => $x['version'], 'por' => $x['nombre'], 'f' => $x['en'] * 1000], todos('SELECT h.version,h.en,u.nombre FROM historias h JOIN usuarios u ON u.id=h.por WHERE h.clinica_id=? AND h.paciente_id=? ORDER BY h.version DESC', $a));
    return ['versiones' => $v, 'historia' => $v ? json_decode(uno('SELECT datos FROM historias WHERE clinica_id=? AND paciente_id=? AND version=?', [...$a, $v[0]['version']])['datos']) : null,
      'notas' => array_map(fn($x) => ['id' => $x['uid'], 't' => $x['texto'], 'por' => $x['nombre'], 'f' => $x['en'] * 1000, 'baja' => $x['baja'] ? $x['baja'] * 1000 : null, 'baja_por' => $x['quien'], 'motivo' => $x['motivo_baja']], todos('SELECT n.*,u.nombre,b.nombre quien FROM notas n JOIN usuarios u ON u.id=n.por LEFT JOIN usuarios b ON b.id=n.baja_por WHERE n.clinica_id=? AND n.paciente_id=? ORDER BY n.id DESC', $a)),
      'citas' => array_map(fn($x) => ['f' => $x['inicio'] * 1000, 'que' => $x['que'], 'doctor' => $x['doctor'], 'estado' => $x['estado']], todos("SELECT c.inicio,c.que,c.estado,d.nombre doctor FROM citas c LEFT JOIN usuarios d ON d.id=c.doctor_id WHERE c.clinica_id=? AND c.paciente_id=? AND c.baja IS NULL AND c.estado<>'' ORDER BY c.inicio DESC", $a)),
      'archivos' => array_map(fn($x) => ['id' => $x['uid'], 'tipo' => $x['tipo'], 'nombre' => $x['nombre'], 'mime' => $x['mime'], 'bytes' => $x['bytes'], 'tomada' => $x['tomada'], 'por' => $x['quien'], 'f' => $x['en'] * 1000], todos("SELECT a.*,u.nombre quien FROM archivos a JOIN usuarios u ON u.id=a.por WHERE a.clinica_id=? AND a.paciente_id=? AND a.baja IS NULL AND a.tipo<>'firma' ORDER BY a.id DESC", $a)),
      'consentimientos' => array_map(fn($x) => ['id' => $x['uid'], 'titulo' => $x['titulo'], 'texto' => $x['texto'], 'firmante' => $x['firmante'], 'relacion' => $x['relacion'], 'firma' => $x['firma'], 'huella' => $x['huella'], 'por' => $x['quien'], 'f' => $x['en'] * 1000, 'revocado' => $x['revocado'] ? $x['revocado'] * 1000 : null, 'motivo' => $x['motivo']], todos('SELECT k.*,u.nombre quien,a.uid firma FROM consentimientos k JOIN usuarios u ON u.id=k.por JOIN archivos a ON a.id=k.firma_id AND a.clinica_id=k.clinica_id WHERE k.clinica_id=? AND k.paciente_id=? ORDER BY k.id DESC', $a))];
  },
  'historia_version' => function (array $u, array $in) { exige($u, 'clinico.ver'); $p = pacienteDe($u, $in['id'] ?? null); $h = uno('SELECT datos FROM historias WHERE clinica_id=? AND paciente_id=? AND version=?', [$u['clinica_id'], $p['id'], entero($in['version'] ?? null, 1, 1000000, 'la versión')]); if (!$h) falla('Esa versión no existe.', 404); return ['datos' => json_decode($h['datos'])]; },
  'historia' => function (array $u, array $in) {
    exige($u, 'clinico.editar'); $d = $in['datos'] ?? null; $ca = campos(); if (!is_array($d) || array_diff_key($d, $ca)) falla('Dato no válido.'); $l = [];
    foreach ($ca as $k => $x) { $v = $d[$k] ?? ''; $q = mb_strtolower($x['t']);
      if ($x['tipo'] === 'sino') { if (!in_array($v, ['', 'si', 'no', 'nose'], true)) falla("Revisa: $q."); } elseif ($x['tipo'] === 'opcion') { if ($v !== '' && !in_array($v, $x['l'], true)) falla("Revisa: $q."); } else $v = texto($v, $x['tipo'] === 'area' ? 4000 : 300, $q, false);
      if ($v !== '') $l[$k] = $v; }
    if (!$l) falla('Llena al menos un dato.');
    return junto(function () use ($u, $in, $l) { bloquea($u); $p = pacienteDe($u, $in['id'] ?? null); $a = [$u['clinica_id'], $p['id']]; $n = uno('SELECT COALESCE(MAX(version),0)+0 v FROM historias WHERE clinica_id=? AND paciente_id=?', $a)['v']; $n = (int)$n;
      if (($in['base'] ?? null) !== $n) falla('Alguien más guardó esta historia mientras escribías. No se guardó la tuya: compárala antes de volver a guardar.', 409, 'conflicto');
      $antes = $n ? json_decode(uno('SELECT datos FROM historias WHERE clinica_id=? AND paciente_id=? AND version=?', [...$a, $n])['datos'], true) : []; $cam = array_values(array_filter(array_keys(campos()), fn($k) => ($antes[$k] ?? '') !== ($l[$k] ?? ''))); if (!$cam) falla('No hay cambios que guardar.');
      q('INSERT INTO historias(clinica_id,paciente_id,version,datos,por,en) VALUES(?,?,?,?,?,?)', [...$a, $n + 1, js($l), $u['id'], time()]); sube($u); auditar($u, 'historia clínica', $p['id'], ['version' => $n], ['version' => $n + 1, 'campos' => $cam]); return ['version' => $n + 1]; });
  },
  'nota_anular' => function (array $u, array $in) { exige($u, 'clinico.editar'); $m = texto($in['motivo'] ?? '', 300, 'el motivo'); return junto(function () use ($u, $in, $m) { bloquea($u); $p = pacienteDe($u, $in['pac'] ?? null); $x = uno('SELECT id,texto FROM notas WHERE clinica_id=? AND paciente_id=? AND uid=? AND baja IS NULL', [$u['clinica_id'], $p['id'], uid($in['id'] ?? '')]); if (!$x) falla('Esa nota ya cambió.', 409, 'conflicto');
      q('UPDATE notas SET baja=?,baja_por=?,motivo_baja=? WHERE id=?', [time(), $u['id'], $m, $x['id']]); q('UPDATE pacientes SET version=version+1 WHERE clinica_id=? AND id=?', [$u['clinica_id'], $p['id']]); sube($u); auditar($u, 'nota anulada', $p['id'], ['texto' => $x['texto']], ['motivo' => $m]); return ['ok' => true]; }); },
  'nota_nueva' => function (array $u, array $in) { exige($u, 'clinico.editar'); $t = texto($in['texto'] ?? '', 4000, 'la nota'); $id = uid($in['id'] ?? ''); return junto(function () use ($u, $in, $t, $id) { bloquea($u); $p = pacienteDe($u, $in['pac'] ?? null); if ($x = uno('SELECT paciente_id FROM notas WHERE clinica_id=? AND uid=?', [$u['clinica_id'], $id])) { if ($x['paciente_id'] !== $p['id']) falla('Dato no válido.'); return ['ok' => true]; }
      q('INSERT INTO notas(clinica_id,paciente_id,uid,texto,por,en) VALUES(?,?,?,?,?,?)', [$u['clinica_id'], $p['id'], $id, $t, $u['id'], time()]); q('UPDATE pacientes SET version=version+1 WHERE clinica_id=? AND id=?', [$u['clinica_id'], $p['id']]); sube($u); auditar($u, 'nota', $p['id'], null, ['texto' => $t]); return ['ok' => true]; }); },
  'archivo_anular' => function (array $u, array $in) { exige($u, 'clinico.editar'); $m = texto($in['motivo'] ?? '', 300, 'el motivo'); return junto(function () use ($u, $in, $m) { bloquea($u); $x = uno("SELECT id,paciente_id,nombre FROM archivos WHERE clinica_id=? AND uid=? AND baja IS NULL AND tipo<>'firma'", [$u['clinica_id'], uid($in['id'] ?? '')]); if (!$x) falla('Ese archivo ya no está.', 404);
      q('UPDATE archivos SET baja=?,baja_por=?,motivo_baja=? WHERE id=?', [time(), $u['id'], $m, $x['id']]); sube($u); auditar($u, 'archivo retirado', $x['paciente_id'], ['nombre' => $x['nombre']], ['motivo' => $m]); return ['ok' => true]; }); },
  /* ---- Encías e historial de la boca ---- */
  'encias_ver' => function (array $u, array $in) { exige($u, 'clinico.ver'); $p = pacienteDe($u, $in['id'] ?? null); $a = [$u['clinica_id'], $p['id']]; $l = todos('SELECT e.version,e.en,u.nombre FROM encias e JOIN usuarios u ON u.id=e.por WHERE e.clinica_id=? AND e.paciente_id=? ORDER BY e.version DESC', $a); $v = isset($in['version']) ? entero($in['version'], 1, 1000000, 'la versión') : ($l[0]['version'] ?? 0); $d = $v ? uno('SELECT datos FROM encias WHERE clinica_id=? AND paciente_id=? AND version=?', [...$a, $v]) : null; if ($v && !$d) falla('Esa versión no existe.', 404);
    return ['versiones' => array_map(fn($x) => ['version' => $x['version'], 'por' => $x['nombre'], 'f' => $x['en'] * 1000], $l), 'datos' => $d ? json_decode($d['datos']) : null]; },
  'encias' => function (array $u, array $in) {
    exige($u, 'clinico.editar'); $d = $in['datos'] ?? null; if (!is_array($d) || !$d || count($d) > 32) falla('Captura al menos una pieza.'); $l = [];
    foreach ($d as $n => $x) { if (!preg_match('/^[1-4][1-8]$/D', (string)$n) || !is_array($x) || array_diff(array_keys($x), ['v', 'l', 'm', 'f'])) falla('Dato no válido.'); $y = [];
      foreach (['v', 'l'] as $la) if (isset($x[$la])) { if (!is_array($x[$la]) || array_diff(array_keys($x[$la]), ['s', 'r', 'b'])) falla('Dato no válido.'); foreach ($x[$la] as $k => $t) { if (!is_array($t) || !array_is_list($t) || count($t) !== 3) falla('Dato no válido.'); [$mi, $ma] = ['s' => [0, 15], 'r' => [-5, 15], 'b' => [0, 1]][$k]; foreach ($t as $w) if ($w !== null) entero($w, $mi, $ma, "la pieza $n"); if (array_filter($t, fn($w) => $w !== null)) $y[$la][$k] = $t; } }
      foreach (['m', 'f'] as $k) if (isset($x[$k])) $y[$k] = entero($x[$k], 0, 3, "la pieza $n"); if ($y) $l[$n] = $y; }
    if (!$l) falla('Captura al menos una pieza.'); ksort($l);
    return junto(function () use ($u, $in, $l) { bloquea($u); $p = pacienteDe($u, $in['id'] ?? null); $a = [$u['clinica_id'], $p['id']]; $n = uno('SELECT version,datos FROM encias WHERE clinica_id=? AND paciente_id=? ORDER BY version DESC LIMIT 1', $a) ?? ['version' => 0, 'datos' => '']; if (($in['base'] ?? null) !== $n['version']) falla('Alguien más guardó una revisión de encías mientras capturabas. No se guardó la tuya: compárala antes de volver a guardar.', 409, 'conflicto'); if (js((object)$l) === $n['datos']) falla('No hay cambios que guardar.');
      q('INSERT INTO encias(clinica_id,paciente_id,version,datos,por,en) VALUES(?,?,?,?,?,?)', [...$a, $n['version'] + 1, js((object)$l), $u['id'], time()]); sube($u); auditar($u, 'revisión de encías', $p['id'], ['version' => $n['version']], ['version' => $n['version'] + 1, 'piezas' => count($l)]); return ['version' => $n['version'] + 1]; });
  },
  'boca' => function (array $u, array $in) { exige($u, 'clinico.ver'); $p = pacienteDe($u, $in['id'] ?? null); $a = [$u['clinica_id'], $p['id']];
    return ['hallazgos' => array_map(fn($x) => ['n' => $x['pieza'], 'tipo' => $x['tipo'], 'caras' => $x['caras'] === '' ? [] : explode(',', $x['caras']), 'vez' => $x['vez'], 'f' => $x['en'] * 1000, 'por' => $x['quien'], 'baja' => $x['baja'] ? $x['baja'] * 1000 : null, 'baja_por' => $x['quita']], todos('SELECT h.*,u.nombre quien,b.nombre quita FROM hallazgos h JOIN usuarios u ON u.id=h.por LEFT JOIN usuarios b ON b.id=h.baja_por WHERE h.clinica_id=? AND h.paciente_id=? ORDER BY h.id', $a)),
      'avances' => array_map(fn($x) => ['f' => $x['en'] * 1000, 'por' => $x['quien']] + json_decode($x['despues'], true) + ['era' => json_decode($x['antes'], true)['s'] ?? ''], todos("SELECT a.en,a.antes,a.despues,u.nombre quien FROM auditoria a JOIN usuarios u ON u.id=a.usuario_id WHERE a.clinica_id=? AND a.paciente_id=? AND a.accion='tratamiento' ORDER BY a.id", $a))]; },
  /* ---- Formatos y consentimientos ---- */
  'formatos' => function (array $u) { if (!puede($u, 'clinica.editar')) exige($u, 'clinico.ver'); return junto(function () use ($u) { bloquea($u); $c = $u['clinica_id'];
      if (!uno('SELECT id FROM formatos WHERE clinica_id=? LIMIT 1', [$c])) foreach (formato()['consentimientos'] as $f) q('INSERT INTO formatos(clinica_id,titulo,texto,en) VALUES(?,?,?,?)', [$c, $f['titulo'], $f['texto'], time()]);
      return ['l' => array_map(fn($x) => ['id' => $x['id'], 'titulo' => $x['titulo'], 'texto' => $x['texto'], 'revisado' => $x['revisado'] ? $x['revisado'] * 1000 : null], todos('SELECT id,titulo,texto,revisado FROM formatos WHERE clinica_id=? AND baja IS NULL ORDER BY id', [$c]))]; }); },
  'formato' => function (array $u, array $in) { exige($u, 'clinica.editar'); $t = texto($in['titulo'] ?? '', 160, 'el título'); $x = texto($in['texto'] ?? '', 12000, 'el texto'); $r = !empty($in['revisado']); return junto(function () use ($u, $in, $t, $x, $r) { bloquea($u); $v = [$t, $x, $r ? time() : null, $r ? $u['id'] : null, time()];
      if (isset($in['id'])) { $a = uno('SELECT id,titulo,texto FROM formatos WHERE clinica_id=? AND id=? AND baja IS NULL', [$u['clinica_id'], entero($in['id'], 1, PHP_INT_MAX, 'el formato')]); if (!$a) falla('Ese formato no existe.', 404); q('UPDATE formatos SET titulo=?,texto=?,revisado=?,revisado_por=?,en=? WHERE id=?', [...$v, $a['id']]); auditar($u, 'formato', null, ['nombre' => $a['titulo'], 'texto' => $a['texto']], ['nombre' => $t, 'texto' => $x, 'revisado' => $r]); }
      else { q('INSERT INTO formatos(titulo,texto,revisado,revisado_por,en,clinica_id) VALUES(?,?,?,?,?,?)', [...$v, $u['clinica_id']]); auditar($u, 'formato', null, null, ['nombre' => $t, 'texto' => $x, 'revisado' => $r]); } return ['ok' => true]; }); },
  'consentimiento' => function (array $u, array $in) {
    exige($u, 'clinico.editar'); $id = uid($in['uid'] ?? ''); $x = texto($in['texto'] ?? '', 12000, 'el texto'); if (preg_match('/\{[a-z]+\}/', $x)) falla('Falta llenar un dato del texto.'); $n = texto($in['firmante'] ?? '', 120, 'el nombre de quien firma'); $r = texto($in['relacion'] ?? '', 60, 'quién firma');
    $f = is_string($in['firma'] ?? null) && preg_match('#^data:image/png;base64,([A-Za-z0-9+/=]+)$#', $in['firma'], $m) ? base64_decode($m[1], true) : false; if (!$f || strlen($f) > 180000 || (new finfo(FILEINFO_MIME_TYPE))->buffer($f) !== 'image/png') falla('Falta la firma.');
    return junto(function () use ($u, $in, $id, $x, $n, $r, $f) { bloquea($u); $p = pacienteDe($u, $in['pac'] ?? null); $c = $u['clinica_id']; if ($y = uno('SELECT paciente_id FROM consentimientos WHERE clinica_id=? AND uid=?', [$c, $id])) { if ($y['paciente_id'] !== $p['id']) falla('Dato no válido.'); return ['ok' => true]; }
      $k = uno('SELECT titulo,revisado FROM formatos WHERE clinica_id=? AND id=? AND baja IS NULL', [$c, entero($in['formato'] ?? null, 1, PHP_INT_MAX, 'el formato')]); if (!$k) falla('Ese formato no existe.', 404); if (!$k['revisado']) falla('Este formato es un borrador. El gerente debe marcarlo como revisado antes de usarlo.', 409, 'borrador');
      $a = guardaArchivo($u, $p['id'], bin2hex(random_bytes(8)), 'firma', 'Firma', $f, null); $ya = time(); $h = hash('sha256', js([$c, $p['id'], $k['titulo'], $x, $n, $r, hash('sha256', $f), $ya]));
      q('INSERT INTO consentimientos(clinica_id,paciente_id,uid,titulo,texto,firmante,relacion,firma_id,huella,por,en) VALUES(?,?,?,?,?,?,?,?,?,?,?)', [$c, $p['id'], $id, $k['titulo'], $x, $n, $r, $a, $h, $u['id'], $ya]); sube($u); auditar($u, 'consentimiento firmado', $p['id'], null, ['nombre' => $k['titulo'], 'firmante' => $n, 'huella' => $h]); return ['ok' => true]; });
  },
  'consentimiento_revocar' => function (array $u, array $in) { exige($u, 'clinico.editar'); $m = texto($in['motivo'] ?? '', 300, 'el motivo'); return junto(function () use ($u, $in, $m) { bloquea($u); $x = uno('SELECT id,paciente_id,titulo FROM consentimientos WHERE clinica_id=? AND uid=? AND revocado IS NULL', [$u['clinica_id'], uid($in['id'] ?? '')]); if (!$x) falla('Ese consentimiento ya cambió.', 409, 'conflicto');
      q('UPDATE consentimientos SET revocado=?,revocado_por=?,motivo=? WHERE id=?', [time(), $u['id'], $m, $x['id']]); sube($u); auditar($u, 'consentimiento retirado', $x['paciente_id'], ['nombre' => $x['titulo']], ['motivo' => $m]); return ['ok' => true]; }); },
];
