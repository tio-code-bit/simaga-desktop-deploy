/* pages/riwayat_page.dart */
function halRiwayat(wadah, s) {
  s.kata = ''; s.hal = 0;
  const root = div('.page'), bawah = div('.col.grow');
  wadah.append(root);
  const namaR = id => cariPegawai(id)?.namaLengkap ?? 'Tidak diketahui';
  const tanggalUnik = () => [...new Set(semuaAbsensi().map(a => a.tanggal))].sort((a, b) => parseTgl(b) - parseTgl(a));

  function render() {
    const tgl = tanggalUnik();
    s.hal = Math.max(0, Math.min(s.hal, tgl.length - 1));
    const aktif = tgl[s.hal], q = s.kata.trim().toLowerCase();
    let data = semuaAbsensi().filter(a => a.tanggal === aktif);
    if (q) data = data.filter(a => namaR(a.pegawaiId).toLowerCase().includes(q));
    gantiIsi(bawah,
      div('.row', { style: 'gap:14px;flex:none' },
        div('.row', { style: 'background:#fff;border:1px solid #E0E0E0;border-radius:10px;padding:0 2px;min-height:34px' },
          tombolIkon('chevron_left', s.hal < tgl.length - 1 ? () => { s.hal++; render(); } : null, { tip: 'Tanggal lebih lama' }),
          div('.row', { style: 'padding:0 6px;gap:8px;font-weight:600' }, ic('calendar_today_o', 16), aktif),
          tombolIkon('chevron_right', s.hal > 0 ? () => { s.hal--; render(); } : null, { tip: 'Tanggal lebih baru' })),
        teks(`Hari ${s.hal + 1} dari ${tgl.length}`, 'font-size:13px', 'abu')),
      sp(18),
      data.length ? div('.panel.simpan-scroll', data.map(a => {
        const [w, i] = a.status === 'Izin' ? [W.orange, 'event_note'] : a.status === 'Sakit' ? [W.red, 'local_hospital'] : [W.green, 'access_time'];
        return div('.tile', { style: 'background:#F7F2FA;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.2);margin-bottom:10px' }, ic(i, 24, w),
          div('.grow', teks(namaR(a.pegawaiId), 'font-weight:700', 't'), teks(a.status === 'Hadir'
            ? `Masuk: ${a.jamMasuk ?? '-'} | Keluar: ${a.jamKeluar ?? '-'}${a.lemburJam > 0 ? ` | Lembur (gaji x${pengaliLembur})` : ''}`
            : `${a.keterangan || 'Tidak ada keterangan'}${a.bobotHari > 0 ? ` | Dihitung ${formatAngka(a.bobotHari)} hari` : ''}`, '', 's')),
          div({ style: `border:1px solid #CAC4D0;border-radius:8px;padding:5px 16px;font-weight:600;color:${w};background:${rgba(w, .1)}` }, a.status));
      })) : div('.panel.center', s.kata ? `Tidak ada hasil untuk "${s.kata}" pada tanggal ini.` : 'Tidak ada data pada tanggal ini.'));
  }

  if (!tanggalUnik().length) {
    root.append(h('h1', 'Riwayat Absensi'), sp(25), div('.grow.center', { style: 'font-size:16px' }, 'Belum ada data absensi.'));
    return () => {};
  }
  root.append(h('h1', 'Riwayat Absensi'), sp(18), kolomCari('Cari nama pegawai...', s, 'kata', () => render()), sp(18), bawah);
  return render;
}
