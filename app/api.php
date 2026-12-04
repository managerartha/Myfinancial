<?php
// Semua permintaan dari aplikasi masuk ke sini: api.php?a=<aksi>
declare(strict_types=1);
define('APP', 1);
require __DIR__ . '/lib/util.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/rules.php';
require __DIR__ . '/lib/schema.php';

set_exception_handler(function (Throwable $e) {
    error_log('[keuangan] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    fail('Terjadi kesalahan di server. Coba lagi, atau hubungi pengelola sistem.', 500);
});

if (!cfg()) fail('Aplikasi belum diinstal. Buka install.php.', 503);

$a = (string)($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$publicActions = ['login', 'ping'];
if ($method === 'POST' && !in_array($a, $publicActions, true)) csrf_check();

switch ($a) {
    case 'ping': json_out(['ok' => true]);
    case 'login': act_login();
    case 'logout': logout_session(); json_out(['ok' => true]);
    case 'bootstrap': $u = require_user(); json_out(state($u));
    case 'commit': act_commit();
    case 'upload': act_upload();
    case 'file': act_file();
    case 'user_save': act_user_save();
    case 'user_reset': act_user_reset();
    case 'user_toggle': act_user_toggle();
    case 'password': act_password();
    case 'ttd': act_ttd();
    case 'setting': act_setting();
    case 'backup': act_backup();
    case 'restore': act_restore();
    case 'arsip_put': act_arsip_put();
    case 'arsip_info': act_arsip_info();
    case 'arsip_del': act_arsip_del();
    case 'arsip_sum': act_arsip_sum();
    case 'arsip_rows': act_arsip_rows();
    default: fail('Aksi tidak dikenal.', 404);
}

/* ---------------- Data untuk aplikasi ---------------- */
function state(array $u): array {
    start_session();
    $cols = [];
    foreach (db()->query('SELECT col, data FROM docs ORDER BY seq') as $r) $cols[$r['col']][] = json_decode($r['data'], true);
    $users = [];
    foreach (db()->query('SELECT id, nama, email, peran, aktif, ttd, login_at FROM users ORDER BY id') as $r) {
        $users[] = ['id' => (int)$r['id'], 'nama' => $r['nama'], 'email' => $r['email'], 'peran' => $r['peran'], 'aktif' => (bool)$r['aktif'],
            'ttd' => $r['ttd'] ?: null, 'login' => $r['login_at'] ? substr($r['login_at'], 0, 16) : 'belum pernah'];
    }
    $gm = $u['peran'] === 'General Manager';
    $audit = [];
    foreach (db()->query('SELECT waktu, user_id, nama, aktivitas FROM audit ORDER BY id DESC LIMIT 500') as $r) {
        if ($gm && (int)$r['user_id'] !== (int)$u['id']) continue;
        $audit[] = [substr($r['waktu'], 0, 16), $r['nama'], $r['aktivitas']];
    }
    if ($gm) $cols = gm_view($cols);
    return [
        'cols' => $cols,
        'users' => $users,
        'audit' => $audit,
        'settings' => [
            'lock' => setting('lock', ['tgl' => '', 'riwayat' => []]),
            'perusahaan' => setting('perusahaan', new stdClass()),
            'mulai' => setting('mulai', date('Y-m-01')),
            'saldoAwal' => $gm ? new stdClass() : setting('saldoAwal', new stdClass()),
        ],
        'me' => ['id' => (int)$u['id'], 'must_change' => (bool)$u['must_change']],
        'today' => date('Y-m-d'),
        'now' => date('Y-m-d H:i'),
        'version' => (int)setting('version', 0),
        'csrf' => $_SESSION['csrf'],
    ];
}

/* General Manager hanya mengurus pelatihan: saldo kas, transaksi kantor, aset,
   utang kantor, pengajuan, dan kuitansi tidak dikirim ke akunnya. */
function gm_view(array $cols): array {
    $cols['kas'] = array_map(fn($k) => ['id' => $k['id'] ?? '', 'nama' => $k['nama'] ?? '', 'coa' => $k['coa'] ?? '', 'jenis' => $k['jenis'] ?? '', 'arsip' => $k['arsip'] ?? false], $cols['kas'] ?? []);
    $batchCost = fn($t) => !empty($t['plt']) && is_string($t['coa'] ?? null) && ($t['coa'][0] ?? '') === '5';
    $cols['trx'] = array_values(array_filter($cols['trx'] ?? [], $batchCost));
    $cols['utang'] = array_values(array_filter($cols['utang'] ?? [], $batchCost));
    $cols['trf'] = [];
    $cols['aset'] = [];
    $cols['kw'] = [];
    $cols['rutin'] = [];
    $cols['amap'] = [];
    $cols['pd'] = array_map(fn($p) => ['no' => $p['no'] ?? ''], $cols['pd'] ?? []);
    return $cols;
}

/* ---------------- Login ---------------- */
function act_login(): void {
    $b = body();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $pw = (string)($b['password'] ?? '');
    if ($email === '' || $pw === '') fail('Isi email dan password.');
    if (too_many_tries($email)) fail('Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.', 429);
    $s = db()->prepare('SELECT * FROM users WHERE email = ?');
    $s->execute([$email]);
    $u = $s->fetch();
    if (!$u || !password_verify($pw, $u['pass'])) {
        record_try($email);
        fail('Email atau password salah.', 401);
    }
    if (!(int)$u['aktif']) fail('Akun ini dinonaktifkan. Hubungi Direktur.', 403);
    clear_tries($email);
    if (password_needs_rehash($u['pass'], PASSWORD_DEFAULT)) {
        db()->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
    }
    login_session($u, !empty($b['remember']));
    db()->prepare('UPDATE users SET login_at = NOW() WHERE id = ?')->execute([$u['id']]);
    $u['id'] = (int)$u['id'];
    audit_log($u, 'Login');
    json_out(state(current_user()));
}

/* ---------------- Simpan perubahan data ---------------- */
function act_commit(): void {
    $u = require_user();
    if ($u['must_change']) fail('Ganti password sementara dulu sebelum mengubah data.', 403);
    $b = body();
    $ops = $b['ops'] ?? [];
    $base = (int)($b['base'] ?? 0);
    $texts = array_slice(array_filter((array)($b['audit'] ?? []), 'is_string'), 0, 50);
    if (!is_array($ops) || count($ops) > 5000) fail('Permintaan tidak valid.');
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $ver = (int)$pdo->query("SELECT v FROM settings WHERE k = 'version' FOR UPDATE")->fetchColumn();
        $lock = (string)(setting('lock', [])['tgl'] ?? '');
        $newVer = $ver + 1;
        $sel = $pdo->prepare('SELECT data, ver FROM docs WHERE col = ? AND id = ? FOR UPDATE');
        $up = $pdo->prepare('INSERT INTO docs (col, id, data, ver, updated_at, updated_by) VALUES (?, ?, ?, ?, NOW(), ?) ON DUPLICATE KEY UPDATE data = VALUES(data), ver = VALUES(ver), updated_at = NOW(), updated_by = VALUES(updated_by)');
        $del = $pdo->prepare('DELETE FROM docs WHERE col = ? AND id = ?');
        foreach ($ops as $op) {
            $c = (string)($op['c'] ?? '');
            $id = (string)($op['id'] ?? '');
            $d = $op['d'] ?? null;
            if ($id === '' || strlen($id) > 80 || ($d !== null && !is_array($d))) throw new RuleError('Data tidak valid.');
            $sel->execute([$c, $id]);
            $row = $sel->fetch();
            $old = $row ? json_decode($row['data'], true) : null;
            if ($row && (int)$row['ver'] > $base) throw new RuleError('CONFLICT');
            if (!empty($op['n']) && $row) throw new RuleError('CONFLICT');
            check_op($c, $old, $d, $u, $lock);
            if ($d === null) { if ($row) $del->execute([$c, $id]); }
            else {
                $json = json_encode($d, JSON_UNESCAPED_UNICODE);
                if (strlen($json) > 4_000_000) throw new RuleError('Data terlalu besar.');
                $up->execute([$c, $id, $json, $newVer, $u['id']]);
            }
        }
        $pdo->prepare("UPDATE settings SET v = ? WHERE k = 'version'")->execute([(string)$newVer]);
        foreach ($texts as $t) audit_log($u, $t);
        $pdo->commit();
    } catch (RuleError $e) {
        $pdo->rollBack();
        if ($e->getMessage() === 'CONFLICT') fail('Data ini baru saja diubah pengguna lain. Halaman dimuat ulang dengan data terbaru, silakan ulangi.', 409);
        fail($e->getMessage(), 422);
    }
    json_out(state($u));
}

/* ---------------- Berkas (bukti transfer PDF/gambar) ---------------- */
function act_upload(): void {
    $u = require_user();
    if (!flags($u['peran'])['cair']) fail('Hanya Admin Keuangan yang bisa mengunggah bukti pembayaran.', 403);
    $f = $_FILES['file'] ?? null;
    if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail('Berkas gagal diunggah. Ukuran maksimal 5 MB.');
    if ($f['size'] > 5 * 1048576) fail('Ukuran berkas maksimal 5 MB.');
    // Jenis berkas ditentukan dari isi berkas (bukan dari nama), supaya aman.
    $head = (string)file_get_contents($f['tmp_name'], false, null, 0, 12);
    if (strncmp($head, '%PDF-', 5) === 0) { $mime = 'application/pdf'; $ext = 'pdf'; }
    elseif (strncmp($head, "\xFF\xD8\xFF", 3) === 0) { $mime = 'image/jpeg'; $ext = 'jpg'; }
    elseif (strncmp($head, "\x89PNG\r\n\x1A\n", 8) === 0) { $mime = 'image/png'; $ext = 'png'; }
    elseif (strncmp($head, 'RIFF', 4) === 0 && substr($head, 8, 4) === 'WEBP') { $mime = 'image/webp'; $ext = 'webp'; }
    else fail('Berkas harus PDF atau gambar (JPG, PNG, WEBP).');
    $id = rand_id(16);
    $rel = 'uploads/' . date('Y/m') . '/' . $id . '.' . $ext;
    $abs = app_root() . '/storage/' . $rel;
    if (!is_dir(dirname($abs))) mkdir(dirname($abs), 0750, true);
    if (!move_uploaded_file($f['tmp_name'], $abs)) fail('Berkas gagal disimpan di server.', 500);
    $nama = mb_substr(preg_replace('/[^\w .()-]+/u', '_', (string)$f['name']), 0, 200);
    db()->prepare('INSERT INTO files (id, nama, mime, size, path, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())')
        ->execute([$id, $nama, $mime, (int)$f['size'], $rel, $u['id']]);
    json_out(['id' => $id, 'nama' => $nama, 'size' => (int)$f['size']]);
}

function act_file(): void {
    require_user();
    $s = db()->prepare('SELECT * FROM files WHERE id = ?');
    $s->execute([(string)($_GET['id'] ?? '')]);
    $f = $s->fetch();
    if (!$f) fail('Berkas tidak ditemukan.', 404);
    $abs = app_root() . '/storage/' . $f['path'];
    if (!is_file($abs)) fail('Berkas tidak ditemukan di server.', 404);
    header('Content-Type: ' . $f['mime']);
    header('Content-Length: ' . filesize($abs));
    header('Content-Disposition: ' . (isset($_GET['dl']) ? 'attachment' : 'inline') . '; filename="' . addslashes($f['nama']) . '"');
    header('X-Content-Type-Options: nosniff');
    readfile($abs);
    exit;
}

/* ---------------- Arsip Kledo (khusus Direktur & Admin Keuangan) ---------------- */
function need_kelola(): array {
    $u = require_user();
    if (!flags($u['peran'])['kelola']) fail('Arsip hanya untuk Direktur dan Admin Keuangan.', 403);
    arsip_ensure();
    return $u;
}

function arsip_insert_rows(PDO $pdo, array $rows): void {
    $cols = ['per', 'tgl', 'acc', 'nm', 'src', 'kontak', 'desk', 'ref', 'no', 'd', 'k', 'awal'];
    foreach (array_chunk($rows, 400) as $chunk) {
        $sql = 'INSERT INTO arsip (' . implode(',', $cols) . ') VALUES ' . implode(',', array_fill(0, count($chunk), '(' . implode(',', array_fill(0, count($cols), '?')) . ')'));
        $vals = [];
        foreach ($chunk as $r) foreach ($cols as $c) $vals[] = $r[$c] ?? null;
        $pdo->prepare($sql)->execute($vals);
    }
}

function act_arsip_put(): void {
    $u = need_kelola();
    $b = body();
    $per = (string)($b['per'] ?? '');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}$/', $per)) fail('Periode berkas tidak dikenali.');
    $rows = $b['rows'] ?? [];
    if (!is_array($rows) || count($rows) > 3000) fail('Data terlalu banyak dalam satu kiriman.');
    $clean = [];
    foreach ($rows as $r) {
        if (!is_array($r) || count($r) < 11) fail('Format baris arsip tidak valid.');
        [$tgl, $acc, $nm, $src, $kontak, $desk, $ref, $no, $d, $k, $awal] = $r;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$tgl) || !preg_match('/^[0-9A-Za-z.\-]{1,20}$/', (string)$acc)) fail('Tanggal atau kode akun arsip tidak valid.');
        $clean[] = ['per' => $per, 'tgl' => $tgl, 'acc' => $acc, 'nm' => mb_substr((string)$nm, 0, 150), 'src' => mb_substr((string)$src, 0, 100),
            'kontak' => mb_substr((string)$kontak, 0, 200), 'desk' => mb_substr((string)$desk, 0, 500), 'ref' => mb_substr((string)$ref, 0, 255),
            'no' => mb_substr((string)$no, 0, 60), 'd' => round((float)$d, 2), 'k' => round((float)$k, 2), 'awal' => $awal ? 1 : 0];
    }
    $pdo = db();
    $pdo->beginTransaction();
    try {
        if (!empty($b['reset'])) $pdo->prepare('DELETE FROM arsip WHERE per = ?')->execute([$per]);
        if ($clean) arsip_insert_rows($pdo, $clean);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    if (!empty($b['last'])) audit_log($u, 'Mengunggah arsip Kledo periode ' . $per);
    json_out(['ok' => true, 'n' => count($clean)]);
}

