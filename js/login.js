/* main.dart — halaman Login Admin (kanvas desain 1500 x 944) */
const LOGO_BESAR = 'assets/images/logo_besar.png';
let adaLogo = null;
function logoCadangan(w, tinggi) {
  const s = document.createElement('div');
  s.style.cssText = `width:${w}px;height:${tinggi}px`;
  s.innerHTML = `<svg viewBox="0 0 240 200" width="100%" height="100%">
  <defs><linearGradient id="g1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="240" y2="0"><stop stop-color="#0B3F9E"/><stop offset="1" stop-color="#1668E3"/></linearGradient>
  <linearGradient id="g2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="240" y2="0"><stop stop-color="#1B8BFF"/><stop offset="1" stop-color="#1668E3"/></linearGradient></defs>
  <path d="M120 0L38.4 200H86.4L148.8 76Z" fill="url(#g1)"/><path d="M120 0L201.6 200H153.6L96 80Z" fill="url(#g2)"/>
  <path d="M24 196Q108 60 228 100Q120 100 52.8 196Z" fill="#1668E3"/></svg>`;
  return s;
}
/* pakai assets/images/logo_besar.png kalau ada, kalau tidak: logo huruf "A" bawaan */
function logoAplikasi(w, t) {
  const kotak = div({ style: `width:${w}px;height:${t}px;margin:0 auto` }, logoCadangan(w, t));
  if (adaLogo !== false) {
    const img = new Image();
    img.onload = () => { adaLogo = true; img.style.cssText = 'width:100%;height:100%;object-fit:contain'; kotak.replaceChildren(img); };
    img.onerror = () => adaLogo = false;
    img.src = LOGO_BESAR;
  }
  return kotak;
}

let _skalaLogin;
function tampilLogin() {
  setPewaktu(null);
  let lihat = false;
  const pesan = div('.abs', { style: 'left:54px;top:496px;color:#D93025;font-size:14px' });
  const input = (ph, ikon, top, type, akhiran, enter) => {
    const i = h('input', { type, placeholder: ph, 'aria-label': ph, autocomplete: 'off', oninput: () => pesan.textContent = '', onkeydown: e => { if (e.key === 'Enter') enter(); } });
    const l = h('label.lf', { style: `top:${top}px` }, ic(ikon), i, akhiran); l.input = i; return l;
  };
  const mata = h('button', { type: 'button', 'aria-label': 'Lihat sandi', onclick: e => { e.preventDefault(); lihat = !lihat; pass.input.type = lihat ? 'text' : 'password'; mata.replaceChildren(ic(lihat ? 'visibility_off_o' : 'visibility_o', 28)); } }, ic('visibility_o', 28));
  const masuk = () => {
    const u = user.input.value.trim();
    if (!cekLogin(u, pass.input.value)) return pesan.textContent = 'Username atau password salah';
    const dir = u === 'direktur';
    catat('Login', 'Masuk ke sistem', dir ? 'Direktur' : 'Admin');
    removeEventListener('resize', _skalaLogin);
    dir ? tampilDirektur() : tampilAdmin();
  };
  const user = input('Username', 'person_outline_r', 329, 'text', null, () => pass.input.focus());
  const pass = input('Password', 'lock_outline_r', 425, 'password', mata, masuk);
  const tengah = (top, style, s) => div('.abs', { style: `left:0;right:0;top:${top}px;text-align:center;${style}` }, s);

  const kv = div('.kanvas',
    div('.abs', { style: 'left:88px;top:0;width:600px;height:944px' },
      div('.abs', { style: 'left:180px;top:208px' }, logoAplikasi(240, 200)),
      tengah(439, 'font-size:84px;font-weight:800;letter-spacing:-1px', [h('span', 'SI'), h('span', { style: 'color:#1668E3' }, 'MAGA')]),
      tengah(546, 'font-size:21px;font-weight:500;letter-spacing:3.2px', 'Smart Solution for Better Work')),
    div('.kartu-login',
      div('.abs.center', { style: 'top:60px;left:280.5px;width:94px;height:94px;border:4px solid #1668E3;border-radius:50%' }, ic('person_outline_r', 62, '#1668E3')),
      tengah(188, 'font-size:44px;font-weight:700;letter-spacing:-.5px', 'Login Admin'),
      tengah(254, 'font-size:22px;color:#5B6B8C', 'Silakan masuk untuk melanjutkan'),
      user, pass, pesan,
      h('button.abs.center', { type: 'button', onclick: masuk, style: 'left:54px;top:521px;width:547px;height:66px;background:#1668E3;color:#fff;border-radius:6px;gap:18px;font-size:24px;font-weight:600' }, 'Login', ic('arrow_right_alt_r', 32)),
      tengah(664, 'font-size:16px;color:#5B6B8C', '© 2026 SIMAGA. All rights reserved.')));

  pasang(div('.login', h('img.bg', { src: 'assets/images/latar.png', alt: '' }), kv));
  removeEventListener('resize', _skalaLogin);
  _skalaLogin = () => {
    const s = Math.min(innerWidth / 1500, innerHeight / 944);
    kv.style.transform = `translate(${(innerWidth - 1500 * s) / 2}px,${(innerHeight - 944 * s) / 2}px) scale(${s})`;
  };
  addEventListener('resize', _skalaLogin); _skalaLogin();
}

/* sidebar dipakai Admin & Direktur */
function sidebar(menu, aktif, onPilih, direktur) {
  return h('nav.sidebar' + (direktur ? '.dir' : ''),
    div('.top', logoAplikasi(84, 60), div('.nama', kNamaApp), div('.pt', kNamaPerusahaanSlip),
      menu.map(([nama, ikon], i) => h('button.menuitem', { type: 'button', class: i === aktif ? 'aktif' : '', onclick: () => onPilih(i) }, ic(ikon, 21), h('span', nama)))),
    h('hr'),
    h('button.menuitem.keluar', { type: 'button', onclick: tampilLogin }, ic('logout_r', 21), h('span', 'Keluar')));
}
