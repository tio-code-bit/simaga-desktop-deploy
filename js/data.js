/* ===================================================================
   DATA SEMENTARA — pengganti database SQLite (database_helper.dart).
   Semua disimpan di memori. Kalau halaman di-refresh, kembali ke awal.
   =================================================================== */
const DB = {
  akun: { admin: 'adm123', direktur: 'dir123' },
  pengaturan: { jamMasuk: '08:00', jamPulang: '17:00', toleransi: 15 },
  jabatan: [], pegawai: [], absensi: [], kasbon: [], aktivitas: [],
  id: 10000,
};

(function isiDataContoh() {
  let benih = 7;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  const n = new Date();
  const hari = mundur => new Date(n.getFullYear(), n.getMonth(), n.getDate() - mundur);

  [['Staff Administrasi',150000],['Teknisi',175000],['Supervisor',220000],['Operator',130000],['Driver',120000]]
    .forEach(([nama, gaji], i) => DB.jabatan.push({ id: i + 1, nama, gajiPerHari: gaji }));

  /* nama, jabatan, tgl lahir, sertifikat (hari lalu), sisa berlaku (hari) */
  [['Ahmad Fauzi',2,'12-03-1994',900,400],['Bayu Saputra',4,'25-07-1998',700,300],['Citra Lestari',1,'02-11-1999',500,600],
   ['Dedi Kurniawan',3,'18-01-1988',1200,-40],['Eka Rahmawati',1,'30-05-1996',0,0],['Fajar Nugraha',2,'09-09-1995',300,800],
   ['Gita Permata',4,'14-02-2000',1100,-10],['Hendra Wijaya',5,'21-12-1990',0,0],['Indah Puspitasari',1,'06-06-1997',200,900],
   ['Joko Susilo',2,'27-04-1992',600,500]]
  .forEach(([nama, jab, lahir, sejak, sisa], i) => {
    const j = DB.jabatan[jab - 1];
    DB.pegawai.push({
      id: i + 1, namaLengkap: nama, nik: '32150' + String(1000000000 + (i + 1) * 7351943).slice(0, 11),
      alamat: ['Karawang Timur','Karawang Barat','Klari','Telukjambe','Cikampek'][i % 5] + ', Karawang',
      tglLahir: lahir, jabatanId: j.id, jabatan: j.nama,
      nomorSertifikat: sejak ? String(710000 + i * 137) : '', nomorRegistrasi: sejak ? String(880000 + i * 211) : '',
      tglSertifikat: sejak ? kunciTgl(hari(sejak)) : '', tglExpiredSertifikat: sejak ? kunciTgl(hari(-sisa)) : '',
      gajiPerHari: j.gajiPerHari, fileSertifikat: '', fileUrl: '',
    });
  });

  let id = 1;
  for (let m = 340; m >= 0; m--) {
    const d = hari(m), akhirPekan = d.getDay() === 0 || d.getDay() === 6;
    if (akhirPekan && m !== 0) continue;
    DB.pegawai.forEach((p, i) => {
      if (m === 0 && i >= 7) return; /* 3 pegawai belum absen hari ini, supaya tombol bisa dicoba */
      const r = acak();
      let status = r < 0.88 ? 'Hadir' : r < 0.93 ? 'Izin' : r < 0.97 ? 'Sakit' : null;
      if (m === 0) status = i === 5 ? 'Izin' : i === 6 ? 'Sakit' : 'Hadir';
      if (!status) return;
      const menit = 40 + Math.floor(acak() * 34);
      const jm = `${menit >= 60 ? '08' : '07'}:${dua(menit % 60)}:${dua(Math.floor(acak() * 60))}`;
      const lembur = status === 'Hadir' && m > 0 && acak() < 0.06;
      DB.absensi.push({
        id: id++, pegawaiId: p.id, tanggal: kunciTgl(d), status,
        jamMasuk: status === 'Hadir' ? jm : null,
        jamKeluar: status === 'Hadir' && m > 0 ? `17:${dua(Math.floor(acak() * 30))}:00` : null,
        keterangan: status === 'Izin' ? 'Keperluan keluarga' : status === 'Sakit' ? 'Demam' : menit - 60 > 15 ? `Terlambat ${menit - 60} menit` : null,
        bobotHari: status === 'Hadir' ? 1 : 0, lemburJam: lembur ? 1 : 0,
      });
    });
  }

  [[1,2,300000,'Keperluan mendadak',false],[2,1,200000,'',false],[4,3,500000,'Biaya sekolah anak',false],
   [6,40,250000,'',true],[8,1,150000,'Transport',false],[3,35,400000,'',true]]
    .forEach(([pegawaiId, m, jumlah, ket, lunas], i) => DB.kasbon.push({ id: i + 1, pegawaiId, tanggal: kunciTgl(hari(m)), jumlah, keterangan: ket || null, lunas }));

  /* aktivitas contoh: jamnya disamakan dengan data absensi hari ini */
  const catatan = (waktu, kategori, detail) => DB.aktivitas.push({ waktu, pengguna: 'Admin', kategori, detail });
  const pukul = jam => { const [j, m, d = 0] = jam.split(':').map(Number); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), j, m, d); };
  const lalu = menit => new Date(n - menit * 60000);
  catatan(lalu(1500), 'Kasbon', 'Mencatat kasbon Bayu Saputra sebesar Rp 200.000');
  catatan(lalu(1440), 'Pegawai', 'Memperbarui data pegawai: Citra Lestari');
  const kini = DB.absensi.filter(a => a.tanggal === kunciTgl(n));
  catatan(pukul('07:30'), 'Login', 'Masuk ke sistem');
  kini.filter(a => a.jamMasuk).forEach(a => catatan(pukul(a.jamMasuk), 'Absensi', `Check-in: ${DB.pegawai[a.pegawaiId - 1].namaLengkap} (${a.jamMasuk})`));
  catatan(pukul('08:20'), 'Absensi', 'Mencatat Izin: Fajar Nugraha');
  catatan(pukul('08:25'), 'Absensi', 'Mencatat Sakit: Gita Permata');
  /* buang yang jamnya belum terjadi, lalu urutkan dari yang terbaru */
  DB.aktivitas = DB.aktivitas.filter(a => a.waktu <= n).sort((a, b) => b.waktu - a.waktu);
})();

