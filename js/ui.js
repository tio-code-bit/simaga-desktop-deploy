/* Komponen dasar pengganti widget Flutter */
function h(tag, attrs, ...anak) {
  const [nama, ...kelas] = tag.split('.');
  const el = document.createElement(nama || 'div');
  if (kelas.length) el.className = kelas.join(' ');
  if (attrs != null && (attrs instanceof Node || typeof attrs !== 'object' || Array.isArray(attrs))) { anak.unshift(attrs); attrs = null; }
  let nilai;
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false || v === '') continue;
    if (k === 'style') el.style.cssText += v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = (el.className + ' ' + v).trim();
    else if (k === 'value') nilai = v;
    else if (k === 'tip') pasangTip(el, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...anak.flat(9).filter(x => x != null && x !== false));
  if (nilai != null) el.value = nilai;
  return el;
}
/* div('.kelas', attrs?, ...anak) atau div(attrs?, ...anak) */
const div = (a, ...r) => typeof a === 'string' && /^\.[a-z]/i.test(a) ? h('div' + a, ...r) : h('div', a, ...r);
/* nama ikon: akhiran _o = outlined, _r = rounded */
function ic(nama, size = 24, warna) {
  const m = nama.match(/^(.*)_(o|r)$/);
  return h('span.mi' + (m ? '.' + m[2] : ''), { style: `font-size:${size}px;${warna ? 'color:' + warna : ''}`, 'aria-hidden': 'true' }, m ? m[1] : nama);
}
const teks = (s, style, kelas) => h('div', { style, class: kelas }, s);
const sp = n => div({ style: `width:${n}px;height:${n}px;flex:none` });

function tombol(jenis, label, onclick, o = {}) {
  const aktif = !!onclick;
  const b = h('button.btn.' + jenis + (o.ikon ? '.ikon' : ''), {
    type: 'button', disabled: !aktif, onclick, 'aria-label': label,
    style: (o.bg && aktif ? `background:${o.bg};color:#fff;` : '') + (o.warna && aktif ? `color:${o.warna};` : '') + (o.warna ? `border-color:${o.warna};` : '') + (o.style || ''),
  }, o.ikon ? ic(o.ikon, 18, aktif ? o.warna : null) : null, label);
  if (o.bg) b.classList.add('solid');
  return b;
}
const tombolIkon = (ikon, onclick, o = {}) => h('button.iconbtn', { type: 'button', disabled: !onclick, onclick, tip: o.tip, 'aria-label': o.tip || ikon }, ic(ikon, o.size || 24, o.warna));

/* kolom isian gaya Material */
function kolom(o = {}) {
  const input = h(o.baris ? 'textarea' : 'input', {
    type: o.baris ? null : o.type || 'text', rows: o.baris, placeholder: o.hint || (o.label ? ' ' : null),
    readonly: !!o.onTap, inputmode: o.angka ? 'numeric' : null, autocomplete: 'off', 'aria-label': o.label || o.hint,
  });
  input.value = o.value || '';
  const box = div('.tf' + (o.baris ? '.area' : '') + (o.ikon ? '.hasp' : '') + (o.onTap ? '.click' : '') + (o.label ? '.labelled' : ''),
    { style: o.style }, o.ikon ? div('.pfx', ic(o.ikon, o.ikonSize || 24)) : null,
    o.awalan ? h('span.fix', o.awalan) : null, input, o.label ? h('label', o.label) : null, o.akhiran ? div('.sfx', o.akhiran) : null);
  const segar = () => box.classList.toggle('isi-ada', !!input.value);
  input.addEventListener('input', () => {
    if (o.angka) input.value = input.value.replace(/\D/g, '').slice(0, 20);
    if (o.ribuan) { const d = input.value.replace(/\D/g, '').slice(0, 10); input.value = d ? formatRibuan(+d) : ''; }
    segar(); o.onInput?.(input.value);
  });
  box.addEventListener('click', e => { if (e.target.closest('button')) return; o.onTap ? o.onTap() : input.focus(); });
  if (o.onTap) input.addEventListener('keydown', e => { if (e.key === 'Enter') o.onTap(); });
  segar();
  const el = o.helper ? div(box, div('.helper', o.helper)) : box;
  el.input = input;
  el.set = v => { input.value = v; segar(); };
  if (o.fokus) setTimeout(() => input.focus(), 30);
  return el;
}
/* kolom pencarian dengan tombol hapus */
function kolomCari(hint, state, key, onUbah) {
  let x;
  const hapus = tombolIkon('close', () => { state[key] = ''; x.set(''); hapus.style.display = 'none'; onUbah(); });
  hapus.style.display = state[key] ? '' : 'none';
  x = kolom({ hint, ikon: 'search', value: state[key], akhiran: hapus, onInput: v => { state[key] = v; hapus.style.display = v ? '' : 'none'; onUbah(); } });
  x.classList.add('cari'); x.style.flex = 'none';
  return x;
}

