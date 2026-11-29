<?php
// Wizard instalasi: buat tabel, akun Direktur pertama, dan config.php.
declare(strict_types=1);
define('APP', 1);
require __DIR__ . '/lib/util.php';
require __DIR__ . '/lib/schema.php';

$root = __DIR__;
$installed = is_file($root . '/config.php') && is_file($root . '/storage/install.lock');
$errors = [];
$done = false;

$checks = [
    'PHP versi 8.0 atau lebih baru' => version_compare(PHP_VERSION, '8.0.0', '>='),
    'Ekstensi PDO MySQL' => extension_loaded('pdo_mysql'),
    'Ekstensi mbstring' => extension_loaded('mbstring'),
    'Ekstensi ZIP (untuk cadangan data)' => class_exists('ZipArchive'),
    'Folder storage bisa ditulis' => is_writable($root . '/storage'),
    'Folder aplikasi bisa ditulis (untuk config.php)' => is_writable($root),
];

$v = fn($k, $d = '') => htmlspecialchars((string)($_POST[$k] ?? $d), ENT_QUOTES);

if (!$installed && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    $host = trim($_POST['db_host'] ?? 'localhost');
    $name = trim($_POST['db_name'] ?? '');
    $user = trim($_POST['db_user'] ?? '');
    $pass = (string)($_POST['db_pass'] ?? '');
    $pt = trim($_POST['pt'] ?? '');
    $dn = trim($_POST['dir_nama'] ?? '');
    $de = strtolower(trim($_POST['dir_email'] ?? ''));
    $dp = (string)($_POST['dir_pass'] ?? '');
    $mulai = trim($_POST['mulai'] ?? '');
    if ($name === '' || $user === '') $errors[] = 'Isi nama database dan nama pengguna database.';
    if ($pt === '') $errors[] = 'Isi nama perusahaan.';
    if ($dn === '' || !filter_var($de, FILTER_VALIDATE_EMAIL)) $errors[] = 'Isi nama dan email Direktur yang valid.';
    if (!valid_password($dp)) $errors[] = 'Password Direktur minimal 8 karakter dengan huruf dan angka.';
    if ($dp !== (string)($_POST['dir_pass2'] ?? '')) $errors[] = 'Ulangan password tidak sama.';
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $mulai)) $errors[] = 'Isi tanggal mulai pemakaian sistem.';
    if (in_array(false, $checks, true)) $errors[] = 'Ada syarat server yang belum terpenuhi (lihat daftar di atas).';
    if (!$errors) {
        try {
            $pdo = new PDO("mysql:host=$host;dbname=$name;charset=utf8mb4", $user, $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
            $pdo->exec("SET time_zone = '+07:00'");
            create_schema($pdo);
            if ((int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0) {
                $errors[] = 'Database ini sudah berisi data. Gunakan database kosong, atau hapus tabelnya dulu.';
            } else {
                seed_defaults($pdo, ['nama' => $pt, 'alamat' => trim($_POST['alamat'] ?? ''), 'npwp' => '', 'telepon' => '', 'email' => '', 'bank' => '', 'kota' => trim($_POST['kota'] ?? '')]);
                $pdo->prepare("UPDATE settings SET v = ? WHERE k = 'mulai'")->execute([json_encode($mulai)]);
                $pdo->prepare('INSERT INTO users (nama, email, pass, peran, aktif, must_change, created_at) VALUES (?, ?, ?, ?, 1, 0, NOW())')
                    ->execute([$dn, $de, password_hash($dp, PASSWORD_DEFAULT), 'Direktur']);
                $cfg = "<?php\n// Dibuat otomatis oleh install.php. Jangan dibagikan.\nreturn " . var_export([
                    'db_host' => $host, 'db_name' => $name, 'db_user' => $user, 'db_pass' => $pass, 'app_key' => bin2hex(random_bytes(16)),
                ], true) . ";\n";
                if (file_put_contents($root . '/config.php', $cfg) === false) throw new Exception('Gagal menulis config.php. Periksa izin folder.');
                @chmod($root . '/config.php', 0640);
                file_put_contents($root . '/storage/install.lock', date('c'));
                $done = true;
            }
        } catch (Throwable $e) {
            $errors[] = 'Tidak bisa terhubung atau membuat tabel: ' . $e->getMessage();
        }
    }
}
?><!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Instalasi Sistem Keuangan</title>
<style>
:root{--bg:#F0F6FD;--card:#fff;--ink:#10233A;--muted:#5B6E82;--line:#D8E3EE;--acc:#1683E5;--ok:#13774A;--bad:#B0392D}
*{box-sizing:border-box}body{margin:0;background:linear-gradient(155deg,#1C7BE0,#6CBBF8);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);min-height:100vh;padding:24px 16px}
.c{max-width:620px;margin:0 auto;background:var(--card);border-radius:14px;padding:28px;box-shadow:0 20px 50px #0b3d7a40}
h1{margin:0 0 4px;font-size:22px}h2{font-size:15px;margin:22px 0 10px}p{color:var(--muted)}
label{display:block;font-size:12px;color:var(--muted);margin:10px 0 4px}input{width:100%;font:inherit;padding:9px 10px;border:1px solid var(--line);border-radius:7px}
.g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:520px){.g{grid-template-columns:1fr}}
button{margin-top:18px;width:100%;padding:11px;border:0;border-radius:8px;background:var(--acc);color:#fff;font:600 15px system-ui;cursor:pointer}
.ck{list-style:none;padding:0;margin:0}.ck li{padding:3px 0}.y{color:var(--ok)}.n{color:var(--bad)}
.err{background:#FBE7E4;color:var(--bad);border-radius:8px;padding:10px 12px;margin:12px 0}.okb{background:#E1F3E9;color:var(--ok);border-radius:8px;padding:12px;margin:12px 0}
a.b{display:inline-block;margin-top:12px;background:var(--acc);color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600}
small{color:var(--muted)}
</style></head><body><div class="c">
<h1>Instalasi Sistem Keuangan</h1>
<?php if ($installed): ?>
  <div class="okb">Aplikasi sudah terinstal. Demi keamanan, hapus berkas <b>install.php</b> dari File Manager hosting.</div>
  <a class="b" href="./">Buka aplikasi</a>
<?php elseif ($done): ?>
  <div class="okb"><b>Instalasi berhasil.</b> Semua tabel sudah dibuat dan akun Direktur siap dipakai.</div>
  <p>Langkah berikutnya:</p>
  <ol><li>Hapus berkas <b>install.php</b> dari File Manager hosting.</li><li>Buka aplikasi dan masuk dengan email Direktur.</li><li>Isi profil perusahaan, daftar kas, dan saldo awal di menu <b>Pengaturan</b>.</li><li>Tambahkan akun General Manager dan Admin Keuangan di menu <b>Pengguna &amp; Akses</b>.</li></ol>
  <a class="b" href="./">Buka aplikasi</a>
<?php else: ?>
  <p>Isi formulir ini sekali saja. Siapkan dulu database MySQL kosong dari menu <b>Databases → MySQL Databases</b> di hPanel Hostinger.</p>
  <h2>Pemeriksaan server</h2>
  <ul class="ck"><?php foreach ($checks as $k => $ok): ?><li class="<?= $ok ? 'y' : 'n' ?>"><?= $ok ? '✓' : '✗' ?> <?= htmlspecialchars($k) ?></li><?php endforeach; ?></ul>
  <?php foreach ($errors as $e): ?><div class="err"><?= htmlspecialchars($e) ?></div><?php endforeach; ?>
  <form method="post" autocomplete="off">
    <h2>1. Database MySQL</h2>
    <div class="g">
      <div><label for="db_host">Host database</label><input id="db_host" name="db_host" value="<?= $v('db_host', 'localhost') ?>"></div>
      <div><label for="db_name">Nama database</label><input id="db_name" name="db_name" value="<?= $v('db_name') ?>" placeholder="u123456789_keuangan"></div>
      <div><label for="db_user">Pengguna database</label><input id="db_user" name="db_user" value="<?= $v('db_user') ?>" placeholder="u123456789_admin"></div>
      <div><label for="db_pass">Password database</label><input id="db_pass" name="db_pass" type="password"></div>
    </div>
    <h2>2. Perusahaan</h2>
    <div class="g">
      <div><label for="pt">Nama perusahaan (tertulis di invoice)</label><input id="pt" name="pt" value="<?= $v('pt', 'Artha Safety Indonesia') ?>"></div>
      <div><label for="kota">Kota (untuk tanda tangan kuitansi)</label><input id="kota" name="kota" value="<?= $v('kota', 'Jakarta') ?>"></div>
    </div>
    <label for="alamat">Alamat</label><input id="alamat" name="alamat" value="<?= $v('alamat') ?>">
    <label for="mulai">Tanggal mulai pakai sistem</label><input id="mulai" name="mulai" type="date" value="<?= $v('mulai', date('Y') . '-01-01') ?>">
    <small>Saldo awal semua kas dan akun dihitung per tanggal ini. Bisa diubah nanti selama belum tutup buku.</small>
    <h2>3. Akun Direktur pertama</h2>
    <div class="g">
      <div><label for="dir_nama">Nama</label><input id="dir_nama" name="dir_nama" value="<?= $v('dir_nama') ?>"></div>
      <div><label for="dir_email">Email (untuk login)</label><input id="dir_email" name="dir_email" type="email" value="<?= $v('dir_email') ?>"></div>
      <div><label for="dir_pass">Password</label><input id="dir_pass" name="dir_pass" type="password" autocomplete="new-password"></div>
      <div><label for="dir_pass2">Ulangi password</label><input id="dir_pass2" name="dir_pass2" type="password" autocomplete="new-password"></div>
    </div>
    <small>Minimal 8 karakter, campuran huruf dan angka.</small>
    <button type="submit">Pasang aplikasi</button>
  </form>
<?php endif; ?>
</div></body></html>
