<?php
declare(strict_types=1);
// API de NUVIA. La clínica sale siempre de la sesión, nunca de lo que mande el navegador.
require __DIR__ . '/nucleo.php';
require __DIR__ . '/expediente.php';
require __DIR__ . '/gestion.php';
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');

function estado(array $u): array {
  $c = (int)$u['clinica_id']; $ver = fn(string $p) => puede($u, $p); $pac = []; $hoy = time();
  if ($ver('pacientes.ver')) {
    foreach (todos('SELECT * FROM pacientes WHERE clinica_id=? AND archivado IS NULL ORDER BY nombre,id', [$c]) as $p) $pac[$p['id']] = [
      'id' => $p['id'], 'ver' => $p['version'], 'nombre' => $p['nombre'], 'nacimiento' => $p['nacimiento'], 'telefono' => $p['telefono'], 'motivo' => $p['motivo'], 'alergia' => $ver('clinico.ver') ? $p['alergia'] : '',
      'boca' => [], 'avisos' => [], 'placas' => [], 'notas' => [], 'pagos' => [], 'extras' => [], 'plan' => $ver('clinico.ver') || $ver('presupuesto.ver') ? (json_decode($p['plan'] ?? '{}', true) ?: []) : [], 'precios' => [], 'desc' => ['pct' => 0, 'monto' => 0], 'enviado' => null, 'aceptado' => null,
    ];
    if ($ver('presupuesto.ver')) foreach (todos('SELECT id,extras,precios,desc_pct,desc_monto,enviado,aceptado,aceptado_monto FROM pacientes WHERE clinica_id=? AND archivado IS NULL', [$c]) as $p) {
      $x = &$pac[$p['id']]; $x['extras'] = json_decode($p['extras'], true); $x['precios'] = json_decode($p['precios'], true); $x['desc'] = ['pct' => (float)$p['desc_pct'], 'monto' => (float)$p['desc_monto']];
      $x['enviado'] = $p['enviado'] ? $p['enviado'] * 1000 : null; $x['aceptado'] = $p['aceptado'] ? ['f' => $p['aceptado'] * 1000, 'monto' => (float)$p['aceptado_monto']] : null; unset($x);
    }
    // Quien solo ve presupuestos recibe la pieza y el tratamiento por cobrar, no el resto de lo clínico.
    if ($ver('clinico.ver') || $ver('presupuesto.ver')) foreach (todos('SELECT paciente_id,pieza,tipo,caras,vez FROM hallazgos WHERE clinica_id=? AND baja IS NULL ORDER BY id', [$c]) as $h)
      if (isset($pac[$h['paciente_id']]) && ($ver('clinico.ver') || in_array($h['tipo'], TRATAMIENTOS, true))) $pac[$h['paciente_id']]['boca'][$h['pieza']][] = ['tipo' => $h['tipo'], 'caras' => $ver('clinico.ver') && $h['caras'] !== '' ? explode(',', $h['caras']) : []] + ($h['vez'] > 1 ? ['vez' => $h['vez']] : []);
    if ($ver('clinico.ver')) foreach (todos('SELECT n.paciente_id,n.uid,n.texto,n.en,u.nombre FROM notas n JOIN usuarios u ON u.id=n.por WHERE n.clinica_id=? AND n.baja IS NULL ORDER BY n.id', [$c]) as $n) if (isset($pac[$n['paciente_id']])) $pac[$n['paciente_id']]['notas'][] = ['id' => $n['uid'], 'f' => $n['en'] * 1000, 't' => $n['texto'], 'por' => $n['nombre']];
    if ($ver('clinico.ver')) paraEstado($c, $pac);
    if ($ver('pagos.ver')) foreach (todos('SELECT paciente_id,uid,monto,metodo,en,tipo,folio,nota,doctor_id FROM pagos WHERE clinica_id=? AND baja IS NULL ORDER BY id', [$c]) as $g) if (isset($pac[$g['paciente_id']])) $pac[$g['paciente_id']]['pagos'][] = ['id' => $g['uid'], 'monto' => (float)$g['monto'] * ($g['tipo'] === 'devolucion' ? -1 : 1), 'metodo' => $g['metodo'], 'f' => $g['en'] * 1000, 'folio' => $g['folio'], 'nota' => $g['nota'], 'doc' => $g['doctor_id']];
  }
  foreach ($pac as &$p) { $p['boca'] = (object)$p['boca']; $p['precios'] = (object)$p['precios']; $p['plan'] = (object)$p['plan']; } unset($p);
  $citas = []; $k = uno('SELECT nombre,revision,turno,precios FROM clinicas WHERE id=?', [$c]);
  if ($ver('agenda.ver')) foreach (todos('SELECT c.id,c.uid,c.paciente_id,c.inicio,c.dur,c.que,c.confirmada,c.llamada,c.doctor_id,c.consultorio,c.estado,p.nombre FROM citas c JOIN pacientes p ON p.id=c.paciente_id AND p.clinica_id=c.clinica_id WHERE c.clinica_id=? AND c.baja IS NULL AND c.inicio BETWEEN ? AND ? ORDER BY c.inicio', [$c, $hoy - 62 * DIA, $hoy + 400 * DIA]) as $x) {
    $n = explode(' ', $x['nombre']);
    $citas[] = ['id' => $x['uid'], 'num' => $x['id'], 'pac' => $x['paciente_id'], 'quien' => $n[0] . (isset($n[1]) ? ' ' . mb_substr($n[1], 0, 1) . '.' : ''), 't' => $x['inicio'] * 1000, 'dur' => $x['dur'], 'que' => $x['que'], 'confirmada' => (bool)$x['confirmada'], 'llamada' => (bool)$x['llamada'], 'doc' => $x['doctor_id'], 'con' => $x['consultorio'], 'estado' => $x['estado']];
  }
  $aj = ajustes($c); return ['clinica' => ['doctores' => doctores($c), 'consultorios' => $aj['consultorios'], 'horario' => $aj['horario'], 'metodos' => [...METODOS, ...$aj['metodos']], 'nombre' => $k['nombre'], 'precios' => (json_decode($k['precios'], true) ?: []) + PRECIOS], 'revision' => $k['revision'], 'yo' => ['id' => $u['id'], 'nombre' => $u['nombre'], 'correo' => $u['correo'], 'rol' => $u['rol'], 'permisos' => $u['permisos']], 'pac' => array_values($pac), 'citas' => $citas, 'turno' => $k['turno']];
}

