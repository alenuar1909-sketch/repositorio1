<?php
// Puente entre el celular (micrófono) y la pantalla. Una pantalla, un solo celular, cada uno con su clave.
// Guarda solo texto, fuera de la web, y lo borra a las 2 horas.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
const VIDA = 7200;
$dir = sys_get_temp_dir() . '/nuvia-demo-' . substr(md5(__DIR__), 0, 8);
if (!is_dir($dir)) @mkdir($dir, 0700, true);
function fin($d, $c = 200) { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$in = $post ? json_decode(file_get_contents('php://input', false, null, 0, 8192), true) : $_GET;
if (!is_array($in)) fin(['error' => 'formato'], 400);
$a = $in['a'] ?? '';
if ($a === 'crear' && $post) {
    $f = glob("$dir/*.json") ?: [];
    foreach ($f as $k => $x) if (filemtime($x) < time() - VIDA) { @unlink($x); unset($f[$k]); }
    if (count($f) >= 200) fin(['error' => 'lleno'], 503);
    $s = bin2hex(random_bytes(16));
    $k = bin2hex(random_bytes(16));
    file_put_contents("$dir/$s.json", json_encode(['n' => 0, 'o' => [], 'e' => null, 'dueno' => $k, 'cel' => null]), LOCK_EX);
    fin(['sala' => $s, 'dueno' => $k]);
}
$s = $in['sala'] ?? '';
if (!is_string($s) || !preg_match('/^[a-f0-9]{32}$/', $s)) fin(['error' => 'sala'], 400);
$ruta = "$dir/$s.json";
if (!is_file($ruta) || filemtime($ruta) < time() - VIDA) fin(['error' => 'vencida'], 404);
$h = fopen($ruta, 'r+');
flock($h, $post ? LOCK_EX : LOCK_SH);
$d = json_decode(stream_get_contents($h), true);
$clave = $_SERVER['HTTP_X_CLAVE'] ?? '';
$pantalla = hash_equals((string)($d['dueno'] ?? ''), $clave) && $clave !== '';
$celular = !empty($d['cel']) && hash_equals($d['cel'], $clave);
if (!$post) {
    if ($a === 'ordenes' && !$pantalla || $a === 'estado' && !$celular) fin(['error' => 'clave'], 403);
    if ($a === 'ordenes') { $de = (int)($in['desde'] ?? 0); fin(['o' => array_values(array_filter($d['o'], fn($x) => $x['i'] > $de))]); }
    if ($a === 'estado') fin(['e' => $d['e']]);
    fin(['error' => 'accion'], 400);
}
if ($a === 'unir') {
    if (!empty($d['cel'])) fin(['error' => 'ocupada'], 409);
    $d['cel'] = $nueva = bin2hex(random_bytes(16));
    $d['o'][] = ['i' => ++$d['n'], 't' => '@hola'];
} elseif ($a === 'cerrar' && $pantalla) { flock($h, LOCK_UN); @unlink($ruta); fin(['ok' => true]);
} elseif ($a === 'orden' && $celular) {
    $t = $in['texto'] ?? null;
    if (!is_string($t) || trim($t) === '') fin(['error' => 'texto'], 400);
    if (!preg_match('/^.{0,300}/us', $t, $m)) fin(['error' => 'texto'], 400);
    $d['o'][] = ['i' => ++$d['n'], 't' => $m[0]];
    $d['o'] = array_slice($d['o'], -30);
} elseif ($a === 'estado' && $pantalla && is_array($in['e'] ?? null)) $d['e'] = $in['e'];
else fin(['error' => 'accion'], 403);
rewind($h); ftruncate($h, 0); fwrite($h, json_encode($d, JSON_UNESCAPED_UNICODE)); fflush($h); flock($h, LOCK_UN);
fin(isset($nueva) ? ['clave' => $nueva] : ['ok' => true]);
