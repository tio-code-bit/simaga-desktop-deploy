/* pages/absensi_page.dart */
const menitDari = t => { const [j, m] = t.split(':').map(Number); return j * 60 + m; };
const menitKini = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const sudahJamMasuk = () => menitKini() >= menitDari(DB.pengaturan.jamMasuk);
const sudahJamPulang = () => menitKini() >= menitDari(DB.pengaturan.jamPulang);
function lamaKerja(jamMasuk) {
  if (!jamMasuk) return 0;
  const [j, m, d = 0] = jamMasuk.split(':').map(Number), n = new Date();
  return Math.max(0, Math.floor((n - new Date(n.getFullYear(), n.getMonth(), n.getDate(), j, m, d)) / 60000));
}
const bobotDariLama = menit => menit >= 240 ? 1 : 0.5;
/* tombol dibungkus supaya tooltip tetap muncul saat tombol nonaktif */
const dgTip = (el, pesan) => pesan ? h('span', { tip: pesan, style: 'display:inline-flex' }, el) : el;

function halAbsensi(wadah, s) {
  s.kata = '';
  const daftar = div('.col.grow');
  const judulTgl = div('.abu');
  wadah.append(div('.page', h('h1', 'Absensi Pegawai'), sp(8), judulTgl, sp(18),
    kolomCari('Cari nama atau NIK pegawai...', s, 'kata', () => render()), sp(20), daftar));

  function checkIn(p) {
    if (!sudahJamMasuk()) return snack(`Belum waktunya masuk. Absen masuk baru bisa mulai pukul ${DB.pengaturan.jamMasuk}.`);
    if (sudahJamPulang()) return snack(`Waktu absen masuk sudah berakhir (jam kerja selesai pukul ${DB.pengaturan.jamPulang}).`);
    if (absensiHariIni(p.id, tglSekarang())) return snack('Pegawai sudah tercatat absensi hari ini.');
    const selisih = menitKini() - menitDari(DB.pengaturan.jamMasuk), telat = selisih > DB.pengaturan.toleransi ? selisih : 0;
    tambahAbsensi({ pegawaiId: p.id, tanggal: tglSekarang(), jamMasuk: jamSekarang(), status: 'Hadir', keterangan: telat ? `Terlambat ${telat} menit` : null });
    render(); snack(telat ? `${p.namaLengkap} check-in, terlambat ${telat} menit.` : `${p.namaLengkap} berhasil melakukan check-in.`);
  }
  function checkOut(p) {
    if (!sudahJamPulang()) return snack(`Belum waktunya pulang. Absen keluar baru bisa mulai pukul ${DB.pengaturan.jamPulang}.`);
    const a = absensiHariIni(p.id, tglSekarang());
    if (!a || a.status !== 'Hadir') return snack('Pegawai belum melakukan check-in.');
    ubahAbsensi(a.id, { jamKeluar: jamSekarang() }); render(); snack(`${p.namaLengkap} berhasil melakukan check-out.`);
  }
  async function izinSakit(p, status) {
    const tanggal = tglSekarang(), ada = absensiHariIni(p.id, tanggal);
    const hadir = ada && ada.status === 'Hadir' && !ada.jamKeluar;
    if (ada && !hadir) return snack('Absensi pegawai hari ini sudah final dan tidak bisa diubah.');
    const lama = hadir ? lamaKerja(ada.jamMasuk) : 0, bobot = hadir ? bobotDariLama(lama) : 0;
    const warna = status === 'Izin' ? W.orange : W.red;
    const ket = kolom({ label: 'Keterangan *', hint: status === 'Izin' ? 'Contoh: Keperluan keluarga' : 'Contoh: Demam sejak semalam', baris: 3, fokus: true, style: 'border-radius:10px' });
    const ok = await alertDialog({
      judul: status === 'Izin' ? 'Ajukan Izin' : 'Ajukan Sakit', ikon: status === 'Izin' ? 'event_note' : 'local_hospital', warnaIkon: warna, lebar: 380, style: 'border-radius:14px',
      isi: [teks(`${p.namaLengkap} · ${tanggal}` + (hadir ? `\nSudah check-in pukul ${ada.jamMasuk ?? '-'}. Jam keluar dicatat sekarang.\nLama kerja: ${Math.floor(lama / 60)} jam ${lama % 60} menit → upah dihitung ${bobot === 1 ? '1 hari penuh' : 'setengah hari'}.` : ''), 'color:#757575;font-size:13px;margin-bottom:16px'), ket],
      aksi: t => [tombol('text', 'Batal', () => t(false)), tombol('elevated', 'Simpan', () => ket.input.value.trim() ? t(true) : snack('Keterangan wajib diisi.'), { bg: warna })],
    });
    if (!ok) return;
    const bobotFinal = hadir ? bobotDariLama(lamaKerja(ada.jamMasuk)) : 0, k = ket.input.value.trim();
    if (hadir) ubahAbsensi(ada.id, { status, keterangan: k, jamKeluar: jamSekarang(), bobotHari: bobotFinal, lemburJam: 0 });
    else tambahAbsensi({ pegawaiId: p.id, tanggal, status, keterangan: k, bobotHari: 0 });
    render(); snack(hadir ? `${p.namaLengkap} ditandai ${status}, upah dihitung ${bobotFinal === 1 ? '1 hari' : 'setengah hari'}.` : `${p.namaLengkap} ditandai ${status}.`);
  }
  async function lembur(p, a) {
    const sudah = a.lemburJam > 0, g = Math.round(p.gajiPerHari * a.bobotHari);
    const ya = await konfirmasi({
      judul: sudah ? 'Batalkan Lembur' : 'Lembur', ikon: 'more_time', warnaIkon: W.purple, style: 'border-radius:14px',
      isi: sudah ? `${p.namaLengkap} sudah ditandai lembur hari ini (gaji x${pengaliLembur} = ${formatRupiah(g * pengaliLembur)}).\n\nBatalkan lembur?`
        : `${p.namaLengkap} · ${a.tanggal}\n\nGaji hari ini ${formatRupiah(g)} menjadi ${formatRupiah(g * pengaliLembur)} (x${pengaliLembur}).\n\nTandai lembur?`,
    }, sudah ? 'Ya, Batalkan' : 'Ya, Lembur', sudah ? W.red : W.purple);
    if (!ya) return;
    setLembur(a.id, sudah ? 0 : 1); render();
    snack(sudah ? `Lembur ${p.namaLengkap} dibatalkan.` : `${p.namaLengkap} lembur, gaji hari ini x${pengaliLembur}.`);
  }

  function render() {
    const hariIni = tglSekarang(), q = s.kata.trim().toLowerCase();
    judulTgl.textContent = `Tanggal: ${hariIni}`;
    const data = semuaPegawai().filter(p => !q || p.namaLengkap.toLowerCase().includes(q) || p.nik.toLowerCase().includes(q));
    if (!data.length) return gantiIsi(daftar, div('.grow.center', s.kata ? `Tidak ada pegawai yang cocok dengan "${s.kata}".` : 'Belum ada data pegawai.'));
    gantiIsi(daftar, div('.panel.simpan-scroll', data.map(p => {
      const a = absensiHariIni(p.id, hariIni), bisaIS = !a || (a.status === 'Hadir' && !a.jamKeluar);
      const w = a && (a.status === 'Hadir' ? W.green : a.status === 'Izin' ? W.orange : W.red);
      let info = null;
      if (a) info = div({ style: 'width:240px;flex:none;font-size:12px;color:#757575' }, a.status === 'Hadir'
        ? [teks(`Masuk: ${a.jamMasuk ?? '-'}\nKeluar: ${a.jamKeluar ?? '-'}${a.lemburJam > 0 ? `\nLembur (gaji x${pengaliLembur})` : ''}`, '', 'pre'), a.keterangan ? teks(a.keterangan, `color:${W.orange};font-weight:600`) : null]
        : teks(`${a.jamMasuk ? `Masuk: ${a.jamMasuk} · Pulang: ${a.jamKeluar ?? '-'}\n` : ''}${a.keterangan || '-'}${a.bobotHari > 0 ? `\nDihitung ${formatAngka(a.bobotHari)} hari` : ''}`, 'max-height:70px;overflow:hidden', 'pre'));
      const bisaKeluar = a && a.status === 'Hadir' && !a.jamKeluar;
      return div('.kotak.row', { style: 'padding:18px;margin-bottom:15px' },
        div('.avatar', { style: 'width:50px;height:50px' }, p.namaLengkap[0]), sp(15),
        div('.grow', teks(p.namaLengkap, 'font-weight:700;font-size:17px', 'ellipsis'), teks(p.nik, '', 'ellipsis abu')),
        a ? [div('.pill', { style: `padding:5px 10px;color:${w};background:${rgba(w, .1)}` }, a.status), sp(12), info] : null,
        sp(16),
        div({ style: 'width:400px;flex:none;display:flex;flex-wrap:wrap;gap:8px' },
          dgTip(tombol('elevated', 'Masuk', !a && sudahJamMasuk() && !sudahJamPulang() ? () => checkIn(p) : null, { ikon: 'login', bg: W.biru }),
            !a && !sudahJamMasuk() ? `Bisa absen masuk mulai pukul ${DB.pengaturan.jamMasuk}` : !a && sudahJamPulang() ? `Waktu absen masuk sudah berakhir (pukul ${DB.pengaturan.jamPulang})` : ''),
          dgTip(tombol('outlined', 'Keluar', bisaKeluar && sudahJamPulang() ? () => checkOut(p) : null, { ikon: 'logout' }),
            bisaKeluar && !sudahJamPulang() ? `Bisa absen keluar mulai pukul ${DB.pengaturan.jamPulang}` : ''),
          tombol('outlined', a?.lemburJam > 0 ? 'Lembur ✓' : 'Lembur', a?.status === 'Hadir' ? () => lembur(p, a) : null, { ikon: 'more_time', warna: W.purple }),
          tombol('outlined', 'Izin', bisaIS ? () => izinSakit(p, 'Izin') : null, { ikon: 'event_note', warna: W.orange }),
          tombol('outlined', 'Sakit', bisaIS ? () => izinSakit(p, 'Sakit') : null, { ikon: 'local_hospital', warna: W.red })));
    })));
  }
  setPewaktu(render, 15000);
  return render;
}
