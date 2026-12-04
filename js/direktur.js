/* direktur.dart — Dashboard Direktur (hanya melihat) */
const MENU_DIR = [['Dashboard','home_r'],['Monitoring Pegawai','groups_r'],['Monitoring Absensi','calendar_month_r'],['Monitoring Gaji & Kasbon','account_balance_wallet_r'],['Laporan','bar_chart_r'],['Aktivitas Admin','history_r'],['Profil','person_r']];
const DT = '#0F4194', DBIRU = '#1668E3', DOR = '#FF9F1C', DHJ = '#16A34A', DUNGU = '#7C4DDB', NAVY = '#0B1B3F', ABU = '#5B6B8C';
const bulanMundur = i => { const n = new Date(), d = new Date(n.getFullYear(), n.getMonth() - i, 1); return { bulan: d.getMonth() + 1, tahun: d.getFullYear() }; };
function gajiBulanDir(bln, thn) {
  return DB.absensi.filter(a => dalamBulan(a.tanggal, bln, thn)).reduce((t, a) => {
    const g = cariPegawai(a.pegawaiId)?.gajiPerHari ?? 0;
    return t + Math.round(g * a.bobotHari) + (a.lemburJam > 0 ? tambahanLembur(g, a.bobotHari) : 0);
  }, 0);
}
const namaD = id => cariPegawai(id)?.namaLengkap ?? 'Pegawai';
const waktuPendek = d => `${dua(d.getHours())}:${dua(d.getMinutes())}`;

/* FittedBox(fit: BoxFit.scaleDown): kecilkan huruf sampai nilainya muat */
function muat(el) {
  requestAnimationFrame(() => {
    for (let f = 24; f > 8 && el.scrollWidth > el.clientWidth; f -= .5) el.style.fontSize = f + 'px';
  });
  return el;
}

function tampilDirektur() {
  const s = { menu: 0, grafik: 12 };
  const sisi = div({ style: 'display:flex' }), konten = div('.dir-konten');
  let render, pengamat;
  const buka = i => {
    pengamat?.disconnect();
    s.menu = i; Object.assign(s, { kata: '', status: 'Semua', mundur: 0, kategori: 'Semua' });
    sisi.replaceChildren(sidebar(MENU_DIR, i, buka, true));
    konten.replaceChildren();
    render = [dirDashboard, dirPegawai, dirAbsensi, dirGaji, dirLaporan, dirAktivitas, dirProfil][i](konten, s, buka);
    render();
    if (i === 0) { let t = konten.clientHeight, l = konten.clientWidth; pengamat = new ResizeObserver(() => { if (konten.clientHeight !== t || konten.clientWidth !== l) { t = konten.clientHeight; l = konten.clientWidth; render(); } }); pengamat.observe(konten); }
  };
  pasang(div('.shell', sisi, div('.dir-isi', konten,
    h('footer.footer', ic('info_r', 15), sp(8), `${kNamaApp}   |  ${kNamaPerusahaanSlip}`, div('.grow'), ic('verified_user_r', 15), sp(6), 'Sistem Informasi Manajemen Kepegawaian'))));
  buka(0);
  setPewaktu(() => { if (s.menu !== 6) render(); }, 30000);
}

const dpanel = (judul, ikon, aksi, flex, ...anak) => div('.dkartu.dpanel', { style: `flex:${flex} 1 0` }, h('header', ic(ikon, 20), h('span.ellipsis', judul), aksi ? div('.aksi', aksi) : null), anak);
const lihatSemua = fn => h('button.lihat', { type: 'button', onclick: fn }, 'Lihat Semua', ic('arrow_forward_r', 14));

