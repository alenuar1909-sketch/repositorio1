<?php
declare(strict_types=1);
// Interesados: quien escribe o llama y todavía no es paciente. Todo se captura a mano; aquí nada se contesta ni se envía solo.
const ORIGENES = ['WhatsApp', 'Instagram', 'Facebook', 'Llamada', 'Página web', 'Recomendación', 'Pasó a la clínica', 'Otro'];
const ETAPAS = ['nuevo', 'conversacion', 'persona', 'cerrado'];
/* Cita real de ese paciente posterior a que llegó. Si se cancela o no vino, deja de contar y la persona regresa a su etapa. */
const CITA_DE = "(SELECT MAX(c.inicio) FROM citas c WHERE c.clinica_id=i.clinica_id AND c.paciente_id=i.paciente_id AND c.baja IS NULL AND c.estado<>'falto' AND c.inicio>=i.en)";

function interesadoDe(array $u, array $in): array {
  $x = uno('SELECT * FROM interesados WHERE clinica_id=? AND uid=? AND borrado IS NULL', [$u['clinica_id'], uid($in['id'] ?? '')]); if (!$x) falla('Esa persona ya no está en la lista.', 404);
  if (($in['ver'] ?? null) !== $x['version']) falla('Alguien más cambió esta ficha. Ciérrala y ábrela otra vez.', 409, 'conflicto'); return $x;
}
/* En la actividad queda qué pasó, sin nombre ni teléfono: así se pueden borrar de verdad */
function anotaInteresado(array $u, string $a, string $era, string $es): void { auditar($u, $a, null, $era === '' ? null : ['etapa' => $era], ['etapa' => $es]); q('UPDATE clinicas SET revision=revision+1 WHERE id=?', [$u['clinica_id']]); }