/* Guarda un grupo de cambios completo o ninguno. La fila de la clínica se bloquea: dos personas no pueden pisarse. */
function guardar(array $u, array $in): array {
  if (!$u['clinica_id']) falla('Tu cuenta no tiene permiso para hacer eso.', 403, 'permiso');
  $c = (int)$u['clinica_id']; $ops = $in['ops'] ?? null; $vers = $in['ver'] ?? []; if (!is_array($ops) || !array_is_list($ops) || !$ops || count($ops) > 200 || !is_array($vers)) falla('Dato no válido.');
  return junto(function () use ($u, $c, $ops, $vers) {
    $clin = uno('SELECT precios,revision,turno FROM clinicas WHERE id=? FOR UPDATE', [$c]); $cat = (json_decode($clin['precios'], true) ?: []) + PRECIOS; $yo = $u['id']; $ya = time(); $pacs = []; $nums = []; $folios = []; $cobros = [];
    $pac = function (mixed $id) use ($c, $vers, &$pacs): array {
      if (!is_int($id)) falla('Dato no válido.');
      if (!isset($pacs[$id])) {
        $p = uno('SELECT * FROM pacientes WHERE clinica_id=? AND id=? AND archivado IS NULL', [$c, $id]); if (!$p) falla('Ese paciente no está en tu clínica.', 404, 'conflicto');
        if (($vers[(string)$id] ?? null) !== $p['version']) falla('Alguien más cambió este expediente. Ya lo actualicé: revísalo y repite tu orden.', 409, 'conflicto');
        $pacs[$id] = $p;
      } return $pacs[$id];
    };
    $campo = function (int $id, string $k, mixed $v) use ($c, &$pacs): void { q("UPDATE pacientes SET $k=? WHERE clinica_id=? AND id=?", [$v, $c, $id]); $pacs[$id][$k] = $v; };
    $precioFijo = function (int $id, string $k, string $con) use (&$pacs, $campo, $cat): void { $m = json_decode($pacs[$id]['precios'], true) ?: []; if (!isset($m[$k])) { $m[$k] = $cat[$con]; $campo($id, 'precios', js($m)); } };
    $llave = function (string $ll, int $n): string { [$t, $v] = explode('.', "$ll.1"); return $t . $n . ($v > 1 ? ".$v" : ''); }; // caries.2 en la 36 → caries36.2
    $sinPlan = function (int $id, string $k) use (&$pacs, $campo): void { $m = json_decode($pacs[$id]['plan'] ?? '{}', true) ?: []; if (isset($m[$k])) { unset($m[$k]); $campo($id, 'plan', js((object)$m)); } };
    foreach ($ops as $o) {
      if (!is_array($o)) falla('Dato no válido.');
      switch ($o['t'] ?? '') {
        case 'pieza': exige($u, 'clinico.editar'); $p = $pac($o['pac'] ?? null); $n = $o['pieza'] ?? 0; if (!is_int($n) || !preg_match('/^' . PIEZA . '$/', (string)$n) || !is_array($o['h'] ?? null) || count($o['h']) > 20) falla('Esa pieza no es válida.');
          $nuevo = []; foreach ($o['h'] as $h) { if (!in_array($h['tipo'] ?? '', HALLAZGOS, true) || !is_array($h['caras'] ?? null) || array_diff($h['caras'], CARAS)) falla('Ese hallazgo no es válido.'); $vz = entero($h['vez'] ?? 1, 1, 9, 'el hallazgo'); if ($vz > 1 && !in_array($h['tipo'], TRATAMIENTOS, true)) falla('Ese hallazgo no es válido.'); $nuevo[$h['tipo'] . ($vz > 1 ? ".$vz" : '')] = implode(',', array_unique($h['caras'])); }
          $antes = []; foreach (todos('SELECT id,tipo,caras,vez FROM hallazgos WHERE clinica_id=? AND paciente_id=? AND pieza=? AND baja IS NULL', [$c, $p['id'], $n]) as $h) { $ll = $h['tipo'] . ($h['vez'] > 1 ? ".{$h['vez']}" : ''); $antes[$ll] = $h['caras']; if (!isset($nuevo[$ll])) $sinPlan($p['id'], $llave($ll, $n)); if (($nuevo[$ll] ?? null) !== $h['caras']) q('UPDATE hallazgos SET baja=?,baja_por=? WHERE id=? AND clinica_id=?', [$ya, $yo, $h['id'], $c]); }
          foreach ($nuevo as $ll => $ca) { [$t, $vz] = explode('.', "$ll.1"); if (($antes[$ll] ?? null) !== $ca) q('INSERT INTO hallazgos(clinica_id,paciente_id,pieza,tipo,caras,vez,por,en) VALUES(?,?,?,?,?,?,?,?)', [$c, $p['id'], $n, $t, $ca, (int)$vz, $yo, $ya]); if (in_array($t, TRATAMIENTOS, true)) $precioFijo($p['id'], $llave($ll, $n), $t); }
          auditar($u, 'odontograma', $p['id'], ['pieza' => $n, 'h' => (object)$antes], ['pieza' => $n, 'h' => (object)$nuevo]); break;
        case 'nota+': exige($u, 'clinico.editar'); $p = $pac($o['pac'] ?? null); $id = uid($o['id'] ?? ''); $t = texto($o['texto'] ?? '', 4000, 'la nota');
          if ($x = uno('SELECT id,paciente_id,baja FROM notas WHERE clinica_id=? AND uid=?', [$c, $id])) { if ($x['paciente_id'] !== $p['id']) falla('Dato no válido.'); if ($x['baja']) { q('UPDATE notas SET baja=NULL,baja_por=NULL WHERE id=?', [$x['id']]); auditar($u, 'nota restaurada', $p['id'], null, ['texto' => $t]); } break; }
          q('INSERT INTO notas(clinica_id,paciente_id,uid,texto,por,en) VALUES(?,?,?,?,?,?)', [$c, $p['id'], $id, $t, $yo, $ya]); auditar($u, 'nota', $p['id'], null, ['texto' => $t]); break;
        case 'nota-': exige($u, 'clinico.editar'); $p = $pac($o['pac'] ?? null); $x = uno('SELECT id,texto FROM notas WHERE clinica_id=? AND paciente_id=? AND uid=? AND baja IS NULL', [$c, $p['id'], uid($o['id'] ?? '')]); if (!$x) break;
          q('UPDATE notas SET baja=?,baja_por=? WHERE id=?', [$ya, $yo, $x['id']]); auditar($u, 'nota anulada', $p['id'], ['texto' => $x['texto']]); break;
        case 'pago+': case 'devol+': $dev = $o['t'] === 'devol+'; exige($u, $dev ? 'pagos.anular' : 'pagos.registrar'); $p = $pac($o['pac'] ?? null); $id = uid($o['id'] ?? ''); $m = dinero($o['monto'] ?? null, 'el monto', 0.01); $me = metodo($c, $o['metodo'] ?? ''); $cobros[$p['id']] = true;
          if ($x = uno('SELECT id,paciente_id,baja,folio FROM pagos WHERE clinica_id=? AND uid=?', [$c, $id])) { if ($x['paciente_id'] !== $p['id']) falla('Dato no válido.'); $folios[$id] = $x['folio']; if ($x['baja']) { q('UPDATE pagos SET baja=NULL,baja_por=NULL,motivo_baja=NULL WHERE id=?', [$x['id']]); auditar($u, $dev ? 'devolución restaurada' : 'pago restaurado', $p['id'], null, ['monto' => $m]); } break; }
          $folios[$id] = folio('pagos', $c); q('INSERT INTO pagos(clinica_id,paciente_id,uid,monto,metodo,tipo,folio,nota,doctor_id,por,en) VALUES(?,?,?,?,?,?,?,?,?,?,?)', [$c, $p['id'], $id, $m, $me, $dev ? 'devolucion' : 'pago', $folios[$id], texto($o['nota'] ?? '', 200, 'la nota', false), doctor($c, $o['doc'] ?? null), $yo, $ya]); auditar($u, $dev ? 'devolución' : 'pago', $p['id'], null, ['monto' => $m, 'metodo' => $me, 'folio' => $folios[$id]]); break;
        case 'pago-': exige($u, 'pagos.anular'); $p = $pac($o['pac'] ?? null); $cobros[$p['id']] = true; $x = uno('SELECT id,monto,metodo FROM pagos WHERE clinica_id=? AND paciente_id=? AND uid=? AND baja IS NULL', [$c, $p['id'], uid($o['id'] ?? '')]); if (!$x) break;
          q('UPDATE pagos SET baja=?,baja_por=? WHERE id=?', [$ya, $yo, $x['id']]); auditar($u, 'pago anulado', $p['id'], ['monto' => (float)$x['monto'], 'metodo' => $x['metodo']]); break;
        case 'extras': exige($u, 'presupuesto.editar'); $p = $pac($o['pac'] ?? null); $v = $o['v'] ?? null; if (!is_array($v) || count($v) > 27) falla('Ese concepto no es válido.'); foreach ($v as $e) if (!is_string($e) || !preg_match('/^(' . implode('|', EXTRAS) . ')(\.[2-9])?$/D', $e)) falla('Ese concepto no es válido.'); $v = array_values(array_unique($v)); foreach (array_diff(json_decode($p['extras'], true), $v) as $e) $sinPlan($p['id'], $e); auditar($u, 'presupuesto', $p['id'], ['extras' => json_decode($p['extras'])], ['extras' => $v]); $campo($p['id'], 'extras', js($v)); foreach ($v as $e) $precioFijo($p['id'], $e, explode('.', $e)[0]); break;
        case 'plan': exige($u, 'clinico.editar'); $p = $pac($o['pac'] ?? null); $k = $o['k'] ?? ''; $v = $o['v'] ?? null; if (!is_string($k) || !preg_match('/^([a-z]+)(\d\d)?(?:\.([2-9]))?$/D', $k, $mk)) falla('Ese tratamiento no es válido.');
          if ($v === null) { $sinPlan($p['id'], $k); break; } if (!is_array($v) || !in_array($v['s'] ?? null, ['', 'proceso', 'hecho'], true)) falla('Ese avance no es válido.'); $et = entero($v['e'] ?? null, 0, 5, 'la etapa');
          $hay = ($mk[2] ?? '') !== '' ? in_array($mk[1], TRATAMIENTOS, true) && uno('SELECT id FROM hallazgos WHERE clinica_id=? AND paciente_id=? AND pieza=? AND tipo=? AND vez=? AND baja IS NULL', [$c, $p['id'], (int)$mk[2], $mk[1], (int)($mk[3] ?? 1)]) : in_array($k, json_decode($pacs[$p['id']]['extras'], true), true); if (!$hay) falla('Ese tratamiento ya no está. Revisa el plan.', 409, 'conflicto');
          $m = json_decode($pacs[$p['id']]['plan'] ?? '{}', true) ?: []; $a = $m[$k] ?? null; if ($et === 0 && $v['s'] === '') unset($m[$k]); else $m[$k] = ['e' => $et, 's' => $v['s'], 'f' => $v['s'] === '' ? null : (($a['s'] ?? '') === $v['s'] ? $a['f'] : $ya * 1000)];
          $campo($p['id'], 'plan', js((object)$m)); auditar($u, 'tratamiento', $p['id'], ['k' => $k, 'e' => $a['e'] ?? 0, 's' => $a['s'] ?? ''], ['k' => $k, 'e' => $et, 's' => $v['s']]); break;
        case 'precio': exige($u, 'presupuesto.editar'); $p = $pac($o['pac'] ?? null); $k = $o['k'] ?? ''; if (!is_string($k) || !preg_match('/^((' . implode('|', EXTRAS) . ')|(' . implode('|', TRATAMIENTOS) . ')' . PIEZA . ')(\.[2-9])?$/D', $k)) falla('Ese concepto no es válido.');
          $m = json_decode($p['precios'], true) ?: []; $a = $m[$k] ?? null; $m[$k] = $o['monto'] === null ? $cat[rtrim($k, '0123456789.')] : dinero($o['monto'], 'el precio'); auditar($u, 'precio', $p['id'], [$k => $a], [$k => $m[$k]]); $campo($p['id'], 'precios', js($m)); break;
        case 'desc': exige($u, 'presupuesto.editar'); $p = $pac($o['pac'] ?? null); $a = dinero($o['pct'] ?? 0, 'el descuento'); $b = dinero($o['monto'] ?? 0, 'el descuento'); if ($a > 100) falla('El descuento no puede pasar de 100%.'); auditar($u, 'descuento', $p['id'], ['pct' => (float)$p['desc_pct'], 'monto' => (float)$p['desc_monto']], ['pct' => $a, 'monto' => $b]); $campo($p['id'], 'desc_pct', $a); $campo($p['id'], 'desc_monto', $b); break;
        case 'enviado': exige($u, 'presupuesto.ver'); $p = $pac($o['pac'] ?? null); $v = !empty($o['v']); auditar($u, $v ? 'presupuesto preparado para enviar' : 'presupuesto sin enviar', $p['id']); $campo($p['id'], 'enviado', $v ? $ya : null); break;
        case 'aceptado': exige($u, 'presupuesto.ver'); $p = $pac($o['pac'] ?? null); $v = $o['monto'] ?? null; $v = $v === null ? null : dinero($v, 'el monto'); auditar($u, $v === null ? 'aceptación retirada' : 'presupuesto aceptado', $p['id'], null, ['monto' => $v]); $campo($p['id'], 'aceptado', $v === null ? null : $ya); $campo($p['id'], 'aceptado_monto', $v); if ($d = uno('SELECT id,total FROM presupuestos WHERE clinica_id=? AND paciente_id=? AND estado=? ORDER BY id DESC LIMIT 1', [$c, $p['id'], $v === null ? 'aceptado' : 'emitido'])) if ($v === null || (float)$d['total'] === $v) q('UPDATE presupuestos SET estado=?,cambio=?,cambio_por=? WHERE id=?', [$v === null ? 'emitido' : 'aceptado', $ya, $yo, $d['id']]); break;
        case 'cita+': exige($u, 'agenda.editar'); $p = $pac($o['pac'] ?? null); $id = uid($o['id'] ?? ''); $t = intdiv(entero($o['inicio'] ?? null, 1, PHP_INT_MAX, 'la hora'), 1000); $d = entero($o['dur'] ?? null, 5, 480, 'la duración'); $que = texto($o['que'] ?? '', 120, 'el motivo'); $doc = doctor($c, $o['doc'] ?? null); $con = consultorio($c, $o['con'] ?? null);
          if ($t < $ya - DIA || $t > $ya + 400 * DIA) falla('Esa fecha no se puede agendar.');
          if (choca($c, $id, $p['id'], $t, $d, $doc, $con)) falla('Alguien más ocupó ese horario. Elige otro.', 409, 'conflicto');
          if ($x = uno('SELECT id,paciente_id FROM citas WHERE clinica_id=? AND uid=?', [$c, $id])) { if ($x['paciente_id'] !== $p['id']) falla('Dato no válido.'); q('UPDATE citas SET baja=NULL,baja_por=NULL,inicio=?,dur=?,que=?,doctor_id=?,consultorio=? WHERE id=?', [$t, $d, $que, $doc, $con, $x['id']]); $nums[$id] = $x['id']; }
          else { q('INSERT INTO citas(clinica_id,paciente_id,uid,inicio,dur,que,doctor_id,consultorio,por,en) VALUES(?,?,?,?,?,?,?,?,?,?)', [$c, $p['id'], $id, $t, $d, $que, $doc, $con, $yo, $ya]); $nums[$id] = (int)db()->lastInsertId(); }
          auditar($u, 'cita', $p['id'], null, ['inicio' => $t, 'dur' => $d, 'que' => $que]); break;
        case 'cita~': exige($u, 'agenda.editar'); $x = uno('SELECT * FROM citas WHERE clinica_id=? AND uid=? AND baja IS NULL', [$c, uid($o['id'] ?? '')]); if (!$x || ($o['era'] ?? null) !== $x['inicio'] * 1000) falla('Esa cita ya cambió. Revisa la agenda.', 409, 'conflicto');
          $t = intdiv(entero($o['inicio'] ?? null, 1, PHP_INT_MAX, 'la hora'), 1000); $d = entero($o['dur'] ?? null, 5, 480, 'la duración'); $que = texto($o['que'] ?? '', 120, 'el motivo'); $doc = ($o['doc'] ?? null) === $x['doctor_id'] ? $x['doctor_id'] : doctor($c, $o['doc'] ?? null); $con = ($o['con'] ?? null) === $x['consultorio'] ? $x['consultorio'] : consultorio($c, $o['con'] ?? null);
          if ($t !== $x['inicio'] && ($t < $ya - DIA || $t > $ya + 400 * DIA)) falla('Esa fecha no se puede agendar.'); if (([$t, $d, $doc, $con] !== [$x['inicio'], $x['dur'], $x['doctor_id'], $x['consultorio']]) && choca($c, $x['uid'], $x['paciente_id'], $t, $d, $doc, $con)) falla('Alguien más ocupó ese horario. Elige otro.', 409, 'conflicto');
          q('UPDATE citas SET inicio=?,dur=?,que=?,doctor_id=?,consultorio=? WHERE id=?', [$t, $d, $que, $doc, $con, $x['id']]); auditar($u, 'cita modificada', $x['paciente_id'], ['inicio' => $x['inicio'], 'dur' => $x['dur'], 'que' => $x['que'], 'doctor' => $x['doctor_id'], 'consultorio' => $x['consultorio']], ['inicio' => $t, 'dur' => $d, 'que' => $que, 'doctor' => $doc, 'consultorio' => $con]); break;
        case 'cita-': case 'cita=': exige($u, 'agenda.editar'); $x = uno('SELECT * FROM citas WHERE clinica_id=? AND uid=? AND baja IS NULL', [$c, uid($o['id'] ?? '')]); if (!$x) falla('Esa cita ya cambió. Revisa la agenda.', 409, 'conflicto');
          if ($o['t'] === 'cita-') { q('UPDATE citas SET baja=?,baja_por=? WHERE id=?', [$ya, $yo, $x['id']]); auditar($u, 'cita cancelada', $x['paciente_id'], ['inicio' => $x['inicio'], 'que' => $x['que']]); }
          else { $a = (int)!empty($o['confirmada']); $b = (int)!empty($o['llamada']); $e = $o['estado'] ?? $x['estado']; if (!in_array($e, ['', 'atendida', 'falto'], true)) falla('Dato no válido.'); if ($e !== '' && $e !== $x['estado'] && $x['inicio'] > $ya + ($e === 'falto' ? 0 : 3600)) falla('Esa cita todavía no llega.'); q('UPDATE citas SET confirmada=?,llamada=?,estado=? WHERE id=?', [$a, $b, $e, $x['id']]); auditar($u, 'cita actualizada', $x['paciente_id'], ['confirmada' => $x['confirmada'], 'llamada' => $x['llamada'], 'estado' => $x['estado']], ['confirmada' => $a, 'llamada' => $b, 'estado' => $e]); } break;
        case 'turno': exige($u, 'agenda.editar'); $v = $o['v'] ?? null; if ($v !== null && !uno('SELECT id FROM citas WHERE clinica_id=? AND uid=?', [$c, uid($v)])) falla('Dato no válido.'); q('UPDATE clinicas SET turno=? WHERE id=?', [$v, $c]); break;
        default: falla('Dato no válido.');
      }
    }
    foreach (array_keys($cobros) as $id) if (pagoNeto($c, $id) < 0) falla('No se puede devolver más de lo que ha pagado.');
    $sal = []; foreach (array_keys($pacs) as $id) { q('UPDATE pacientes SET version=version+1 WHERE clinica_id=? AND id=?', [$c, $id]); $sal[$id] = $pacs[$id]['version'] + 1; }
    q('UPDATE clinicas SET revision=revision+1 WHERE id=?', [$c]);
    return ['revision' => $clin['revision'] + 1, 'ver' => (object)$sal, 'num' => (object)$nums, 'folios' => (object)$folios];
  });
}
function datosPaciente(array $in): array {
  $n = $in['nacimiento'] ?? ''; if ($n === '' || $n === null) $n = null; else { $d = is_string($n) ? DateTime::createFromFormat('!Y-m-d', $n) : false; if (!$d || $d->format('Y-m-d') !== $n || $d->getTimestamp() > time() || (int)$d->format('Y') < 1900) falla('Revisa la fecha de nacimiento.'); }
  $t = preg_replace('/\D/', '', texto($in['telefono'] ?? '', 30, 'el teléfono', false)); if ($t !== '' && !preg_match('/^(52)?\d{10}$/', $t)) falla('El teléfono debe tener 10 dígitos.');
  return ['nombre' => preg_replace('/\s+/u', ' ', texto($in['nombre'] ?? '', 120, 'el nombre')), 'nacimiento' => $n, 'telefono' => substr($t, -10), 'motivo' => texto($in['motivo'] ?? '', 300, 'el motivo', false), 'alergia' => texto($in['alergia'] ?? '', 300, 'las alergias', false)];
}
/* Corre un archivo de la base. Si se cortó a la mitad se puede repetir. */
function aplica(string $f): void { foreach (array_filter(array_map('trim', explode(';', preg_replace('/^--.*$/m', '', file_get_contents(__DIR__ . "/$f"))))) as $t) try { db()->exec($t); } catch (PDOException $e) { if (($e->errorInfo[1] ?? 0) !== 1060) throw $e; } }
/* Copia completa de la base, fuera de la carpeta pública, antes de cambiar su estructura */
function respalda(): string {
  $n = date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.sql.gz'; $f = carpeta(0) . "/$n"; $z = gzopen($f, 'wb6'); if (!$z) falla('No se pudo respaldar la base. No se cambió nada.', 500, 'servidor'); $ok = gzwrite($z, "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n") > 0;
  foreach (db()->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $t) { $ok = gzwrite($z, db()->query("SHOW CREATE TABLE `$t`")->fetch(PDO::FETCH_NUM)[1] . ";\n") > 0 && $ok; if (in_array($t, ['sesiones', 'invitaciones', 'intentos'], true)) continue;
    foreach (db()->query("SELECT * FROM `$t`") as $r) $ok = gzwrite($z, "INSERT INTO `$t`(`" . implode('`,`', array_keys($r)) . '`) VALUES(' . implode(',', array_map(fn($v) => $v === null ? 'NULL' : (is_int($v) || is_float($v) ? (string)$v : db()->quote($v)), $r)) . ");\n") > 0 && $ok; }
  $ok = gzwrite($z, "SET FOREIGN_KEY_CHECKS=1;\n") > 0 && $ok; if (!gzclose($z) || !$ok) falla('No se pudo respaldar la base. No se cambió nada.', 500, 'servidor'); chmod($f, 0600); return $n;
}
$ACCIONES = [
  /* ---- Entrar ---- */
  'entrar' => function (array $in) {
    $c = correo($in['correo'] ?? ''); $k = $in['clave'] ?? ''; if (!is_string($k)) falla('Dato no válido.'); frena("c:$c", 6); frena('i:' . ip(), 40);
    $u = uno('SELECT id,clinica_id,clave,activo FROM usuarios WHERE correo=?', [$c]);
    $bien = password_verify($k, $u['clave'] ?? '$argon2id$v=19$m=65536,t=4,p=1$UWszVk9pY0tWRTNCOXhnaA$q4XamKVIlv2qXo/IZPqc+KYogVrm3a9Uj7IZXT8LPJs');
    if (!$bien || !$u || !$u['clave'] || !$u['activo']) { anota("c:$c"); anota('i:' . ip()); auditar(['id' => $u['id'] ?? null, 'clinica_id' => $u['clinica_id'] ?? null], 'entrada fallida'); falla('El correo o la contraseña no coinciden.', 401, 'entrada'); }
    q('DELETE FROM intentos WHERE llave=?', [hash('sha256', "c:$c")]); abreSesion($u['id']); auditar($u, 'entrada'); return ['ok' => true];
  },
  'salir' => function () { $t = $_COOKIE['nuvia'] ?? ''; if (is_string($t)) q('DELETE FROM sesiones WHERE id=?', [hash('sha256', $t)]); galleta('', 1); return ['ok' => true]; },
  'invitacion' => function (array $in) { frena('v:' . ip(), 40); $i = is_string($in['token'] ?? null) ? uno('SELECT u.nombre,u.correo,c.nombre clinica FROM invitaciones i JOIN usuarios u ON u.id=i.usuario_id LEFT JOIN clinicas c ON c.id=u.clinica_id WHERE i.token=? AND i.usada IS NULL AND i.vence>? AND u.activo=1', [hash('sha256', $in['token']), time()]) : null; if (!$i) { anota('v:' . ip()); falla('Este enlace ya venció o ya se usó. Pide uno nuevo.', 404, 'enlace'); } return $i; },
  'aceptar' => function (array $in) {
    frena('v:' . ip(), 40); $k = claveNueva($in['clave'] ?? '');
    $u = junto(function () use ($in, $k) { $h = hash('sha256', is_string($in['token'] ?? null) ? $in['token'] : ''); $i = uno('SELECT i.usuario_id,u.clinica_id FROM invitaciones i JOIN usuarios u ON u.id=i.usuario_id WHERE i.token=? AND i.usada IS NULL AND i.vence>? AND u.activo=1 FOR UPDATE', [$h, time()]);
      if (!$i) falla('Este enlace ya venció o ya se usó. Pide uno nuevo.', 404, 'enlace'); q('UPDATE invitaciones SET usada=? WHERE token=?', [time(), $h]); q('UPDATE usuarios SET clave=? WHERE id=?', [$k, $i['usuario_id']]); q('DELETE FROM sesiones WHERE usuario_id=?', [$i['usuario_id']]); return $i; });
    abreSesion($u['usuario_id']); auditar(['id' => $u['usuario_id'], 'clinica_id' => $u['clinica_id']], 'contraseña creada'); return ['ok' => true];
  },
  'instalar' => function (array $in) {
    $l = config()['instalacion'] ?? ''; $bien = strlen($l) >= 24 && is_string($in['llave'] ?? null) && hash_equals($l, $in['llave']); $lista = (bool)todos("SHOW TABLES LIKE 'version_esquema'");
    if ($lista) { frena('x:' . ip(), 10); if (!$bien) anota('x:' . ip()); } if (!$bien) falla('No disponible.', 404);
    if (!$lista) { if (todos('SHOW TABLES')) falla('La base no está vacía.', 409); aplica('esquema.sql'); }
    $copia = null; foreach ([2, 3, 4] as $v) if (uno('SELECT MAX(version) v FROM version_esquema')['v'] < $v) { if ($lista) $copia ??= respalda(); aplica("esquema-$v.sql"); }
    if (!empty($in['solo_tablas'])) { $f = carpeta(0) . '/prueba'; $bien = @file_put_contents($f, 'x') === 1; @unlink($f); return ['ok' => true, 'respaldo' => $copia, 'archivos' => $bien, 'fuera' => !str_starts_with(realpath(carpeta(0)) . '/', realpath($_SERVER['DOCUMENT_ROOT']) . '/'), 'imagenes' => class_exists('finfo'), 'limite' => ini_get('post_max_size'), 'version' => uno('SELECT MAX(version) v FROM version_esquema')['v']]; }
    if (uno("SELECT id FROM usuarios WHERE rol='admin' LIMIT 1")) falla('Ya está instalada.', 409);
    q("INSERT INTO usuarios(clinica_id,rol,nombre,correo,creado) VALUES(NULL,'admin',?,?,?)", [texto($in['nombre'] ?? '', 120, 'el nombre'), correo($in['correo'] ?? ''), time()]); return ['token' => invita((int)db()->lastInsertId())];
  },
];
$PRIVADAS = [
  'cambiar_clave' => function (array $u, array $in) { frena('k:' . $u['id'], 6); if (!is_string($in['actual'] ?? null) || !password_verify($in['actual'], uno('SELECT clave FROM usuarios WHERE id=?', [$u['id']])['clave'])) { anota('k:' . $u['id']); falla('La contraseña actual no coincide.'); } q('UPDATE usuarios SET clave=? WHERE id=?', [claveNueva($in['nueva'] ?? ''), $u['id']]); q('DELETE FROM sesiones WHERE usuario_id=? AND id<>?', [$u['id'], hash('sha256', $_COOKIE['nuvia'])]); auditar($u, 'contraseña cambiada'); return ['ok' => true]; },
  'estado' => function (array $u) { if ($u['rol'] === 'admin') return ['admin' => true, 'yo' => ['nombre' => $u['nombre'], 'correo' => $u['correo']]]; return estado($u); },
  'revision' => fn(array $u) => ['revision' => $u['revision']],
  'guardar' => fn(array $u, array $in) => guardar($u, $in),
  'paciente' => function (array $u, array $in) { // crear o editar datos generales
    exige($u, 'pacientes.editar'); $d = datosPaciente($in); $c = (int)$u['clinica_id'];
    return junto(function () use ($u, $in, $d, $c) {
      uno('SELECT id FROM clinicas WHERE id=? FOR UPDATE', [$c]); $clinico = puede($u, 'clinico.ver');
      if (isset($in['id'])) { $p = is_int($in['id']) ? uno('SELECT * FROM pacientes WHERE clinica_id=? AND id=? AND archivado IS NULL', [$c, $in['id']]) : null; if (!$p) falla('Ese paciente no está en tu clínica.', 404); if (($in['ver'] ?? null) !== $p['version']) falla('Alguien más cambió este expediente. Ciérralo y ábrelo otra vez.', 409, 'conflicto');
        if (!$clinico) $d['alergia'] = $p['alergia']; q('UPDATE pacientes SET nombre=?,nacimiento=?,telefono=?,motivo=?,alergia=?,version=version+1 WHERE clinica_id=? AND id=?', [...array_values($d), $c, $p['id']]); $id = $p['id']; auditar($u, 'datos del paciente', $id, array_intersect_key($p, $d), $d); }
      else { $uid = uid($in['uid'] ?? ''); $x = uno('SELECT id FROM pacientes WHERE clinica_id=? AND uid=?', [$c, $uid]); if ($x) return ['id' => $x['id']];
        if (empty($in['repetido']) && uno('SELECT id FROM pacientes WHERE clinica_id=? AND nombre=? AND archivado IS NULL LIMIT 1', [$c, $d['nombre']])) falla('Ya hay un paciente con ese nombre. Si es otra persona, guarda otra vez.', 409, 'repetido');
        q('INSERT INTO pacientes(clinica_id,uid,nombre,nacimiento,telefono,motivo,alergia,extras,precios,por,creado) VALUES(?,?,?,?,?,?,?,?,?,?,?)', [$c, $uid, ...array_values($d), '[]', '{}', $u['id'], time()]); $id = (int)db()->lastInsertId(); auditar($u, 'paciente nuevo', $id, null, $d); }
      q('UPDATE clinicas SET revision=revision+1 WHERE id=?', [$c]); return ['id' => $id];
    });
  },
  'archivar' => function (array $u, array $in) { exige($u, 'equipo.administrar'); $c = (int)$u['clinica_id']; return junto(function () use ($u, $in, $c) { $id = is_int($in['id'] ?? null) ? $in['id'] : 0; $p = uno('SELECT id FROM pacientes WHERE clinica_id=? AND id=? AND archivado IS NULL FOR UPDATE', [$c, $id]); if (!$p) falla('Ese paciente no está en tu clínica.', 404); if (uno('SELECT id FROM citas WHERE clinica_id=? AND paciente_id=? AND baja IS NULL AND inicio>? LIMIT 1', [$c, $id, time()])) falla('Primero cancela su próxima cita.'); q('UPDATE pacientes SET archivado=?,version=version+1 WHERE clinica_id=? AND id=?', [time(), $c, $id]); q('UPDATE clinicas SET revision=revision+1 WHERE id=?', [$c]); auditar($u, 'paciente archivado', $id); return ['ok' => true]; }); },
  /* ---- Clínica y equipo ---- */
  'equipo' => function (array $u) { exige($u, 'equipo.administrar'); $k = uno('SELECT nombre,permisos,precios FROM clinicas WHERE id=?', [$u['clinica_id']]); $m = json_decode($k['permisos'], true) ?: []; $r = []; foreach (array_keys(ROLES) as $x) $r[$x] = permisos($x, $m);
    return ['nombre' => $k['nombre'], 'precios' => (json_decode($k['precios'], true) ?: []) + PRECIOS, 'permisos' => PERMISOS, 'roles' => $r, 'gente' => array_map(fn($x) => ['id' => $x['id'], 'nombre' => $x['nombre'], 'correo' => $x['correo'], 'rol' => $x['rol'], 'activo' => (bool)$x['activo'], 'pendiente' => !$x['tiene'], 'atiende' => (bool)$x['at'], 'yo' => $x['id'] === $u['id']], todos('SELECT id,nombre,correo,rol,activo,clave IS NOT NULL tiene,COALESCE(atiende,rol=\'odontologo\') at FROM usuarios WHERE clinica_id=? ORDER BY activo DESC,nombre', [$u['clinica_id']]))]; },
  'invitar' => function (array $u, array $in) { exige($u, 'equipo.administrar'); $rol = $in['rol'] ?? ''; if ($rol !== 'gerente' && !isset(ROLES[$rol])) falla('Elige un puesto.'); $c = correo($in['correo'] ?? ''); $n = texto($in['nombre'] ?? '', 120, 'el nombre'); if (uno('SELECT id FROM usuarios WHERE correo=?', [$c])) falla('Ese correo ya tiene una cuenta.', 409);
    return junto(function () use ($u, $rol, $c, $n) { q('INSERT INTO usuarios(clinica_id,rol,nombre,correo,creado) VALUES(?,?,?,?,?)', [$u['clinica_id'], $rol, $n, $c, time()]); $id = (int)db()->lastInsertId(); auditar($u, 'invitación', null, null, ['nombre' => $n, 'rol' => $rol]); return ['token' => invita($id)]; }); },
  'persona' => function (array $u, array $in) { // cambiar puesto, dar de baja, reactivar o generar enlace nuevo
    exige($u, 'equipo.administrar'); return junto(function () use ($u, $in) { $x = is_int($in['id'] ?? null) ? uno('SELECT id,nombre,rol,activo FROM usuarios WHERE clinica_id=? AND id=? FOR UPDATE', [$u['clinica_id'], $in['id']]) : null; if (!$x) falla('Esa persona no está en tu clínica.', 404); if (isset($in['atiende'])) { $a = (int)(bool)$in['atiende']; q('UPDATE usuarios SET atiende=? WHERE id=?', [$a, $x['id']]); sube($u); auditar($u, $a ? 'atiende pacientes' : 'ya no atiende pacientes', null, null, ['nombre' => $x['nombre']]); return ['ok' => true]; } if ($x['id'] === $u['id']) falla('No puedes cambiar tu propia cuenta aquí.');
      if (isset($in['rol'])) { if ($in['rol'] !== 'gerente' && !isset(ROLES[$in['rol']])) falla('Elige un puesto.'); q('UPDATE usuarios SET rol=? WHERE id=?', [$in['rol'], $x['id']]); auditar($u, 'cambio de puesto', null, ['nombre' => $x['nombre'], 'rol' => $x['rol']], ['rol' => $in['rol']]); return ['ok' => true]; }
      if (isset($in['activo'])) { $a = (int)(bool)$in['activo']; q('UPDATE usuarios SET activo=? WHERE id=?', [$a, $x['id']]); if (!$a) { q('DELETE FROM sesiones WHERE usuario_id=?', [$x['id']]); q('UPDATE invitaciones SET usada=? WHERE usuario_id=? AND usada IS NULL', [time(), $x['id']]); } auditar($u, $a ? 'acceso reactivado' : 'acceso retirado', null, ['nombre' => $x['nombre']]); return ['ok' => true]; }
      if (!$x['activo']) falla('Primero reactiva su acceso.'); auditar($u, 'enlace de acceso', null, ['nombre' => $x['nombre']]); return ['token' => invita($x['id'])]; }); },
  'clinica' => function (array $u, array $in) { exige($u, 'clinica.editar'); return junto(function () use ($u, $in) { $a = uno('SELECT nombre,precios,permisos FROM clinicas WHERE id=? FOR UPDATE', [$u['clinica_id']]); $n = texto($in['nombre'] ?? $a['nombre'], 120, 'el nombre'); $p = json_decode($a['precios'], true) ?: []; $m = json_decode($a['permisos'], true) ?: [];
      if (isset($in['precios'])) { if (!is_array($in['precios']) || array_diff_key($in['precios'], PRECIOS)) falla('Dato no válido.'); foreach ($in['precios'] as $k => $v) $p[$k] = dinero($v, 'los precios'); }
      if (isset($in['roles'])) { if (!is_array($in['roles']) || array_diff_key($in['roles'], ROLES)) falla('Dato no válido.'); foreach ($in['roles'] as $r => $l) { if (!is_array($l) || array_diff($l, PERMISOS)) falla('Dato no válido.'); foreach ($l as $x) { [$mod, $ac] = explode('.', $x); if ($ac !== 'ver' && !in_array("$mod.ver", $l, true)) $l[] = "$mod.ver"; } if ($l && !in_array('pacientes.ver', $l, true)) $l[] = 'pacientes.ver'; $m[$r] = array_values(array_unique($l)); } }
      q('UPDATE clinicas SET nombre=?,precios=?,permisos=?,revision=revision+1 WHERE id=?', [$n, js((object)$p), js((object)$m), $u['clinica_id']]); auditar($u, 'configuración', null, ['nombre' => $a['nombre'], 'precios' => json_decode($a['precios']), 'permisos' => json_decode($a['permisos'])], ['nombre' => $n, 'precios' => (object)$p, 'permisos' => (object)$m]); return ['ok' => true]; }); },
  'actividad' => function (array $u, array $in) { exige($u, 'actividad.ver'); $a = [$u['clinica_id']]; $w = ''; if (isset($in['antes'])) { $w = ' AND a.id<?'; $a[] = entero($in['antes'], 1, PHP_INT_MAX, 'la página'); }
    return ['l' => array_map(fn($x) => ['antes' => json_decode($x['antes'] ?? 'null'), 'despues' => json_decode($x['despues'] ?? 'null'), 'en' => $x['en'] * 1000] + $x, todos("SELECT a.id,a.accion,a.en,a.antes,a.despues,u.nombre quien,p.nombre paciente FROM auditoria a LEFT JOIN usuarios u ON u.id=a.usuario_id LEFT JOIN pacientes p ON p.id=a.paciente_id AND p.clinica_id=a.clinica_id WHERE a.clinica_id=?$w ORDER BY a.id DESC LIMIT 50", $a))]; },
  /* ---- Administración de NUVIA: ve clínicas, nunca pacientes ---- */
  'clinicas' => function (array $u) { if ($u['rol'] !== 'admin') falla('No disponible.', 403, 'permiso'); return ['l' => todos("SELECT c.id,c.nombre,c.activa,c.creada*1000 creada,(SELECT COUNT(*) FROM usuarios x WHERE x.clinica_id=c.id AND x.activo=1) usuarios,(SELECT COUNT(*) FROM pacientes p WHERE p.clinica_id=c.id AND p.archivado IS NULL) pacientes,(SELECT g.id FROM usuarios g WHERE g.clinica_id=c.id AND g.rol='gerente' AND g.activo=1 ORDER BY g.id LIMIT 1) gerente_id,(SELECT g.nombre FROM usuarios g WHERE g.clinica_id=c.id AND g.rol='gerente' AND g.activo=1 ORDER BY g.id LIMIT 1) gerente FROM clinicas c ORDER BY c.nombre")]; },
  'clinica_nueva' => function (array $u, array $in) { if ($u['rol'] !== 'admin') falla('No disponible.', 403, 'permiso'); $n = texto($in['nombre'] ?? '', 120, 'el nombre de la clínica'); $g = texto($in['gerente'] ?? '', 120, 'el nombre del gerente'); $c = correo($in['correo'] ?? ''); if (uno('SELECT id FROM usuarios WHERE correo=?', [$c])) falla('Ese correo ya tiene una cuenta.', 409);
    return junto(function () use ($u, $n, $g, $c) { q('INSERT INTO clinicas(nombre,precios,permisos,creada) VALUES(?,?,?,?)', [$n, '{}', '{}', time()]); $id = (int)db()->lastInsertId(); q("INSERT INTO usuarios(clinica_id,rol,nombre,correo,creado) VALUES(?,'gerente',?,?,?)", [$id, $g, $c, time()]); $t = invita((int)db()->lastInsertId()); auditar($u, 'clínica creada', null, null, ['nombre' => $n], $id); return ['token' => $t]; }); },
  'clinica_admin' => function (array $u, array $in) { if ($u['rol'] !== 'admin') falla('No disponible.', 403, 'permiso'); $id = entero($in['id'] ?? null, 1, PHP_INT_MAX, 'la clínica'); if (!uno('SELECT id FROM clinicas WHERE id=?', [$id])) falla('No existe.', 404);
    if (isset($in['activa'])) { q('UPDATE clinicas SET activa=? WHERE id=?', [(int)(bool)$in['activa'], $id]); auditar($u, $in['activa'] ? 'clínica reactivada' : 'clínica pausada', null, null, null, $id); return ['ok' => true]; }
    $g = uno("SELECT id FROM usuarios WHERE clinica_id=? AND rol='gerente' AND activo=1 ORDER BY id LIMIT 1", [$id]); if (!$g) falla('No tiene gerente activo.', 404); auditar($u, 'enlace de acceso para gerente', null, null, null, $id); return ['token' => invita($g['id'])]; },
] + $EXPEDIENTE + $GESTION;
try {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_NUVIA'] ?? '') !== '1' || !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) falla('No disponible.', 405);
  $o = $_SERVER['HTTP_ORIGIN'] ?? ''; if ($o !== '' && parse_url($o, PHP_URL_HOST) . (parse_url($o, PHP_URL_PORT) ? ':' . parse_url($o, PHP_URL_PORT) : '') !== ($_SERVER['HTTP_HOST'] ?? '')) falla('No disponible.', 403);
  $in = json_decode(file_get_contents('php://input', false, null, 0, 262144) ?: '', true); if (!is_array($in)) falla('Dato no válido.');
  $a = $in['a'] ?? ''; if (!is_string($a)) falla('Dato no válido.');
  if (isset($ACCIONES[$a])) $r = $ACCIONES[$a]($in); elseif (isset($PRIVADAS[$a])) $r = $PRIVADAS[$a](yo(), $in); else falla('No disponible.', 404);
  echo js($r);
} catch (Aviso $e) { http_response_code($e->http); echo js(['error' => $e->getMessage(), 'tipo' => $e->tipo]); }
catch (Throwable $e) { $n = bin2hex(random_bytes(4)); error_log("nuvia $n " . get_class($e) . ' ' . $e->getMessage() . ' ' . basename($e->getFile()) . ':' . $e->getLine()); http_response_code(500); echo js(['error' => "No se pudo guardar. Inténtalo otra vez (código $n).", 'tipo' => 'servidor']); }
