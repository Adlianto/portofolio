<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Rolling Letters Menu — The Keranjang Bali</title>
  <link rel="shortcut icon" href="/asset/Logo-The-Keranjangpng.png" type="image/x-icon" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap"
    rel="stylesheet"
  />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>

  <style>
    :root {
      --bg-page: #F4F1EA;
      --surface-card: #FAF8F4;
      --ink-dark: #161816;
      --ink-muted: #5C5F5B;
      --border-soft: rgba(22, 24, 22, 0.08);
      --menu-default-bg: #1B241E;
      --lime-accent: #98D228;
      --ease-roll: cubic-bezier(0.76, 0, 0.24, 1);
      --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1);
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    html {
      scroll-behavior: smooth;
    }

    body {
      font-family: 'Outfit', sans-serif;
      background-color: var(--bg-page);
      color: var(--ink-dark);
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }

    body.menu-open {
      overflow: hidden;
    }

    /* ================= TOP NAVBAR ================= */
    .navbar {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      padding: 28px 5%;
      z-index: 200;
      pointer-events: none;
    }

    .nav-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .nav-brand {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--ink-dark);
      font-weight: 600;
      font-size: 1.05rem;
      letter-spacing: -0.01em;
      line-height: 1;
      transition: color 0.45s var(--ease-smooth);
    }

    .nav-brand img {
      display: block;
      height: 30px;
      width: auto;
      object-fit: contain;
    }

    body.menu-open .nav-brand {
      color: #FFFFFF;
    }

    /* MENU / CLOSE PILL BUTTON */
    .menu-toggle {
      pointer-events: auto;
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 96px;
      height: 44px;
      padding: 0 24px;
      border-radius: 9999px;
      border: 1px solid transparent;
      background-color: #2B2D2B;
      color: #FFFFFF;
      font-family: inherit;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      overflow: hidden;
      transition:
        background-color 0.35s var(--ease-smooth),
        border-color 0.35s var(--ease-smooth),
        transform 0.25s var(--ease-smooth);
    }

    .menu-toggle:hover {
      background-color: #161816;
      transform: scale(1.03);
    }

    .menu-toggle:active {
      transform: scale(0.97);
    }

    body.menu-open .menu-toggle {
      background-color: rgba(20, 22, 20, 0.85);
      border-color: rgba(255, 255, 255, 0.22);
    }

    body.menu-open .menu-toggle:hover {
      background-color: #111311;
      border-color: rgba(255, 255, 255, 0.45);
    }

    .toggle-label-wrap {
      position: relative;
      display: block;
      height: 1.2em;
      overflow: hidden;
      line-height: 1.2em;
    }

    .toggle-label {
      display: block;
      transition: transform 0.45s var(--ease-roll);
    }

    .toggle-label--close {
      position: absolute;
      inset: 0;
      transform: translateY(100%);
    }

    body.menu-open .toggle-label--menu {
      transform: translateY(-100%);
    }

    body.menu-open .toggle-label--close {
      transform: translateY(0%);
    }

    /* ================= FULLSCREEN ROLLING LETTERS OVERLAY ================= */
    .menu-overlay {
      position: fixed;
      inset: 0;
      height: 100vh;
      height: 100dvh;
      z-index: 150;
      background-color: var(--menu-default-bg);
      color: #FFFFFF;
      clip-path: circle(0px at calc(100% - 76px) 50px);
      visibility: hidden;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: clamp(76px, 11vh, 104px) 5% clamp(20px, 3.5vh, 36px);
      overflow: hidden;
      transition: background-color 0.5s var(--ease-smooth);
    }

    .menu-overlay.is-visible {
      visibility: visible;
      pointer-events: auto;
    }

    .menu-inner {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .menu-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: clamp(2px, 0.6vh, 6px);
      width: fit-content;
    }

    .menu-item {
      display: flex;
      align-items: flex-start;
      transition: opacity 0.35s var(--ease-smooth);
    }

    /* Dim non-hovered siblings */
    .menu-list.has-hover .menu-item {
      opacity: 0.28;
    }

    .menu-list.has-hover .menu-item.is-active {
      opacity: 1;
    }

    .menu-link {
      display: inline-flex;
      align-items: flex-start;
      gap: clamp(14px, 2vw, 24px);
      text-decoration: none;
      color: #FFFFFF;
      padding: 2px 0;
      cursor: pointer;
    }

    .menu-index {
      font-size: clamp(0.72rem, 1vw, 0.88rem);
      font-weight: 500;
      letter-spacing: 0.06em;
      color: rgba(255, 255, 255, 0.55);
      margin-top: clamp(5px, 1vh, 12px);
      min-width: 24px;
      font-variant-numeric: tabular-nums;
      transition: color 0.3s ease;
    }

    .menu-item.is-active .menu-index {
      color: rgba(255, 255, 255, 0.85);
    }

    /* Rolling Letters Container (responsif terhadap lebar & tinggi layar) */
    .rolling-text {
      display: inline-flex;
      font-size: clamp(2.1rem, min(10.5vw, 13.8vh), 5.8rem);
      font-weight: 700;
      line-height: 1.02;
      letter-spacing: -0.03em;
      text-transform: uppercase;
      user-select: none;
    }

    .char-wrap {
      position: relative;
      display: inline-block;
      overflow: hidden;
      height: 1.04em;
      vertical-align: top;
    }

    .char {
      display: block;
      will-change: transform;
      transition: transform 0.5s var(--ease-roll);
      transition-delay: calc(var(--i) * 24ms);
    }

    .char-bottom {
      position: absolute;
      left: 0;
      top: 100%;
    }

    .menu-item.is-active .char-top,
    .menu-link:focus-visible .char-top {
      transform: translateY(-100%);
    }

    .menu-item.is-active .char-bottom,
    .menu-link:focus-visible .char-bottom {
      transform: translateY(-100%);
    }

    .menu-link:focus-visible {
      outline: none;
    }

    /* Overlay Bottom Bar */
    .menu-footer {
      width: 100%;
      max-width: 1280px;
      margin: 24px auto 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      min-height: 28px;
    }

    .menu-lang {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .menu-lang-btn {
      border: none;
      background: transparent;
      color: rgba(255, 255, 255, 0.45);
      font-family: inherit;
      font-size: 0.82rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      cursor: pointer;
      transition: color 0.25s ease;
    }

    .menu-lang-btn:hover,
    .menu-lang-btn.active {
      color: #FFFFFF;
    }

    .menu-lang-sep {
      color: rgba(255, 255, 255, 0.25);
      font-size: 0.8rem;
      user-select: none;
    }

    .menu-caption-wrap {
      overflow: hidden;
      text-align: right;
    }

    .menu-caption {
      font-size: clamp(0.88rem, 1.15vw, 1.02rem);
      font-weight: 400;
      color: rgba(255, 255, 255, 0.78);
      letter-spacing: -0.01em;
      opacity: 0;
      transform: translateY(10px);
      transition: opacity 0.35s var(--ease-smooth), transform 0.35s var(--ease-smooth);
    }

    .menu-caption.is-shown {
      opacity: 1;
      transform: translateY(0);
    }

    /* ================= DEMO PAGE CONTENT (CLEAN EDITORIAL CANVAS) ================= */
    .page-hero {
      min-height: 100vh;
      padding: 150px 5% 64px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .page-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
    }

    .eyebrow {
      font-size: 0.78rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--ink-muted);
      margin-bottom: 20px;
    }

    .hero-headline {
      font-size: clamp(3rem, 7.2vw, 6.2rem);
      font-weight: 600;
      line-height: 1.02;
      letter-spacing: -0.04em;
      color: var(--ink-dark);
      max-width: 15ch;
      margin-bottom: 24px;
    }

    .hero-sub {
      font-size: clamp(1.02rem, 1.35vw, 1.18rem);
      line-height: 1.6;
      color: var(--ink-muted);
      max-width: 48ch;
      margin-bottom: 56px;
    }

    .cards-label {
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--ink-muted);
      margin-bottom: 16px;
    }

    .highlight-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }

    .highlight-card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
      border-radius: 16px;
      background-color: var(--surface-card);
      border: 1px solid var(--border-soft);
      text-decoration: none;
      color: inherit;
      transition: transform 0.25s var(--ease-smooth), box-shadow 0.25s var(--ease-smooth);
    }

    .highlight-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(22, 24, 22, 0.06);
    }

    .card-swatch {
      width: 46px;
      height: 46px;
      border-radius: 10px;
      flex-shrink: 0;
    }

    .card-title {
      font-size: 0.96rem;
      font-weight: 600;
      margin-bottom: 3px;
    }

    .card-meta {
      font-size: 0.8rem;
      color: var(--ink-muted);
    }

    /* Demo Anchor Sections */
    .demo-section {
      padding: 110px 5%;
      border-top: 1px solid var(--border-soft);
    }

    .demo-section h2 {
      font-size: clamp(2rem, 4vw, 3.2rem);
      font-weight: 600;
      letter-spacing: -0.03em;
      margin-bottom: 12px;
    }

    .demo-section p {
      color: var(--ink-muted);
      max-width: 56ch;
      line-height: 1.65;
    }

    /* ================= RESPONSIVE ================= */
    @media (max-width: 960px) {
      .highlight-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 600px) {
      .navbar {
        padding: 20px 5%;
      }

      .menu-overlay {
        padding: 96px 6% 28px;
      }

      .menu-footer {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
      }

      .menu-caption-wrap {
        text-align: left;
      }

      .highlight-grid {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>

  <!-- 1. SIMPLE TOP NAVBAR -->
  <header class="navbar">
    <div class="nav-container">
      <a href="#" class="nav-brand">
        <img src="/asset/Logo-The-Keranjangpng.png" alt="The Keranjang Bali" onerror="this.style.display='none'" />
        <span>The Keranjang Bali</span>
      </a>

      <button
        type="button"
        class="menu-toggle"
        id="menuToggle"
        aria-expanded="false"
        aria-controls="menuOverlay"
        aria-label="Buka navigasi menu"
      >
        <span class="toggle-label-wrap">
          <span class="toggle-label toggle-label--menu">MENU</span>
          <span class="toggle-label toggle-label--close">CLOSE</span>
        </span>
      </button>
    </div>
  </header>

  <!-- 2. FULLSCREEN ROLLING LETTERS MENU OVERLAY -->
  <nav class="menu-overlay" id="menuOverlay" aria-hidden="true">
    <div class="menu-inner">
      <ul class="menu-list" id="menuList">
        <li
          class="menu-item"
          data-bg="#1F3B2B"
          data-caption-id="Wahana budaya & pengalaman seru ramah keluarga"
          data-caption-en="Kid-friendly cultural attractions & playful moments"
        >
          <a href="#hiburan" class="menu-link">
            <span class="menu-index">01</span>
            <span class="rolling-text" data-text-id="HIBURAN" data-text-en="PLAY">HIBURAN</span>
          </a>
        </li>

        <li
          class="menu-item"
          data-bg="#6B3A30"
          data-caption-id="Sajian autentik Nusantara & cita rasa khas Bali"
          data-caption-en="Authentic Indonesian flavors & Balinese dining"
        >
          <a href="#kuliner" class="menu-link">
            <span class="menu-index">02</span>
            <span class="rolling-text" data-text-id="KULINER" data-text-en="DINING">KULINER</span>
          </a>
        </li>

        <li
          class="menu-item"
          data-bg="#2B345C"
          data-caption-id="Pusat oleh-oleh khas Bali & karya UMKM lokal"
          data-caption-en="Bali's iconic souvenirs & local artisan crafts"
        >
          <a href="#belanja" class="menu-link">
            <span class="menu-index">03</span>
            <span class="rolling-text" data-text-id="OLEH-OLEH" data-text-en="SOUVENIRS">OLEH-OLEH</span>
          </a>
        </li>

        <li
          class="menu-item"
          data-bg="#4E3148"
          data-caption-id="Arsitektur keranjang ikonik di jantung Pulau Dewata"
          data-caption-en="Iconic basket architecture in the heart of Bali"
        >
          <a href="#tentang" class="menu-link">
            <span class="menu-index">04</span>
            <span class="rolling-text" data-text-id="TENTANG" data-text-en="ABOUT">TENTANG</span>
          </a>
        </li>

        <li
          class="menu-item"
          data-bg="#6D5734"
          data-caption-id="Informasi kunjungan, rombongan & kemitraan B2B"
          data-caption-en="Visit info, group tours & B2B partnerships"
        >
          <a href="#kontak" class="menu-link">
            <span class="menu-index">05</span>
            <span class="rolling-text" data-text-id="KONTAK" data-text-en="CONTACT">KONTAK</span>
          </a>
        </li>
      </ul>
    </div>

    <div class="menu-footer">
      <div class="menu-lang" aria-label="Pilih Bahasa">
        <button type="button" class="menu-lang-btn active" data-lang="id">ID</button>
        <span class="menu-lang-sep">/</span>
        <button type="button" class="menu-lang-btn" data-lang="en">EN</button>
      </div>

      <div class="menu-caption-wrap">
        <p class="menu-caption" id="menuCaption"></p>
      </div>
    </div>
  </nav>

  <!-- 3. DEMO HERO CANVAS (UNTUK PREVIEW INTERAKSI NAVBAR) -->
  <main>
    <section class="page-hero">
      <div class="page-container">
        <p class="eyebrow" data-i18n="eyebrow">WISATA BELANJA &amp; BUDAYA · KUTA, BALI</p>
        <h1 class="hero-headline" data-i18n="headline">Liburan seru, dalam satu atap.</h1>
        <p class="hero-sub" data-i18n="sub">
          Klik tombol <strong>MENU</strong> di pojok kanan atas untuk melihat efek bukaan lingkaran, perubahan warna latar per menu, dan animasi <em>rolling letters</em> saat diarahkan kursor.
        </p>
      </div>

      <div class="page-container">
        <p class="cards-label" data-i18n="highlights_label">Sorotan Destinasi</p>
        <div class="highlight-grid">
          <a href="#hiburan" class="highlight-card">
            <span class="card-swatch" style="background: #1F3B2B;"></span>
            <div>
              <div class="card-title">Kampung Langit</div>
              <div class="card-meta">Wahana Budaya, Keluarga</div>
            </div>
          </a>

          <a href="#kuliner" class="highlight-card">
            <span class="card-swatch" style="background: #6B3A30;"></span>
            <div>
              <div class="card-title">Kuliner Nusantara</div>
              <div class="card-meta">Restoran &amp; Kafe Bali</div>
            </div>
          </a>

          <a href="#belanja" class="highlight-card">
            <span class="card-swatch" style="background: #2B345C;"></span>
            <div>
              <div class="card-title">Pusat Oleh-Oleh</div>
              <div class="card-meta">Produk Khas &amp; UMKM</div>
            </div>
          </a>

          <a href="#kontak" class="highlight-card">
            <span class="card-swatch" style="background: #6D5734;"></span>
            <div>
              <div class="card-title">Kunjungan Rombongan</div>
              <div class="card-meta">Travel Agent &amp; B2B</div>
            </div>
          </a>
        </div>
      </div>
    </section>

    <section id="hiburan" class="demo-section">
      <div class="page-container">
        <h2>01 — Hiburan</h2>
        <p>Section contoh untuk memverifikasi navigasi otomatis saat item menu diklik.</p>
      </div>
    </section>

    <section id="kuliner" class="demo-section">
      <div class="page-container">
        <h2>02 — Kuliner</h2>
        <p>Sajian autentik Bali dan Nusantara dalam suasana hangat untuk seluruh keluarga maupun rombongan.</p>
      </div>
    </section>

    <section id="belanja" class="demo-section">
      <div class="page-container">
        <h2>03 — Oleh-Oleh</h2>
        <p>Koleksi buah tangan khas Bali pilihan bersama pelaku UMKM lokal.</p>
      </div>
    </section>

    <section id="tentang" class="demo-section">
      <div class="page-container">
        <h2>04 — Tentang Kami</h2>
        <p>Destinasi ikonik berarsitektur keranjang yang memadukan belanja, kuliner, dan budaya Bali.</p>
      </div>
    </section>

    <section id="kontak" class="demo-section">
      <div class="page-container">
        <h2>05 — Kontak</h2>
        <p>Informasi jam operasional, lokasi Kuta Bali, dan kontak resmi kemitraan B2B.</p>
      </div>
    </section>
  </main>

  <script>
    const menuToggle = document.getElementById("menuToggle");
    const menuOverlay = document.getElementById("menuOverlay");
    const menuList = document.getElementById("menuList");
    const menuItems = Array.from(document.querySelectorAll(".menu-item"));
    const menuCaption = document.getElementById("menuCaption");
    const langButtons = document.querySelectorAll(".menu-lang-btn");

    const DEFAULT_BG = "#1B241E";
    let isMenuOpen = false;
    let activeTimeline = null;
    let currentLang = "id";

    const pageTranslations = {
      id: {
        eyebrow: "WISATA BELANJA & BUDAYA · KUTA, BALI",
        headline: "Liburan seru, dalam satu atap.",
        sub: "Klik tombol <strong>MENU</strong> di pojok kanan atas untuk melihat efek bukaan lingkaran, perubahan warna latar per menu, dan animasi <em>rolling letters</em> saat diarahkan kursor.",
        highlights_label: "Sorotan Destinasi"
      },
      en: {
        eyebrow: "SHOPPING & CULTURAL DESTINATION · KUTA, BALI",
        headline: "Playful Bali, under one roof.",
        sub: "Click the <strong>MENU</strong> button in the top-right corner to experience the circular reveal, dynamic color shift, and <em>rolling letters</em> hover animation.",
        highlights_label: "Destination Highlights"
      }
    };

    // ================= 1. SPLIT TEXT INTO ROLLING LETTERS =================
    function buildRollingLetters(lang) {
      menuItems.forEach((item) => {
        const textEl = item.querySelector(".rolling-text");
        const word = textEl.getAttribute(`data-text-${lang}`) || textEl.textContent.trim();
        textEl.innerHTML = "";

        [...word].forEach((char, idx) => {
          const wrap = document.createElement("span");
          wrap.className = "char-wrap";
          wrap.style.setProperty("--i", idx);

          const safeChar = char === " " ? "\u00A0" : char;

          const top = document.createElement("span");
          top.className = "char char-top";
          top.textContent = safeChar;

          const bottom = document.createElement("span");
          bottom.className = "char char-bottom";
          bottom.setAttribute("aria-hidden", "true");
          bottom.textContent = safeChar;

          wrap.appendChild(top);
          wrap.appendChild(bottom);
          textEl.appendChild(wrap);
        });
      });
    }

    buildRollingLetters(currentLang);

    // ================= 2. CALCULATE EXACT CIRCLE ORIGIN FROM BUTTON =================
    function getButtonCircleMetrics() {
      const rect = menuToggle.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxX = Math.max(cx, window.innerWidth - cx);
      const maxY = Math.max(cy, window.innerHeight - cy);
      const radius = Math.hypot(maxX, maxY) + 24;
      return { cx, cy, radius };
    }

    // ================= 3. OPEN / CLOSE MENU ANIMATION (INTERRUPTIBLE & INSTANT) =================
    function openMenu() {
      if (isMenuOpen) return;
      isMenuOpen = true;

      const { cx, cy, radius } = getButtonCircleMetrics();
      const wasHidden = !menuOverlay.classList.contains("is-visible");

      if (activeTimeline) activeTimeline.kill();
      gsap.killTweensOf([menuOverlay, menuItems]);

      document.body.classList.add("menu-open");
      menuToggle.setAttribute("aria-expanded", "true");
      menuOverlay.setAttribute("aria-hidden", "false");
      menuOverlay.classList.add("is-visible");
      menuOverlay.style.backgroundColor = DEFAULT_BG;

      if (wasHidden) {
        gsap.set(menuOverlay, { clipPath: `circle(0px at ${cx}px ${cy}px)` });
        gsap.set(menuItems, { y: 36, opacity: 0 });
      }

      activeTimeline = gsap.timeline();

      activeTimeline.to(menuOverlay, {
        clipPath: `circle(${radius}px at ${cx}px ${cy}px)`,
        duration: 0.62,
        ease: "power3.inOut"
      });

      activeTimeline.to(
        menuItems,
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.04,
          ease: "power3.out",
          clearProps: "transform,opacity"
        },
        wasHidden ? "-=0.38" : 0
      );
    }

    function closeMenu(onClosed) {
      if (!isMenuOpen) return;
      isMenuOpen = false;

      const { cx, cy } = getButtonCircleMetrics();

      if (activeTimeline) activeTimeline.kill();
      gsap.killTweensOf([menuOverlay, menuItems]);

      resetHoverState();
      document.body.classList.remove("menu-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuOverlay.setAttribute("aria-hidden", "true");

      activeTimeline = gsap.timeline({
        onComplete: () => {
          if (!isMenuOpen) {
            menuOverlay.classList.remove("is-visible");
            menuOverlay.style.backgroundColor = DEFAULT_BG;
          }
          if (typeof onClosed === "function") onClosed();
        }
      });

      activeTimeline.to(menuItems, {
        y: -14,
        opacity: 0,
        duration: 0.2,
        stagger: 0.015,
        ease: "power2.in"
      });

      activeTimeline.to(
        menuOverlay,
        {
          clipPath: `circle(0px at ${cx}px ${cy}px)`,
          duration: 0.48,
          ease: "power3.inOut"
        },
        "-=0.12"
      );
    }

    menuToggle.addEventListener("click", () => {
      if (isMenuOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Close on Escape
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isMenuOpen) {
        closeMenu();
      }
    });

    // Keep clip-path covering full screen on resize while open
    window.addEventListener("resize", () => {
      if (isMenuOpen && (!activeTimeline || !activeTimeline.isActive())) {
        const { cx, cy, radius } = getButtonCircleMetrics();
        menuOverlay.style.clipPath = `circle(${radius}px at ${cx}px ${cy}px)`;
      }
    });

    // ================= 4. HOVER INTERACTIONS (BG SHIFT + DIM SIBLINGS + CAPTION) =================
    function activateItem(item) {
      menuList.classList.add("has-hover");
      menuItems.forEach((el) => el.classList.toggle("is-active", el === item));

      const bg = item.getAttribute("data-bg") || DEFAULT_BG;
      menuOverlay.style.backgroundColor = bg;

      const captionText = item.getAttribute(`data-caption-${currentLang}`) || "";
      menuCaption.textContent = captionText;
      menuCaption.classList.add("is-shown");
    }

    function resetHoverState() {
      menuList.classList.remove("has-hover");
      menuItems.forEach((el) => el.classList.remove("is-active"));
      menuOverlay.style.backgroundColor = DEFAULT_BG;
      menuCaption.classList.remove("is-shown");
    }

    menuItems.forEach((item) => {
      const link = item.querySelector(".menu-link");

      item.addEventListener("mouseenter", () => {
        if (!isMenuOpen) return;
        activateItem(item);
      });

      link.addEventListener("focus", () => {
        if (!isMenuOpen) return;
        activateItem(item);
      });

      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (href && href.startsWith("#")) {
          e.preventDefault();
          const target = document.querySelector(href);
          closeMenu(() => {
            if (target) target.scrollIntoView({ behavior: "smooth" });
          });
        }
      });
    });

    menuList.addEventListener("mouseleave", () => {
      if (!isMenuOpen) return;
      resetHoverState();
    });

    // ================= 5. LANGUAGE SWITCHER (ID / EN) =================
    langButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (lang === currentLang) return;
        currentLang = lang;

        langButtons.forEach((b) => b.classList.toggle("active", b.getAttribute("data-lang") === lang));
        buildRollingLetters(lang);

        document.querySelectorAll("[data-i18n]").forEach((el) => {
          const key = el.getAttribute("data-i18n");
          if (pageTranslations[lang][key]) {
            el.innerHTML = pageTranslations[lang][key];
          }
        });

        const activeItem = menuItems.find((el) => el.classList.contains("is-active"));
        if (activeItem) {
          menuCaption.textContent = activeItem.getAttribute(`data-caption-${currentLang}`) || "";
        }
      });
    });
  </script>
</body>
</html>