function act_arsip_info(): void {
    need_kelola();
    $r = db()->query('SELECT per, COUNT(*) n, SUM(awal=0) trx, MIN(CASE WHEN awal=0 THEN tgl END) a, MAX(tgl) b, SUM(CASE WHEN awal=0 THEN d ELSE 0 END) d, SUM(CASE WHEN awal=0 THEN k ELSE 0 END) k FROM arsip GROUP BY per ORDER BY per')->fetchAll();
    json_out(['per' => $r]);
}

function act_arsip_del(): void {
    $u = need_kelola();
    $per = (string)(body()['per'] ?? '');
    db()->prepare('DELETE FROM arsip WHERE per = ?')->execute([$per]);
    audit_log($u, 'Menghapus arsip Kledo periode ' . $per);
    json_out(['ok' => true]);
}

// saldo awal hanya dipakai dari berkas paling awal (berkas berikutnya membawa saldo awal yang sama)
function arsip_first_per(): string {
    return (string)(db()->query('SELECT per FROM arsip WHERE awal = 0 ORDER BY tgl, id LIMIT 1')->fetchColumn() ?: '');
}

function act_arsip_sum(): void {
    need_kelola();
    $s = db()->prepare("SELECT DATE_FORMAT(tgl, '%Y-%m') ym, acc, MAX(nm) nm, SUM(d) d, SUM(k) k FROM arsip WHERE awal = 0 OR per = ? GROUP BY ym, acc ORDER BY ym, acc");
    $s->execute([arsip_first_per()]);
    json_out(['rows' => $s->fetchAll(PDO::FETCH_NUM)]);
}

