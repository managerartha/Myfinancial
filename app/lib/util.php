<?php
// Fungsi umum: koneksi database, respons JSON, pengaturan, log aktivitas.
declare(strict_types=1);
if (!defined('APP')) { http_response_code(403); exit; }

date_default_timezone_set('Asia/Jakarta');
mb_internal_encoding('UTF-8');

const ROLES = ['Direktur', 'General Manager', 'Admin Keuangan'];

function app_root(): string { return dirname(__DIR__); }

function cfg(): ?array {
    static $c = false;
    if ($c === false) {
        $f = app_root() . '/config.php';
        $c = is_file($f) ? require $f : null;
    }
    return $c;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = cfg();
    if (!$c) fail('Aplikasi belum diinstal. Buka install.php.', 503);
    $pdo = new PDO(
        'mysql:host=' . $c['db_host'] . ';dbname=' . $c['db_name'] . ';charset=utf8mb4',
        $c['db_user'], $c['db_pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]
    );
    $pdo->exec("SET time_zone = '+07:00'");
    return $pdo;
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $msg, int $code = 400): void { json_out(['error' => $msg], $code); }

function body(): array {
    static $b = null;
    if ($b === null) {
        $raw = file_get_contents('php://input');
        $b = json_decode($raw ?: '[]', true);
        if (!is_array($b)) $b = [];
    }
    return $b;
}

function setting(string $k, $def = null) {
    $s = db()->prepare('SELECT v FROM settings WHERE k = ?');
    $s->execute([$k]);
    $v = $s->fetchColumn();
    return $v === false ? $def : json_decode((string)$v, true);
}

function set_setting(string $k, $v): void {
    db()->prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)')
        ->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
}

function audit_log(array $u, string $text): void {
    db()->prepare('INSERT INTO audit (waktu, user_id, nama, aktivitas) VALUES (NOW(), ?, ?, ?)')
        ->execute([(int)$u['id'], $u['nama'], mb_substr($text, 0, 1000)]);
}

function rand_id(int $bytes = 12): string { return bin2hex(random_bytes($bytes)); }

function temp_password(): string {
    $a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $s = '';
    for ($i = 0; $i < 10; $i++) $s .= $a[random_int(0, strlen($a) - 1)];
    return $s . random_int(10, 99);
}

function valid_password(string $p): bool {
    return mb_strlen($p) >= 8 && preg_match('/[A-Za-z]/', $p) && preg_match('/\d/', $p);
}

function flags(string $peran): array {
    return [
        'dir'    => $peran === 'Direktur',
        'gm'     => $peran === 'General Manager',
        'cair'   => $peran === 'Admin Keuangan',
        'kelola' => in_array($peran, ['Direktur', 'Admin Keuangan'], true),
    ];
}

function client_ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45); }
