# TYARSS — The Mountain Log

Website statis (HTML + CSS + JS), siap dipakai di GitHub Pages.

## Struktur
- `index.html` — isi halaman
- `style.css` — tampilan
- `script.js` — menu, animasi scroll, lightbox, unggah foto galeri
- `storage.js` — penyimpanan lokal (localStorage + IndexedDB)
- `editor.js` — edit teks & foto (profil, Trail Records)
- `music.js` — pemutar lagu
- `images/`, `music/` — foto dan lagu

## Editor
Buka dock kanan bawah → tab **EDIT** → **AKTIFKAN EDIT**.
- Klik teks untuk mengubahnya (tersimpan otomatis).
- Pada tiap Trail Record (dan foto profil) tekan **EDIT FOTO**: pilih foto baru, zoom, geser posisi, hapus, atau kembalikan foto awal.
- **RESET KE AWAL** menghapus semua perubahan.
- Jika kamu mengubah susunan teks di `index.html`, tekan RESET agar data lama tidak bergeser.

## Musik
Tab **MUSIK**: putar/jeda, sebelumnya/berikutnya, seek, volume, acak, ulangi (ALL/1/OFF).
- **TAMBAH LAGU** memilih file dari perangkat; lagu tersimpan di browser dan tetap ada setelah reload.
- Lagu bawaan untuk semua pengunjung: taruh file di `music/` lalu isi `DEFAULT_TRACKS` di bagian atas `music.js`.
- Browser memblokir autoplay, jadi lagu mulai setelah tombol ▶ ditekan.

## Catatan
Perubahan editor dan lagu unggahan hanya tersimpan di browser yang dipakai, bukan untuk semua pengunjung. Agar permanen, simpan foto ke `images/` dan ubah `index.html`. Foto yang ditambahkan lewat uploader galeri masih bersifat sementara.
