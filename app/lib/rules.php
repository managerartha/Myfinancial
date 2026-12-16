<?php
// Aturan siapa boleh mengubah data apa, dan pengecekan tutup buku.
// Dipanggil untuk setiap perubahan dokumen sebelum disimpan.
declare(strict_types=1);
if (!defined('APP')) { http_response_code(403); exit; }

// Koleksi data yang disimpan, dan field tanggal yang dicek terhadap tanggal kunci.
const COLLECTIONS = [
    'kas'   => [],
    'coa'   => [],
    'trx'   => ['tgl'],
    'trf'   => ['tgl'],
    'plt'   => [],
    'pes'   => [],
    'inv'   => ['tgl', 'tglLunas'],
    'kw'    => ['tgl'],
    'pd'    => [],
    'src'   => [],
    'kom'   => ['tgl', 'bayar'],
    'items' => [],
    'mov'   => ['tgl'],
    'aset'  => ['tgl'],
    'utang' => ['tgl', 'tglBayar'],
    'rab'   => [],
    'rabk'  => [],
    'rutin' => [],
    'fm'    => [],
    'fmset' => [],
    'amap'  => [],
    'abat'  => [],
];

class RuleError extends Exception {}

function deny(string $msg): void { throw new RuleError($msg); }

function jeq($a, $b): bool { return json_encode($a) === json_encode($b); }

function locked_date(?string $d, string $lock): bool {
    return $lock !== '' && is_string($d) && $d !== '' && substr($d, 0, 10) <= $lock;
}

function lock_msg(string $lock): string {
    return 'Periode sampai ' . $lock . ' sudah ditutup buku. Minta Direktur membuka kunci bila perlu koreksi.';
}

/**
 * @param string $c   nama koleksi
 * @param ?array $old dokumen lama (null kalau baru)
 * @param ?array $new dokumen baru (null kalau dihapus)
 */
function check_op(string $c, ?array $old, ?array $new, array $u, string $lock): void {
    if (!array_key_exists($c, COLLECTIONS)) deny('Jenis data tidak dikenal: ' . $c);
    $f = flags($u['peran']);
    $any = $new ?? $old;

    // 1) Hak akses per koleksi
    switch ($c) {
        case 'kas': case 'coa': case 'aset':
            if (!$f['kelola']) deny('Hanya Admin Keuangan dan Direktur yang bisa mengubah data ini.');
            break;
        case 'src': case 'plt': case 'rab': case 'rabk':
            // semua peran boleh (template RAB, sumber pendaftar, batch)
            break;
        case 'trx': case 'trf': case 'inv': case 'kw': case 'kom': case 'utang':
            if (!$f['cair']) deny('Hanya Admin Keuangan yang bisa mencatat transaksi keuangan.');
            break;
        case 'rutin': case 'fm': case 'fmset': case 'amap': case 'abat':
            if (!$f['kelola']) deny('Hanya Admin Keuangan dan Direktur yang bisa mengubah data ini.');
            break;
        case 'items':
            if (!$f['cair'] && !$f['gm']) deny('Kamu tidak punya akses mengubah persediaan.');
            break;
        case 'mov':
            if (!$f['cair']) {
                $ok = $f['gm'] && (($old['jenis'] ?? 'pakai') === 'pakai') && (($new['jenis'] ?? 'pakai') === 'pakai');
                if (!$ok) deny('Hanya Admin Keuangan yang bisa mencatat pembelian atau stock opname.');
            }
            break;
        case 'pes':
            $finChanged = !jeq($old['bayar'] ?? [], $new['bayar'] ?? []) || !jeq($old['batal'] ?? null, $new['batal'] ?? null);
            if ($finChanged && !$f['cair']) deny('Pembayaran, pembatalan, dan refund peserta hanya bisa dicatat Admin Keuangan.');
            break;
        case 'pd':
            check_pd($old, $new, $u, $f);
            break;
    }

    // 2) Tutup buku: tanggal transaksi tidak boleh di periode terkunci
    if ($lock === '') return;
    if ($c === 'kas' && (float)($old['awal'] ?? 0) != (float)($new['awal'] ?? 0)) deny('Saldo awal kas tidak bisa diubah karena sudah ada periode yang ditutup buku.');
    foreach (COLLECTIONS[$c] as $fld) {
        $changed = !jeq($old, $new);
        if (!$changed) continue;
        if (locked_date($old[$fld] ?? null, $lock) || locked_date($new[$fld] ?? null, $lock)) deny(lock_msg($lock));
    }
    if ($c === 'pes') {
        $oa = array_map('json_encode', $old['bayar'] ?? []);
        $na = array_map('json_encode', $new['bayar'] ?? []);
        foreach (array_merge(array_diff($oa, $na), array_diff($na, $oa)) as $j) {
            $b = json_decode($j, true);
            if (locked_date($b['tgl'] ?? null, $lock)) deny(lock_msg($lock));
        }
        if (!jeq($old['batal'] ?? null, $new['batal'] ?? null)) {
            if (locked_date($old['batal']['tgl'] ?? null, $lock) || locked_date($new['batal']['tgl'] ?? null, $lock)) deny(lock_msg($lock));
        }
        // perubahan harga/pendaftaran pada peserta yang terdaftar di periode terkunci
        $fin = ['harga', 'dpInv', 'pph23', 'plt', 'daftar'];
        foreach ($fin as $k) {
            if (($old[$k] ?? null) !== ($new[$k] ?? null) && (locked_date($old['daftar'] ?? null, $lock) || locked_date($new['daftar'] ?? null, $lock))) deny(lock_msg($lock));
        }
    }
    if ($c === 'plt') {
        $sched = ['mulai', 'selesai', 'hari', 'harga'];
        foreach ($sched as $k) {
            if (!jeq($old[$k] ?? null, $new[$k] ?? null) && (locked_date($old['mulai'] ?? null, $lock) || locked_date($new['mulai'] ?? null, $lock))) deny(lock_msg($lock));
        }
    }
    if ($c === 'pd' && !jeq($old, $new)) {
        if (locked_date($old['cairTgl'] ?? null, $lock)) deny(lock_msg($lock));
    }
}