/* ---------- menu & dropdown ---------- */
const lapis = () => document.getElementById('overlay');
function bukaMenu(jangkar, item, terpilih) {
  const r = jangkar.getBoundingClientRect();
  const tutup = () => { bg.remove(); menu.remove(); };
  const bg = div('.menu-bg', { onclick: tutup });
  const menu = div('.menu', item.map(i => h('button', { type: 'button', class: i.value !== undefined && i.value === terpilih ? 'sel' : '', onclick: () => { tutup(); i.aksi(); } }, i.isi)));
  lapis().append(bg, menu);
  menu.style.minWidth = Math.max(Math.min(r.width, 420), 112) + 'px';
  menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top = Math.max(8, Math.min(r.bottom, innerHeight - menu.offsetHeight - 8)) + 'px';
  menu.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
}
function dropdown(pilihan, nilai, onPilih, style) {
  const label = pilihan.find(p => p[0] === nilai)?.[1] ?? '';
  const b = h('button.dd', { type: 'button', style, onclick: () => bukaMenu(b, pilihan.map(([v, t]) => ({ value: v, isi: t, aksi: () => onPilih(v) })), nilai) },
    h('span', label), ic('arrow_drop_down'));
  return b;
}

/* ---------- tooltip ---------- */
const buangTip = () => document.getElementById('tip')?.remove();
function pasangTip(el, pesan) {
  el.addEventListener('mouseenter', () => {
    buangTip(); const t = div({ id: 'tip' }, pesan); document.body.append(t);
    const r = el.getBoundingClientRect();
    t.style.left = Math.max(4, Math.min(r.left + r.width / 2 - t.offsetWidth / 2, innerWidth - t.offsetWidth - 4)) + 'px';
    t.style.top = (r.bottom + 8 + t.offsetHeight > innerHeight ? r.top - t.offsetHeight - 8 : r.bottom + 8) + 'px';
  });
  el.addEventListener('mouseleave', buangTip);
  el.addEventListener('click', buangTip);
}

/* ---------- snackbar ---------- */
let _snackT;
function snack(pesan, warna) {
  document.getElementById('snack')?.remove(); clearTimeout(_snackT);
  const s = div({ id: 'snack', role: 'status', style: warna ? `background:${warna};color:#fff` : '' }, pesan);
  document.body.append(s); _snackT = setTimeout(() => s.remove(), 4000);
}
const snackOk = p => snack(p, '#388E3C'), snackGagal = p => snack(p, '#D32F2F');

/* ---------- dialog ---------- */
function dialog(isi, o = {}) {
  const box = div('.dialog', { role: 'dialog', style: o.style });
  const scrim = div('.scrim', box);
  const tutup = hasil => { if (!scrim.isConnected) return; scrim.remove(); buangTip(); o.onTutup?.(hasil); };
  if (o.bisaTutupLuar !== false) scrim.addEventListener('mousedown', e => { if (e.target === scrim) tutup(); });
  scrim.batal = () => { if (o.bisaTutupLuar !== false) tutup(); };
  tutup.box = box;
  if (o.kelas) box.classList.add(o.kelas);
  box.append(...[isi(tutup)].flat().filter(Boolean));
  lapis().append(scrim);
  return tutup;
}
function alertDialog({ judul, ikon, warnaIkon, isi, aksi, style, lebar }) {
  return new Promise(res => dialog(tutup => [
    h('h2', ikon ? ic(ikon, 24, warnaIkon) : null, judul),
    div('.body.pre', { style: lebar ? `width:${lebar}px;max-width:100%` : '' }, isi),
    div('.actions', aksi(tutup)),
  ], { style, onTutup: res, kelas: 'alert' }));
}
const konfirmasi = (o, labelYa, warna, jenis = 'elevated') => alertDialog({
  ...o, aksi: t => [tombol('text', 'Batal', () => t(false)), tombol(jenis, labelYa, () => t(true), { bg: warna })],
});
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const m = document.querySelector('.menu-bg'); if (m) return m.click();
  [...document.querySelectorAll('.scrim')].pop()?.batal();
});

