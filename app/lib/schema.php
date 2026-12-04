<?php
// Struktur tabel dan data awal. Dipakai oleh install.php dan fitur pulihkan cadangan.
declare(strict_types=1);
if (!defined('APP')) { http_response_code(403); exit; }

const SCHEMA_VERSION = 1;

// Arsip transaksi dari sistem lama (Kledo). Hanya dibaca untuk laporan arsip.
const ARSIP_SQL = "CREATE TABLE IF NOT EXISTS arsip (
            id INT AUTO_INCREMENT PRIMARY KEY,
            per VARCHAR(40) NOT NULL,
            tgl DATE NOT NULL,
            acc VARCHAR(20) NOT NULL,
            nm VARCHAR(150) NOT NULL DEFAULT '',
            src VARCHAR(100) NOT NULL DEFAULT '',
            kontak VARCHAR(200) NOT NULL DEFAULT '',
            desk VARCHAR(500) NOT NULL DEFAULT '',
            ref VARCHAR(255) NOT NULL DEFAULT '',
            no VARCHAR(60) NOT NULL DEFAULT '',
            d DECIMAL(18,2) NOT NULL DEFAULT 0,
            k DECIMAL(18,2) NOT NULL DEFAULT 0,
            awal TINYINT NOT NULL DEFAULT 0,
            INDEX (per), INDEX (tgl), INDEX (acc)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

function arsip_ensure(): void {
    static $done = false;
    if ($done) return;
    db()->exec(ARSIP_SQL);
    $done = true;
}

function schema_sql(): array {
    return [
        "CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nama VARCHAR(120) NOT NULL,
            email VARCHAR(190) NOT NULL UNIQUE,
            pass VARCHAR(255) NOT NULL,
            peran VARCHAR(30) NOT NULL,
            aktif TINYINT NOT NULL DEFAULT 1,
            must_change TINYINT NOT NULL DEFAULT 0,
            ttd MEDIUMTEXT NULL,
            login_at DATETIME NULL,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS docs (
            col VARCHAR(20) NOT NULL,
            id VARCHAR(80) NOT NULL,
            seq BIGINT NOT NULL AUTO_INCREMENT,
            data LONGTEXT NOT NULL,
            ver INT NOT NULL DEFAULT 0,
            updated_at DATETIME NOT NULL,
            updated_by INT NULL,
            PRIMARY KEY (col, id),
            UNIQUE KEY seq (seq)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS settings (
            k VARCHAR(50) NOT NULL PRIMARY KEY,
            v LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS audit (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            waktu DATETIME NOT NULL,
            user_id INT NULL,
            nama VARCHAR(120) NOT NULL,
            aktivitas TEXT NOT NULL,
            KEY waktu (waktu)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS files (
            id VARCHAR(40) NOT NULL PRIMARY KEY,
            nama VARCHAR(255) NOT NULL,
            mime VARCHAR(100) NOT NULL,
            size INT NOT NULL,
            path VARCHAR(255) NOT NULL,
            user_id INT NULL,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        ARSIP_SQL,
        "CREATE TABLE IF NOT EXISTS login_attempts (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(190) NOT NULL,
            ip VARCHAR(45) NOT NULL,
            waktu DATETIME NOT NULL,
            KEY email (email), KEY ip (ip)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    ];
}

function default_coa(): array {
    return [
        ['1-1301','Piutang Usaha','Aset'], ['1-1401','Uang Muka Kegiatan','Aset'], ['1-1402','Biaya Dibayar Dimuka','Aset'],
        ['1-1501','PPh 23 Dibayar Dimuka','Aset'], ['1-1601','Persediaan Perlengkapan Peserta','Aset'],
        ['1-2101','Aset Tetap','Aset'], ['1-2201','Akumulasi Penyusutan','Aset'],
        ['2-1101','Utang Usaha','Liabilitas'], ['2-1103','Utang Komisi','Liabilitas'], ['2-1201','Pendapatan Diterima Dimuka','Liabilitas'],
        ['2-1202','Utang Refund Peserta','Liabilitas'], ['2-1301','Utang Pajak (PPh 21/23)','Liabilitas'], ['2-1302','Utang PPh Badan','Liabilitas'],
        ['3-1101','Modal Disetor','Ekuitas'], ['3-1201','Laba Ditahan','Ekuitas'], ['3-1301','Laba Tahun Berjalan','Ekuitas'],
        ['4-1101','Pendapatan Pelatihan Publik','Pendapatan'], ['4-1102','Pendapatan In-House Training','Pendapatan'], ['4-1103','Pendapatan Pembatalan Peserta','Pendapatan'],
        ['5-1101','Honor Instruktur','HPP Pelatihan'], ['5-1102','Sewa Venue','HPP Pelatihan'], ['5-1103','Konsumsi Peserta','HPP Pelatihan'],
        ['5-1104','Modul & ATK Pelatihan','HPP Pelatihan'], ['5-1105','Biaya Sertifikat','HPP Pelatihan'], ['5-1106','Marketing Pelatihan','HPP Pelatihan'],
        ['5-1107','Transport & Akomodasi','HPP Pelatihan'], ['5-1108','Perlengkapan Peserta','HPP Pelatihan'], ['5-1109','Komisi Pemasaran','HPP Pelatihan'],
        ['6-1101','Gaji Karyawan','Beban Operasional'], ['6-1102','Sewa Kantor','Beban Operasional'], ['6-1103','Listrik & Internet','Beban Operasional'],
        ['6-1104','Marketing Umum','Beban Operasional'], ['6-1105','Biaya Admin Bank','Beban Operasional'], ['6-1106','Penyusutan','Beban Operasional'],
        ['6-1107','Selisih & Kerusakan Persediaan','Beban Operasional'], ['6-1110','Fee Marketing Karyawan','Beban Operasional'],
        ['7-1101','Pendapatan Lain-lain','Pendapatan Lain-lain'], ['8-1101','Beban Lain-lain','Beban Lain-lain'],
    ];
}

function create_schema(PDO $pdo): void {
    foreach (schema_sql() as $sql) $pdo->exec($sql);
}

function seed_defaults(PDO $pdo, array $perusahaan): void {
    $now = date('Y-m-d H:i:s');
    $ins = $pdo->prepare('INSERT IGNORE INTO docs (col, id, data, ver, updated_at) VALUES (?, ?, ?, 0, ?)');
    foreach (default_coa() as $c) $ins->execute(['coa', $c[0], json_encode($c, JSON_UNESCAPED_UNICODE), $now]);
    $src = ['id' => 'WEB', 'nama' => 'Website & iklan (daftar sendiri)', 'jenis' => 'Langsung', 'ket' => 'Tanpa perantara', 'aktif' => true];
    $ins->execute(['src', 'WEB', json_encode($src, JSON_UNESCAPED_UNICODE), $now]);
    $set = $pdo->prepare('INSERT IGNORE INTO settings (k, v) VALUES (?, ?)');
    $set->execute(['version', '0']);
    $set->execute(['schema', (string)SCHEMA_VERSION]);
    $set->execute(['lock', json_encode(['tgl' => '', 'riwayat' => []])]);
    $set->execute(['perusahaan', json_encode($perusahaan, JSON_UNESCAPED_UNICODE)]);
    $set->execute(['mulai', json_encode(date('Y-m-01'))]);
    $set->execute(['saldoAwal', json_encode(new stdClass())]);
}
