/* pages/gaji_page.dart + utils/slip_gaji_pdf.dart */
function halGaji(wadah, s) {
  const n = new Date(); s.kata = ''; s.bulan = n.getMonth() + 1; s.tahun = n.getFullYear();
  const filter = div({ style: 'display:flex;gap:10px' }), daftar = div('.col.grow');
  wadah.append(div('.page', h('h1', 'Gaji & Kasbon'), sp(8),
    div('.abu', 'Gaji dihitung dari hari kerja dikali gaji per hari, ditambah tambahan lembur (gaji hari lembur x2), dikurangi kasbon pada periode terpilih.'), sp(18),
    div('.row', div('.grow', kolomCari('Cari nama atau NIK pegawai...', s, 'kata', () => render())), sp(14), filter), sp(20), daftar));

  const absPeriode = id => DB.absensi.filter(a => a.pegawaiId === id && dalamBulan(a.tanggal, s.bulan, s.tahun));
  const kasbonPeriode = id => semuaKasbon().filter(k => k.pegawaiId === id && dalamBulan(k.tanggal, s.bulan, s.tahun)).sort((a, b) => parseTgl(b.tanggal) - parseTgl(a.tanggal));
  function hitung(p) {
    const a = absPeriode(p.id), hari = a.reduce((t, x) => t + x.bobotHari, 0), hariLembur = a.filter(x => x.lemburJam > 0).reduce((t, x) => t + x.bobotHari, 0);
    const upah = tambahanLembur(p.gajiPerHari, hariLembur), kotor = Math.round(hari * p.gajiPerHari) + upah;
    const kasbon = kasbonPeriode(p.id), potong = kasbon.filter(k => !k.lunas).reduce((t, k) => t + k.jumlah, 0);
    return { hari, hariLembur, upah, kotor, kasbon, potong, bersih: kotor - potong };
  }

  async function tambahKasbon(p) {
    let tgl = new Date();
    const jumlah = kolom({ label: 'Jumlah Kasbon (Rp) *', hint: 'Contoh: 100000', ikon: 'payments_o', angka: true, fokus: true, style: 'border-radius:10px' });
    const t = kolom({ label: 'Tanggal', ikon: 'calendar_today_o', value: kunciTgl(tgl), style: 'border-radius:10px', onTap: async () => { const d = await pilihTanggal(tgl, 2020, 2100); if (d) { tgl = d; t.set(kunciTgl(d)); } } });
    const ket = kolom({ label: 'Keterangan (opsional)', baris: 2, style: 'border-radius:10px' });
    const ok = await alertDialog({ judul: 'Tambah Kasbon', ikon: 'money_off', warnaIkon: W.orange, lebar: 380, style: 'border-radius:14px',
      isi: [teks(p.namaLengkap, 'font-size:13px;margin-bottom:16px', 'abu'), jumlah, sp(14), t, sp(14), ket],
      aksi: tt => [tombol('text', 'Batal', () => tt(false)), tombol('elevated', 'Simpan', () => +jumlah.input.value > 0 ? tt(true) : snack('Jumlah kasbon tidak valid.'), { bg: W.orange })] });
    if (!ok) return;
    const j = +jumlah.input.value;
    tambahDataKasbon({ pegawaiId: p.id, tanggal: kunciTgl(tgl), jumlah: j, keterangan: ket.input.value.trim() || null });
    render(); snack(`Kasbon ${formatRupiah(j)} untuk ${p.namaLengkap} berhasil dicatat.`);
  }

  function riwayatKasbon(p) {
    const lokal = semuaKasbon().filter(k => k.pegawaiId === p.id).sort((a, b) => parseTgl(b.tanggal) - parseTgl(a.tanggal));
    dialog(tutup => {
      const isi = div('.col.grow');
      const gambar = () => {
        const total = lokal.reduce((t, k) => t + k.jumlah, 0), belum = lokal.filter(k => !k.lunas).reduce((t, k) => t + k.jumlah, 0);
        isi.replaceChildren(
          div('.row', { style: 'padding:12px 20px;background:rgba(255,152,0,.08);flex:none' }, ic('money_off', 18, W.orange), sp(8), h('span', { style: 'color:#616161;white-space:pre' }, 'Total: '), h('b', { style: `color:${W.orange}` }, formatRupiah(total)), div('.grow'), h('span', { style: 'color:#616161;white-space:pre' }, 'Belum lunas: '), h('b', { style: `color:${W.red}` }, formatRupiah(belum))),
          lokal.length ? div('.grow.scroll', { style: 'padding:16px' }, lokal.map((k, i) => {
            const w = k.lunas ? W.green : W.red;
            const ubah = async () => {
              const baru = !k.lunas;
              const ya = await alertDialog({ judul: baru ? 'Tandai Lunas?' : 'Ubah ke Belum Lunas?',
                isi: baru ? `Kasbon ${formatRupiah(k.jumlah)} (${k.tanggal}) akan ditandai LUNAS dan tidak dipotong lagi dari slip gaji.` : `Kasbon ${formatRupiah(k.jumlah)} (${k.tanggal}) akan dikembalikan ke BELUM LUNAS dan akan dipotong dari slip gaji.`,
                aksi: t => [tombol('text', 'Batal', () => t(false)), tombol('elevated', baru ? 'Ya, Lunas' : 'Ya, Belum Lunas', () => t(true))] });
              if (!ya) return;
              ubahStatusKasbon(k.id, baru); k.lunas = baru; gambar(); render();
            };
            return div('.tile', { style: i ? 'border-top:1px solid #CAC4D0' : '' }, ic('money_off', 24, W.orange),
              div('.grow', teks(formatRupiah(k.jumlah), 'font-weight:700', 't'), teks(k.keterangan ? `${k.tanggal} · ${k.keterangan}` : k.tanggal, '', 's')),
              h('button.row', { type: 'button', onclick: ubah, style: `gap:6px;padding:6px 12px;border-radius:20px;font-size:12px;font-weight:600;color:${w};background:${rgba(w, .1)}` }, ic(k.lunas ? 'check_circle' : 'pending_o', 16), k.lunas ? 'Lunas' : 'Belum Lunas'));
          })) : div('.grow.center', 'Belum ada kasbon.'));
      };
      gambar();
      return [div('.row', { style: `padding:20px;background:${W.biru};color:#fff;flex:none` }, div('.grow', teks('Riwayat Kasbon', 'font-weight:700;font-size:16px'), sp(2), teks(p.namaLengkap, 'font-size:13px;color:rgba(255,255,255,.7)')), tombolIkon('close', () => tutup(), { warna: '#fff' })), isi];
    }, { style: 'width:480px;height:520px;border-radius:16px' });
  }

  /* ---------- slip gaji ---------- */
  function isiSlip(p) {
    const c = hitung(p), b = [];
    const baris = (l, v, tebal) => b.push(['baris', l, v, tebal]), garis = t => b.push(['garis', t]), bagian = t => b.push(['bagian', t]);
    garis(1.2); baris('Nama', p.namaLengkap); baris('NIK', p.nik); baris('Tanggal Cetak', tglSekarang()); garis(.5);
    bagian('PENDAPATAN'); baris('Hari Kerja', `${formatAngka(c.hari)} hari`); baris('Gaji per Hari', formatRupiah(p.gajiPerHari));
    if (c.hariLembur > 0) baris(`Lembur (${formatAngka(c.hariLembur)} hari, gaji x${pengaliLembur})`, formatRupiah(c.upah));
    garis(.5); baris('Gaji Kotor', formatRupiah(c.kotor), true);
    bagian('POTONGAN');
    if (!c.kasbon.length) baris('Kasbon', formatRupiah(0));
    else c.kasbon.forEach(k => baris(`Kasbon ${k.tanggal}${k.keterangan ? ` (${k.keterangan})` : ''} - ${k.lunas ? `LUNAS, tidak dipotong (${formatRupiah(k.jumlah)})` : 'Belum Lunas'}`, formatRupiah(k.lunas ? 0 : k.jumlah)));
    garis(.5); baris('Total Potongan', formatRupiah(c.potong), true);
    return { baris: b, bersih: formatRupiah(c.bersih), periode: `${namaBulan[s.bulan - 1]} ${s.tahun}` };
  }
  function slipHtml(p, d) {
    const br = (l, v, tebal, size = 11) => div({ style: `display:flex;justify-content:space-between;gap:12px;padding:3px 0;font-size:${size}px;font-weight:${tebal ? 700 : 400};flex:none` }, h('span', l), h('span', { style: 'white-space:nowrap' }, v));
    const ttd = (j, nm) => div({ style: 'text-align:center' }, div(j), sp(50), div(nm));
    return div('.kertas',
      div({ style: 'text-align:center' }, teks(kNamaPerusahaanSlip, 'font-size:14px;font-weight:700'), teks(kAlamatPerusahaanSlip, 'font-size:9px;padding:2px 24px 0'), sp(2), teks('SLIP GAJI', 'font-size:20px;font-weight:700;margin:0 auto'), div(`Periode ${d.periode}`)),
      sp(8), d.baris.map(([j, a, v, t]) => j === 'garis' ? div({ style: `border-top:${a}px solid #999;margin:7px 0;flex:none` }) : j === 'bagian' ? teks(a, 'background:#EEE;padding:5px 8px;margin:14px 0 6px;font-weight:700;flex:none') : br(a, v, t)),
      sp(14), div({ style: 'border:1.2px solid #000;border-radius:4px;padding:10px;flex:none' }, br('GAJI BERSIH DITERIMA', d.bersih, true, 14)),
      div('.grow'), div({ style: 'display:flex;justify-content:space-between' }, ttd('Penerima', `(${p.namaLengkap})`), ttd('Pemberi Gaji', '(................................)')));
  }
  function slipPdf(p, d) {
    const doc = new jspdf.jsPDF({ unit: 'pt', format: 'a4' });
    const L = 36, R = 559; let y = 50;
    const f = (size, tebal) => { doc.setFont('helvetica', tebal ? 'bold' : 'normal'); doc.setFontSize(size); };
    const tengah = (t, size, tebal) => { f(size, tebal); doc.splitTextToSize(t, 470).forEach(x => { doc.text(x, 297.5, y, { align: 'center' }); y += size * 1.25; }); };
    const br = (l, v, tebal, size = 11, a = L, b = R) => { f(size, tebal); const x = doc.splitTextToSize(l, b - a - doc.getTextWidth(v) - 14); doc.text(x, a, y); doc.text(v, b, y, { align: 'right' }); y += x.length * size * 1.2 + 6; };
    tengah(kNamaPerusahaanSlip, 14, true); tengah(kAlamatPerusahaanSlip, 9); y += 10; tengah('SLIP GAJI', 20, true); tengah(`Periode ${d.periode}`, 11); y += 4;
    d.baris.forEach(([j, a, v, t]) => {
      if (j === 'garis') { doc.setLineWidth(a); doc.line(L, y - 4, R, y - 4); y += 12; }
      else if (j === 'bagian') { y += 8; doc.setFillColor(238, 238, 238); doc.rect(L, y - 8, R - L, 22, 'F'); f(11, true); doc.text(a, L + 8, y + 7); y += 31; }
      else br(a, v, t);
    });
    y += 8; doc.setLineWidth(1.2); doc.roundedRect(L, y, R - L, 38, 4, 4); y += 24; br('GAJI BERSIH DITERIMA', d.bersih, true, 14, L + 10, R - 10);
    f(11); doc.text('Penerima', 110, 720, { align: 'center' }); doc.text(`(${p.namaLengkap})`, 110, 784, { align: 'center' });
    doc.text('Pemberi Gaji', 480, 720, { align: 'center' }); doc.text('(................................)', 480, 784, { align: 'center' });
    return doc;
  }
  function slipGaji(p) {
    const d = isiSlip(p), nama = `Slip_Gaji_${p.namaLengkap.replaceAll(' ', '_')}_${namaBulan[s.bulan - 1]}_${s.tahun}.pdf`;
    const cetak = () => {
      const url = URL.createObjectURL(slipPdf(p, d).output('blob'));
      document.getElementById('cetak')?.remove();
      const fr = h('iframe', { id: 'cetak', style: 'position:fixed;width:0;height:0;border:0', src: url });
      fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { window.open(url, '_blank'); } };
      document.body.append(fr);
    };
    const bagikan = async () => {
      const file = new File([slipPdf(p, d).output('blob')], nama, { type: 'application/pdf' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} }
      else slipPdf(p, d).save(nama);
    };
    dialog(tutup => {
      const kertas = slipHtml(p, d), bungkus = div({ style: 'margin:0 auto;overflow:hidden' }, kertas), area = div('.kertas-area', bungkus);
      new ResizeObserver(() => { const k = Math.min(1, (area.clientWidth - 32) / 595); if (k <= 0) return; kertas.style.transform = `scale(${k})`; bungkus.style.width = 595 * k + 'px'; bungkus.style.height = 842 * k + 'px'; }).observe(area);
      return [div('.row', { style: `padding:14px 20px;background:${W.biru};color:#fff;flex:none` }, teks(`Slip Gaji - ${p.namaLengkap}`, 'font-weight:700;font-size:16px', 'grow'), tombolIkon('close', () => tutup(), { warna: '#fff' })),
        area, div('.pdfbar', tombolIkon('print', cetak, { tip: 'Cetak' }), tombolIkon('share', bagikan, { tip: 'Bagikan / unduh PDF' }))];
    }, { style: 'width:640px;height:720px;border-radius:16px' });
  }

  function render() {
    filter.replaceChildren(...[
      dropdown(namaBulan.map((b, i) => [i + 1, b]), s.bulan, v => { s.bulan = v; render(); }),
      dropdown(Array.from({ length: 6 }, (_, i) => [n.getFullYear() - 3 + i, String(n.getFullYear() - 3 + i)]), s.tahun, v => { s.tahun = v; render(); }),
    ].map(d => { d.style.cssText = 'background:#fff;border:1px solid #E0E0E0;border-radius:10px;padding:0 12px;font-size:16px;min-height:48px;gap:12px'; return d; }));
    const q = s.kata.trim().toLowerCase();
    const data = semuaPegawai().filter(p => !q || p.namaLengkap.toLowerCase().includes(q) || p.nik.toLowerCase().includes(q));
    if (!data.length) return gantiIsi(daftar, div('.grow.center', s.kata ? `Tidak ada pegawai yang cocok dengan "${s.kata}".` : 'Belum ada data pegawai.'));
    const chip = (l, v, i, w) => div('.row', { style: `flex:1 1 0;gap:8px;padding:10px 12px;border-radius:10px;background:${rgba(w, .08)}` }, ic(i, 16, w), div('.grow', teks(l, 'font-size:10px', 'abu'), teks(v, `font-size:13px;font-weight:700;color:${w}`, 'ellipsis')));
    gantiIsi(daftar, div('.panel.simpan-scroll', data.map(p => {
      const c = hitung(p);
      return div('.kotak', { style: 'padding:18px;margin-bottom:14px' },
        div('.row', div('.avatar.biru', { style: 'width:44px;height:44px' }, inisialSatu(p)), sp(12),
          div('.grow', teks(p.namaLengkap, 'font-weight:700;font-size:16px'), teks(p.gajiPerHari > 0 ? `${p.nik} · ${formatRupiah(p.gajiPerHari)}/hari` : `${p.nik} · Gaji per hari belum diatur`, 'font-size:12px', 'abu')),
          div({ style: 'text-align:right' }, teks('Gaji Bersih', 'font-size:11px', 'abu'), teks(formatRupiah(c.bersih), `font-size:18px;font-weight:700;color:${c.bersih < 0 ? W.red : W.biru}`))),
        sp(14), div({ style: 'display:flex;gap:10px' }, chip('Hari Kerja', `${formatAngka(c.hari)} hari`, 'event_available', W.green), chip('Lembur', `${formatAngka(c.hariLembur)} hari · ${formatRupiah(c.upah)}`, 'more_time', W.purple), chip('Gaji Kotor', formatRupiah(c.kotor), 'payments_o', W.blue), chip('Kasbon', formatRupiah(c.potong), 'money_off', W.orange)),
        sp(14), div({ style: 'display:flex;flex-wrap:wrap;gap:10px' },
          tombol('outlined', 'Riwayat Kasbon', () => riwayatKasbon(p), { ikon: 'receipt_long_o' }),
          tombol('elevated', 'Tambah Kasbon', () => tambahKasbon(p), { ikon: 'add', bg: W.biru }),
          tombol('outlined', 'Slip Gaji', () => slipGaji(p), { ikon: 'print_o' })));
    })));
  }
  return render;
}