function act_arsip_rows(): void {
    need_kelola();
    $g = $_GET;
    $w = ['(awal = 0 OR per = ?)']; $p = [arsip_first_per()];
    if (!empty($g['accs'])) { $a = array_slice(array_filter(explode(',', (string)$g['accs'])), 0, 50); if ($a) { $w[] = 'acc IN (' . implode(',', array_fill(0, count($a), '?')) . ')'; array_push($p, ...$a); } }
    if (!empty($g['acc'])) { $w[] = 'acc = ?'; $p[] = (string)$g['acc']; }
    if (!empty($g['y'])) { $w[] = 'YEAR(tgl) = ?'; $p[] = (int)$g['y']; }
    if (!empty($g['m'])) { $w[] = 'MONTH(tgl) = ?'; $p[] = (int)$g['m']; }
    if (!empty($g['dari'])) { $w[] = 'tgl >= ?'; $p[] = (string)$g['dari']; }
    if (!empty($g['sd'])) { $w[] = 'tgl <= ?'; $p[] = (string)$g['sd']; }
    if (isset($g['q']) && trim((string)$g['q']) !== '') {
        foreach (preg_split('/\s+/', trim((string)$g['q'])) as $t) { $w[] = "CONCAT_WS(' ', kontak, desk, ref, no, src) LIKE ?"; $p[] = '%' . $t . '%'; }
    }
    $where = implode(' AND ', $w);
    $lim = max(1, min(20000, (int)($g['limit'] ?? 100))); $off = max(0, (int)($g['offset'] ?? 0));
    $c = db()->prepare("SELECT COUNT(*), COALESCE(SUM(d),0), COALESCE(SUM(k),0) FROM arsip WHERE $where"); $c->execute($p);
    [$n, $sd, $sk] = $c->fetch(PDO::FETCH_NUM);
    $mode = (string)($g['mode'] ?? '');
    $fields = $mode === 'rule' ? "id, DATE_FORMAT(tgl, '%Y-%m') ym, acc, d, k, LOWER(CONCAT_WS(' ', kontak, desk, ref, no)) t" : 'id, tgl, acc, nm, src, kontak, desk, ref, no, d, k';
    $s = db()->prepare("SELECT $fields FROM arsip WHERE $where ORDER BY tgl, id LIMIT $lim OFFSET $off"); $s->execute($p);
    json_out(['n' => (int)$n, 'd' => (float)$sd, 'k' => (float)$sk, 'rows' => $s->fetchAll(PDO::FETCH_NUM)]);
}