$INTERESADOS = [
  'interesados' => function (array $u, array $in) { exige($u, 'agenda.ver'); $c = (int)$u['clinica_id']; $ya = time(); $cerrados = !empty($in['cerrados']);
    $l = todos('SELECT i.*,p.nombre quien,' . CITA_DE . ' cita,h.modo chat,(SELECT m.de FROM chat_mensajes m WHERE m.chat_id=h.id ORDER BY m.id DESC LIMIT 1) ultimo FROM interesados i LEFT JOIN usuarios p ON p.id=i.para LEFT JOIN chats h ON h.interesado_id=i.id WHERE i.clinica_id=? AND i.borrado IS NULL AND ' . ($cerrados ? "i.etapa='cerrado' AND i.movido>? ORDER BY i.movido DESC LIMIT 100" : "i.etapa<>'cerrado' HAVING cita IS NULL OR cita>? ORDER BY i.en LIMIT 500"), [$c, $cerrados ? $ya - 90 * DIA : $ya - DIA]);
    $ini = (new DateTime('first day of this month 00:00', new DateTimeZone(ajustes($c)['zona'])))->getTimestamp(); $m = todos('SELECT i.origen,COUNT(*) n,SUM(' . CITA_DE . ' IS NOT NULL) citas FROM interesados i WHERE i.clinica_id=? AND i.en>=? GROUP BY i.origen ORDER BY n DESC,i.origen', [$c, $ini]);
    $solo = modoDe($c) === 'contesta'; return ['hoy' => hoyEn($c), 'yo' => $u['id'], 'borra' => puede($u, 'clinica.editar'), 'origenes' => ORIGENES, 'gente' => todos('SELECT id,nombre FROM usuarios WHERE clinica_id=? AND activo=1 ORDER BY nombre', [$c]), 'mes' => array_map(fn($x) => ['origen' => $x['origen'], 'n' => (int)$x['n'], 'citas' => (int)$x['citas']], $m),
      'l' => array_map(fn($x) => ['id' => $x['uid'], 'ver' => $x['version'], 'chat' => $x['chat'], 'espera' => $x['ultimo'] === 'cliente' && ($x['chat'] === 'persona' || !$solo), 'nombre' => $x['nombre'], 'telefono' => $x['telefono'], 'origen' => $x['origen'], 'que' => $x['que'], 'nota' => $x['nota'], 'etapa' => $x['cita'] && $x['etapa'] !== 'cerrado' ? 'cita' : $x['etapa'], 'motivo' => $x['motivo'], 'para' => $x['para'], 'quien' => $x['quien'], 'seguir' => $x['seguir'], 'pac' => $x['paciente_id'], 'cita' => $x['cita'] ? $x['cita'] * 1000 : null, 'en' => $x['en'] * 1000, 'movido' => $x['movido'] * 1000], $l)]; },
  'interesado' => function (array $u, array $in) { exige($u, 'agenda.editar'); $c = (int)$u['clinica_id']; $id = uid($in['id'] ?? '');
    $t = preg_replace('/\D/', '', texto($in['telefono'] ?? '', 30, 'el teléfono', false)); if ($t !== '' && !preg_match('/^(52)?\d{10}$/', $t)) falla('El teléfono debe tener 10 dígitos.'); $t = substr($t, -10);
    $o = $in['origen'] ?? ''; if (!in_array($o, ORIGENES, true)) falla('Elige por dónde llegó.'); $d = [preg_replace('/\s+/u', ' ', texto($in['nombre'] ?? '', 120, 'el nombre')), $t, $o, texto($in['que'] ?? '', 200, 'lo que busca', false), texto($in['nota'] ?? '', 1000, 'la nota', false), fechaDe($in['seguir'] ?? null, 'la fecha', false)];
    return junto(function () use ($u, $in, $c, $id, $t, $d) { bloquea($u);
      if (isset($in['ver'])) { $x = interesadoDe($u, $in); q('UPDATE interesados SET nombre=?,telefono=?,origen=?,que=?,nota=?,seguir=?,version=version+1 WHERE id=?', [...$d, $x['id']]); anotaInteresado($u, 'interesado editado', $x['etapa'], $x['etapa']); return ['ok' => true]; }
      if (uno('SELECT id FROM interesados WHERE clinica_id=? AND uid=?', [$c, $id])) return ['ok' => true];
      if ($t !== '' && empty($in['repetido']) && uno("SELECT id FROM interesados WHERE clinica_id=? AND telefono=? AND etapa<>'cerrado' AND borrado IS NULL LIMIT 1", [$c, $t])) falla('Ya hay alguien en la lista con ese teléfono. Si es otra persona, guarda otra vez.', 409, 'repetido');
      q('INSERT INTO interesados(clinica_id,uid,nombre,telefono,origen,que,nota,seguir,por,en,movido) VALUES(?,?,?,?,?,?,?,?,?,?,?)', [$c, $id, ...$d, $u['id'], time(), time()]); anotaInteresado($u, 'interesado nuevo', '', 'nuevo'); return ['ok' => true]; }); },
  'interesado_etapa' => function (array $u, array $in) { exige($u, 'agenda.editar'); $e = $in['etapa'] ?? ''; if (!in_array($e, ETAPAS, true)) falla('Dato no válido.'); $m = texto($in['motivo'] ?? '', 200, 'el motivo', in_array($e, ['persona', 'cerrado'], true));
    return junto(function () use ($u, $in, $e, $m) { bloquea($u); $x = interesadoDe($u, $in); $p = null; if ($e === 'persona') { $p = $in['para'] ?? null; if (!is_int($p) || !uno('SELECT id FROM usuarios WHERE clinica_id=? AND id=? AND activo=1', [$u['clinica_id'], $p])) falla('Elige quién lo atiende.'); }
      q('UPDATE interesados SET etapa=?,motivo=?,para=?,seguir=IF(?=\'cerrado\',NULL,seguir),version=version+1,movido=? WHERE id=?', [$e, $m, $p, $e, time(), $x['id']]); if ($e === 'persona' || $e === 'cerrado') q("UPDATE chats SET modo='persona',pendiente=NULL,sugerido=NULL WHERE interesado_id=?", [$x['id']]); anotaInteresado($u, 'interesado', $x['etapa'], $e); return ['ok' => true]; }); },
  'interesado_paciente' => function (array $u, array $in) { exige($u, 'agenda.editar'); exige($u, 'pacientes.ver');
    return junto(function () use ($u, $in) { bloquea($u); $x = interesadoDe($u, $in); $p = pacienteDe($u, $in['pac'] ?? null); q("UPDATE interesados SET paciente_id=?,etapa=IF(etapa='nuevo','conversacion',etapa),version=version+1,movido=? WHERE id=?", [$p['id'], time(), $x['id']]); auditar($u, 'interesado ligado a paciente', $p['id']); q('UPDATE clinicas SET revision=revision+1 WHERE id=?', [$u['clinica_id']]); return ['ok' => true]; }); },
  /* Se quitan sus datos de verdad; solo queda el conteo por origen */
  'interesado_borrar' => function (array $u, array $in) { exige($u, 'clinica.editar');
    return junto(function () use ($u, $in) { bloquea($u); $x = interesadoDe($u, $in); q('DELETE FROM chats WHERE interesado_id=?', [$x['id']]); q("UPDATE interesados SET nombre='',telefono='',que='',nota='',motivo='',seguir=NULL,para=NULL,etapa='cerrado',borrado=?,version=version+1 WHERE id=?", [time(), $x['id']]); anotaInteresado($u, 'datos de interesado borrados', $x['etapa'], 'cerrado'); return ['ok' => true]; }); },
];
