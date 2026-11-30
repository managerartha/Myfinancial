<?php
// Halaman utama aplikasi (satu halaman, data diambil lewat api.php)
declare(strict_types=1);
if (!is_file(__DIR__ . '/config.php')) { header('Location: install.php'); exit; }
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
$v = (string)max(@filemtime(__DIR__ . '/assets/app.js'), @filemtime(__DIR__ . '/assets/app.css'));
?><!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>Sistem Keuangan</title>
<link rel="icon" type="image/webp" href="assets/logo-dark.webp">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="assets/app.css?v=<?= $v ?>">
</head>
<body>
<div class="login" id="login" hidden></div>
<div class="app" id="app">
  <aside class="side">
    <div class="brand"><img class="logo" alt="Artha Safety Indonesia" src="assets/logo-light.webp"><small>Sistem keuangan perusahaan</small></div>
    <nav class="nav" id="nav"></nav>
    
  </aside>
  <div class="main">
    <header class="top">
      <div class="row" style="flex-wrap:nowrap;gap:12px;min-width:0">
        <button class="menu-btn" id="menu-btn" aria-label="Buka menu" aria-expanded="false" onclick="toggleMenu(true)"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <div style="min-width:0"><h1 id="title">Ringkasan</h1><div class="sub" id="subtitle"></div></div>
      </div>
      <div class="who">
        <div class="bell-wrap"><button class="bell" id="bell" aria-label="Pengingat" aria-expanded="false" onclick="toggleBell()"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="bell-n" id="bell-n" hidden></span></button><div class="bell-panel" id="bell-panel" hidden></div></div>
        <div class="me" id="me"></div>
        <button class="btn sm" onclick="logout()">Keluar</button>
      </div>
    </header>
    <main class="content" id="view"></main>
  </div>
</div>
<div class="scrim" id="scrim" hidden onclick="toggleMenu(false)"></div>
<div class="toast" id="toast" hidden></div>
<div class="boot" id="boot">Memuat…</div>
<script src="assets/xlsx.full.min.js" defer></script>
<script src="assets/jspdf.umd.min.js" defer></script>
<script src="assets/jspdf.plugin.autotable.min.js" defer></script>
<script src="assets/app.js?v=<?= $v ?>" defer></script>
</body>
</html>