function check_pd(?array $old, ?array $new, array $u, array $f): void {
    if ($new === null) { // hapus
        if (($old['status'] ?? '') === 'Dicairkan') {
            // batalkan pencairan yang salah (transaksi kasnya ikut dihapus di klien); bukan komisi/refund/fee marketing
            if (!$f['cair'] && !$f['dir']) deny('Hanya Admin Keuangan atau Direktur yang bisa membatalkan pencairan.');
            if (!empty($old['komisi']) || !empty($old['refund']) || !empty($old['fm'])) deny('Pencairan komisi, refund, atau fee marketing tidak bisa dibatalkan dari sini.');
            return;
        }
        if (!in_array($old['status'] ?? '', ['Diajukan', 'Disetujui', 'Ditolak'], true)) deny('Pengajuan yang sudah dicairkan tidak bisa dihapus.');
        if (!$f['cair'] && !$f['dir']) deny('Kamu tidak bisa menghapus pengajuan ini.');
        return;
    }
    if ($old === null) {
        if (($new['status'] ?? '') !== 'Diajukan') deny('Pengajuan baru harus berstatus Diajukan.');
        return;
    }
    $so = $old['status'] ?? ''; $sn = $new['status'] ?? '';
    if ($so !== $sn) {
        // pengajuan yang sudah disetujui boleh diubah lagi (kembali ke Diajukan, perlu disetujui ulang)
        if ($so === 'Disetujui' && $sn === 'Diajukan' && ($f['cair'] || $f['dir'])
            && empty($new['komisi']) && empty($new['refund']) && empty($new['fm'])) return;
        $ok = ($so === 'Diajukan' && in_array($sn, ['Disetujui', 'Ditolak'], true) && $f['dir'])
           || ($so === 'Disetujui' && $sn === 'Dicairkan' && $f['cair']);
        if (!$ok) {
            if (in_array($sn, ['Disetujui', 'Ditolak'], true)) deny('Hanya Direktur yang bisa menyetujui atau menolak pengajuan dana.');
            if ($sn === 'Dicairkan') deny('Dana hanya bisa dicairkan Admin Keuangan setelah disetujui Direktur.');
            deny('Perubahan status pengajuan tidak diizinkan.');
        }
        // isi pengajuan tidak boleh berubah saat status berubah
        $a = $old; $b = $new;
        foreach (['status', 'cairTgl', 'cairBy', 'setujuBy', 'setujuTgl', 'catatan'] as $k) { unset($a[$k], $b[$k]); }
        if (!jeq($a, $b)) deny('Isi pengajuan tidak boleh diubah bersamaan dengan persetujuan.');
        return;
    }
    if ($so !== 'Diajukan' && !jeq($old, $new)) deny('Pengajuan yang sudah diproses tidak bisa diubah.');
}