/* ---------------- Pengguna ---------------- */
function need_dir(array $u): void { if (!flags($u['peran'])['dir']) fail('Hanya Direktur yang bisa mengelola pengguna.', 403); }

function act_user_save(): void {
    $u = require_user(); need_dir($u);
    $b = body();
    $nama = trim((string)($b['nama'] ?? ''));
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $peran = (string)($b['peran'] ?? '');
    $id = (int)($b['id'] ?? 0);
    if ($nama === '') fail('Isi nama.');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Email tidak valid.');
    if (!in_array($peran, ROLES, true)) fail('Peran tidak valid.');
    $s = db()->prepare('SELECT id FROM users WHERE email = ? AND id <> ?');
    $s->execute([$email, $id]);
    if ($s->fetch()) fail('Email sudah dipakai akun lain.');
    if ($id) {
        $o = db()->prepare('SELECT * FROM users WHERE id = ?'); $o->execute([$id]); $old = $o->fetch();
        if (!$old) fail('Pengguna tidak ditemukan.', 404);
        if ($old['peran'] === 'Direktur' && $peran !== 'Direktur' && direktur_aktif() <= 1) fail('Harus ada minimal satu Direktur aktif.');
        db()->prepare('UPDATE users SET nama = ?, email = ?, peran = ? WHERE id = ?')->execute([$nama, $email, $peran, $id]);
        audit_log($u, 'Mengubah data pengguna ' . $nama . ($old['peran'] !== $peran ? ' (peran ' . $old['peran'] . ' menjadi ' . $peran . ')' : ''));
        json_out(['state' => state($u)]);
    }
    $pw = temp_password();
    db()->prepare('INSERT INTO users (nama, email, pass, peran, aktif, must_change, created_at) VALUES (?, ?, ?, ?, 1, 1, NOW())')
        ->execute([$nama, $email, password_hash($pw, PASSWORD_DEFAULT), $peran]);
    audit_log($u, 'Membuat akun ' . $nama . ' sebagai ' . $peran);
    json_out(['state' => state($u), 'temp' => $pw]);
}

