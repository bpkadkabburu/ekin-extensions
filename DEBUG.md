# Debugging Steps

## 1. Periksa Extension Sudah di-Load

1. Buka `chrome://extensions/`
2. Cari "Kinerja BKN Helper"
3. Pastikan toggle-nya HIJAU (enabled)
4. Kalau ada error di bawahnya, catat error-nya

## 2. Periksa Console untuk Error

1. Buka halaman `https://kinerja.bkn.go.id/skp/ba5324443aff42e1a1362bced22cb3c0`
2. Tekan `F12` untuk membuka DevTools
3. Buka tab **Console**
4. Lihat apakah ada:
   - Pesan "Kinerja BKN Extension Loaded" (warna hitam/biru)
   - Error berwarna merah

## 3. Periksa Content Script Ter-inject

1. Di DevTools, buka tab **Elements**
2. Tekan `Ctrl+F` untuk search
3. Cari `ekin-load-rhk-btn`
4. Kalau tidak ketemu, berarti script tidak ter-inject

## 4. Reload Extension

1. Buka `chrome://extensions/`
2. Cari "Kinerja BKN Helper"
3. Klik tombol **Reload** (icon refresh)
4. Refresh halaman Kinerja BKN
5. Cek lagi apakah tombol muncul

## 5. Info yang Perlu Dilaporkan

Tolong kasih tahu:
- [ ] Apakah extension sudah enabled?
- [ ] Apakah ada error di console?
- [ ] Apakah muncul pesan "Kinerja BKN Extension Loaded"?
- [ ] Apakah element `ekin-load-rhk-btn` ada di DOM?
