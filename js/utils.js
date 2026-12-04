/* Terjemahan dari folder lib/utils */
const kNamaApp = 'SIMAGA';
const kNamaPerusahaanSlip = 'PT. SINAR MUSTIKA SAKTI';
const kAlamatPerusahaanSlip = 'Jl. Raya Syeh Quro No.6, RT.3/RW.9, Palumbonsari, Kec. Karawang Timur, Karawang, Jawa Barat 41314';
const pengaliLembur = 2;
const namaBulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const bulanSingkat = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

const dua = n => String(n).padStart(2, '0');
const formatRibuan = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const formatRupiah = n => (n < 0 ? '-Rp ' : 'Rp ') + formatRibuan(n);
const formatAngka = v => v === Math.round(v) ? String(Math.round(v)) : v.toFixed(2).replace(/0+$/, '').replace('.', ',');
const koma1 = v => v.toFixed(1).replace('.', ',');
const tambahanLembur = (gaji, bobot) => Math.round(gaji * bobot * (pengaliLembur - 1));

const kunciTgl = d => `${dua(d.getDate())}-${dua(d.getMonth() + 1)}-${d.getFullYear()}`;
const tglSekarang = () => kunciTgl(new Date());
const jamSekarang = () => { const n = new Date(); return `${dua(n.getHours())}:${dua(n.getMinutes())}:${dua(n.getSeconds())}`; };
function parseTgl(s) {
  const b = String(s).split('-').map(Number);
  return b.length === 3 && !b.some(isNaN) ? new Date(b[2], b[1] - 1, b[0]) : null;
}
function dalamBulan(tanggal, bulan, tahun) {
  const b = String(tanggal).split('-').map(Number);
  return b.length === 3 && b[1] === bulan && b[2] === tahun;
}
function hitungStatusSertifikat(tglSert, tglExp) {
  const s = parseTgl((tglSert || '').trim() || 'x'), e = parseTgl((tglExp || '').trim() || 'x');
  if (!s || !e) return 'Belum Ada';
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate()) > e ? 'Expired' : 'Aktif';
}
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;
const W = { biru:'#1E4FA3', orange:'#FF9800', red:'#F44336', green:'#4CAF50', purple:'#9C27B0', blue:'#2196F3' };