function direktur_aktif(): int {
    return (int)db()->query("SELECT COUNT(*) FROM users WHERE peran = 'Direktur' AND aktif = 1")->fetchColumn();
}

function act_user_reset(): void {
    $u = require_user(); need_dir($u);
    $id = (int)(body()['id'] ?? 0);
    $pw = temp_password();
    $s = db()->prepare('UPDATE users SET pass = ?, must_change = 1 WHERE id = ?');
    $s->execute([password_hash($pw, PASSWORD_DEFAULT), $id]);
    if (!$s->rowCount()) fail('Pengguna tidak ditemukan.', 404);
    $n = db()->prepare('SELECT nama FROM users WHERE id = ?'); $n->execute([$id]);
    audit_log($u, 'Mereset password ' . $n->fetchColumn());
    json_out(['state' => state($u), 'temp' => $pw]);
}

function act_user_toggle(): void {
    $u = require_user(); need_dir($u);
    $id = (int)(body()['id'] ?? 0);
    if ($id === $u['id']) fail('Kamu tidak bisa menonaktifkan akunmu sendiri.');
    $s = db()->prepare('SELECT * FROM users WHERE id = ?'); $s->execute([$id]); $t = $s->fetch();
    if (!$t) fail('Pengguna tidak ditemukan.', 404);
    if ((int)$t['aktif'] && $t['peran'] === 'Direktur' && direktur_aktif() <= 1) fail('Harus ada minimal satu Direktur aktif.');
    db()->prepare('UPDATE users SET aktif = ? WHERE id = ?')->execute([(int)$t['aktif'] ? 0 : 1, $id]);
    audit_log($u, ((int)$t['aktif'] ? 'Menonaktifkan' : 'Mengaktifkan') . ' akun ' . $t['nama']);
    json_out(['state' => state($u)]);
}