/* ---------- pemilih tanggal (showDatePicker) ---------- */
function pilihTanggal(awal = new Date(), min = 1950, maks = 2100) {
  return new Promise(res => {
    let sel = new Date(awal.getFullYear(), awal.getMonth(), awal.getDate()), lihat = new Date(sel.getFullYear(), sel.getMonth(), 1), mode = 'hari';
    dialog(tutup => {
      const root = div();
      const gambar = () => {
        const y = lihat.getFullYear(), m = lihat.getMonth();
        const en = (t, o) => t.toLocaleDateString('en-US', o);
        const kosong = new Date(y, m, 1).getDay(), jml = new Date(y, m + 1, 0).getDate();
        const geser = k => { const b = new Date(y, m + k, 1); if (b.getFullYear() >= min && b.getFullYear() <= maks) { lihat = b; gambar(); } };
        const isi = mode === 'tahun'
          ? div('.years', Array.from({ length: maks - min + 1 }, (_, i) => h('button', { type: 'button', class: min + i === y ? 'sel' : '', onclick: () => { lihat = new Date(min + i, m, 1); mode = 'hari'; gambar(); } }, String(min + i))))
          : div('.grid', ['S','M','T','W','T','F','S'].map(x => h('span', x)), Array.from({ length: kosong }, () => h('span')),
              Array.from({ length: jml }, (_, i) => {
                const t = new Date(y, m, i + 1);
                return h('button', { type: 'button', class: +t === +sel ? 'sel' : kunciTgl(t) === tglSekarang() ? 'today' : '', onclick: () => { sel = t; gambar(); } }, String(i + 1));
              }));
        root.replaceChildren(
          div('.head', h('small', 'Select date'), div(en(sel, { weekday: 'short', month: 'short', day: 'numeric' }))),
          div('.nav', h('button.row', { type: 'button', style: 'font-weight:500;color:#49454F', onclick: () => { mode = mode === 'hari' ? 'tahun' : 'hari'; gambar(); } }, en(lihat, { month: 'long', year: 'numeric' }), ic('arrow_drop_down')),
            div('.grow'), tombolIkon('chevron_left', () => geser(-1)), tombolIkon('chevron_right', () => geser(1))),
          isi, div('.foot', tombol('text', 'Cancel', () => tutup()), tombol('text', 'OK', () => tutup(sel))));
        root.querySelector('.years .sel')?.scrollIntoView({ block: 'center' });
      };
      gambar(); return root;
    }, { onTutup: res, kelas: 'picker' });
  });
}
/* ---------- pemilih jam (showTimePicker) ---------- */
function pilihWaktu(awal) {
  return new Promise(res => {
    let [j, m] = awal.split(':').map(Number), mode = 'jam';
    dialog(tutup => {
      const root = div({ style: 'padding:24px;overflow:auto' });
      const gambar = () => {
        const j12 = j % 12 || 12, sudut = mode === 'jam' ? (j12 % 12) * 30 : m * 6;
        const kotak = (v, k) => h('button.jamkotak', { type: 'button', class: mode === k ? 'sel' : '', onclick: () => { mode = k; gambar(); } }, v);
        const am = (t, pm) => h('button', { type: 'button', class: (j >= 12) === pm ? 'sel' : '', onclick: () => { j = (j % 12) + (pm ? 12 : 0); gambar(); } }, t);
        const dial = div('.dial', Array.from({ length: 12 }, (_, i) => {
          const v = mode === 'jam' ? (i || 12) : i * 5, a = i * 30 * Math.PI / 180;
          return h('span', { class: v === (mode === 'jam' ? j12 : m) ? 'sel' : '', style: `left:${128 + 101 * Math.sin(a)}px;top:${128 - 101 * Math.cos(a)}px` }, mode === 'jam' ? String(v) : dua(v));
        }), h('i', { style: `height:101px;transform:rotate(${sudut + 180}deg)` }));
        dial.addEventListener('click', e => {
          const r = dial.getBoundingClientRect();
          const a = (Math.atan2(e.clientX - r.left - 128, -(e.clientY - r.top - 128)) * 180 / Math.PI + 360) % 360;
          if (mode === 'jam') { j = (Math.round(a / 30) % 12) + (j >= 12 ? 12 : 0); mode = 'menit'; } else m = Math.round(a / 6) % 60;
          gambar();
        });
        root.replaceChildren(teks('Select time', 'font-weight:500;color:#49454F;margin-bottom:20px;font-size:12px'),
          div('.row', { style: 'justify-content:center' }, kotak(String(j12), 'jam'), teks(':', 'font-size:56px;width:24px;text-align:center;line-height:70px'), kotak(dua(m), 'menit'), div('.ampm', am('AM', false), am('PM', true))),
          dial, div('.row', { style: 'justify-content:flex-end;gap:8px' }, tombol('text', 'Cancel', () => tutup()), tombol('text', 'OK', () => tutup(`${dua(j)}:${dua(m)}`))));
      };
      gambar(); return root;
    }, { onTutup: res, style: 'width:328px' });
  });
}

