/* pages/pengaturan_page.dart */
function halPengaturan(wadah, s) {
  Object.assign(s, { ...DB.pengaturan, lihat: false });
  const isi = div({ style: 'max-width:720px;margin:0 auto' });
  wadah.append(div('.grow.scroll', { style: 'padding:28px' }, isi));

  const kartu = (judul, ikon, ...anak) => div({ style: 'background:#fff;border:1px solid #E0E0E0;border-radius:14px;padding:20px;margin:4px 4px 26px' },
    div('.row', { style: 'gap:10px;margin-bottom:18px' }, ic(ikon, 24, W.biru), teks(judul, 'font-size:17px;font-weight:600')), anak);
  const kanan = el => div({ style: 'display:flex;justify-content:flex-end' }, el);

  const jam = div({ style: 'display:grid;grid-template-columns:1fr 1fr;gap:14px' }), tol = div('.row');
  function gambarJam() {
    jam.replaceChildren(...[['jamMasuk', 'Jam masuk'], ['jamPulang', 'Jam pulang']].map(([k, l]) =>
      kolom({ label: l, value: s[k], akhiran: h('span', { style: 'display:flex;padding-right:4px' }, ic('schedule')), onTap: async () => { const v = await pilihWaktu(s[k]); if (v) { s[k] = v; gambarJam(); } } })));
    tol.replaceChildren(teks('Toleransi keterlambatan', '', 'grow'),
      tombolIkon('remove_circle_outline', s.toleransi > 0 ? () => { s.toleransi -= 5; gambarJam(); } : null),
      teks(`${s.toleransi} menit`, 'width:70px;text-align:center;font-weight:700'),
      tombolIkon('add_circle_outline', s.toleransi < 120 ? () => { s.toleransi += 5; gambarJam(); } : null));
  }

  /* ---------- jabatan ---------- */
  const daftarJab = div();
  async function formJabatan(j) {
    const nama = kolom({ label: 'Nama jabatan', value: j?.nama, fokus: true });
    const gaji = kolom({ label: 'Gaji per hari (Rp)', ikon: 'payments_o', ikonSize: 20, angka: true, value: j && j.gajiPerHari > 0 ? String(j.gajiPerHari) : '' });
    const ok = await alertDialog({ judul: j ? 'Edit Jabatan' : 'Tambah Jabatan', lebar: 380,
      isi: [nama, sp(14), gaji, j ? teks('Gaji pegawai yang memakai jabatan ini ikut berubah.', 'font-size:12px;margin-top:12px', 'abu') : null],
      aksi: t => [tombol('text', 'Batal', () => t(false)), tombol('filled', 'Simpan', () => {
        if (!nama.input.value.trim()) return snackGagal('Nama jabatan tidak boleh kosong');
        if (!(+gaji.input.value > 0)) return snackGagal('Gaji per hari harus lebih dari 0');
        t(true);
      }, { bg: W.biru })] });
    if (!ok) return;
    const nm = nama.input.value.trim();
    if (!simpanJabatan(j ? j.id : null, nm, +gaji.input.value)) return snackGagal(`Jabatan "${nm}" sudah ada`);
    gambarJabatan(); snackOk(j ? 'Jabatan berhasil diperbarui' : 'Jabatan berhasil ditambahkan');
  }
  async function hapusJabatan(j) {
    const dipakai = DB.pegawai.filter(p => p.jabatanId === j.id).length;
    if (dipakai > 0) return snackGagal(`Jabatan "${j.nama}" masih dipakai ${dipakai} pegawai. Ganti jabatan pegawai tersebut dulu.`);
    if (!await konfirmasi({ judul: 'Hapus Jabatan', isi: `Yakin ingin menghapus jabatan "${j.nama}"?` }, 'Hapus', W.red, 'filled')) return;
    hapusDataJabatan(j.id); gambarJabatan(); snackOk('Jabatan berhasil dihapus');
  }
  function gambarJabatan() {
    const d = semuaJabatan();
    daftarJab.replaceChildren(...(d.length ? d.map(j => div('.row', { style: 'margin-bottom:10px;padding:6px 6px 6px 14px;border:1px solid #EEE;border-radius:10px' },
      div('.grow', teks(j.nama, 'font-weight:600'), sp(2), teks(`${formatRupiah(j.gajiPerHari)} / hari`, 'font-size:13px', 'abu')),
      tombolIkon('edit_o', () => formJabatan(j), { tip: 'Edit', size: 20 }), tombolIkon('delete_o', () => hapusJabatan(j), { tip: 'Hapus', size: 20, warna: W.red })))
      : [teks('Belum ada jabatan. Tambahkan jabatan agar bisa dipilih di data pegawai.', 'margin-bottom:14px', 'abu')]));
  }

  /* ---------- backup & pulihkan (versi web: file .json) ---------- */
  async function backup() {
    const n = new Date(), nama = `SIMAGA_Backup_${n.getFullYear()}${dua(n.getMonth() + 1)}${dua(n.getDate())}_${dua(n.getHours())}${dua(n.getMinutes())}${dua(n.getSeconds())}.json`;
    h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ aplikasi: 'SIMAGA', ...DB })], { type: 'application/json' })), download: nama }).click();
    await alertDialog({ judul: 'Backup Berhasil', isi: `Data tersimpan di file:\n${nama}`, aksi: t => tombol('filled', 'OK', () => t(), { bg: W.biru }) });
  }
  function pulihkan() {
    const i = h('input', { type: 'file', accept: '.json' });
    i.onchange = async () => {
      if (!i.files[0]) return;
      if (!await konfirmasi({ judul: 'Pulihkan Data', isi: 'Semua data saat ini (pegawai, absensi, kasbon, jabatan, akun admin) akan diganti dengan data dari backup.\n\nLanjutkan?' }, 'Ya, Pulihkan', W.red, 'filled')) return;
      try {
        const d = JSON.parse(await i.files[0].text());
        if (d.aplikasi !== 'SIMAGA' || !['pegawai','absensi','kasbon','jabatan','aktivitas'].every(k => Array.isArray(d[k])) || !d.akun || !d.pengaturan) throw 0;
        d.aktivitas.forEach(x => x.waktu = new Date(x.waktu)); d.pegawai.forEach(p => p.fileUrl = '');
        delete d.aplikasi; Object.assign(DB, d); Object.assign(s, DB.pengaturan);
        gambarJam(); gambarJabatan(); snackOk('Data berhasil dipulihkan');
      } catch { snackGagal('File ini bukan backup SIMAGA atau rusak.'); }
    };
    i.click();
  }

  /* ---------- sandi ---------- */
  const sandi = ['Sandi lama', 'Sandi baru (min. 6 karakter)', 'Konfirmasi sandi baru'].map(l => {
    const mata = tombolIkon('visibility_o', () => { s.lihat = !s.lihat; sandi.forEach(k => { k.input.type = s.lihat ? 'text' : 'password'; k.mata.replaceChildren(ic(s.lihat ? 'visibility_off_o' : 'visibility_o')); }); });
    const k = kolom({ label: l, type: 'password', akhiran: mata }); k.mata = mata; return k;
  });
  function ganti() {
    const [lama, baru, konf] = sandi.map(k => k.input.value);
    if (!lama) return snackGagal('Isi sandi lama');
    if (baru.length < 6) return snackGagal('Sandi baru minimal 6 karakter');
    if (baru === lama) return snackGagal('Sandi baru tidak boleh sama dengan sandi lama');
    if (baru !== konf) return snackGagal('Konfirmasi sandi tidak cocok');
    if (!gantiPassword('admin', lama, baru)) return snackGagal('Sandi lama salah');
    sandi.forEach(k => k.set('')); snackOk('Sandi berhasil diganti');
  }

  isi.append(teks('Pengaturan', 'font-size:26px;font-weight:700;line-height:1.35'), sp(4), div('.abu', 'Atur aturan jam kerja, jabatan, dan keamanan akun'), sp(24),
    kartu('Jam Kerja', 'access_time', jam, sp(18), tol),
    kartu('Jabatan & Gaji per Hari', 'work_o', daftarJab, kanan(tombol('outlined', 'Tambah Jabatan', () => formJabatan(null), { ikon: 'add' }))),
    kartu('Backup & Pulihkan Data', 'backup_o', div('.abu', 'Backup menyimpan seluruh data (pegawai, absensi, kasbon, jabatan, akun admin) dan pengaturan ke satu file. Simpan di flashdisk atau drive lain agar aman.'), sp(14),
      div({ style: 'display:flex;gap:12px;flex-wrap:wrap' }, tombol('filled', 'Backup Data', backup, { ikon: 'download_o', bg: W.biru }), tombol('outlined', 'Pulihkan Data', pulihkan, { ikon: 'restore' }))),
    kartu('Keamanan', 'lock_o', sandi[0], sp(14), sandi[1], sp(14), sandi[2], sp(18), kanan(tombol('outlined', 'Ganti Sandi', ganti, { ikon: 'key_o' }))),
    kanan(tombol('filled', 'Simpan Pengaturan', () => { Object.assign(DB.pengaturan, { jamMasuk: s.jamMasuk, jamPulang: s.jamPulang, toleransi: s.toleransi }); snackOk('Pengaturan berhasil disimpan'); }, { ikon: 'save_o', bg: W.biru, style: 'min-height:44px;padding:0 28px;' })));
  return () => { gambarJam(); gambarJabatan(); };
}