function act_password(): void {
    $u = require_user();
    $b = body();
    $s = db()->prepare('SELECT pass FROM users WHERE id = ?'); $s->execute([$u['id']]);
    if (!password_verify((string)($b['old'] ?? ''), (string)$s->fetchColumn())) fail('Password lama salah.');
    $new = (string)($b['new'] ?? '');
    if (!valid_password($new)) fail('Password baru minimal 8 karakter dengan huruf dan angka.');
    db()->prepare('UPDATE users SET pass = ?, must_change = 0 WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $u['id']]);
    audit_log($u, 'Mengganti password sendiri');
    json_out(state(current_user()));
}

function act_ttd(): void {
    $u = require_user();
    $d = body()['data'] ?? null;
    if ($d !== null) {
        if (!is_string($d) || !preg_match('#^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$#', $d)) fail('Gambar tanda tangan tidak valid.');
        if (strlen($d) > 1_500_000) fail('Ukuran gambar tanda tangan maksimal 1 MB.');
    }
    db()->prepare('UPDATE users SET ttd = ? WHERE id = ?')->execute([$d, $u['id']]);
    audit_log($u, $d === null ? 'Menghapus tanda tangan' : 'Memperbarui tanda tangan');
    json_out(state($u));
}

/* ---------------- Pengaturan: tutup buku, profil perusahaan, saldo awal ---------------- */
function act_setting(): void {
    $u = require_user();
    $f = flags($u['peran']);
    $b = body();
    $k = (string)($b['k'] ?? '');
    $v = $b['v'] ?? null;
    $lock = (string)(setting('lock', [])['tgl'] ?? '');
    switch ($k) {
        case 'lock':
            if (!$f['dir']) fail('Hanya Direktur yang bisa menutup buku atau membuka kunci.', 403);
            $tgl = (string)($v['tgl'] ?? '');
            if ($tgl !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $tgl)) fail('Tanggal kunci tidak valid.');
            if ($tgl > date('Y-m-d')) fail('Tanggal kunci tidak boleh melewati hari ini.');
            $alasan = trim((string)($v['alasan'] ?? ''));
            $judul = trim((string)($v['judul'] ?? ''));
            if ($tgl < $lock && $alasan === '') fail('Tulis alasan membuka kunci.');
            $cur = setting('lock', ['tgl' => '', 'riwayat' => []]);
            array_unshift($cur['riwayat'], ['w' => date('Y-m-d H:i'), 't' => ($judul ?: ($tgl < $lock ? 'Buka kunci' : 'Tutup buku')) . ($tgl ? ' (kunci s.d. ' . $tgl . ')' : ' (tanpa kunci)'), 'by' => $u['nama'], 'ket' => $alasan]);
            $cur['tgl'] = $tgl;
            $cur['riwayat'] = array_slice($cur['riwayat'], 0, 200);
            set_setting('lock', $cur);
            audit_log($u, ($tgl < $lock ? 'Membuka kunci periode ' . $lock . ': ' . $alasan : 'Menutup buku s.d. ' . $tgl));
            break;
        case 'perusahaan':
            if (!$f['dir']) fail('Hanya Direktur yang bisa mengubah profil perusahaan.', 403);
            if (!is_array($v)) fail('Data tidak valid.');
            $clean = [];
            foreach (['nama', 'alamat', 'npwp', 'telepon', 'email', 'bank', 'kota'] as $key) $clean[$key] = mb_substr(trim((string)($v[$key] ?? '')), 0, 300);
            set_setting('perusahaan', $clean);
            audit_log($u, 'Memperbarui profil perusahaan');
            break;
        case 'mulai':
        case 'saldoAwal':
            if (!$f['kelola']) fail('Hanya Admin Keuangan dan Direktur yang bisa mengubah saldo awal.', 403);
            if ($lock !== '') fail('Saldo awal tidak bisa diubah karena sudah ada periode yang ditutup buku. Minta Direktur membuka kunci dulu.');
            if ($k === 'mulai' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$v)) fail('Tanggal tidak valid.');
            if ($k === 'saldoAwal') {
                if (!is_array($v)) fail('Data tidak valid.');
                $clean = [];
                foreach ($v as $akun => $n) { if (preg_match('/^\d-\d{4}$/', (string)$akun) && is_numeric($n) && (float)$n != 0.0) $clean[$akun] = round((float)$n); }
                $v = (object)$clean;
            }
            set_setting($k, $v);
            audit_log($u, $k === 'mulai' ? 'Mengubah tanggal mulai pemakaian sistem menjadi ' . $v : 'Memperbarui saldo awal akun');
            break;
        default:
            fail('Pengaturan tidak dikenal.');
    }
    json_out(state($u));
}