/* ---------- canvas (pengganti CustomPaint) ---------- */
function kanvas(gambar, style) {
  const c = h('canvas'), w = div('.cwrap', { style }, c);
  new ResizeObserver(() => {
    const lw = w.clientWidth, lh = w.clientHeight; if (!lw || !lh) return;
    const s = window.devicePixelRatio || 1;
    c.width = lw * s; c.height = lh * s;
    const x = c.getContext('2d'); x.scale(s, s); gambar(x, lw, lh);
  }).observe(w);
  return w;
}
function tulis(x, s, px, py, { size = 12, warna = '#000', tebal = 400, rata = 'center' } = {}) {
  x.font = `${tebal} ${size}px 'Segoe UI', Roboto, Arial, sans-serif`;
  x.fillStyle = warna; x.textAlign = rata; x.textBaseline = 'top'; x.fillText(s, px, py + 1);
}
const garisH = (x, x1, x2, y, w) => { x.strokeStyle = w; x.lineWidth = 1; x.beginPath(); x.moveTo(x1, y); x.lineTo(x2, y); x.stroke(); };
const lingkar = (x, px, py, r, w) => { x.fillStyle = w; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
function donut(x, cx, cy, r, tebal, nilai, warna, kosong) {
  const total = nilai.reduce((a, b) => a + b, 0); x.lineWidth = tebal;
  const busur = (a, b, w) => { x.strokeStyle = w; x.beginPath(); x.arc(cx, cy, r, a, b); x.stroke(); };
  if (total <= 0) return busur(0, Math.PI * 2, kosong);
  let a = -Math.PI / 2;
  nilai.forEach((v, i) => { if (v <= 0) return; const s = Math.PI * 2 * v / total; busur(a, a + s, warna[i]); a += s; });
}
const pasang = el => { lapis().replaceChildren(); buangTip(); document.getElementById('app').replaceChildren(el); };
let _timer; /* satu pewaktu aktif per halaman */
function setPewaktu(fn, ms) { clearInterval(_timer); if (fn) _timer = setInterval(fn, ms); }
/* render ulang tanpa kehilangan posisi scroll */
function gantiIsi(wadah, ...anak) {
  const ambil = () => [wadah, ...wadah.querySelectorAll('.simpan-scroll')].filter(e => e.classList.contains('simpan-scroll'));
  const pos = ambil().map(e => e.scrollTop);
  buangTip();
  wadah.replaceChildren(...anak.flat().filter(Boolean));
  ambil().forEach((e, i) => e.scrollTop = pos[i] || 0);
}
