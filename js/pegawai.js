/* pages/pegawai_page.dart */
const warnaStatus = st => st === 'Aktif' ? W.green : st === 'Expired' ? W.red : W.orange;
const inisialSatu = p => p.namaLengkap ? p.namaLengkap[0].toUpperCase() : '?';

function halPegawai(wadah, s) {
  s.kata = '';
  const info = div('.abu'), daftar = div('.col.grow');
  wadah.append(div('.page',
    div('.row', h('h1', 'Data Pegawai'), div('.grow'),
      tombol('elevated', 'Tambah Pegawai', () => formPegawai(null), { ikon: 'person_add_alt_1', bg: W.biru, style: 'border-radius:10px;min-height:44px;padding:0 22px;' })),
    sp(8), info, sp(18), kolomCari('Cari nama, NIK, atau alamat pegawai...', s, 'kata', () => render()), sp(20), daftar));

  async function hapus(p) {
    const ya = await konfirmasi({ judul: 'Hapus Pegawai', isi: `Yakin ingin menghapus data "${p.namaLengkap}"? Seluruh riwayat absensi pegawai ini juga akan ikut terhapus.` }, 'Hapus', W.red);
    if (!ya) return;
    hapusDataPegawai(p.id); render(); snack(`Data ${p.namaLengkap} berhasil dihapus.`);
  }

  function formPegawai(edit) {
    const jabatan = semuaJabatan();
    const f = { jabatanId: jabatan.some(j => j.id === edit?.jabatanId) ? edit.jabatanId : null, file: edit?.fileSertifikat || '', url: edit?.fileUrl || '' };
    const gaya = 'border-radius:10px;background:#FAFAFA;min-height:52px';
    const isian = (label, key, o = {}) => kolom({ label, value: edit?.[key] || '', style: gaya, ...o });
    const tanggal = (label, key, bisaHapus, onUbah) => {
      let k;
      const x = bisaHapus ? tombolIkon('close', () => { k.set(''); x.style.display = 'none'; onUbah?.(); }, { tip: 'Kosongkan tanggal', size: 18 }) : null;
      k = isian(label, key, { onTap: async () => { const t = await pilihTanggal(); if (t) { k.set(kunciTgl(t)); if (x) x.style.display = ''; onUbah?.(); } }, akhiran: [x, h('span', { style: 'padding-right:4px;display:flex' }, ic('calendar_month_o'))] });
      if (x && !k.input.value) x.style.display = 'none';
      return k;
    };
    const status = div();
    const nama = isian('Nama Lengkap *', 'namaLengkap'), nik = isian('NIK *', 'nik', { angka: true });
    const lahir = tanggal('Tanggal Lahir', 'tglLahir', false), alamat = isian('Alamat', 'alamat');
    const gaji = kolom({ label: 'Gaji per Hari *', awalan: 'Rp ', ikon: 'payments_o', ikonSize: 20, ribuan: true, style: gaya, helper: 'Otomatis dari jabatan, bisa diubah manual' });
    const gajiOtomatis = () => { const j = jabatan.find(j => j.id === f.jabatanId); gaji.set(j ? formatRibuan(j.gajiPerHari) : ''); };
    edit?.gajiPerHari > 0 ? gaji.set(formatRibuan(edit.gajiPerHari)) : gajiOtomatis();
    const boxJab = div();
    const segarJab = () => {
      const t = jabatan.find(j => j.id === f.jabatanId)?.nama || '';
      const box = div('.tf.hasp.click' + (t ? '.isi-ada' : ''), { style: gaya, tabindex: '0' }, div('.pfx', ic('work_o', 20)), div('.isi', { style: 'padding-left:2px;min-height:46px' }, t), h('label', 'Jabatan *'), div('.sfx', ic('arrow_drop_down')));
      box.onclick = () => jabatan.length && bukaMenu(box, jabatan.map(j => ({ value: j.id, isi: j.nama, aksi: () => { f.jabatanId = j.id; segarJab(); gajiOtomatis(); } })), f.jabatanId);
      boxJab.replaceChildren(box, ...(jabatan.length ? [] : [div('.helper', 'Belum ada jabatan, tambahkan di menu Pengaturan.')]));
    };
    segarJab();
    const nSert = isian('Nomor Sertifikat', 'nomorSertifikat', { angka: true }), nReg = isian('Nomor Registrasi', 'nomorRegistrasi', { angka: true });
    let tSert, tExp;
    const segarStatus = () => {
      const st = hitungStatusSertifikat(tSert.input.value, tExp.input.value), w = warnaStatus(st);
      status.replaceChildren(div('.tf.isi-ada.hasp', { style: 'border-radius:10px;background:#EEE;min-height:52px;cursor:default' }, div('.pfx', ic(st === 'Aktif' ? 'verified' : 'warning_amber_r', 20, w)),
        div('.isi', { style: `font-weight:700;color:${w};padding-left:2px` }, st), h('label', 'Status Sertifikat Kompetensi (otomatis)')), div('.helper', 'Ditentukan dari Tanggal Sertifikat & Tanggal Expired'));
    };
    tSert = tanggal('Tanggal Sertifikat', 'tglSertifikat', true, segarStatus); tExp = tanggal('Tanggal Expired Sertifikat', 'tglExpiredSertifikat', true, segarStatus);
    segarStatus();
    const boxFile = div();
    const segarFile = () => {
      const pilih = () => { const i = h('input', { type: 'file', accept: '.pdf,.jpg,.jpeg,.png' }); i.onchange = () => { const file = i.files[0]; if (!file) return; f.file = file.name; f.url = URL.createObjectURL(file); segarFile(); }; i.click(); };
      boxFile.replaceChildren(kolom({ label: 'File Sertifikat (PDF / JPG / PNG)', ikon: 'attach_file', ikonSize: 20, value: f.file, style: gaya, onTap: pilih,
        akhiran: f.file ? tombolIkon('close', () => { f.file = ''; f.url = ''; segarFile(); }, { tip: 'Hapus file' }) : h('span', { style: 'padding-right:4px;display:flex' }, ic('upload_file_o')) }));
    };
    segarFile();
    const baris = (...a) => div({ style: 'display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:18px;align-items:start' }, a);

    dialog(tutup => {
      const simpan = () => {
        const v = k => k.input.value.trim();
        if (!v(nama) || !v(nik)) return snack('Nama Lengkap dan NIK wajib diisi.');
        if (![nik, nSert, nReg].every(k => /^[0-9]*$/.test(v(k)))) return snack('NIK, Nomor Sertifikat, dan Nomor Registrasi harus berupa angka.');
        if (f.jabatanId == null) return snack('Jabatan wajib dipilih.');
        const g = +gaji.input.value.replace(/\D/g, '') || 0;
        if (g <= 0) return snack('Gaji per hari wajib diisi.');
        const d = { namaLengkap: v(nama), nik: v(nik), alamat: v(alamat), tglLahir: v(lahir), jabatanId: f.jabatanId, jabatan: jabatan.find(j => j.id === f.jabatanId).nama,
          nomorSertifikat: v(nSert), nomorRegistrasi: v(nReg), tglSertifikat: v(tSert), tglExpiredSertifikat: v(tExp), gajiPerHari: g, fileSertifikat: f.file, fileUrl: f.url };
        edit ? ubahDataPegawai(edit.id, d) : tambahDataPegawai(d);
        tutup(); render(); snack(edit ? 'Data pegawai berhasil diperbarui.' : 'Data pegawai berhasil ditambahkan.');
      };
      return [
        div('.row', { style: `padding:22px;background:${W.biru};color:#fff;flex:none` }, teks(edit ? 'Edit Data Pegawai' : 'Tambah Data Pegawai', 'font-size:21px;font-weight:700', 'grow'), tombolIkon('close', () => tutup(), { warna: '#fff' })),
        div('.grow.scroll', { style: 'padding:28px' }, baris(nama, nik), baris(lahir, alamat), baris(boxJab, gaji), baris(nSert, nReg), baris(tSert, tExp), baris(boxFile, div()), status),
        div('.row', { style: 'padding:18px 28px;background:#FAFAFA;border-top:1px solid #EEE;gap:12px;flex:none' }, teks('* Wajib diisi', 'font-size:12px', 'abu'), div('.grow'),
          tombol('outlined', 'Batal', () => tutup()), tombol('elevated', 'Simpan Data', simpan, { ikon: 'save_o', bg: W.biru })),
      ];
    }, { bisaTutupLuar: false, style: 'width:900px;height:720px;border-radius:20px;background:#FEF7FF;--lbl:#FAFAFA' });
  }

  function lihatDetail(p) {
    const w = warnaStatus(p.status);
    const item = (ikon, label, v) => div('.kotak', { style: 'display:flex;gap:12px;padding:14px;background:#FAFAFA;flex:1 1 0;min-width:0' },
      div({ style: 'padding:8px;border-radius:9px;background:rgba(30,79,163,.08);display:flex;align-self:flex-start' }, ic(ikon, 20, W.biru)),
      div('.grow', teks(label, 'font-size:11px;font-weight:500', 'abu'), sp(4), teks(v || '-', 'font-weight:600;overflow-wrap:anywhere')));
    const kepala = (ikon, j, sub) => div('.row', { style: 'margin-bottom:14px;gap:12px' }, div({ style: 'padding:9px;border-radius:10px;background:rgba(30,79,163,.08);display:flex' }, ic(ikon, 21, W.biru)),
      div(teks(j, 'font-size:17px;font-weight:700'), sp(2), teks(sub, 'font-size:12px', 'abu')));
    const baris = (...a) => div({ style: 'display:flex;gap:15px;margin-bottom:15px;align-items:center' }, a);
    const buka = () => p.fileUrl ? window.open(p.fileUrl, '_blank') : snack('File sertifikat tidak ditemukan.');
    dialog(tutup => [
      div('.row', { style: 'padding:25px 20px 25px 28px;background:linear-gradient(to bottom right,#14356E,#1E4FA3);color:#fff;flex:none' },
        div('.center', { style: `width:72px;height:72px;flex:none;background:#fff;border-radius:18px;color:${W.biru};font-size:30px;font-weight:700;box-shadow:0 0 12px rgba(0,0,0,.15)` }, inisialSatu(p)), sp(18),
        div('.grow', teks(p.namaLengkap, 'font-size:24px;font-weight:700'), sp(7), div('.row', { style: 'gap:6px;color:rgba(255,255,255,.7);font-size:13px' }, ic('badge_o', 16), `NIK ${p.nik}`)),
        div('.row', { style: 'padding:9px 14px;border-radius:30px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.25);gap:8px;font-size:13px;font-weight:600' }, h('span.titik', { style: `width:9px;height:9px;background:${w}` }), p.status),
        sp(8), tombolIkon('close', () => tutup(), { tip: 'Tutup', warna: '#fff' })),
      div('.grow.scroll', { style: 'padding:28px' },
        kepala('person_o', 'Data Pribadi', 'Informasi identitas pegawai'),
        baris(item('badge_o', 'NIK', p.nik), item('cake_o', 'Tanggal Lahir', p.tglLahir)), baris(item('location_on_o', 'Alamat', p.alamat)), sp(15),
        kepala('work_o', 'Jabatan & Gaji', 'Gaji per hari mengikuti jabatan (untuk perhitungan gaji & kasbon)'),
        baris(item('work_o', 'Jabatan', p.jabatan), item('payments_o', 'Gaji per Hari', p.gajiPerHari > 0 ? formatRupiah(p.gajiPerHari) : '')), sp(15),
        kepala('workspace_premium_o', 'Sertifikat Kompetensi', 'Informasi sertifikat dan registrasi'),
        baris(item('card_membership_o', 'Nomor Sertifikat', p.nomorSertifikat), item('app_registration_o', 'Nomor Registrasi', p.nomorRegistrasi)),
        baris(item('event_available_o', 'Tanggal Sertifikat', p.tglSertifikat), item('event_busy_o', 'Tanggal Expired Sertifikat', p.tglExpiredSertifikat)),
        baris(item('attach_file', 'File Sertifikat', p.fileSertifikat), p.fileSertifikat ? tombol('outlined', 'Buka File', buka, { ikon: 'open_in_new' }) : null),
        div('.row', { style: `padding:16px;border-radius:12px;gap:12px;background:${rgba(w, .08)};border:1px solid ${rgba(w, .25)}` },
          div({ style: `padding:9px;border-radius:50%;background:${rgba(w, .12)};display:flex` }, ic(p.status === 'Aktif' ? 'verified' : 'warning_amber_r', 22, w)),
          div(teks('Status Sertifikat Kompetensi', 'font-size:11px', 'abu'), sp(3), teks(p.status, `font-size:15px;font-weight:700;color:${w}`)))),
      div('.row', { style: 'padding:17px 28px;background:#FAFAFA;border-top:1px solid #EEE;gap:10px;flex:none' }, ic('info_o', 17, '#757575'), teks('Detail informasi pegawai', 'font-size:12px', 'abu'), div('.grow'),
        tombol('outlined', 'Hapus', () => { tutup(); hapus(p); }, { ikon: 'delete_o', warna: W.red }),
        tombol('elevated', 'Edit', () => { tutup(); formPegawai(p); }, { ikon: 'edit_o', bg: W.biru }),
        tombol('outlined', 'Tutup', () => tutup(), { ikon: 'close' })),
    ], { style: 'width:950px;height:760px;border-radius:24px;background:#fff;box-shadow:0 15px 35px rgba(0,0,0,.18)' });
  }

  function render() {
    const semua = semuaPegawai(), q = s.kata.trim().toLowerCase();
    const data = semua.filter(p => !q || [p.namaLengkap, p.nik, p.alamat].some(x => x.toLowerCase().includes(q)));
    info.textContent = `${data.length} dari ${semua.length} pegawai ditampilkan.`;
    if (!data.length) return gantiIsi(daftar, div('.grow.center', { style: 'font-size:16px' }, s.kata ? `Tidak ada pegawai yang cocok dengan "${s.kata}".` : 'Belum ada data pegawai.'));
    gantiIsi(daftar, div('.panel.simpan-scroll', data.map(p => {
      const w = warnaStatus(p.status);
      const lagi = h('button.iconbtn', { type: 'button', 'aria-label': 'Menu', onclick: e => { e.stopPropagation(); bukaMenu(lagi, [
        { isi: [ic('edit_o', 18), 'Edit'], aksi: () => formPegawai(p) },
        { isi: [ic('delete_o', 18, W.red), h('span', { style: `color:${W.red}` }, 'Hapus')], aksi: () => hapus(p) }]); } }, ic('more_vert', 24, '#9E9E9E'));
      return div('.kotak.row.ink', { style: 'padding:16px;margin-bottom:12px;background:#fff', onclick: () => lihatDetail(p) },
        div('.avatar.biru', { style: 'width:48px;height:48px' }, inisialSatu(p)), sp(15),
        div('.grow', teks(p.namaLengkap, 'font-weight:700;font-size:16px'), sp(3),
          teks([`NIK: ${p.nik}`, p.jabatan, p.gajiPerHari > 0 ? `${formatRupiah(p.gajiPerHari)}/hari` : ''].filter(Boolean).join(' · '), 'font-size:13px', 'abu')),
        div('.pill', { style: `padding:6px 12px;color:${w};background:${rgba(w, .1)}` }, p.status), sp(6), lagi, sp(4), ic('chevron_right', 24, '#9E9E9E'));
    })));
  }
  return render;
}