/* ---------------- Cadangan & pulihkan ---------------- */
function act_backup(): void {
    $u = require_user();
    if (!flags($u['peran'])['kelola']) fail('Hanya Admin Keuangan dan Direktur yang bisa mengunduh cadangan.', 403);
    if (!class_exists('ZipArchive')) fail('Ekstensi ZIP di server tidak aktif. Aktifkan di pengaturan PHP hosting.', 500);
    $data = ['app' => 'keuangan-artha', 'schema' => SCHEMA_VERSION, 'dibuat' => date('c'), 'tables' => []];
    arsip_ensure();
    foreach (['users', 'docs', 'settings', 'audit', 'files', 'arsip'] as $t) $data['tables'][$t] = db()->query("SELECT * FROM $t")->fetchAll();
    $tmp = tempnam(sys_get_temp_dir(), 'bk');
    $z = new ZipArchive();
    $z->open($tmp, ZipArchive::OVERWRITE);
    $z->addFromString('data.json', json_encode($data, JSON_UNESCAPED_UNICODE));
    $base = app_root() . '/storage/uploads';
    if (is_dir($base)) {
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($base, FilesystemIterator::SKIP_DOTS));
        foreach ($it as $file) $z->addFile($file->getPathname(), 'uploads/' . substr($file->getPathname(), strlen($base) + 1));
    }
    $z->close();
    audit_log($u, 'Mengunduh cadangan data');
    header('Content-Type: application/zip');
    header('Content-Length: ' . filesize($tmp));
    header('Content-Disposition: attachment; filename="cadangan-keuangan-' . date('Y-m-d-His') . '.zip"');
    readfile($tmp);
    @unlink($tmp);
    exit;
}

