<?php
// Sesi login, CSRF, dan pembatasan percobaan login.
declare(strict_types=1);
if (!defined('APP')) { http_response_code(403); exit; }

const IDLE_LIMIT = 8 * 3600;        // keluar otomatis setelah 8 jam tidak aktif
const REMEMBER_LIMIT = 30 * 86400;  // "Ingat saya": 30 hari
const MAX_TRIES = 5;                // percobaan gagal sebelum ditahan
const TRY_WINDOW = 15 * 60;         // ditahan 15 menit

function is_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    ini_set('session.gc_maxlifetime', (string)REMEMBER_LIMIT);
    ini_set('session.use_strict_mode', '1');
    $dir = app_root() . '/storage/sessions';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (is_dir($dir) && is_writable($dir)) session_save_path($dir);
    session_name('KASSID');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => is_https()]);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = rand_id(16);
}

function current_user(): ?array {
    start_session();
    if (empty($_SESSION['uid'])) return null;
    $limit = !empty($_SESSION['remember']) ? REMEMBER_LIMIT : IDLE_LIMIT;
    if (time() - (int)($_SESSION['t'] ?? 0) > $limit) { logout_session(); return null; }
    $_SESSION['t'] = time();
    $s = db()->prepare('SELECT id, nama, email, peran, aktif, must_change FROM users WHERE id = ?');
    $s->execute([(int)$_SESSION['uid']]);
    $u = $s->fetch();
    if (!$u || !(int)$u['aktif']) { logout_session(); return null; }
    $u['id'] = (int)$u['id'];
    $u['must_change'] = (int)$u['must_change'];
    return $u;
}

function require_user(): array {
    $u = current_user();
    if (!$u) fail('Sesi berakhir. Silakan masuk lagi.', 401);
    return $u;
}

function csrf_check(): void {
    start_session();
    $h = (string)($_SERVER['HTTP_X_CSRF'] ?? '');
    if ($h === '' || !hash_equals((string)($_SESSION['csrf'] ?? ''), $h)) fail('Sesi tidak valid. Muat ulang halaman.', 403);
}

function login_session(array $u, bool $remember): void {
    start_session();
    session_regenerate_id(true);
    $_SESSION['uid'] = (int)$u['id'];
    $_SESSION['t'] = time();
    $_SESSION['remember'] = $remember;
    $_SESSION['csrf'] = rand_id(16);
    if ($remember) {
        $p = session_get_cookie_params();
        setcookie(session_name(), session_id(), ['expires' => time() + REMEMBER_LIMIT, 'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax', 'secure' => is_https()]);
    }
}

function logout_session(): void {
    start_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'httponly' => true, 'samesite' => 'Lax', 'secure' => is_https()]);
    }
    session_destroy();
}

function too_many_tries(string $email): bool {
    // per email: 5 kali gagal; per alamat IP (satu kantor bisa berbagi IP): 25 kali gagal
    $s = db()->prepare('SELECT SUM(email = ?), SUM(ip = ?) FROM login_attempts WHERE waktu > (NOW() - INTERVAL ? SECOND)');
    $s->execute([$email, client_ip(), TRY_WINDOW]);
    [$byEmail, $byIp] = array_map('intval', $s->fetch(PDO::FETCH_NUM));
    return $byEmail >= MAX_TRIES || $byIp >= MAX_TRIES * 5;
}

function record_try(string $email): void {
    db()->prepare('INSERT INTO login_attempts (email, ip, waktu) VALUES (?, ?, NOW())')->execute([$email, client_ip()]);
    db()->exec('DELETE FROM login_attempts WHERE waktu < (NOW() - INTERVAL 1 DAY)');
}

function clear_tries(string $email): void {
    db()->prepare('DELETE FROM login_attempts WHERE email = ?')->execute([$email]);
}
