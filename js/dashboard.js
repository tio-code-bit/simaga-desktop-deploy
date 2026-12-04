/* dashboard.dart (kerangka admin) + pages/dashboard_content.dart */
const MENU_ADMIN = [['Dashboard','dashboard_o'],['Absensi','fingerprint'],['Pegawai','people_o'],['Riwayat','history'],['Gaji & Kasbon','payments_o'],['Pengaturan','settings_o']];

function tampilAdmin() {
  const isi = div('.zoom'), sisi = div({ style: 'display:flex' });
  const buka = i => {
    const state = {};
    setPewaktu(null);
    sisi.replaceChildren(sidebar(MENU_ADMIN, i, buka));
    isi.replaceChildren();
    const halaman = [halDashboard, halAbsensi, halPegawai, halRiwayat, halGaji, halPengaturan][i];
    halaman(isi, state, buka)();
  };
  pasang(div('.shell', sisi, div('.isi-admin', isi)));
  buka(0);
}

function halDashboard(wadah, s, buka) {
  s.rentang = 'minggu';
  const n = new Date(); s.periode = n.getFullYear() * 12 + n.getMonth();
  const root = div('.dash.simpan-scroll');
  wadah.append(root);

  const render = () => {
    const pegawai = semuaPegawai(), ids = new Set(pegawai.map(p => p.id));
    const absensi = semuaAbsensi().filter(a => ids.has(a.pegawaiId));
    const total = pegawai.length, hariIni = tglSekarang();
    const hitung = st => absensi.filter(a => a.tanggal === hariIni && a.status === st).length;
    const hadir = hitung('Hadir'), izin = hitung('Izin'), sakit = hitung('Sakit');
    const persen = (v, t) => t <= 0 ? '0%' : koma1(v * 100 / t) + '%';
    const biru = '#1F6BF2', hijau = '#12B76A', oranye = '#F79009', merah = '#EF4444', abu = '#5B6B8C';

    const stat = (judul, nilai, ket, warna, latar, ikon) => div('.stat', { style: `background:linear-gradient(to bottom right,${latar},#fff);border-color:${rgba(warna, .18)}` },
      div('.batang', [26, 40, 56].map(t => h('i', { style: `height:${t}px;background:${warna}` }))),
      ikon, div('.grow', { style: 'position:relative' }, teks(judul, 'font-size:16px;font-weight:600', 'ellipsis'),
        teks(String(nilai), 'font-size:30px;font-weight:800;line-height:1.15'), teks(ket, `font-size:12.5px;color:${abu}`, 'ellipsis')));
    const bulat = (i, w) => div('.bulat', { style: `background:${w}` }, ic(i, 38));
    const jkartu = (ikon, judul, aksi) => div('.jkartu', ic(ikon, 24), h('span.ellipsis', judul), aksi ? div('.aksi', aksi) : null);
    const titik = (w, d) => h('span.titik', { style: `width:${d}px;height:${d}px;background:${w}` });

    /* ----- grafik garis ----- */
    const sekarang = new Date(), nol = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate());
    const data = { label: [], Hadir: [], Izin: [], Sakit: [] };
    const isiData = (label, depan, cocok) => { data.label.push(label); ['Hadir','Izin','Sakit'].forEach(st => data[st].push(depan ? null : absensi.filter(a => a.status === st && cocok(a)).length)); };
    const perHari = (label, d) => { const k = kunciTgl(d); isiData(label, d > nol, a => a.tanggal === k); };
    if (s.rentang === 'minggu') {
      const geser = (nol.getDay() + 6) % 7;
      ['Sen','Sel','Rab','Kam','Jum','Sab','Min'].forEach((l, i) => perHari(l, new Date(nol.getFullYear(), nol.getMonth(), nol.getDate() - geser + i)));
    } else if (s.rentang === 'bulan') {
      const jml = new Date(nol.getFullYear(), nol.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= jml; i++) perHari(String(i), new Date(nol.getFullYear(), nol.getMonth(), i));
    } else for (let m = 1; m <= 12; m++) isiData(bulanSingkat[m - 1], m > nol.getMonth() + 1, a => dalamBulan(a.tanggal, m, nol.getFullYear()));

    const gambarGaris = (x, w, t) => {
      const L = 40, R = w - 14, T = 24, B = t - 26, aw = R - L, ah = B - T; if (aw <= 0 || ah <= 0) return;
      const maks = Math.max(1, ...['Hadir','Izin','Sakit'].flatMap(k => data[k]).filter(v => v != null));
      const langkahBagus = v => { if (v <= 1) return 1; const p = 10 ** Math.floor(Math.log10(v)); for (const m of p >= 10 ? [1,2,2.5,5,10] : [1,2,5,10]) if (v <= m * p) return m * p; return 10 * p; };
      const langkah = langkahBagus(maks / 5), puncak = langkah * 5;
      for (let i = 0; i <= 5; i++) { const y = B - ah * i / 5; garisH(x, L, R, y, '#E3EAF6'); tulis(x, String(Math.round(langkah * i)), L - 10, y - 8, { warna: abu, rata: 'right' }); }
      const n = data.label.length, X = i => n <= 1 ? (L + R) / 2 : L + 16 + (aw - 32) * i / (n - 1), Y = v => B - ah * v / puncak, detail = n <= 12;
      if (detail) data.Hadir.forEach((v, i) => { if (v == null) return; x.strokeStyle = 'rgba(227,234,246,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(i), T); x.lineTo(X(i), B); x.stroke(); });
      [['Sakit', merah, .10], ['Izin', oranye, .12], ['Hadir', biru, .22]].forEach(([k, warna, alfa]) => {
        const p = data[k].map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!p.length) return;
        if (p.length > 1) {
          const g = x.createLinearGradient(0, T, 0, B); g.addColorStop(0, rgba(warna, alfa)); g.addColorStop(1, rgba(warna, .02));
          x.fillStyle = g; x.beginPath(); x.moveTo(p[0][0], B); p.forEach(q => x.lineTo(...q)); x.lineTo(p.at(-1)[0], B); x.fill();
          x.strokeStyle = warna; x.lineWidth = 2.6; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke();
        }
        if (detail) p.forEach((q, i) => { const akhir = i === p.length - 1; lingkar(x, ...q, 5, akhir ? '#fff' : warna); if (akhir) { x.strokeStyle = warna; x.lineWidth = 2.4; x.beginPath(); x.arc(...q, 5, 0, 7); x.stroke(); } });
      });
      if (detail) data.Hadir.forEach((v, i) => { if (v != null) tulis(x, String(v), X(i), Y(v) - 22, { tebal: 700, warna: '#0B1B3F' }); });
      data.label.forEach((l, i) => { if (detail || i === 0 || (i + 1) % 5 === 0) tulis(x, l, X(i), B + 8, { warna: abu }); });
    };

    const rentang = div({ style: 'display:flex;padding:3px;border:1px solid #E3EAF6;border-radius:10px;background:#fff' },
      [['minggu','Minggu'],['bulan','Bulan'],['tahun','Tahun']].map(([k, t]) => h('button', { type: 'button', style: `padding:8px 18px;border-radius:8px;font-size:13px;font-weight:600;line-height:1.35;${s.rentang === k ? 'background:#1F6BF2;color:#fff' : 'color:#0B1B3F'}`, onclick: () => { s.rentang = k; render(); } }, t)));

    /* ----- komposisi ----- */
    const tot = hadir + izin + sakit;
    const komposisi = div('.kartu', { style: 'flex:40 1 0' }, jkartu('pie_chart_r', 'Komposisi Kehadiran'),
      div('.grow.center', { style: 'overflow:hidden' }, div('.row', { style: 'gap:26px;text-align:left' },
        div({ style: 'width:180px;height:180px;position:relative;flex:none' },
          kanvas(x => donut(x, 90, 90, 70, 40, [hadir, izin, sakit], [biru, oranye, merah], '#E3EAF6'), 'position:absolute;inset:0'),
          div('.center', { style: 'position:absolute;inset:0;flex-direction:column' }, teks(persen(hadir, tot), 'font-size:26px;font-weight:800;line-height:1.35'), teks('Hadir', `color:${abu}`))),
        div([['Hadir', hadir, biru], ['Izin', izin, oranye], ['Sakit', sakit, merah]].map(([nm, v, w]) => div('.row', { style: 'padding:6px 0' }, titik(w, 12), sp(10), teks(nm, 'width:52px'), teks(persen(v, tot), 'width:56px;text-align:right;font-weight:700')))))));

    /* ----- aktivitas terbaru ----- */
    const terbaru = [...absensi].sort((a, b) => (parseTgl(b.tanggal) - parseTgl(a.tanggal)) || b.id - a.id).slice(0, 5);
    const palet = ['#1F6BF2','#12B76A','#F79009','#7A5AF8','#EF4444','#0BA5EC'];
    const kol = (f, ...isi) => div('.row', { style: `flex:${f} 1 0` }, isi);
    const pillStatus = st => {
      const [w, l, i] = st === 'Izin' ? [oranye, '#FFF1DE', 'event_available_r'] : st === 'Sakit' ? [merah, '#FDE8EA', 'add_circle_r'] : [hijau, '#E3F7EF', 'check_circle_r'];
      return div('.row', { style: `gap:5px;padding:3px 10px;border-radius:20px;background:${l};color:${w};font-size:12.5px;font-weight:700;line-height:1.35` }, ic(i, 15), st);
    };
    const aktivitas = div('.kartu.grow', { style: 'padding-bottom:12px' },
      jkartu('bolt_r', 'Aktivitas Terbaru', h('button.row', { type: 'button', style: 'gap:4px;color:#1F6BF2;font-weight:600', onclick: () => buka(3) }, 'Lihat Semua', ic('arrow_forward_r', 16))),
      sp(14),
      div('.row', { style: 'height:34px;flex:none;padding:0 12px;background:#F1F5FC;font-size:13px;font-weight:700' }, kol(5, 'Nama Pegawai'), kol(3, 'Waktu'), kol(3, 'Status')),
      div('.grow.col', terbaru.length ? terbaru.map(a => {
        const nama = cariPegawai(a.pegawaiId)?.namaLengkap ?? 'Tidak diketahui', w = palet[a.pegawaiId % palet.length];
        const inisial = nama.trim().split(/\s+/).slice(0, 2).map(k => k[0].toUpperCase()).join('') || '?';
        return div('.row.grow', { style: 'padding:0 12px;border-bottom:1px solid #EEF2F9' },
          kol(5, div('.avatar', { style: `width:30px;height:30px;font-size:11px;font-weight:700;background:${rgba(w, .15)};color:${w}` }, inisial), sp(12), teks(nama, 'font-weight:600', 'ellipsis grow')),
          kol(3, a.jamMasuk && a.jamMasuk.length >= 5 ? `${a.jamMasuk.slice(0, 5)} WIB` : '-'), kol(3, pillStatus(a.status)));
      }) : div('.grow.center', { style: `color:${abu};font-size:13px` }, 'Belum ada aktivitas.')));

    /* ----- ringkasan gaji ----- */
    const gajiBulan = (bln, thn) => {
      const hari = {}, lembur = {};
      absensi.filter(a => dalamBulan(a.tanggal, bln, thn)).forEach(a => { hari[a.pegawaiId] = (hari[a.pegawaiId] || 0) + a.bobotHari; if (a.lemburJam > 0) lembur[a.pegawaiId] = (lembur[a.pegawaiId] || 0) + a.bobotHari; });
      return Object.entries(hari).reduce((t, [id, hr]) => { const g = cariPegawai(+id).gajiPerHari; return t + Math.round(hr * g) + tambahanLembur(g, lembur[id] || 0); }, 0);
    };
    const nilai = [], label = [];
    for (let k = 5; k >= 0; k--) { const i = s.periode - k, b = i % 12, y = Math.floor(i / 12); nilai.push(gajiBulan(b + 1, y)); label.push(bulanSingkat[b]); }
    const kini = nilai[5], lalu = nilai[4];
    let ubah = teks('Belum ada data bulan lalu', `font-size:13px;color:${abu}`);
    if (lalu > 0) {
      const p = (kini - lalu) * 100 / lalu, w = p >= 0 ? hijau : merah;
      ubah = div('.row', { style: 'font-size:13px;flex-wrap:wrap' }, ic(p >= 0 ? 'arrow_upward_r' : 'arrow_downward_r', 16, w), sp(4), h('b', { style: `color:${w}` }, `${p >= 0 ? '+' : ''}${koma1(p)}%`), sp(5), h('span', { style: `color:${abu}` }, 'dari bulan lalu'));
    }
    const gambarBar = (x, w, t) => {
      const T = 36, B = t - 26, ah = B - T; if (ah <= 0) return;
      const skala = Math.max(...nilai) || 1, slot = w / 6, lb = slot * .62;
      garisH(x, 0, w, B, '#E3EAF6');
      nilai.forEach((v, i) => {
        const akhir = i === 5, cx = slot * i + slot / 2, tg = v <= 0 ? 3 : Math.max(4, ah * v / skala);
        x.fillStyle = akhir ? '#1245B5' : '#5B9BF8'; x.beginPath(); x.roundRect(cx - lb / 2, B - tg, lb, tg, [5, 5, 0, 0]); x.fill();
        tulis(x, label[i], cx, B + 8, { warna: abu });
        if (akhir) {
          const jt = koma1(v / 1e6) + ' jt'; x.font = "700 12px 'Segoe UI', Roboto, Arial";
          const lw = x.measureText(jt).width + 20, kx = Math.min(cx - lw / 2, w - lw), ky = Math.max(0, B - tg - 34);
          x.fillStyle = '#1245B5'; x.beginPath(); x.roundRect(kx, ky, lw, 26, 7); x.fill();
          tulis(x, jt, kx + 10, ky + 6, { tebal: 700, warna: '#fff', rata: 'left' });
        }
      });
    };
    const pilihan = Array.from({ length: 12 }, (_, i) => { const v = sekarang.getFullYear() * 12 + sekarang.getMonth() - i; return [v, `${namaBulan[v % 12]} ${Math.floor(v / 12)}`]; });
    const gaji = div('.kartu.grow', jkartu('account_balance_wallet_r', 'Ringkasan Gaji',
        dropdown(pilihan, s.periode, v => { s.periode = v; render(); }, 'min-height:36px;height:36px;padding:0 8px 0 12px;border:1px solid #E3EAF6;border-radius:8px;font-weight:600;color:#0B1B3F;background:#fff')),
      sp(14), div('.grow', { style: 'display:flex;gap:12px' },
        div({ style: 'flex:1 1 0;min-width:0;padding-top:14px' }, teks('Total gaji bulan ini', `color:${abu}`), sp(6), teks(formatRupiah(kini), 'font-size:30px;font-weight:800;line-height:1.35', 'ellipsis'), sp(8), ubah),
        div('.col', { style: 'flex:1 1 0' }, kanvas(gambarBar))));

    gantiIsi(root,
      div('.baris', { style: 'height:128px' },
        stat('Total Pegawai', total, 'Pegawai terdaftar', biru, '#E8EFFD', ic('groups_r', 54, biru)),
        stat('Hadir Hari Ini', hadir, `${persen(hadir, total)} dari total pegawai`, hijau, '#E3F7EF', bulat('check_r', hijau)),
        stat('Izin', izin, `${persen(izin, total)} dari total pegawai`, oranye, '#FEF1E1', ic('edit_calendar_r', 50, oranye)),
        stat('Sakit', sakit, `${persen(sakit, total)} dari total pegawai`, merah, '#FDE8EC', bulat('add_r', merah))),
      div('.baris', { style: 'height:330px' },
        div('.kartu', { style: 'flex:60 1 0' }, jkartu('bar_chart_r', 'Statistik Kehadiran', rentang), sp(10),
          div('.row', { style: `justify-content:center;gap:22px;font-size:13px;color:${abu}` }, [['Hadir', biru], ['Izin', oranye], ['Sakit', merah]].map(([t, w]) => div('.row', { style: 'gap:6px' }, titik(w, 11), t))),
          sp(6), kanvas(gambarGaris)),
        komposisi),
      div('.baris', { style: 'height:300px' }, aktivitas, gaji));
  };
  return render;
}