function act_restore(): void {
    $u = require_user();
    if (!flags($u['peran'])['dir']) fail('Hanya Direktur yang bisa memulihkan data dari cadangan.', 403);
    if (($_POST['konfirmasi'] ?? '') !== 'PULIHKAN') fail('Ketik PULIHKAN untuk mengonfirmasi.');
    $f = $_FILES['file'] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) fail('Berkas cadangan gagal diunggah.');
    $z = new ZipArchive();
    if ($z->open($f['tmp_name']) !== true) fail('Berkas bukan ZIP cadangan yang valid.');
    $data = json_decode((string)$z->getFromName('data.json'), true);
    if (($data['app'] ?? '') !== 'keuangan-artha' || empty($data['tables']['users'])) fail('Isi berkas bukan cadangan dari sistem ini.');
    $pdo = db();
    arsip_ensure();
    $tables = ['users', 'docs', 'settings', 'audit', 'files'];
    if (isset($data['tables']['arsip'])) $tables[] = 'arsip';
    $pdo->beginTransaction();
    try {
        foreach ($tables as $t) {
            $pdo->exec("DELETE FROM $t");
            if ($t === 'arsip') { arsip_insert_rows($pdo, $data['tables']['arsip']); continue; }
            foreach ($data['tables'][$t] ?? [] as $row) {
                $cols = array_keys($row);
                foreach ($cols as $c) if (!preg_match('/^[a-z_]+$/', $c)) throw new Exception('Kolom tidak valid');
                $sql = "INSERT INTO $t (" . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')';
                $pdo->prepare($sql)->execute(array_values($row));
            }
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        fail('Pemulihan gagal, data lama tidak diubah. ' . $e->getMessage(), 500);
    }
    $base = app_root() . '/storage';
    for ($i = 0; $i < $z->numFiles; $i++) {
        $name = $z->getNameIndex($i);
        if (strpos($name, 'uploads/') !== 0 || strpos($name, '..') !== false || substr($name, -1) === '/') continue;
        $dest = $base . '/' . $name;
        if (!is_dir(dirname($dest))) mkdir(dirname($dest), 0750, true);
        file_put_contents($dest, $z->getFromIndex($i));
    }
    $z->close();
    audit_log($u, 'Memulihkan data dari cadangan');
    logout_session();
    json_out(['ok' => true]);
}
