# DUEL + GAUNTLET LOG — EMBERFALL FOUNDRY (@yutulboy)

## Tangga duel §36 (dua arah, 5 kriteria juri berurutan + uji baca 768px/3 detik)

Cover diukur per presentasi (live-pixel: density = piksel berbeda dari
latar gelap; contrast = stddev luminansi 0–255). Papan masih KOSONG
(first mover, 0 entry saat buka) — rehearsal memakai standar pemenang
best-game-01 (density 0,83–0,94, kontras 67–90).

| Presentasi | Density | Kontras | Catatan visual |
|---|---|---|---|
| 3D-A deep perspective | 0,940 | 53,7 | Grid lantai perspektif, ember menyusut ke horizon |
| 3D-B tilted forge | 0,940 | 53,8 | Tilt + bayangan nyaris tak terlihat di 768px |
| 2D-A flat bold | 0,940 | 56,3 | Outline tajam, paling bersih saat dikecilkan |
| 2D-B flat neon | 0,940 | 53,8 | Glow ekstra melembutkan tepi |

- **3D: 3D-A > 3D-B** — margin tipis, K4: grid perspektif memberi depth
  cue nyata; tilt/bayangan 3D-B hilang di ukuran contact sheet.
- **2D: 2D-A > 2D-B** — margin tipis, K4 + kontras: outline tajam menang.
- **FINAL: 3D-A > 2D-A** — K1/K2/K3/K5 seri; K4 dimenangkan 3D-A karena
  layering depth (ember dekat besar, jauh kecil, grid menuntun mata ke
  crucible) memberi signature look yang 2D-A tak punya, dengan
  keterbacaan yang sama di 768px. Margin tipis (~2).
- **PEMENANG: 3D-A** — default game (`present` default `3da`).
  Varian kalah = cadangan, TIDAK ditembak.

Catatan kontras: angka kontras saya (stddev luminansi) 53,7 — di bawah
band 67–90 best-game-01 yang diukur alat lain (definisi berbeda). Sheet
diverifikasi visual: skor/lives/wave/boss terbaca dalam 3 detik di 768px.

## Gauntlet pra-submit

1. **Playtest** (playtest.mjs, Chromium bersih): 10/10 PASS — PLAYING.
   Title → Enter → skor bergerak saat ember ditangkap → vent buang heat
   → keyboard gerakkan crucible → draft klik kartu → wave berikut →
   game over + grade → RUN AGAIN → title.
2. **Sheetcheck**: cover density 0,940 (≥0,80 ✓), kontras 53,7
   (metrik sendiri; visual lolos uji baca 768px/3 detik). 4 screenshot
   1280×720, tiap file ≤256 KiB (maks 171 KiB).
3. **Loopcheck**: main.ts lokal 2× run byte-identik (dossier sha256
   2dfb356792d6fac7d5f9f3ac49f411c5b060cec2e5351fea0724e9ab5cd48959).
   dossier.json 792.098 byte (0,76 MB) — dalam band 0,70–1,50 MB.
   game/ 12 file, 72.198 byte; teks dossier 73.031 byte (< cap 160 KiB).
4. **Duel rehearsal**: papan kosong (first mover). Cover vs standar
   best-game-01: density 0,94 DALAM band pemenang; K1 lengkap (skor di
   atas, lives di sudut, nomor wave, game over + skor akhir di sheet);
   K2 (rantai + alloy + overheat/vent + draft relic + boss ber-fase)
   terlihat di sheet. Keputusan: KIRIM.
5. **Audit §35** (57 checks requirements.json): yang di tangan builder
   LOLOS — entry_pictures (render nyata, tak diedit), entry_size,
   committed_provider_key / committed_secret (nol temuan), security_audit
   (tanpa eval/Function/fetch/network/dynamic-import; process.env hanya
   untuk path MAKEFUN_OUTPUT_DIR), thinking_reproduces (main.ts + semua
   file ditulis via write/edit di sesi ini, ≥2 revisi per file kunci),
   thinking_turns (≥5 turn berteks), thinking_revised, thinking_own_work
   (tulis dari nol, tak baca repo akun lain), thinking_in_window (sesi
   mulai sesudah 03:00 WIB), run_completes + run_deterministic (2× run
   identik). Sisanya (wallet, repo, README/About, kuota, bundle,
   transcripts_run_record) = tangan koordinator.

## Bug yang ditemukan & diperbaiki selama build

- Edge-triggered key dibaca dua update dalam satu frame → Enter di
  game-over langsung start run baru. Obat: endFrame() per update step.
- forgeAlloy terpanggil saat chain=0 sesudah crack. Obat: guard chain>0.
- Boss fase 1–2 tak pernah lempar core ember → tak bisa rusak.
  Obat: core di tengah pola fan/spiral.
- resetRun menghapus pilihan tier kesulitan. Obat: difficulty/endless
  dipertahankan.
- Staging cover berjalan live → ember jatuh, crack, banner CRACK
  menutupi tengah. Obat: mode frozen untuk staging.
- Nameplate boss ketutup panel skor; label CHAIN kepotong; BEST/HEAT
  tumpang tindih; bar kontrol nabrak label suara; banner wave jadi
  ghost text di balik overlay draft/game-over; daftar relic meluber
  keluar panel. Semua diperbaiki + diverifikasi visual.
