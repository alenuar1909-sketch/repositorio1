<?php
declare(strict_types=1);
// Aquí llegan los avisos de WhatsApp (Meta). Es público, pero solo se acepta lo que viene firmado con el secreto de la aplicación.
foreach (['nucleo', 'expediente', 'gestion', 'organizacion', 'automatico', 'interesados', 'whatsapp'] as $f) require __DIR__ . "/$f.php";
header('Cache-Control: no-store'); header('Content-Type: text/plain; charset=utf-8'); header('X-Content-Type-Options: nosniff');
try {
  if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $t = secreto('verifica'); $x = $_GET['hub_verify_token'] ?? ''; $r = $_GET['hub_challenge'] ?? '';
    if ($t === '' || !is_string($x) || !is_string($r) || ($_GET['hub_mode'] ?? '') !== 'subscribe' || !hash_equals($t, $x) || !preg_match('/^[\w.-]{1,200}$/', $r)) falla('No disponible.', 403); echo $r; exit;
  }
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') falla('No disponible.', 405);
  $b = file_get_contents('php://input', false, null, 0, 4194304) ?: ''; $s = secreto('app'); $f = $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '';
  if ($s === '' || !hash_equals('sha256=' . hash_hmac('sha256', $b, $s), $f)) falla('No disponible.', 403);
  $in = json_decode($b, true); $l = is_array($in) && ($in['object'] ?? '') === 'whatsapp_business_account' ? recibe($in) : [];
  echo 'ok'; suelta(); foreach (array_unique([...$l, ...rezagados()]) as $c) atiende($c);
} catch (Aviso $e) { http_response_code($e->http); echo 'no'; }
catch (Throwable $e) { error_log('nuvia webhook ' . get_class($e) . ' ' . $e->getMessage() . ' ' . basename($e->getFile()) . ':' . $e->getLine()); if (!headers_sent()) http_response_code(500); echo 'error'; }