function dirDashboard(wadah, s, buka) {
  const root = div('.grow.scroll.simpan-scroll', { style: 'padding:16px 24px' }); wadah.append(root);
  const render = () => {
    const tersedia = wadah.clientHeight - 236, tGrafik = Math.max(240, tersedia * .56), tBawah = Math.max(200, tersedia - tGrafik);
    const sek = new Date(), tgl = tglSekarang(), hariIni = DB.absensi.filter(a => a.tanggal === tgl), total = DB.pegawai.length;
    const c = st => hariIni.filter(a => a.status === st).length, hadir = c('Hadir'), izin = c('Izin'), sakit = c('Sakit');
    const tidak = Math.max(0, total - hadir), belum = Math.max(0, total - hadir - izin - sakit);
    const pct = v => total === 0 ? '0,0%' : koma1(v * 100 / total) + '%';
    const gIni = gajiBulanDir(sek.getMonth() + 1, sek.getFullYear()), bl = bulanMundur(1), gLalu = gajiBulanDir(bl.bulan, bl.tahun);
    const pill = (t, bg, fg) => h('span', { style: `padding:3px 8px;border-radius:20px;background:${bg};color:${fg};font-weight:800;font-size:11px;white-space:nowrap;flex:none` }, t);
    let badge = null;
    if (gLalu > 0) { const d = (gIni - gLalu) * 100 / gLalu, naik = d >= 0; badge = pill(`${naik ? '↑ +' : '↓ '}${d.toFixed(0)}%`, naik ? '#DDF5E5' : '#FDE2E2', naik ? DHJ : W.red); }
    const stat = (ikon, w1, w2, judul, nilai, sub, bdg) => div('.dkartu.row.grow', { style: 'padding:10px 12px;gap:12px' },
      div('.center', { style: `width:56px;height:56px;flex:none;border-radius:16px;color:#fff;background:linear-gradient(to bottom right,${w1},${w2})` }, ic(ikon, 32)),
      div('.grow', teks(judul, 'font-size:12.5px;font-weight:800', 'ellipsis'), div('.row', { style: 'gap:6px' }, muat(teks(nilai, 'font-size:24px;line-height:1.2;font-weight:800;white-space:nowrap;overflow:hidden;min-width:0')), bdg), teks(sub, 'font-size:11px', 'ellipsis')));

    const label = [], dh = [], dtk = [];
    for (let i = s.grafik - 1; i >= 0; i--) {
      const b = bulanMundur(i), a = DB.absensi.filter(x => dalamBulan(x.tanggal, b.bulan, b.tahun)), n = new Set(a.map(x => x.tanggal)).size;
      const rata = n ? a.filter(x => x.status === 'Hadir').length / n : null;
      label.push(bulanSingkat[b.bulan - 1]); dh.push(rata); dtk.push(rata == null ? null : Math.max(0, total - rata));
    }
    const grafik = (x, w, t) => {
      const kiri = 38, kanan = 14, atas = 22, bawah = 26, lb = w - kiri - kanan, tg = t - atas - bawah; if (lb <= 0 || tg <= 0) return;
      const tot = Math.max(total, 1); let langkah = 1; for (const p of [1,2,5,10,20,25,50,100,200,500]) { langkah = p; if (tot / p <= 5) break; }
      const puncak = Math.max(Math.ceil(tot / langkah) * langkah, langkah), n = label.length;
      const X = i => kiri + lb * (i + .5) / n, Y = v => atas + tg - v / puncak * tg;
      for (let v = 0; v <= puncak; v += langkah) { garisH(x, kiri, w - kanan, Y(v), '#E3EAF6'); tulis(x, String(v), kiri - 8, Y(v) - 7, { warna: NAVY, rata: 'right' }); }
      label.forEach((l, i) => tulis(x, l, X(i), t - bawah + 6, { warna: NAVY }));
      [[dh, DBIRU, true], [dtk, DOR, false]].forEach(([data, warna, isi]) => {
        const seg = []; let cur = [];
        data.forEach((v, i) => { if (v == null) { if (cur.length) seg.push(cur); cur = []; } else cur.push([X(i), Y(v)]); }); if (cur.length) seg.push(cur);
        seg.forEach(p => {
          if (isi) { const g = x.createLinearGradient(0, atas, 0, atas + tg); g.addColorStop(0, rgba(warna, .18)); g.addColorStop(1, rgba(warna, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(p[0][0], Y(0)); p.forEach(q => x.lineTo(...q)); x.lineTo(p.at(-1)[0], Y(0)); x.fill(); }
          x.strokeStyle = warna; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke();
        });
        data.forEach((v, i) => { if (v == null) return; lingkar(x, X(i), Y(v), 5.5, '#fff'); lingkar(x, X(i), Y(v), 4.2, warna); tulis(x, String(Math.round(v)), X(i), Y(v) - 20, { tebal: 700, warna: warna === DBIRU ? NAVY : warna }); });
      });
    };
    const legenda = (w, t) => div('.row', { style: 'gap:8px' }, h('span.titik', { style: `width:12px;height:12px;background:${w}` }), t);
    const rentang = dropdown([[6, '6 Bulan Terakhir'], [12, '12 Bulan Terakhir']], s.grafik, v => { s.grafik = v; render(); }, `background:rgba(255,255,255,.9);border-radius:20px;padding:0 6px 0 12px;color:${ABU};font-size:12px;font-weight:400;min-height:26px`);

    /* status hari ini */
    const sisiD = Math.max(80, Math.min(tGrafik - 42 - 24, (wadah.clientWidth - 48 - 14) * 3 / 8 * .48));
    const pr = v => total === 0 ? '0%' : koma1(v * 100 / total) + '%';
    const status = div('.grow.row', { style: 'padding:12px;gap:14px' },
      div({ style: `width:${sisiD}px;height:${sisiD}px;flex:none;position:relative` },
        kanvas(x => donut(x, sisiD / 2, sisiD / 2, (sisiD - 24) / 2, 24, [hadir, izin, sakit, belum], [DBIRU, DOR, DUNGU, '#B4BDD0'], '#DCE6F7'), 'position:absolute;inset:0'),
        div('.center', { style: 'position:absolute;inset:0;flex-direction:column;line-height:1.35' }, teks(String(total), 'font-size:24px;font-weight:800'), teks('Pegawai', 'font-size:12px;font-weight:700'))),
      div('.grow', [[DBIRU, 'Hadir', hadir], [DOR, 'Izin', izin], [DUNGU, 'Sakit', sakit], ['#B4BDD0', 'Belum absen', belum]].map(([w, nm, v]) => div('.row', { style: 'padding:4px 0;gap:8px' }, h('span.titik', { style: `width:11px;height:11px;background:${w}` }), teks(`${nm} (${pr(v)})`, 'font-size:12.5px', 'ellipsis grow'), h('b', String(v))))));

    /* aktivitas */
    const akt = DB.aktivitas.slice(0, 8);
    const daftarAkt = akt.length ? div('.grow.scroll.simpan-scroll', { style: 'padding:4px 14px' }, akt.map((a, i) => {
      const w = a.waktu, lbl = kunciTgl(w) === tgl ? waktuPendek(w) : `${dua(w.getDate())}/${dua(w.getMonth() + 1)} ${waktuPendek(w)}`;
      return div('.row', { style: `padding:7px 0;${i ? 'border-top:1px solid #CAC4D0' : ''}` }, teks(lbl, `width:84px;flex:none;color:${ABU};font-size:12px`), h('span', { style: `padding:2px 7px;border-radius:8px;background:#EAF1FD;color:${DT};font-size:11px;font-weight:700` }, a.kategori), sp(10), teks(a.detail, 'font-size:13px', 'ellipsis grow'));
    })) : div('.grow.center', { style: `color:${ABU};font-size:13px` }, 'Belum ada aktivitas admin tercatat');

    /* kasbon */
    const per = {}; DB.kasbon.filter(k => !k.lunas).forEach(k => per[k.pegawaiId] = (per[k.pegawaiId] || 0) + k.jumlah);
    const urut = Object.entries(per).sort((a, b) => b[1] - a[1]);
    const kas = urut.length ? [teks(`Total belum lunas: ${formatRupiah(urut.reduce((t, x) => t + x[1], 0))}`, 'background:#EAF1FD;padding:8px 14px;font-weight:800;font-size:13px;flex:none'),
      div('.grow.scroll.simpan-scroll', urut.map(([id, v], i) => div('.row', { style: `padding:8px 14px;font-size:13px;${i ? 'border-top:1px solid #CAC4D0' : ''}` }, teks(namaD(+id), '', 'ellipsis grow'), h('b', formatRupiah(v)))))]
      : div('.grow.center', { style: `color:${ABU};font-size:13px` }, 'Tidak ada kasbon belum lunas');

    const chip = (isi, a) => div('.row', { style: `padding:8px 14px;border-radius:14px;background:rgba(255,255,255,${a});gap:10px;line-height:1.35` }, isi);
    const hariNama = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][sek.getDay()];
    gantiIsi(root,
      div('.row', div('.grow', teks('Dashboard Direktur', 'font-size:28px;font-weight:800;line-height:1.35;letter-spacing:0'), teks('Monitoring dan evaluasi kinerja perusahaan')),
        chip([div('.center', { style: `width:40px;height:40px;border-radius:50%;background:${DT};color:#fff` }, ic('person_r', 26)), div(teks('Direktur', 'font-weight:800'), teks('Selamat datang, Bapak Direktur', 'font-size:11.5px'))], .7), sp(12),
        chip([ic('calendar_month_r', 30, DT), div(teks(`${dua(sek.getDate())} ${namaBulan[sek.getMonth()]} ${sek.getFullYear()}`, 'font-weight:800'), teks(`${hariNama}, ${waktuPendek(sek)} WIB`, 'font-size:11.5px'))], .85)),
      sp(16),
      div({ style: 'display:flex;gap:14px;height:92px' },
        stat('groups_r', '#2F8BFF', '#1456D9', 'Total Pegawai', String(total), 'Pegawai terdaftar'),
        stat('check_r', '#2DBE60', '#138A3E', 'Hadir Hari Ini', String(hadir), `dari ${total} pegawai`, pill(pct(hadir), '#DDF5E5', DHJ)),
        stat('event_busy_r', '#FFB13B', '#F58A07', 'Tidak Hadir', String(tidak), `dari ${total} pegawai`, pill(pct(tidak), '#FFEBD0', '#E07B00')),
        stat('payments_r', '#9B6BFF', '#6A3FD0', 'Gaji Bulan Ini', formatRupiah(gIni), `${namaBulan[sek.getMonth()]} ${sek.getFullYear()}`, badge)),
      sp(16),
      div({ style: `display:flex;gap:14px;height:${tGrafik}px` },
        dpanel('Grafik Kehadiran Pegawai', 'bar_chart_r', rentang, 5, div('.col.grow', { style: 'padding:10px 14px' }, div('.row', { style: 'justify-content:center;gap:28px' }, legenda(DBIRU, 'Hadir'), legenda(DOR, 'Tidak Hadir')), sp(4), kanvas(grafik))),
        dpanel('Status Pegawai Hari Ini', 'pie_chart_r', null, 3, status)),
      sp(16),
      div({ style: `display:flex;gap:14px;height:${tBawah}px` },
        dpanel('Aktivitas Admin Terbaru', 'history_r', lihatSemua(() => buka(5)), 5, daftarAkt),
        dpanel('Kasbon Belum Lunas', 'account_balance_wallet_r', lihatSemua(() => buka(3)), 3, kas)));
  };
  return render;
}

/* ---------- kerangka halaman monitoring ---------- */
function kerangka(wadah, judul, aksi) {
  const sub = div({ style: 'font-size:13.5px' }), isi = div('.dkartu.col.grow', { style: 'overflow:hidden' });
  wadah.append(div('.col.grow', { style: 'padding:16px 24px' },
    div('.row', { style: 'gap:12px;flex:none' }, div('.grow', teks(judul, 'font-size:26px;font-weight:800;line-height:1.35;letter-spacing:0'), sub), aksi),
    sp(16), isi));
  return { sub, isi };
}
function tabel(isi, kolomT, baris) {
  gantiIsi(isi, baris.length ? div('.grow.scroll.simpan-scroll', h('table.data', h('thead', h('tr', kolomT.map(k => h('th', k)))), h('tbody', baris.map(r => h('tr', r.map(c => h('td', c)))))))
    : div('.grow.center', { style: `color:${ABU}` }, 'Tidak ada data'));
}
const cariDir = (hint, s, onUbah) => kolom({ hint, ikon: 'search_r', value: s.kata, style: 'width:280px;flex:none;border-color:transparent;border-radius:12px;background:#fff;min-height:40px', onInput: v => { s.kata = v; onUbah(); } });
function pilihDir(ambil) {
  const w = div();
  w.segar = () => { const [p, v, fn] = ambil(); w.replaceChildren(dropdown(p, v, fn, 'background:#fff;border-radius:12px;padding:0 12px;font-size:16px;gap:12px')); };
  return w;
}

function dirPegawai(wadah, s) {
  let r;
  const k = kerangka(wadah, 'Monitoring Pegawai', cariDir('Cari nama, NIK, jabatan', s, () => r()));
  return r = () => {
    const q = s.kata.trim().toLowerCase(), semua = semuaPegawai();
    const d = semua.filter(p => !q || [p.namaLengkap, p.nik, p.jabatan].some(x => x.toLowerCase().includes(q)));
    k.sub.textContent = `${semua.length} pegawai terdaftar`;
    tabel(k.isi, ['No','Nama','NIK','Jabatan','Gaji / Hari','Status Sertifikat'], d.map((p, i) => [String(i + 1), p.namaLengkap, p.nik, p.jabatan || '-', formatRupiah(p.gajiPerHari), p.status || '-']));
  };
}
function dirAbsensi(wadah, s) {
  let r;
  const pil = pilihDir(() => [[['Semua','Semua Status'],['Hadir','Hadir'],['Izin','Izin'],['Sakit','Sakit']], s.status, v => { s.status = v; r(); }]);
  const k = kerangka(wadah, 'Monitoring Absensi', [pil, cariDir('Cari nama pegawai', s, () => r())]);
  return r = () => {
    pil.segar(); const q = s.kata.trim().toLowerCase();
    const d = semuaAbsensi().filter(a => (s.status === 'Semua' || a.status === s.status) && (!q || namaD(a.pegawaiId).toLowerCase().includes(q))).sort((a, b) => parseTgl(b.tanggal) - parseTgl(a.tanggal));
    k.sub.textContent = `${d.length} catatan absensi`;
    tabel(k.isi, ['Tanggal','Nama','Masuk','Keluar','Status','Keterangan'], d.map(a => [a.tanggal, namaD(a.pegawaiId), a.jamMasuk ?? '-', a.jamKeluar ?? '-', a.lemburJam > 0 ? `${a.status} (Lembur)` : a.status, a.keterangan || '-']));
  };
}
function dirGaji(wadah, s) {
  let r;
  const pil = pilihDir(() => [Array.from({ length: 12 }, (_, i) => { const b = bulanMundur(i); return [i, `${namaBulan[b.bulan - 1]} ${b.tahun}`]; }), s.mundur, v => { s.mundur = v; r(); }]);
  const k = kerangka(wadah, 'Monitoring Gaji & Kasbon', pil);
  return r = () => {
    pil.segar(); const b = bulanMundur(s.mundur);
    k.sub.textContent = `Periode ${namaBulan[b.bulan - 1]} ${b.tahun} · Total gaji kotor ${formatRupiah(gajiBulanDir(b.bulan, b.tahun))}`;
    tabel(k.isi, ['Nama','Hari Kerja','Hari Lembur','Gaji Kotor','Kasbon Belum Lunas'], semuaPegawai().map(p => {
      const a = DB.absensi.filter(x => x.pegawaiId === p.id && dalamBulan(x.tanggal, b.bulan, b.tahun));
      const hari = a.reduce((t, x) => t + x.bobotHari, 0), lm = a.filter(x => x.lemburJam > 0).reduce((t, x) => t + x.bobotHari, 0);
      const kas = DB.kasbon.filter(x => x.pegawaiId === p.id && !x.lunas && dalamBulan(x.tanggal, b.bulan, b.tahun)).reduce((t, x) => t + x.jumlah, 0);
      return [p.namaLengkap, formatAngka(hari), formatAngka(lm), formatRupiah(Math.round(hari * p.gajiPerHari) + tambahanLembur(p.gajiPerHari, lm)), formatRupiah(kas)];
    }));
  };
}
function dirLaporan(wadah) {
  const k = kerangka(wadah, 'Laporan');
  return () => {
    k.sub.textContent = 'Rekap bulanan 12 bulan terakhir';
    tabel(k.isi, ['Bulan','Hadir','Izin','Sakit','Total Gaji Kotor','Total Kasbon'], Array.from({ length: 12 }, (_, i) => {
      const b = bulanMundur(i), a = DB.absensi.filter(x => dalamBulan(x.tanggal, b.bulan, b.tahun)), c = st => String(a.filter(x => x.status === st).length);
      return [`${namaBulan[b.bulan - 1]} ${b.tahun}`, c('Hadir'), c('Izin'), c('Sakit'), formatRupiah(gajiBulanDir(b.bulan, b.tahun)), formatRupiah(DB.kasbon.filter(x => dalamBulan(x.tanggal, b.bulan, b.tahun)).reduce((t, x) => t + x.jumlah, 0))];
    }));
  };
}
function dirAktivitas(wadah, s) {
  let r;
  const semua = () => ['Semua', ...new Set(DB.aktivitas.slice(0, 300).map(a => a.kategori))];
  const pil = pilihDir(() => [semua().map(x => [x, x]), s.kategori, v => { s.kategori = v; r(); }]);
  const k = kerangka(wadah, 'Aktivitas Admin', pil);
  return r = () => {
    pil.segar(); const d = DB.aktivitas.slice(0, 300).filter(a => s.kategori === 'Semua' || a.kategori === s.kategori);
    k.sub.textContent = `${d.length} aktivitas tercatat`;
    tabel(k.isi, ['Tanggal','Jam','Pengguna','Kategori','Aktivitas'], d.map(a => { const w = a.waktu; return [`${dua(w.getDate())}/${dua(w.getMonth() + 1)}/${w.getFullYear()}`, `${waktuPendek(w)}:${dua(w.getSeconds())}`, a.pengguna, a.kategori, a.detail]; }));
  };
}
function dirProfil(wadah) {
  const k = kerangka(wadah, 'Profil');
  k.sub.textContent = `Akun Direktur ${kNamaPerusahaanSlip}`;
  const f = ['Sandi lama','Sandi baru','Ulangi sandi baru'].map(l => kolom({ label: l, type: 'password', style: 'border-radius:10px;margin-bottom:14px' }));
  const pesan = div();
  const tampil = (ok, t) => { pesan.textContent = t; pesan.style.cssText = `margin-bottom:12px;color:${ok ? DHJ : W.red}`; };
  const simpan = () => {
    const [lama, baru, ulang] = f.map(x => x.input.value);
    if (baru.length < 6) return tampil(false, 'Sandi baru minimal 6 karakter.');
    if (baru !== ulang) return tampil(false, 'Konfirmasi sandi tidak sama.');
    const ok = gantiPassword('direktur', lama, baru);
    tampil(ok, ok ? 'Sandi berhasil diganti.' : 'Sandi lama salah.');
    if (ok) f.forEach(x => x.set(''));
  };
  k.isi.append(div('.grow.scroll', { style: 'padding:28px' }, div({ style: 'width:420px;max-width:100%' },
    div('.row', { style: 'gap:16px' }, div('.center', { style: `width:64px;height:64px;border-radius:50%;background:${DT};color:#fff` }, ic('person_r', 40)), div(teks('Direktur', 'font-size:20px;font-weight:800'), teks('Username: direktur', `color:${ABU}`))),
    sp(28), teks('Ganti Sandi', 'font-size:18px;font-weight:800'), sp(14), f, pesan,
    tombol('elevated', 'Simpan', simpan, { bg: DT, style: 'min-height:44px;padding:0 28px;' }))));
  return () => {};
}