/* ---------- operasi data (setara DatabaseHelper) ---------- */
const catat = (kategori, detail, pengguna = 'Admin') =>
  DB.aktivitas.unshift({ waktu: new Date(), pengguna: pengguna.toLowerCase() === 'admin' ? 'Admin' : pengguna, kategori, detail });
const cekLogin = (u, s) => Object.prototype.hasOwnProperty.call(DB.akun, u) && DB.akun[u] === s;
function gantiPassword(u, lama, baru) {
  if (!cekLogin(u, lama)) return false;
  DB.akun[u] = baru; catat('Akun', `Mengganti sandi akun ${u}`, u); return true;
}
const cariPegawai = id => DB.pegawai.find(p => p.id === id);
const namaPegawai = id => cariPegawai(id)?.namaLengkap ?? 'pegawai';
const semuaPegawai = () => [...DB.pegawai].sort((a, b) => a.namaLengkap < b.namaLengkap ? -1 : a.namaLengkap > b.namaLengkap ? 1 : 0)
  .map(p => ({ ...p, status: hitungStatusSertifikat(p.tglSertifikat, p.tglExpiredSertifikat) }));
const semuaAbsensi = () => [...DB.absensi].sort((a, b) => b.id - a.id);
const semuaKasbon = () => [...DB.kasbon].sort((a, b) => b.id - a.id);
const semuaJabatan = () => [...DB.jabatan].sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }));
const absensiHariIni = (pid, tgl) => DB.absensi.find(a => a.pegawaiId === pid && a.tanggal === tgl);

function tambahDataPegawai(d) { DB.pegawai.push({ ...d, id: ++DB.id }); catat('Pegawai', `Menambah pegawai baru: ${d.namaLengkap}`); }
function ubahDataPegawai(id, d) { Object.assign(cariPegawai(id), d, { id }); catat('Pegawai', `Memperbarui data pegawai: ${d.namaLengkap}`); }
function hapusDataPegawai(id) {
  const nama = namaPegawai(id);
  DB.pegawai = DB.pegawai.filter(p => p.id !== id);
  DB.absensi = DB.absensi.filter(a => a.pegawaiId !== id);
  DB.kasbon = DB.kasbon.filter(k => k.pegawaiId !== id);
  catat('Pegawai', `Menghapus pegawai: ${nama}`);
}
function tambahAbsensi(d) {
  DB.absensi.push({ jamMasuk: null, jamKeluar: null, keterangan: null, bobotHari: 1, lemburJam: 0, ...d, id: ++DB.id });
  catat('Absensi', d.status === 'Hadir' ? `Check-in: ${namaPegawai(d.pegawaiId)} (${d.jamMasuk ?? '-'})` : `Mencatat ${d.status}: ${namaPegawai(d.pegawaiId)}`);
}
function ubahAbsensi(id, d) {
  const a = DB.absensi.find(x => x.id === id); Object.assign(a, d);
  if (d.status && d.status !== 'Hadir') catat('Absensi', `Mengubah status ${namaPegawai(a.pegawaiId)} menjadi ${d.status}`);
  else if (d.jamKeluar) catat('Absensi', `Check-out: ${namaPegawai(a.pegawaiId)} (${d.jamKeluar})`);
}
function setLembur(id, jam) {
  const a = DB.absensi.find(x => x.id === id); a.lemburJam = jam;
  catat('Absensi', `${jam > 0 ? 'Mencatat' : 'Membatalkan'} lembur: ${namaPegawai(a.pegawaiId)}`);
}
function tambahDataKasbon(d) { DB.kasbon.push({ lunas: false, ...d, id: ++DB.id }); catat('Kasbon', `Mencatat kasbon ${namaPegawai(d.pegawaiId)} sebesar ${formatRupiah(d.jumlah)}`); }
function ubahStatusKasbon(id, lunas) {
  const k = DB.kasbon.find(x => x.id === id); k.lunas = lunas;
  catat('Kasbon', `Mengubah status kasbon ${namaPegawai(k.pegawaiId)} menjadi ${lunas ? 'Lunas' : 'Belum Lunas'}`);
}
function simpanJabatan(id, nama, gaji) {
  if (DB.jabatan.some(j => j.nama === nama && j.id !== id)) return false;
  if (id == null) {
    DB.jabatan.push({ id: ++DB.id, nama, gajiPerHari: gaji });
    catat('Jabatan', `Menambah jabatan ${nama} (${formatRupiah(gaji)}/hari)`);
  } else {
    Object.assign(DB.jabatan.find(j => j.id === id), { nama, gajiPerHari: gaji });
    DB.pegawai.filter(p => p.jabatanId === id).forEach(p => Object.assign(p, { jabatan: nama, gajiPerHari: gaji }));
    catat('Jabatan', `Mengubah jabatan ${nama} (${formatRupiah(gaji)}/hari)`);
  }
  return true;
}
function hapusDataJabatan(id) {
  const j = DB.jabatan.find(x => x.id === id);
  DB.jabatan = DB.jabatan.filter(x => x.id !== id);
  catat('Jabatan', `Menghapus jabatan ${j?.nama ?? ''}`);
}
